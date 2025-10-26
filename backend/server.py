from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException, Depends, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
import PyPDF2
import io
import arxiv
from emergentintegrations.llm.chat import LlmChat, UserMessage
import chromadb
from chromadb.config import Settings
import numpy as np
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT & Password
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
security = HTTPBearer()

# ChromaDB setup
chroma_client = chromadb.Client(Settings(
    persist_directory="./chroma_db",
    anonymized_telemetry=False
))

# Get or create collection
try:
    papers_collection = chroma_client.get_collection(name="research_papers")
except:
    papers_collection = chroma_client.create_collection(name="research_papers")

# LLM Setup
EMERGENT_KEY = os.environ.get('EMERGENT_LLM_KEY')

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class UserSignup(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatCreate(BaseModel):
    title: str = "New Chat"

class ChatUpdate(BaseModel):
    title: str

class Chat(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Message(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    chat_id: str
    role: str  # user, assistant
    content: str
    agent_type: Optional[str] = None  # research_qa, idea_agent, coding_agent
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MessageCreate(BaseModel):
    chat_id: str
    content: str
    agent_type: str = "research_qa"

class Paper(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str
    authors: List[str]
    abstract: str
    arxiv_id: Optional[str] = None
    pdf_text: Optional[str] = None
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class FetchPapersRequest(BaseModel):
    domain: Optional[str] = None
    count: int = 10

# Helper functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=7)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user_id
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def extract_text_from_pdf(pdf_file) -> str:
    try:
        pdf_reader = PyPDF2.PdfReader(pdf_file)
        text = ""
        for page in pdf_reader.pages:
            text += page.extract_text()
        return text
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading PDF: {str(e)}")

def chunk_text(text: str, chunk_size: int = 1000) -> List[str]:
    words = text.split()
    chunks = []
    current_chunk = []
    current_length = 0
    
    for word in words:
        current_chunk.append(word)
        current_length += len(word) + 1
        if current_length >= chunk_size:
            chunks.append(" ".join(current_chunk))
            current_chunk = []
            current_length = 0
    
    if current_chunk:
        chunks.append(" ".join(current_chunk))
    
    return chunks

async def get_embeddings(texts: List[str]) -> List[List[float]]:
    """Get embeddings using OpenAI via Emergent LLM key"""
    if not texts:
        return []
    
    try:
        from openai import OpenAI
        client = OpenAI(api_key=EMERGENT_KEY)
        
        embeddings = []
        for text in texts:
            # Skip empty texts
            if not text or not text.strip():
                continue
                
            response = client.embeddings.create(
                model="text-embedding-3-small",
                input=text[:8000]  # Limit text length
            )
            embeddings.append(response.data[0].embedding)
        
        # If no valid embeddings, return empty list
        if not embeddings:
            logging.warning("No valid embeddings generated")
            return []
            
        return embeddings
    except Exception as e:
        logging.error(f"Embedding error: {str(e)}")
        # Return empty list instead of dummy embeddings
        return []

async def search_similar_chunks(query: str, user_id: str, top_k: int = 5) -> List[str]:
    """Search for similar text chunks in ChromaDB"""
    try:
        query_embedding = (await get_embeddings([query]))[0]
        results = papers_collection.query(
            query_embeddings=[query_embedding],
            n_results=top_k,
            where={"user_id": user_id}
        )
        return results['documents'][0] if results['documents'] else []
    except Exception as e:
        logging.error(f"Search error: {str(e)}")
        return []

async def generate_llm_response(chat: LlmChat, message: str, context: str = "") -> str:
    """Generate LLM response"""
    try:
        prompt = message
        if context:
            prompt = f"Context from research papers:\n{context}\n\nUser question: {message}"
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        return response
    except Exception as e:
        logging.error(f"LLM error: {str(e)}")
        return f"Error generating response: {str(e)}"

# Auth Routes
@api_router.post("/auth/signup")
async def signup(user_data: UserSignup):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        email=user_data.email,
        name=user_data.name
    )
    
    user_dict = user.model_dump()
    user_dict['password'] = hash_password(user_data.password)
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    token = create_access_token({"sub": user.id})
    return {"token": token, "user": user}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"sub": user['id']})
    user_obj = User(**user)
    return {"token": token, "user": user_obj}

@api_router.get("/auth/me", response_model=User)
async def get_me(user_id: str = Depends(get_current_user)):
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user)

# Paper Routes
@api_router.post("/papers/upload")
async def upload_paper(file: UploadFile = File(...), user_id: str = Depends(get_current_user)):
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    
    # Read and extract text
    content = await file.read()
    pdf_file = io.BytesIO(content)
    text = extract_text_from_pdf(pdf_file)
    
    # Create paper entry
    paper = Paper(
        user_id=user_id,
        title=file.filename.replace('.pdf', ''),
        authors=[],
        abstract=text[:500] if len(text) > 500 else text,
        pdf_text=text
    )
    
    # Chunk and embed
    chunks = chunk_text(text)
    if not chunks:
        raise HTTPException(status_code=400, detail="Could not extract text from PDF")
    
    embeddings = await get_embeddings(chunks)
    
    # Only store in ChromaDB if embeddings were successfully created
    if embeddings and len(embeddings) == len(chunks):
        ids = [f"{paper.id}_chunk_{i}" for i in range(len(chunks))]
        papers_collection.add(
            embeddings=embeddings,
            documents=chunks,
            ids=ids,
            metadatas=[{"paper_id": paper.id, "user_id": user_id} for _ in chunks]
        )
    else:
        logging.warning(f"Skipping ChromaDB storage - embedding generation failed or incomplete")
    
    # Store in MongoDB
    paper_dict = paper.model_dump()
    paper_dict['uploaded_at'] = paper_dict['uploaded_at'].isoformat()
    await db.papers.insert_one(paper_dict)
    
    return paper

@api_router.post("/papers/fetch")
async def fetch_papers(request: FetchPapersRequest, user_id: str = Depends(get_current_user)):
    try:
        # Build search query
        if request.domain:
            search = arxiv.Search(
                query=request.domain,
                max_results=request.count,
                sort_by=arxiv.SortCriterion.SubmittedDate,
                sort_order=arxiv.SortOrder.Descending
            )
        else:
            # Fetch latest papers from all domains
            search = arxiv.Search(
                query="cat:cs.*",  # Computer Science papers
                max_results=request.count,
                sort_by=arxiv.SortCriterion.SubmittedDate,
                sort_order=arxiv.SortOrder.Descending
            )
        
        papers = []
        for result in search.results():
            paper = Paper(
                user_id=user_id,
                title=result.title,
                authors=[author.name for author in result.authors],
                abstract=result.summary,
                arxiv_id=result.entry_id.split('/')[-1],
                pdf_text=result.summary
            )
            
            # Embed abstract
            chunks = [result.summary]
            embeddings = await get_embeddings(chunks)
            
            # Store in ChromaDB
            papers_collection.add(
                embeddings=embeddings,
                documents=chunks,
                ids=[f"{paper.id}_abstract"],
                metadatas=[{"paper_id": paper.id, "user_id": user_id}]
            )
            
            # Store in MongoDB
            paper_dict = paper.model_dump()
            paper_dict['uploaded_at'] = paper_dict['uploaded_at'].isoformat()
            await db.papers.insert_one(paper_dict)
            
            papers.append(paper)
        
        return {"papers": papers, "count": len(papers)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching papers: {str(e)}")

@api_router.get("/papers", response_model=List[Paper])
async def get_papers(user_id: str = Depends(get_current_user)):
    papers = await db.papers.find({"user_id": user_id}, {"_id": 0}).sort("uploaded_at", -1).to_list(100)
    for paper in papers:
        if isinstance(paper['uploaded_at'], str):
            paper['uploaded_at'] = datetime.fromisoformat(paper['uploaded_at'])
    return papers

# Chat Routes
@api_router.post("/chats", response_model=Chat)
async def create_chat(chat_data: ChatCreate, user_id: str = Depends(get_current_user)):
    chat = Chat(user_id=user_id, title=chat_data.title)
    chat_dict = chat.model_dump()
    chat_dict['created_at'] = chat_dict['created_at'].isoformat()
    chat_dict['updated_at'] = chat_dict['updated_at'].isoformat()
    await db.chats.insert_one(chat_dict)
    return chat

@api_router.get("/chats", response_model=List[Chat])
async def get_chats(user_id: str = Depends(get_current_user)):
    chats = await db.chats.find({"user_id": user_id}, {"_id": 0}).sort("updated_at", -1).to_list(100)
    for chat in chats:
        if isinstance(chat['created_at'], str):
            chat['created_at'] = datetime.fromisoformat(chat['created_at'])
        if isinstance(chat['updated_at'], str):
            chat['updated_at'] = datetime.fromisoformat(chat['updated_at'])
    return chats

@api_router.patch("/chats/{chat_id}")
async def update_chat(chat_id: str, update: ChatUpdate, user_id: str = Depends(get_current_user)):
    result = await db.chats.update_one(
        {"id": chat_id, "user_id": user_id},
        {"$set": {"title": update.title, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Chat not found")
    return {"success": True}

@api_router.delete("/chats/{chat_id}")
async def delete_chat(chat_id: str, user_id: str = Depends(get_current_user)):
    # Delete messages
    await db.messages.delete_many({"chat_id": chat_id})
    # Delete chat
    result = await db.chats.delete_one({"id": chat_id, "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Chat not found")
    return {"success": True}

@api_router.get("/chats/{chat_id}/messages", response_model=List[Message])
async def get_messages(chat_id: str, user_id: str = Depends(get_current_user)):
    # Verify chat belongs to user
    chat = await db.chats.find_one({"id": chat_id, "user_id": user_id})
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    
    messages = await db.messages.find({"chat_id": chat_id}, {"_id": 0}).sort("timestamp", 1).to_list(1000)
    for msg in messages:
        if isinstance(msg['timestamp'], str):
            msg['timestamp'] = datetime.fromisoformat(msg['timestamp'])
    return messages

@api_router.post("/chat/message", response_model=Message)
async def send_message(msg_data: MessageCreate, user_id: str = Depends(get_current_user)):
    # Verify chat belongs to user
    chat = await db.chats.find_one({"id": msg_data.chat_id, "user_id": user_id})
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    
    # Store user message
    user_msg = Message(
        chat_id=msg_data.chat_id,
        role="user",
        content=msg_data.content,
        agent_type=msg_data.agent_type
    )
    user_msg_dict = user_msg.model_dump()
    user_msg_dict['timestamp'] = user_msg_dict['timestamp'].isoformat()
    await db.messages.insert_one(user_msg_dict)
    
    # Generate response based on agent type
    context = ""
    if msg_data.agent_type in ["research_qa", "idea_agent"]:
        # Search for relevant paper chunks
        relevant_chunks = await search_similar_chunks(msg_data.content, user_id)
        context = "\n\n".join(relevant_chunks)
    
    # Initialize LLM with appropriate system message
    system_messages = {
        "research_qa": "You are a helpful research assistant. Answer questions about research papers based on the provided context. Be precise and cite information from the papers.",
        "idea_agent": "You are an innovative research advisor. Analyze the research papers to identify research gaps and suggest novel, innovative ideas. Be creative and think about future directions.",
        "coding_agent": "You are an expert coding assistant. Provide complete, well-documented code implementations for research ideas. Include all necessary imports, error handling, and clear comments."
    }
    
    chat_session = LlmChat(
        api_key=EMERGENT_KEY,
        session_id=msg_data.chat_id,
        system_message=system_messages.get(msg_data.agent_type, system_messages["research_qa"])
    ).with_model("openai", "gpt-4o")
    
    response_text = await generate_llm_response(chat_session, msg_data.content, context)
    
    # Store assistant message
    assistant_msg = Message(
        chat_id=msg_data.chat_id,
        role="assistant",
        content=response_text,
        agent_type=msg_data.agent_type
    )
    assistant_msg_dict = assistant_msg.model_dump()
    assistant_msg_dict['timestamp'] = assistant_msg_dict['timestamp'].isoformat()
    await db.messages.insert_one(assistant_msg_dict)
    
    # Update chat timestamp
    await db.chats.update_one(
        {"id": msg_data.chat_id},
        {"$set": {"updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return assistant_msg

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()