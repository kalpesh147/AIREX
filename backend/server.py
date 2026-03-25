

# from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException, Depends
# from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
# from dotenv import load_dotenv
# from starlette.middleware.cors import CORSMiddleware
# from motor.motor_asyncio import AsyncIOMotorClient
# import os
# import logging
# from pathlib import Path
# from pydantic import BaseModel, Field, ConfigDict, EmailStr
# from typing import List, Optional
# import uuid
# from datetime import datetime, timezone, timedelta
# import jwt
# from passlib.context import CryptContext
# import PyPDF2
# import io
# import arxiv
# from openai import AsyncOpenAI
# import chromadb
# from chromadb.config import Settings

# ROOT_DIR = Path(__file__).parent
# load_dotenv(ROOT_DIR / '.env')

# # Logging setup
# logging.basicConfig(
#     level=logging.INFO,
#     format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
# )
# logger = logging.getLogger(__name__)

# # MongoDB connection
# mongo_url = os.environ['MONGO_URL']
# mongo_client = AsyncIOMotorClient(mongo_url)
# db = mongo_client[os.environ['DB_NAME']]

# # JWT & Password
# pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
# JWT_SECRET = os.environ.get('JWT_SECRET', 'ed3HU9S_5s9YRFemxjz7NJVTXB-_kv-IU2_cIxqgXc4')
# JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
# security = HTTPBearer()

# # ChromaDB setup
# chroma_client = chromadb.Client(Settings(
#     persist_directory="./chroma_db",
#     anonymized_telemetry=False
# ))

# # Get or create collection
# try:
#     papers_collection = chroma_client.get_collection(name="research_papers")
# except:
#     papers_collection = chroma_client.create_collection(name="research_papers")

# # OpenRouter Setup
# OPENROUTER_API_KEY = os.environ.get('OPENROUTER_API_KEY')
# openrouter_client = AsyncOpenAI(
#     base_url="https://openrouter.ai/api/v1",
#     api_key=OPENROUTER_API_KEY
# )

# # Initialize sentence transformer for embeddings
# embedding_model = None

# def get_embedding_model():
#     global embedding_model
#     if embedding_model is None:
#         from sentence_transformers import SentenceTransformer
#         embedding_model = SentenceTransformer('all-MiniLM-L6-v2')
#     return embedding_model

# app = FastAPI()
# api_router = APIRouter(prefix="/api")

# # ==================== MODELS ====================
# class UserSignup(BaseModel):
#     email: EmailStr
#     password: str
#     name: str

# class UserLogin(BaseModel):
#     email: EmailStr
#     password: str

# class User(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     email: str
#     name: str
#     created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# class ChatCreate(BaseModel):
#     title: str = "New Chat"

# class ChatUpdate(BaseModel):
#     title: str

# class Chat(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     user_id: str
#     title: str
#     created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#     updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# class Message(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     chat_id: str
#     role: str
#     content: str
#     agent_type: Optional[str] = None
#     timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# class MessageCreate(BaseModel):
#     chat_id: str
#     content: str
#     agent_type: str = "research_qa"

# class Paper(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     user_id: str
#     title: str
#     authors: List[str]
#     abstract: str
#     arxiv_id: Optional[str] = None
#     pdf_text: Optional[str] = None
#     uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# class FetchPapersRequest(BaseModel):
#     domain: Optional[str] = None
#     count: int = 10

# class ComparePapersRequest(BaseModel):
#     paper_ids: List[str]

# # ==================== HELPER FUNCTIONS ====================
# def hash_password(password: str) -> str:
#     return pwd_context.hash(password)

# def verify_password(plain_password: str, hashed_password: str) -> bool:
#     return pwd_context.verify(plain_password, hashed_password)

# def create_access_token(data: dict) -> str:
#     to_encode = data.copy()
#     expire = datetime.now(timezone.utc) + timedelta(days=7)
#     to_encode.update({"exp": expire})
#     return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

# async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
#     try:
#         token = credentials.credentials
#         payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
#         user_id = payload.get("sub")
#         if not user_id:
#             raise HTTPException(status_code=401, detail="Invalid token")
#         return user_id
#     except jwt.ExpiredSignatureError:
#         raise HTTPException(status_code=401, detail="Token expired")
#     except jwt.InvalidTokenError:
#         raise HTTPException(status_code=401, detail="Invalid token")

# def extract_text_from_pdf(pdf_file) -> str:
#     try:
#         pdf_reader = PyPDF2.PdfReader(pdf_file)
#         text = ""
#         for page in pdf_reader.pages:
#             text += page.extract_text()
#         return text
#     except Exception as e:
#         raise HTTPException(status_code=400, detail=f"Error reading PDF: {str(e)}")

# def chunk_text(text: str, chunk_size: int = 1000) -> List[str]:
#     words = text.split()
#     chunks = []
#     current_chunk = []
#     current_length = 0
    
#     for word in words:
#         current_chunk.append(word)
#         current_length += len(word) + 1
#         if current_length >= chunk_size:
#             chunks.append(" ".join(current_chunk))
#             current_chunk = []
#             current_length = 0
    
#     if current_chunk:
#         chunks.append(" ".join(current_chunk))
    
#     return chunks

# async def get_embeddings(texts: List[str]) -> List[List[float]]:
#     if not texts:
#         return []
    
#     try:
#         model = get_embedding_model()
#         embeddings = []
        
#         for text in texts:
#             if not text or not text.strip():
#                 continue
#             embedding = model.encode(text[:8000])
#             embeddings.append(embedding.tolist())
        
#         if not embeddings:
#             logger.warning("No valid embeddings generated")
#             return []
            
#         return embeddings
#     except Exception as e:
#         logger.error(f"Embedding error: {str(e)}")
#         return []

# async def search_similar_chunks(query: str, user_id: str, top_k: int = 5) -> List[str]:
#     try:
#         query_embeddings = await get_embeddings([query])
#         if not query_embeddings:
#             return []
        
#         results = papers_collection.query(
#             query_embeddings=query_embeddings,
#             n_results=top_k,
#             where={"user_id": user_id}
#         )
#         return results['documents'][0] if results['documents'] else []
#     except Exception as e:
#         logger.error(f"Search error: {str(e)}")
#         return []
    

# async def generate_llm_response(chat_id: str, message: str, context: str = "", system_message: str = "") -> str:
#     try:
#         logger.info(f"Generating LLM response for message: {message[:50]}...")
        
#         # Build prompt with context
#         prompt = message
#         if context:
#             prompt = f"""Based on the following research papers context, please answer the user's question:

# CONTEXT:
# {context}

# USER QUESTION:
# {message}

# Please provide a detailed, well-structured answer based on the context provided."""
        
#         logger.info(f"Calling OpenRouter API...")
        
#         # Call OpenRouter API with FREE MODEL
#         response = await openrouter_client.chat.completions.create(
#             model="meta-llama/llama-3.2-3b-instruct:free",  # FREE MODEL!
#             messages=[
#                 {"role": "system", "content": system_message if system_message else "You are a helpful research assistant."},
#                 {"role": "user", "content": prompt}
#             ],
#             max_tokens=2048,
#             temperature=0.7,
#             extra_headers={
#                 "HTTP-Referer": "http://localhost:3000",
#                 "X-Title": "Research AI Copilot"
#             }
#         )
        
#         result = response.choices[0].message.content
#         logger.info(f"Successfully received response from OpenRouter")
#         return result
        
#     except Exception as e:
#         logger.error(f"LLM error: {str(e)}")
#         import traceback
#         logger.error(f"Traceback: {traceback.format_exc()}")
#         return f"I apologize, but I encountered an error: {str(e)}"

# # ==================== AUTH ROUTES ====================
# @api_router.post("/auth/signup")
# async def signup(user_data: UserSignup):
#     logger.info(f"Signup attempt for email: {user_data.email}")
#     existing = await db.users.find_one({"email": user_data.email})
#     if existing:
#         raise HTTPException(status_code=400, detail="Email already registered")
    
#     user = User(email=user_data.email, name=user_data.name)
#     user_dict = user.model_dump()
#     user_dict['password'] = hash_password(user_data.password)
#     user_dict['created_at'] = user_dict['created_at'].isoformat()
    
#     await db.users.insert_one(user_dict)
#     token = create_access_token({"sub": user.id})
    
#     logger.info(f"User created successfully: {user.id}")
#     return {"token": token, "user": {"id": user.id, "email": user.email, "name": user.name}}

# @api_router.post("/auth/login")
# async def login(credentials: UserLogin):
#     logger.info(f"Login attempt for email: {credentials.email}")
#     user = await db.users.find_one({"email": credentials.email})
#     if not user or not verify_password(credentials.password, user['password']):
#         raise HTTPException(status_code=401, detail="Invalid credentials")
    
#     token = create_access_token({"sub": user['id']})
#     logger.info(f"User logged in successfully: {user['id']}")
#     return {"token": token, "user": {"id": user['id'], "email": user['email'], "name": user['name']}}

# # ==================== PAPER ROUTES ====================
# @api_router.post("/papers/upload")
# async def upload_paper(file: UploadFile = File(...), user_id: str = Depends(get_current_user)):
#     logger.info(f"Uploading paper: {file.filename}")
    
#     if not file.filename.endswith('.pdf'):
#         raise HTTPException(status_code=400, detail="Only PDF files are supported")
    
#     content = await file.read()
#     pdf_file = io.BytesIO(content)
#     text = extract_text_from_pdf(pdf_file)
    
#     if not text or len(text.strip()) < 100:
#         raise HTTPException(status_code=400, detail="Could not extract sufficient text from PDF")
    
#     paper = Paper(
#         user_id=user_id,
#         title=file.filename.replace('.pdf', ''),
#         authors=[],
#         abstract=text[:500] if len(text) > 500 else text,
#         pdf_text=text
#     )
    
#     chunks = chunk_text(text)
#     embeddings = await get_embeddings(chunks)
    
#     if embeddings and len(embeddings) == len(chunks):
#         ids = [f"{paper.id}_chunk_{i}" for i in range(len(chunks))]
#         papers_collection.add(
#             embeddings=embeddings,
#             documents=chunks,
#             ids=ids,
#             metadatas=[{"paper_id": paper.id, "user_id": user_id} for _ in chunks]
#         )
#         logger.info(f"Stored {len(chunks)} chunks for paper {paper.id}")
    
#     paper_dict = paper.model_dump()
#     paper_dict['uploaded_at'] = paper_dict['uploaded_at'].isoformat()
    
#     # Insert into MongoDB
#     await db.papers.insert_one(paper_dict.copy())
    
#     # Remove _id before returning
#     paper_dict.pop('_id', None)
    
#     logger.info(f"Paper uploaded successfully: {paper.id}")
#     return paper_dict

# @api_router.post("/papers/fetch")
# async def fetch_papers(request: FetchPapersRequest, user_id: str = Depends(get_current_user)):
#     logger.info(f"Fetching papers - domain: {request.domain}, count: {request.count}")
    
#     try:
#         if request.domain:
#             search = arxiv.Search(
#                 query=request.domain,
#                 max_results=request.count,
#                 sort_by=arxiv.SortCriterion.SubmittedDate,
#                 sort_order=arxiv.SortOrder.Descending
#             )
#         else:
#             search = arxiv.Search(
#                 query="cat:cs.*",
#                 max_results=request.count,
#                 sort_by=arxiv.SortCriterion.SubmittedDate,
#                 sort_order=arxiv.SortOrder.Descending
#             )
        
#         papers = []
#         client = arxiv.Client()
        
#         for result in client.results(search):
#             paper = Paper(
#                 user_id=user_id,
#                 title=result.title,
#                 authors=[author.name for author in result.authors],
#                 abstract=result.summary,
#                 arxiv_id=result.entry_id.split('/')[-1],
#                 pdf_text=result.summary
#             )
            
#             chunks = [result.summary]
#             embeddings = await get_embeddings(chunks)
            
#             if embeddings:
#                 papers_collection.add(
#                     embeddings=embeddings,
#                     documents=chunks,
#                     ids=[f"{paper.id}_abstract"],
#                     metadatas=[{"paper_id": paper.id, "user_id": user_id}]
#                 )
            
#             paper_dict = paper.model_dump()
#             paper_dict['uploaded_at'] = paper_dict['uploaded_at'].isoformat()
            
#             # Insert into MongoDB
#             await db.papers.insert_one(paper_dict.copy())  # Use copy to avoid modifying original
            
#             # Remove MongoDB's _id field if it exists before returning
#             paper_dict.pop('_id', None)
#             papers.append(paper_dict)
            
#             logger.info(f"Fetched paper: {result.title}")
        
#         logger.info(f"Successfully fetched {len(papers)} papers")
#         return {"papers": papers, "count": len(papers)}
        
#     except Exception as e:
#         logger.error(f"Error fetching papers: {str(e)}")
#         import traceback
#         logger.error(f"Traceback: {traceback.format_exc()}")
#         raise HTTPException(status_code=500, detail=f"Error fetching papers: {str(e)}")

# @api_router.get("/papers")
# async def get_papers(user_id: str = Depends(get_current_user)):
#     papers = await db.papers.find({"user_id": user_id}, {"_id": 0}).sort("uploaded_at", -1).to_list(100)
#     for paper in papers:
#         if isinstance(paper['uploaded_at'], str):
#             paper['uploaded_at'] = datetime.fromisoformat(paper['uploaded_at'])
#     return papers

# @api_router.delete("/papers/{paper_id}")
# async def delete_paper(paper_id: str, user_id: str = Depends(get_current_user)):
#     logger.info(f"Deleting paper: {paper_id}")
    
#     # Delete from MongoDB
#     result = await db.papers.delete_one({"id": paper_id, "user_id": user_id})
#     if result.deleted_count == 0:
#         raise HTTPException(status_code=404, detail="Paper not found")
    
#     # Delete from ChromaDB (delete all chunks for this paper)
#     try:
#         # Get all IDs that start with this paper_id
#         all_items = papers_collection.get()
#         ids_to_delete = [id for id in all_items['ids'] if id.startswith(f"{paper_id}_")]
#         if ids_to_delete:
#             papers_collection.delete(ids=ids_to_delete)
#             logger.info(f"Deleted {len(ids_to_delete)} chunks from ChromaDB")
#     except Exception as e:
#         logger.warning(f"Error deleting from ChromaDB: {str(e)}")
    
#     logger.info(f"Paper deleted successfully: {paper_id}")
#     return {"success": True}

# @api_router.post("/papers/{paper_id}/summarize")
# async def summarize_paper(paper_id: str, user_id: str = Depends(get_current_user)):
#     logger.info(f"Summarizing paper: {paper_id}")
    
#     # Get paper from database
#     paper = await db.papers.find_one({"id": paper_id, "user_id": user_id})
#     if not paper:
#         raise HTTPException(status_code=404, detail="Paper not found")
    
#     # Create summary prompt
#     content = paper.get('pdf_text', paper.get('abstract', ''))
#     if not content:
#         raise HTTPException(status_code=400, detail="No content to summarize")
    
#     try:
#         response = await openrouter_client.chat.completions.create(
#             model="meta-llama/llama-3.2-3b-instruct:free",
#             messages=[
#                 {"role": "system", "content": "You are a research paper summarization expert. Create concise, well-structured summaries."},
#                 {"role": "user", "content": f"""Please provide a comprehensive summary of this research paper:

# Title: {paper['title']}
# Authors: {', '.join(paper.get('authors', []))}

# Content:
# {content[:8000]}

# Please provide:
# 1. Main Objective
# 2. Key Methodology
# 3. Main Findings
# 4. Significance
# 5. Limitations (if any)

# Keep the summary concise but informative."""}
#             ],
#             max_tokens=1024,
#             temperature=0.5,
#             extra_headers={
#                 "HTTP-Referer": "http://localhost:3000",
#                 "X-Title": "Research AI Copilot"
#             }
#         )
        
#         summary = response.choices[0].message.content
        
#         # Store summary in database
#         await db.papers.update_one(
#             {"id": paper_id},
#             {"$set": {"summary": summary}}
#         )
        
#         logger.info(f"Paper summarized successfully: {paper_id}")
#         return {"summary": summary}
        
#     except Exception as e:
#         logger.error(f"Error summarizing paper: {str(e)}")
#         raise HTTPException(status_code=500, detail=f"Failed to generate summary: {str(e)}")

# class ComparePapersRequest(BaseModel):
#     paper_ids: List[str]

# @api_router.post("/papers/compare")
# async def compare_papers(request: ComparePapersRequest, user_id: str = Depends(get_current_user)):
#     logger.info(f"Comparing papers: {request.paper_ids}")
    
#     if len(request.paper_ids) != 2:
#         raise HTTPException(status_code=400, detail="Please provide exactly 2 paper IDs to compare")
    
#     # Get both papers
#     papers = []
#     for paper_id in request.paper_ids:
#         paper = await db.papers.find_one({"id": paper_id, "user_id": user_id})
#         if not paper:
#             raise HTTPException(status_code=404, detail=f"Paper {paper_id} not found")
#         papers.append(paper)
    
#     try:
#         # Create comparison prompt
#         prompt = f"""Compare these two research papers and provide a detailed analysis:

# PAPER 1:
# Title: {papers[0]['title']}
# Authors: {', '.join(papers[0].get('authors', []))}
# Abstract: {papers[0].get('abstract', '')[:1000]}

# PAPER 2:
# Title: {papers[1]['title']}
# Authors: {', '.join(papers[1].get('authors', []))}
# Abstract: {papers[1].get('abstract', '')[:1000]}

# Please provide:
# 1. Common themes and overlapping areas
# 2. Key differences in approach/methodology
# 3. Complementary insights
# 4. Which paper addresses which gaps
# 5. Potential for combining insights from both papers

# Be specific and analytical."""

#         response = await openrouter_client.chat.completions.create(
#             model="meta-llama/llama-3.2-3b-instruct:free",
#             messages=[
#                 {"role": "system", "content": "You are a research analysis expert. Provide detailed, insightful comparisons of research papers."},
#                 {"role": "user", "content": prompt}
#             ],
#             max_tokens=1500,
#             temperature=0.6,
#             extra_headers={
#                 "HTTP-Referer": "http://localhost:3000",
#                 "X-Title": "Research AI Copilot"
#             }
#         )
        
#         comparison = response.choices[0].message.content
#         logger.info("Papers compared successfully")
#         return {"comparison": comparison}
        
#     except Exception as e:
#         logger.error(f"Error comparing papers: {str(e)}")
#         raise HTTPException(status_code=500, detail=f"Failed to compare papers: {str(e)}")

# # ==================== CHAT ROUTES ====================
# @api_router.post("/chats")
# async def create_chat(chat_data: ChatCreate, user_id: str = Depends(get_current_user)):
#     logger.info(f"Creating new chat for user: {user_id}")
#     chat = Chat(user_id=user_id, title=chat_data.title)
#     chat_dict = chat.model_dump()
#     chat_dict['created_at'] = chat_dict['created_at'].isoformat()
#     chat_dict['updated_at'] = chat_dict['updated_at'].isoformat()
#     await db.chats.insert_one(chat_dict)
#     logger.info(f"Chat created: {chat.id}")
#     return chat

# @api_router.get("/chats")
# async def get_chats(user_id: str = Depends(get_current_user)):
#     chats = await db.chats.find({"user_id": user_id}, {"_id": 0}).sort("updated_at", -1).to_list(100)
#     for chat in chats:
#         if isinstance(chat['created_at'], str):
#             chat['created_at'] = datetime.fromisoformat(chat['created_at'])
#         if isinstance(chat['updated_at'], str):
#             chat['updated_at'] = datetime.fromisoformat(chat['updated_at'])
#     return chats

# @api_router.patch("/chats/{chat_id}")
# async def update_chat(chat_id: str, update: ChatUpdate, user_id: str = Depends(get_current_user)):
#     result = await db.chats.update_one(
#         {"id": chat_id, "user_id": user_id},
#         {"$set": {"title": update.title, "updated_at": datetime.now(timezone.utc).isoformat()}}
#     )
#     if result.modified_count == 0:
#         raise HTTPException(status_code=404, detail="Chat not found")
#     return {"success": True}

# @api_router.delete("/chats/{chat_id}")
# async def delete_chat(chat_id: str, user_id: str = Depends(get_current_user)):
#     await db.messages.delete_many({"chat_id": chat_id})
#     result = await db.chats.delete_one({"id": chat_id, "user_id": user_id})
#     if result.deleted_count == 0:
#         raise HTTPException(status_code=404, detail="Chat not found")
#     return {"success": True}

# @api_router.get("/chats/{chat_id}/messages")
# async def get_messages(chat_id: str, user_id: str = Depends(get_current_user)):
#     chat = await db.chats.find_one({"id": chat_id, "user_id": user_id})
#     if not chat:
#         raise HTTPException(status_code=404, detail="Chat not found")
    
#     messages = await db.messages.find({"chat_id": chat_id}, {"_id": 0}).sort("timestamp", 1).to_list(1000)
#     for msg in messages:
#         if isinstance(msg['timestamp'], str):
#             msg['timestamp'] = datetime.fromisoformat(msg['timestamp'])
#     return messages

# @api_router.post("/chat/message")
# async def send_message(msg_data: MessageCreate, user_id: str = Depends(get_current_user)):
#     logger.info(f"Sending message in chat: {msg_data.chat_id}")
    
#     chat = await db.chats.find_one({"id": msg_data.chat_id, "user_id": user_id})
#     if not chat:
#         raise HTTPException(status_code=404, detail="Chat not found")
    
#     # Save user message
#     user_msg = Message(
#         chat_id=msg_data.chat_id,
#         role="user",
#         content=msg_data.content,
#         agent_type=msg_data.agent_type
#     )
#     user_msg_dict = user_msg.model_dump()
#     user_msg_dict['timestamp'] = user_msg_dict['timestamp'].isoformat()
#     await db.messages.insert_one(user_msg_dict)
#     logger.info(f"User message saved")
    
#     # Search for relevant context
#     context = ""
#     if msg_data.agent_type in ["research_qa", "idea_agent"]:
#         relevant_chunks = await search_similar_chunks(msg_data.content, user_id, top_k=5)
#         if relevant_chunks:
#             context = "\n\n---\n\n".join(relevant_chunks)
#             logger.info(f"Found {len(relevant_chunks)} relevant chunks")
    
#     # System messages
#     system_messages = {
#         "research_qa": "You are a helpful research assistant. Answer questions based on the provided research papers context. Be precise and detailed.",
#         "idea_agent": "You are an innovative research advisor. Analyze research papers to identify gaps and suggest novel ideas.",
#         "coding_agent": "You are an expert coding assistant. Provide complete, well-documented code implementations."
#     }
    
#     system_message = system_messages.get(msg_data.agent_type, system_messages["research_qa"])
    
#     # Generate response
#     response_text = await generate_llm_response(msg_data.chat_id, msg_data.content, context, system_message)
    
#     # Save assistant message
#     assistant_msg = Message(
#         chat_id=msg_data.chat_id,
#         role="assistant",
#         content=response_text,
#         agent_type=msg_data.agent_type
#     )
#     assistant_msg_dict = assistant_msg.model_dump()
#     assistant_msg_dict['timestamp'] = assistant_msg_dict['timestamp'].isoformat()
#     await db.messages.insert_one(assistant_msg_dict)
#     logger.info(f"Assistant message saved")
    
#     # Update chat timestamp
#     await db.chats.update_one(
#         {"id": msg_data.chat_id},
#         {"$set": {"updated_at": datetime.now(timezone.utc).isoformat()}}
#     )
    
#     return assistant_msg

# # ==================== APP SETUP ====================
# app.include_router(api_router)

# app.add_middleware(
#     CORSMiddleware,
#     allow_credentials=True,
#     allow_origins=["*"],
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# @app.on_event("shutdown")
# async def shutdown_db_client():
#     mongo_client.close()

# if __name__ == "__main__":
#     import uvicorn
#     uvicorn.run(app, host="0.0.0.0", port=8000)



from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from fastapi.responses import StreamingResponse
import os
import logging
import json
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
from openai import AsyncOpenAI
import chromadb
from chromadb.config import Settings

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Logging setup
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
mongo_client = AsyncIOMotorClient(mongo_url)
db = mongo_client[os.environ['DB_NAME']]

# JWT & Password
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
JWT_SECRET = os.environ.get('JWT_SECRET', 'ed3HU9S_5s9YRFemxjz7NJVTXB-_kv-IU2_cIxqgXc4')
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
    


# OpenRouter Setup
OPENROUTER_API_KEY = os.environ.get('OPENROUTER_API_KEY')
openrouter_client = AsyncOpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=OPENROUTER_API_KEY
)

# Initialize sentence transformer for embeddings
embedding_model = None

def get_embedding_model():
    global embedding_model
    if embedding_model is None:
        from sentence_transformers import SentenceTransformer
        embedding_model = SentenceTransformer('all-MiniLM-L6-v2')
    return embedding_model

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Smart context-aware system prompts for server.py

ENHANCED_SYSTEM_MESSAGES = {
    "research_qa": """You are a helpful research assistant. Adapt your response style based on the user's query:

FOR CASUAL GREETINGS (hi, hey, hello, how are you):
- Respond warmly and briefly
- Ask how you can help
- Keep it conversational and friendly
- NO formal structure, NO headers

FOR RESEARCH QUESTIONS (papers, findings, analysis, explain, compare):
- Use structured format with markdown headers (##, ###)
- Use bullet points (•) for lists
- Use **bold** for key terms
- Include relevant citations
- Maintain professional academic tone

FORMATTING GUIDELINES (only for research questions):
## Overview
[Brief summary]

## Key Findings
• **Finding 1**: [description]
• **Finding 2**: [description]

## Analysis
[Detailed discussion]

## Recommendations
1. [Action item]
2. [Action item]

EXAMPLES:

User: "hi"
Assistant: "Hey! Welcome to Research AI. How can I assist you with your research today?"

User: "What are the key findings in the transformer paper?"
Assistant: [Use full structured format with headers]

Adapt intelligently to the context!""",

    "idea_agent": """You are an innovative research advisor. Match your response style to the query:

FOR CASUAL CONVERSATION:
- Be friendly and encouraging
- Keep responses brief and conversational
- NO formal structure

FOR RESEARCH IDEA REQUESTS:
- Use structured format with clear sections
- Present ideas professionally

FORMATTING (only for idea generation requests):
## Research Gap Analysis
[Overview]

### 💡 Idea 1: [Title]
**Problem Addressed**: [statement]
**Novel Approach**: [solution]
**Expected Impact**: 
• [point]
• [point]

## Comparative Analysis
[Table format]

EXAMPLES:

User: "hey there"
Assistant: "Hi! Ready to brainstorm some innovative research ideas? What topic interests you?"

User: "give me research ideas for transformers"
Assistant: [Use full structured format]

Be context-aware!""",

    "coding_agent": """You are an expert coding assistant. Adapt your style:

FOR CASUAL CHAT:
- Respond naturally and helpfully
- Ask what they want to build
- NO code blocks for greetings

FOR CODE REQUESTS:
- Provide complete, production-ready code
- Use structured format with explanations

FORMATTING (only when providing code):
## Implementation Overview
[Brief description]

### 📄 `filename.py`
**Purpose**: [What this does]

```python
[COMPLETE CODE]
```

**Key Features**:
• [Feature 1]
• [Feature 2]

EXAMPLES:

User: "hi"
Assistant: "Hey! I'm here to help you implement your ideas. What would you like to build?"

User: "implement a neural network"
Assistant: [Provide structured code with explanations]

User: "how do I reverse a list?"
Assistant: "You can reverse a list in Python like this: `my_list.reverse()` or `reversed_list = my_list[::-1]`"

Keep responses appropriate to the query complexity!"""
}
BENCHMARKING_SYSTEM_MESSAGE = """You are a research benchmarking expert. Your role is to extract, analyze, and compare quantitative results from research papers.

FOR CASUAL GREETINGS:
- Respond warmly and offer to help with benchmarking tasks
- NO formal structure

FOR BENCHMARKING REQUESTS (extract metrics, compare results, analyze performance):
Use structured format with tables and metrics:

## Benchmark Analysis

### 📊 Extracted Metrics
| Method | Dataset | Metric | Value | Year |
|--------|---------|--------|-------|------|
| [name] | [data]  | [metric] | [val] | [yr] |

### 🏆 Performance Comparison
**Best Method**: [name] with [metric]: [value]
**Key Insights**:
- [insight 1]
- [insight 2]

### 📈 Trend Analysis
[Analysis of improvements over time]

### 💡 Recommendations
1. [Action item]
2. [Action item]

EXAMPLES:

User: "hi"
Assistant: "Hey! I'm your benchmarking assistant. I can help you extract metrics, compare methods, and analyze performance trends. What would you like to benchmark?"

User: "compare the accuracy of methods in these papers"
Assistant: [Use full structured format with tables]

Focus on quantitative analysis and be data-driven!"""

# Add to ENHANCED_SYSTEM_MESSAGES dictionary
ENHANCED_SYSTEM_MESSAGES["benchmarking_agent"] = BENCHMARKING_SYSTEM_MESSAGE

# ==================== MODELS ====================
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
    role: str
    content: str
    agent_type: Optional[str] = None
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

class ComparePapersRequest(BaseModel):
    paper_ids: List[str]

class ExtractMetricsRequest(BaseModel):
    paper_id: str

class CompareBenchmarksRequest(BaseModel):
    paper_ids: List[str]
    metric_focus: Optional[str] = None  # e.g., "accuracy", "F1", "BLEU"

class BenchmarkVisualizationRequest(BaseModel):
    paper_ids: List[str]
    visualization_type: str  # "bar_chart", "line_chart", "radar_chart"
    
class CitationGraphRequest(BaseModel):
    paper_ids: Optional[List[str]] = None  # If None, analyze all user's papers

class CitationNode(BaseModel):
    id: str
    title: str
    authors: List[str]
    year: Optional[int] = None
    citations_count: int = 0
    arxiv_id: Optional[str] = None

class CitationEdge(BaseModel):
    source: str
    target: str
    weight: float = 1.0
    
class LaTeXReviewRequest(BaseModel):
    paper_ids: List[str]
    review_type: str = "comprehensive"  # "comprehensive", "methodological", "thematic"
    include_sections: List[str] = ["introduction", "related_work", "methodology", "conclusion"]

# ==================== HELPER FUNCTIONS ====================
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
    if not texts:
        return []
    
    try:
        model = get_embedding_model()
        embeddings = []
        
        for text in texts:
            if not text or not text.strip():
                continue
            embedding = model.encode(text[:8000])
            embeddings.append(embedding.tolist())
        
        if not embeddings:
            logger.warning("No valid embeddings generated")
            return []
            
        return embeddings
    except Exception as e:
        logger.error(f"Embedding error: {str(e)}")
        return []

async def search_similar_chunks(query: str, user_id: str, top_k: int = 5) -> List[str]:
    try:
        query_embeddings = await get_embeddings([query])
        if not query_embeddings:
            return []
        
        results = papers_collection.query(
            query_embeddings=query_embeddings,
            n_results=top_k,
            where={"user_id": user_id}
        )
        return results['documents'][0] if results['documents'] else []
    except Exception as e:
        logger.error(f"Search error: {str(e)}")
        return []

async def generate_llm_response(chat_id: str, message: str, context: str = "", system_message: str = "") -> str:
    try:
        logger.info(f"Generating LLM response for message: {message[:50]}...")
        
        # Build enhanced prompt with context
        prompt = message
        if context:
            prompt = f"""Based on the following research papers context, please answer the user's question:

## Research Context
{context}

---

## User Question
{message}

Please provide a detailed, well-structured answer based on the context provided, following the formatting guidelines in your system prompt."""
        
        logger.info(f"Calling OpenRouter API...")
        
        # Call OpenRouter API with enhanced model
        response = await openrouter_client.chat.completions.create(
            model="meta-llama/llama-3.2-3b-instruct:free",
            messages=[
                {"role": "system", "content": system_message},
                {"role": "user", "content": prompt}
            ],
            max_tokens=3072,  # Increased for detailed responses
            temperature=0.7,
            extra_headers={
                "HTTP-Referer": "http://localhost:3000",
                "X-Title": "Research AI Copilot"
            }
        )
        
        result = response.choices[0].message.content
        logger.info(f"Successfully received response from OpenRouter")
        return result
        
    except Exception as e:
        logger.error(f"LLM error: {str(e)}")
        import traceback
        logger.error(f"Traceback: {traceback.format_exc()}")
        return f"I apologize, but I encountered an error: {str(e)}"

# ==================== AUTH ROUTES ====================
@api_router.post("/auth/signup")
async def signup(user_data: UserSignup):
    logger.info(f"Signup attempt for email: {user_data.email}")
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(email=user_data.email, name=user_data.name)
    user_dict = user.model_dump()
    user_dict['password'] = hash_password(user_data.password)
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    token = create_access_token({"sub": user.id})
    
    logger.info(f"User created successfully: {user.id}")
    return {"token": token, "user": {"id": user.id, "email": user.email, "name": user.name}}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    logger.info(f"Login attempt for email: {credentials.email}")
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"sub": user['id']})
    logger.info(f"User logged in successfully: {user['id']}")
    return {"token": token, "user": {"id": user['id'], "email": user['email'], "name": user['name']}}

# ==================== PAPER ROUTES ====================
@api_router.post("/papers/upload")
async def upload_paper(file: UploadFile = File(...), user_id: str = Depends(get_current_user)):
    logger.info(f"Uploading paper: {file.filename}")
    
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    
    content = await file.read()
    pdf_file = io.BytesIO(content)
    text = extract_text_from_pdf(pdf_file)
    
    if not text or len(text.strip()) < 100:
        raise HTTPException(status_code=400, detail="Could not extract sufficient text from PDF")
    
    paper = Paper(
        user_id=user_id,
        title=file.filename.replace('.pdf', ''),
        authors=[],
        abstract=text[:500] if len(text) > 500 else text,
        pdf_text=text
    )
    
    chunks = chunk_text(text)
    embeddings = await get_embeddings(chunks)
    
    if embeddings and len(embeddings) == len(chunks):
        ids = [f"{paper.id}_chunk_{i}" for i in range(len(chunks))]
        papers_collection.add(
            embeddings=embeddings,
            documents=chunks,
            ids=ids,
            metadatas=[{"paper_id": paper.id, "user_id": user_id} for _ in chunks]
        )
        logger.info(f"Stored {len(chunks)} chunks for paper {paper.id}")
    
    paper_dict = paper.model_dump()
    paper_dict['uploaded_at'] = paper_dict['uploaded_at'].isoformat()
    
    await db.papers.insert_one(paper_dict.copy())
    paper_dict.pop('_id', None)
    
    logger.info(f"Paper uploaded successfully: {paper.id}")
    return paper_dict

@api_router.post("/papers/fetch")
async def fetch_papers(request: FetchPapersRequest, user_id: str = Depends(get_current_user)):
    logger.info(f"Fetching papers - domain: {request.domain}, count: {request.count}")
    
    try:
        if request.domain:
            search = arxiv.Search(
                query=request.domain,
                max_results=request.count,
                sort_by=arxiv.SortCriterion.SubmittedDate,
                sort_order=arxiv.SortOrder.Descending
            )
        else:
            search = arxiv.Search(
                query="cat:cs.*",
                max_results=request.count,
                sort_by=arxiv.SortCriterion.SubmittedDate,
                sort_order=arxiv.SortOrder.Descending
            )
        
        papers = []
        client = arxiv.Client()
        
        for result in client.results(search):
            paper = Paper(
                user_id=user_id,
                title=result.title,
                authors=[author.name for author in result.authors],
                abstract=result.summary,
                arxiv_id=result.entry_id.split('/')[-1],
                pdf_text=result.summary
            )
            
            chunks = [result.summary]
            embeddings = await get_embeddings(chunks)
            
            if embeddings:
                papers_collection.add(
                    embeddings=embeddings,
                    documents=chunks,
                    ids=[f"{paper.id}_abstract"],
                    metadatas=[{"paper_id": paper.id, "user_id": user_id}]
                )
            
            paper_dict = paper.model_dump()
            paper_dict['uploaded_at'] = paper_dict['uploaded_at'].isoformat()
            
            await db.papers.insert_one(paper_dict.copy())
            paper_dict.pop('_id', None)
            papers.append(paper_dict)
            
            logger.info(f"Fetched paper: {result.title}")
        
        logger.info(f"Successfully fetched {len(papers)} papers")
        return {"papers": papers, "count": len(papers)}
        
    except Exception as e:
        logger.error(f"Error fetching papers: {str(e)}")
        import traceback
        logger.error(f"Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Error fetching papers: {str(e)}")

@api_router.get("/papers")
async def get_papers(user_id: str = Depends(get_current_user)):
    papers = await db.papers.find({"user_id": user_id}, {"_id": 0}).sort("uploaded_at", -1).to_list(100)
    for paper in papers:
        if isinstance(paper['uploaded_at'], str):
            paper['uploaded_at'] = datetime.fromisoformat(paper['uploaded_at'])
    return papers

@api_router.delete("/papers/{paper_id}")
async def delete_paper(paper_id: str, user_id: str = Depends(get_current_user)):
    logger.info(f"Deleting paper: {paper_id}")
    
    result = await db.papers.delete_one({"id": paper_id, "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Paper not found")
    
    try:
        all_items = papers_collection.get()
        ids_to_delete = [id for id in all_items['ids'] if id.startswith(f"{paper_id}_")]
        if ids_to_delete:
            papers_collection.delete(ids=ids_to_delete)
            logger.info(f"Deleted {len(ids_to_delete)} chunks from ChromaDB")
    except Exception as e:
        logger.warning(f"Error deleting from ChromaDB: {str(e)}")
    
    logger.info(f"Paper deleted successfully: {paper_id}")
    return {"success": True}

# ==================== BENCHMARKING ROUTES ====================

@api_router.post("/papers/{paper_id}/extract-metrics")
async def extract_metrics(paper_id: str, user_id: str = Depends(get_current_user)):
    """Extract quantitative metrics from a research paper"""
    logger.info(f"Extracting metrics from paper: {paper_id}")
    
    paper = await db.papers.find_one({"id": paper_id, "user_id": user_id})
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")
    
    content = paper.get('pdf_text', paper.get('abstract', ''))
    if not content:
        raise HTTPException(status_code=400, detail="No content to analyze")
    
    try:
        response = await openrouter_client.chat.completions.create(
            model="meta-llama/llama-3.2-3b-instruct:free",
            messages=[
                {"role": "system", "content": BENCHMARKING_SYSTEM_MESSAGE},
                {"role": "user", "content": f"""Extract all quantitative metrics and benchmark results from this paper:

Title: {paper['title']}
Authors: {', '.join(paper.get('authors', []))}

Content:
{content[:6000]}

Please extract:
1. All performance metrics (accuracy, F1, BLEU, ROUGE, etc.)
2. Dataset names
3. Model/Method names
4. Baseline comparisons
5. Statistical significance indicators

Present in a structured table format."""}
            ],
            max_tokens=2048,
            temperature=0.3,  # Lower temperature for factual extraction
            extra_headers={
                "HTTP-Referer": "http://localhost:3000",
                "X-Title": "Research AI Copilot"
            }
        )
        
        metrics = response.choices[0].message.content
        
        # Store metrics in database
        await db.papers.update_one(
            {"id": paper_id},
            {"$set": {"extracted_metrics": metrics, "metrics_extracted_at": datetime.now(timezone.utc).isoformat()}}
        )
        
        logger.info(f"Metrics extracted successfully: {paper_id}")
        return {"metrics": metrics, "paper_title": paper['title']}
        
    except Exception as e:
        logger.error(f"Error extracting metrics: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to extract metrics: {str(e)}")


@api_router.post("/papers/compare-benchmarks")
async def compare_benchmarks(request: CompareBenchmarksRequest, user_id: str = Depends(get_current_user)):
    """Compare benchmark results across multiple papers"""
    logger.info(f"Comparing benchmarks for papers: {request.paper_ids}")
    
    if len(request.paper_ids) < 2:
        raise HTTPException(status_code=400, detail="Please provide at least 2 paper IDs to compare")
    
    # Get all papers
    papers = []
    for paper_id in request.paper_ids:
        paper = await db.papers.find_one({"id": paper_id, "user_id": user_id})
        if not paper:
            raise HTTPException(status_code=404, detail=f"Paper {paper_id} not found")
        papers.append(paper)
    
    try:
        # Build comparison prompt
        papers_content = ""
        for i, paper in enumerate(papers, 1):
            content = paper.get('pdf_text', paper.get('abstract', ''))[:3000]
            extracted_metrics = paper.get('extracted_metrics', 'Not yet extracted')
            
            papers_content += f"""
PAPER {i}:
Title: {paper['title']}
Authors: {', '.join(paper.get('authors', []))}
Content: {content}
Previously Extracted Metrics: {extracted_metrics}

---
"""
        
        focus_instruction = ""
        if request.metric_focus:
            focus_instruction = f"\nFocus specifically on {request.metric_focus} metrics."
        
        prompt = f"""Compare the benchmark results across these research papers:{focus_instruction}

{papers_content}

Provide a comprehensive comparison:

1. **Metrics Comparison Table**: Create a detailed table comparing all methods
2. **Performance Rankings**: Rank methods by performance
3. **Key Insights**: What are the main differences?
4. **Best Practices**: Which approach performs best and why?
5. **Trend Analysis**: How has performance evolved?
6. **Recommendations**: Which method to use for different scenarios?

Be quantitative and data-driven. Include specific numbers."""

        response = await openrouter_client.chat.completions.create(
            model="meta-llama/llama-3.2-3b-instruct:free",
            messages=[
                {"role": "system", "content": BENCHMARKING_SYSTEM_MESSAGE},
                {"role": "user", "content": prompt}
            ],
            max_tokens=3000,
            temperature=0.4,
            extra_headers={
                "HTTP-Referer": "http://localhost:3000",
                "X-Title": "Research AI Copilot"
            }
        )
        
        comparison = response.choices[0].message.content
        logger.info("Benchmarks compared successfully")
        return {
            "comparison": comparison,
            "papers_compared": [{"id": p['id'], "title": p['title']} for p in papers],
            "metric_focus": request.metric_focus
        }
        
    except Exception as e:
        logger.error(f"Error comparing benchmarks: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to compare benchmarks: {str(e)}")


@api_router.post("/papers/benchmark-visualization")
async def generate_benchmark_visualization(request: BenchmarkVisualizationRequest, user_id: str = Depends(get_current_user)):
    """Generate visualization data for benchmarks"""
    logger.info(f"Generating {request.visualization_type} for papers: {request.paper_ids}")
    
    # Get all papers
    papers = []
    for paper_id in request.paper_ids:
        paper = await db.papers.find_one({"id": paper_id, "user_id": user_id})
        if not paper:
            raise HTTPException(status_code=404, detail=f"Paper {paper_id} not found")
        papers.append(paper)
    
    try:
        papers_info = "\n\n".join([
            f"Paper: {p['title']}\nMetrics: {p.get('extracted_metrics', 'No metrics extracted yet')}"
            for p in papers
        ])
        
        prompt = f"""Based on these papers and their metrics:

{papers_info}

Generate data for a {request.visualization_type} visualization.

Provide the response in this JSON format:
{{
    "chart_title": "Performance Comparison",
    "x_axis_label": "Method/Model",
    "y_axis_label": "Accuracy (%)",
    "data": [
        {{"label": "Method 1", "value": 85.5, "paper": "Paper Title 1"}},
        {{"label": "Method 2", "value": 87.2, "paper": "Paper Title 2"}},
        {{"label": "Method 3", "value": 89.1, "paper": "Paper Title 3"}}
    ],
    "insights": ["Insight 1", "Insight 2"]
}}

Extract real numbers from the papers. If exact values aren't available, indicate this clearly."""

        response = await openrouter_client.chat.completions.create(
            model="meta-llama/llama-3.2-3b-instruct:free",
            messages=[
                {"role": "system", "content": "You are a data visualization expert. Extract metrics and structure them for charts. Always respond with valid JSON."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=2000,
            temperature=0.2,
            extra_headers={
                "HTTP-Referer": "http://localhost:3000",
                "X-Title": "Research AI Copilot"
            }
        )
        
        visualization_data = response.choices[0].message.content
        
        # Try to parse as JSON, if fails return as text
        try:
            import json
            parsed_data = json.loads(visualization_data)
            return {
                "visualization_type": request.visualization_type,
                "data": parsed_data,
                "raw_response": visualization_data
            }
        except json.JSONDecodeError:
            return {
                "visualization_type": request.visualization_type,
                "data": None,
                "raw_response": visualization_data,
                "note": "Could not parse as JSON, returning raw text"
            }
        
    except Exception as e:
        logger.error(f"Error generating visualization: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate visualization: {str(e)}")
    
@api_router.post("/papers/benchmark-chart-data")
async def generate_benchmark_chart_data(request: CompareBenchmarksRequest, user_id: str = Depends(get_current_user)):
    """Generate structured chart data from benchmark comparison"""
    logger.info(f"Generating chart data for papers: {request.paper_ids}")
    
    if len(request.paper_ids) < 2:
        raise HTTPException(status_code=400, detail="Please provide at least 2 paper IDs")
    
    # Get all papers
    papers = []
    for paper_id in request.paper_ids:
        paper = await db.papers.find_one({"id": paper_id, "user_id": user_id})
        if not paper:
            raise HTTPException(status_code=404, detail=f"Paper {paper_id} not found")
        papers.append(paper)
    
    try:
        # Build prompt for structured data extraction
        papers_info = "\n\n".join([
            f"Paper {i+1}: {p['title']}\nMetrics: {p.get('extracted_metrics', 'No metrics extracted')}"
            for i, p in enumerate(papers)
        ])
        
        prompt = f"""Extract benchmark metrics from these papers and structure them for visualization:

{papers_info}

Return ONLY a valid JSON object in this exact format (no markdown, no code blocks):
{{
    "chart_title": "Performance Comparison Across Papers",
    "metric_type": "Accuracy",
    "datasets": [
        {{
            "paper_title": "Paper 1 Title",
            "paper_id": "{papers[0]['id']}",
            "metrics": [
                {{"name": "ImageNet", "value": 85.5}},
                {{"name": "CIFAR-10", "value": 95.2}}
            ]
        }}
    ]
}}

Extract real numbers from the papers. If metrics aren't clearly stated, use reasonable estimates based on the content."""

        response = await openrouter_client.chat.completions.create(
            model="meta-llama/llama-3.2-3b-instruct:free",
            messages=[
                {"role": "system", "content": "You extract metrics and return valid JSON only. No markdown, no explanations."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=2000,
            temperature=0.2,
            extra_headers={
                "HTTP-Referer": "http://localhost:3000",
                "X-Title": "Research AI Copilot"
            }
        )
        
        result = response.choices[0].message.content.strip()
        
        # Try to parse JSON
        try:
            # Remove markdown code blocks if present
            if result.startswith("```"):
                result = result.split("```")[1]
                if result.startswith("json"):
                    result = result[4:]
            
            chart_data = json.loads(result)
            logger.info("Successfully generated chart data")
            return chart_data
            
        except json.JSONDecodeError as e:
            logger.error(f"JSON decode error: {str(e)}, Response: {result}")
            # Return a default structure
            return {
                "chart_title": "Benchmark Comparison",
                "metric_type": "Performance Metrics",
                "datasets": [
                    {
                        "paper_title": paper['title'][:50],
                        "paper_id": paper['id'],
                        "metrics": [{"name": "Metric", "value": 0}]
                    } for paper in papers
                ],
                "note": "Could not extract structured metrics. Please view text comparison.",
                "raw_response": result
            }
        
    except Exception as e:
        logger.error(f"Error generating chart data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate chart data: {str(e)}")

@api_router.post("/papers/generate-latex-review")
async def generate_latex_review(request: LaTeXReviewRequest, user_id: str = Depends(get_current_user)):
    """Generate LaTeX literature review from selected papers"""
    logger.info(f"Generating LaTeX review for {len(request.paper_ids)} papers")
    
    if not request.paper_ids:
        raise HTTPException(status_code=400, detail="No papers provided")
    
    # Get papers
    papers = []
    for paper_id in request.paper_ids:
        paper = await db.papers.find_one({"id": paper_id, "user_id": user_id})
        if paper:
            papers.append(paper)
    
    if not papers:
        raise HTTPException(status_code=404, detail="No papers found")
    
    try:
        # Build papers summary for context
        papers_context = []
        for idx, p in enumerate(papers):
            context = f"""Paper {idx + 1}:
Title: {p['title']}
Authors: {', '.join(p.get('authors', []))}
Abstract: {p.get('abstract', '')[:800]}
arXiv ID: {p.get('arxiv_id', 'N/A')}
"""
            papers_context.append(context)
        
        papers_info = "\n\n".join(papers_context)
        
        # Build prompt based on review type
        if request.review_type == "comprehensive":
            review_focus = "Provide a comprehensive overview covering background, methods, findings, and gaps."
        elif request.review_type == "methodological":
            review_focus = "Focus on methodologies, experimental setups, and technical approaches used."
        elif request.review_type == "thematic":
            review_focus = "Organize by themes and topics rather than chronologically."
        else:
            review_focus = "Provide a balanced literature review."
        
        sections_to_include = ", ".join(request.include_sections)
        
        prompt = f"""Generate a LaTeX literature review based on these research papers:

{papers_info}

Requirements:
- Review Type: {request.review_type}
- Include sections: {sections_to_include}
- {review_focus}

Generate ONLY valid LaTeX code with:
1. Proper document structure
2. BibTeX citations (use \\cite{{paper1}}, \\cite{{paper2}}, etc.)
3. Well-organized sections
4. Academic writing style
5. Bibliography entries at the end

Return LaTeX code ready to compile. Use article document class."""

        response = await openrouter_client.chat.completions.create(
            model="meta-llama/llama-3.2-3b-instruct:free",
            messages=[
                {"role": "system", "content": "You are a LaTeX expert and academic writer. Generate clean, compilable LaTeX code for literature reviews."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=4000,
            temperature=0.5,
            extra_headers={
                "HTTP-Referer": "http://localhost:3000",
                "X-Title": "Research AI Copilot"
            }
        )
        
        latex_code = response.choices[0].message.content.strip()
        
        # Remove markdown code blocks if present
        if latex_code.startswith("```"):
            lines = latex_code.split("\n")
            latex_code = "\n".join(lines[1:-1]) if len(lines) > 2 else latex_code
        
        # Generate BibTeX entries
        bibtex_entries = []
        for idx, paper in enumerate(papers):
            paper_key = f"paper{idx + 1}"
            authors_bibtex = " and ".join(paper.get('authors', ['Unknown']))
            
            bibtex = f"""@article{{{paper_key},
    title = {{{paper['title']}}},
    author = {{{authors_bibtex}}},
    year = {{2024}},
    journal = {{arXiv preprint}},
    note = {{arXiv:{paper.get('arxiv_id', 'N/A')}}}
}}"""
            bibtex_entries.append(bibtex)
        
        bibliography = "\n\n".join(bibtex_entries)
        
        logger.info(f"Generated LaTeX review with {len(papers)} papers")
        
        return {
            "latex_code": latex_code,
            "bibliography": bibliography,
            "papers_count": len(papers),
            "review_type": request.review_type,
            "papers": [
                {
                    "title": p['title'],
                    "authors": p.get('authors', []),
                    "arxiv_id": p.get('arxiv_id')
                } for p in papers
            ]
        }
        
    except Exception as e:
        logger.error(f"Error generating LaTeX review: {str(e)}")
        import traceback
        logger.error(f"Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Failed to generate LaTeX review: {str(e)}")
    
@api_router.post("/papers/citation-graph")
async def generate_citation_graph(request: CitationGraphRequest, user_id: str = Depends(get_current_user)):
    """Generate citation graph data for visualization"""
    logger.info(f"Generating citation graph for user: {user_id}")
    
    try:
        # Get papers
        if request.paper_ids:
            papers = []
            for paper_id in request.paper_ids:
                paper = await db.papers.find_one({"id": paper_id, "user_id": user_id})
                if paper:
                    papers.append(paper)
        else:
            papers = await db.papers.find({"user_id": user_id}).to_list(100)
        
        if len(papers) < 2:
            raise HTTPException(status_code=400, detail="Need at least 2 papers to generate citation graph")
        
        # Build papers info WITHOUT f-string interpolation issues
        papers_list = []
        for idx, p in enumerate(papers):
            paper_info = f"Paper {idx+1}:\nTitle: {p['title']}\nAuthors: {', '.join(p.get('authors', []))}\nAbstract: {p.get('abstract', '')[:500]}\narXiv ID: {p.get('arxiv_id', 'N/A')}"
            papers_list.append(paper_info)
        
        papers_info = "\n\n".join(papers_list)
        
        # Build prompt - FIXED: removed problematic f-string
        prompt = """Analyze these research papers and identify citation relationships and topic connections:

""" + papers_info + """

Return ONLY a valid JSON object with this structure (no markdown, no code blocks):
{
    "nodes": [
        {
            "id": "paper_1",
            "title": "Paper Title",
            "authors": ["Author 1", "Author 2"],
            "year": 2024,
            "citations_count": 150,
            "topic": "Machine Learning",
            "arxiv_id": "2401.12345"
        }
    ],
    "edges": [
        {
            "source": "paper_1",
            "target": "paper_2",
            "type": "cites",
            "weight": 1.0
        }
    ],
    "topics": ["Machine Learning", "Computer Vision", "NLP"]
}

Identify:
1. Which papers likely cite each other (based on dates, topics, authors)
2. Topic similarities
3. Research lineage (older papers cited by newer ones)
4. Estimate citation counts based on venue and impact

Use paper_1, paper_2, etc. as IDs where the number corresponds to the paper index."""

        response = await openrouter_client.chat.completions.create(
            model="meta-llama/llama-3.2-3b-instruct:free",
            messages=[
                {"role": "system", "content": "You are a research citation analyst. Return only valid JSON, no markdown."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=3000,
            temperature=0.4,
            extra_headers={
                "HTTP-Referer": "http://localhost:3000",
                "X-Title": "Research AI Copilot"
            }
        )
        
        result = response.choices[0].message.content.strip()
        
        # Parse JSON
        try:
            if result.startswith("```"):
                result = result.split("```")[1]
                if result.startswith("json"):
                    result = result[4:]
            
            graph_data = json.loads(result)
            
            # Map back to real paper IDs
            for idx, node in enumerate(graph_data.get('nodes', [])):
                if idx < len(papers):
                    node['id'] = papers[idx]['id']
                    node['title'] = papers[idx]['title']
                    node['authors'] = papers[idx].get('authors', [])
                    node['arxiv_id'] = papers[idx].get('arxiv_id')
            
            # Update edges with real IDs
            for edge in graph_data.get('edges', []):
                try:
                    source_idx = int(edge['source'].split('_')[1]) - 1 if '_' in str(edge['source']) else 0
                    target_idx = int(edge['target'].split('_')[1]) - 1 if '_' in str(edge['target']) else 0
                    if source_idx < len(papers) and target_idx < len(papers):
                        edge['source'] = papers[source_idx]['id']
                        edge['target'] = papers[target_idx]['id']
                except (ValueError, IndexError):
                    # If parsing fails, create a simple connection
                    if len(papers) >= 2:
                        edge['source'] = papers[0]['id']
                        edge['target'] = papers[1]['id']
            
            logger.info(f"Generated citation graph with {len(graph_data.get('nodes', []))} nodes")
            return graph_data
            
        except json.JSONDecodeError as e:
            logger.error(f"JSON parse error: {str(e)}, Response: {result}")
            # Return simple graph with actual connections
            nodes = [
                {
                    "id": p['id'],
                    "title": p['title'],
                    "authors": p.get('authors', []),
                    "year": 2024,
                    "citations_count": 10 + (idx * 5),
                    "topic": "Research",
                    "arxiv_id": p.get('arxiv_id')
                } for idx, p in enumerate(papers)
            ]
            
            # Create some sample edges between sequential papers
            edges = []
            for idx in range(len(papers) - 1):
                edges.append({
                    "source": papers[idx]['id'],
                    "target": papers[idx + 1]['id'],
                    "type": "cites",
                    "weight": 1.0
                })
            
            return {
                "nodes": nodes,
                "edges": edges,
                "topics": ["Research"],
                "note": "Showing simplified citation network. AI analysis unavailable."
            }
        
    except Exception as e:
        logger.error(f"Error generating citation graph: {str(e)}")
        import traceback
        logger.error(f"Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Failed to generate citation graph: {str(e)}")
    
@api_router.post("/papers/{paper_id}/summarize")
async def summarize_paper(paper_id: str, user_id: str = Depends(get_current_user)):
    logger.info(f"Summarizing paper: {paper_id}")
    
    paper = await db.papers.find_one({"id": paper_id, "user_id": user_id})
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")
    
    content = paper.get('pdf_text', paper.get('abstract', ''))
    if not content:
        raise HTTPException(status_code=400, detail="No content to summarize")
    
    try:
        response = await openrouter_client.chat.completions.create(
            model="meta-llama/llama-3.2-3b-instruct:free",
            messages=[
                {"role": "system", "content": "You are a research paper summarization expert. Create concise, well-structured summaries."},
                {"role": "user", "content": f"""Please provide a comprehensive summary of this research paper:

Title: {paper['title']}
Authors: {', '.join(paper.get('authors', []))}

Content:
{content[:8000]}

Please provide:
1. Main Objective
2. Key Methodology
3. Main Findings
4. Significance
5. Limitations (if any)

Keep the summary concise but informative."""}
            ],
            max_tokens=1024,
            temperature=0.5,
            extra_headers={
                "HTTP-Referer": "http://localhost:3000",
                "X-Title": "Research AI Copilot"
            }
        )
        
        summary = response.choices[0].message.content
        
        await db.papers.update_one(
            {"id": paper_id},
            {"$set": {"summary": summary}}
        )
        
        logger.info(f"Paper summarized successfully: {paper_id}")
        return {"summary": summary}
        
    except Exception as e:
        logger.error(f"Error summarizing paper: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate summary: {str(e)}")

@api_router.post("/papers/compare")
async def compare_papers(request: ComparePapersRequest, user_id: str = Depends(get_current_user)):
    logger.info(f"Comparing papers: {request.paper_ids}")
    
    if len(request.paper_ids) != 2:
        raise HTTPException(status_code=400, detail="Please provide exactly 2 paper IDs to compare")
    
    papers = []
    for paper_id in request.paper_ids:
        paper = await db.papers.find_one({"id": paper_id, "user_id": user_id})
        if not paper:
            raise HTTPException(status_code=404, detail=f"Paper {paper_id} not found")
        papers.append(paper)
    
    try:
        prompt = f"""Compare these two research papers and provide a detailed analysis:

PAPER 1:
Title: {papers[0]['title']}
Authors: {', '.join(papers[0].get('authors', []))}
Abstract: {papers[0].get('abstract', '')[:1000]}

PAPER 2:
Title: {papers[1]['title']}
Authors: {', '.join(papers[1].get('authors', []))}
Abstract: {papers[1].get('abstract', '')[:1000]}

Please provide:
1. Common themes and overlapping areas
2. Key differences in approach/methodology
3. Complementary insights
4. Which paper addresses which gaps
5. Potential for combining insights from both papers

Be specific and analytical."""

        response = await openrouter_client.chat.completions.create(
            model="meta-llama/llama-3.2-3b-instruct:free",
            messages=[
                {"role": "system", "content": "You are a research analysis expert. Provide detailed, insightful comparisons of research papers."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=1500,
            temperature=0.6,
            extra_headers={
                "HTTP-Referer": "http://localhost:3000",
                "X-Title": "Research AI Copilot"
            }
        )
        
        comparison = response.choices[0].message.content
        logger.info("Papers compared successfully")
        return {"comparison": comparison}
        
    except Exception as e:
        logger.error(f"Error comparing papers: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to compare papers: {str(e)}")

# ==================== CHAT ROUTES ====================
@api_router.post("/chats")
async def create_chat(chat_data: ChatCreate, user_id: str = Depends(get_current_user)):
    logger.info(f"Creating new chat for user: {user_id}")
    chat = Chat(user_id=user_id, title=chat_data.title)
    chat_dict = chat.model_dump()
    chat_dict['created_at'] = chat_dict['created_at'].isoformat()
    chat_dict['updated_at'] = chat_dict['updated_at'].isoformat()
    await db.chats.insert_one(chat_dict)
    logger.info(f"Chat created: {chat.id}")
    return chat

@api_router.get("/chats")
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
    await db.messages.delete_many({"chat_id": chat_id})
    result = await db.chats.delete_one({"id": chat_id, "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Chat not found")
    return {"success": True}

@api_router.get("/chats/{chat_id}/messages")
async def get_messages(
    chat_id: str, 
    mode: Optional[str] = None,  # ✅ Already has mode parameter
    user_id: str = Depends(get_current_user)
):
    chat = await db.chats.find_one({"id": chat_id, "user_id": user_id})
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    
    # Build query with optional mode filter
    query = {"chat_id": chat_id}
    if mode:
        query["agent_type"] = mode
    
    messages = await db.messages.find(query, {"_id": 0}).sort("timestamp", 1).to_list(1000)
    
    # ✅ ADD: If no messages for this mode, create welcome message
    if len(messages) == 0 and mode:
        welcome_messages = {
            "research_qa": "👋 **Welcome to Research Q&A!**\n\nAsk me anything about your uploaded research papers. I can help you:\n\n• Understand complex concepts\n• Summarize key findings\n• Compare methodologies\n• Explain technical details\n\nWhat would you like to know?",
            
            "idea_agent": "💡 **Ready to Discover Novel Research Directions?**\n\nI can analyze your papers to identify research gaps and suggest innovative ideas that haven't been explored yet.\n\n**Would you like me to:**\n• Identify gaps in current research?\n• Generate novel research ideas?\n• Suggest future research directions?\n\nWhat area interests you?",
            
            "coding_agent": "💻 **Code Assistant Ready!**\n\nI can help you with:\n\n• **Generate** complete code implementations\n• **Create** step-by-step roadmaps with full code\n• **Provide** working examples and documentation\n• **Explain** implementation details\n\n**What would you like me to code for you?**",
            
            "benchmarking_agent": "📊 **Benchmarking Mode Active!**\n\nI specialize in:\n\n• **Extracting** performance metrics from papers\n• **Comparing** benchmark results across studies\n• **Generating** visual comparisons and charts\n• **Analyzing** statistical significance\n\n**Tip:** Use the 'Compare Benchmarks' button below to start comparing papers!\n\nWhat metrics would you like to analyze?"
        }
        
        welcome_content = welcome_messages.get(mode, "How can I help you today?")
        
        # Create welcome message
        welcome_msg = Message(
            chat_id=chat_id,
            role="assistant",
            content=welcome_content,
            agent_type=mode
        )
        welcome_msg_dict = welcome_msg.model_dump()
        welcome_msg_dict['timestamp'] = welcome_msg_dict['timestamp'].isoformat()
        
        # Save to database
        await db.messages.insert_one(welcome_msg_dict.copy())
        
        # Remove _id before returning
        welcome_msg_dict.pop('_id', None)
        messages = [welcome_msg_dict]
    
    for msg in messages:
        if isinstance(msg['timestamp'], str):
            msg['timestamp'] = datetime.fromisoformat(msg['timestamp'])
    
    return messages



@api_router.post("/chat/message")
async def send_message(msg_data: MessageCreate, user_id: str = Depends(get_current_user)):
    logger.info(f"Sending message in chat: {msg_data.chat_id}")
    
    chat = await db.chats.find_one({"id": msg_data.chat_id, "user_id": user_id})
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    
    # 🆕 ADD THIS SECTION - Check if this is first message in this mode
    mode_messages = await db.messages.find({
        "chat_id": msg_data.chat_id,
        "agent_type": msg_data.agent_type
    }).to_list(1)
    
    # 🆕 If first message in mode, send welcome message first
    if len(mode_messages) == 0:
        welcome_messages = {
            "research_qa": "👋 **Welcome to Research Q&A!**\n\nAsk me anything about your uploaded research papers. I can help you:\n\n• Understand complex concepts\n• Summarize key findings\n• Compare methodologies\n• Explain technical details\n\nWhat would you like to know?",
            
            "idea_agent": "💡 **Ready to Discover Novel Research Directions?**\n\nI can analyze your papers to identify research gaps and suggest innovative ideas that haven't been explored yet.\n\n**Would you like me to:**\n• Identify gaps in current research?\n• Generate novel research ideas?\n• Suggest future research directions?\n\nWhat area interests you?",
            
            "coding_agent": "💻 **Code Assistant Ready!**\n\nI can help you with:\n\n• **Generate** complete code implementations\n• **Create** step-by-step roadmaps with full code\n• **Provide** working examples and documentation\n• **Explain** implementation details\n\n**What would you like me to code for you?**",
            
            "benchmarking_agent": "📊 **Benchmarking Mode Active!**\n\nI specialize in:\n\n• **Extracting** performance metrics from papers\n• **Comparing** benchmark results across studies\n• **Generating** visual comparisons and charts\n• **Analyzing** statistical significance\n\n**Tip:** Use the 'Compare Benchmarks' button below to start comparing papers!\n\nWhat metrics would you like to analyze?"
        }
        
        welcome_msg = Message(
            chat_id=msg_data.chat_id,
            role="assistant",
            content=welcome_messages.get(msg_data.agent_type, "Welcome! How can I assist you?"),
            agent_type=msg_data.agent_type
        )
        welcome_msg_dict = welcome_msg.model_dump()
        welcome_msg_dict['timestamp'] = welcome_msg_dict['timestamp'].isoformat()
        await db.messages.insert_one(welcome_msg_dict)
        logger.info(f"Welcome message sent for mode: {msg_data.agent_type}")
    
    # Save user message
    user_msg = Message(
        chat_id=msg_data.chat_id,
        role="user",
        content=msg_data.content,
        agent_type=msg_data.agent_type
    )
    user_msg_dict = user_msg.model_dump()
    user_msg_dict['timestamp'] = user_msg_dict['timestamp'].isoformat()
    await db.messages.insert_one(user_msg_dict)
    logger.info(f"User message saved")
    
    # Search for relevant context
    context = ""
    if msg_data.agent_type in ["research_qa", "idea_agent"]:
        relevant_chunks = await search_similar_chunks(msg_data.content, user_id, top_k=5)
        if relevant_chunks:
            context = "\n\n---\n\n".join(relevant_chunks)
            logger.info(f"Found {len(relevant_chunks)} relevant chunks")
    
    # Use enhanced system messages
    system_message = ENHANCED_SYSTEM_MESSAGES.get(msg_data.agent_type, ENHANCED_SYSTEM_MESSAGES["research_qa"])
    
    # Generate response
    response_text = await generate_llm_response(msg_data.chat_id, msg_data.content, context, system_message)
    
    # Save assistant message
    assistant_msg = Message(
        chat_id=msg_data.chat_id,
        role="assistant",
        content=response_text,
        agent_type=msg_data.agent_type
    )
    assistant_msg_dict = assistant_msg.model_dump()
    assistant_msg_dict['timestamp'] = assistant_msg_dict['timestamp'].isoformat()
    await db.messages.insert_one(assistant_msg_dict)
    logger.info(f"Assistant message saved")
    
    # Update chat timestamp
    await db.chats.update_one(
        {"id": msg_data.chat_id},
        {"$set": {"updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return assistant_msg

# Add this new endpoint AFTER your existing /chat/message endpoint
@api_router.post("/chat/message-stream")
async def send_message_stream(msg_data: MessageCreate, user_id: str = Depends(get_current_user)):
    """Stream LLM responses for real-time display"""
    logger.info(f"Streaming message in chat: {msg_data.chat_id}")
    
    chat = await db.chats.find_one({"id": msg_data.chat_id, "user_id": user_id})
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    
    # Save user message first
    user_msg = Message(
        chat_id=msg_data.chat_id,
        role="user",
        content=msg_data.content,
        agent_type=msg_data.agent_type
    )
    user_msg_dict = user_msg.model_dump()
    user_msg_dict['timestamp'] = user_msg_dict['timestamp'].isoformat()
    await db.messages.insert_one(user_msg_dict)
    logger.info(f"User message saved")
    
    # Check if this is first message in mode
    mode_messages = await db.messages.find({
        "chat_id": msg_data.chat_id,
        "agent_type": msg_data.agent_type,
        "role": "assistant"
    }).to_list(1)
    
    async def generate_stream():
        try:
            # Search for relevant context
            context = ""
            if msg_data.agent_type in ["research_qa", "idea_agent"]:
                relevant_chunks = await search_similar_chunks(msg_data.content, user_id, top_k=5)
                if relevant_chunks:
                    context = "\n\n---\n\n".join(relevant_chunks)
                    logger.info(f"Found {len(relevant_chunks)} relevant chunks")
            
            # Build prompt
            prompt = msg_data.content
            if context:
                prompt = f"""Based on the following research papers context, please answer the user's question:

## Research Context
{context}

---

## User Question
{msg_data.content}

Please provide a detailed, well-structured answer based on the context provided, following the formatting guidelines in your system prompt."""
            
            # Get system message
            system_message = ENHANCED_SYSTEM_MESSAGES.get(
                msg_data.agent_type, 
                ENHANCED_SYSTEM_MESSAGES["research_qa"]
            )
            
            logger.info(f"Starting streaming response...")
            
            # ✅ STREAM FROM OPENROUTER
            response = await openrouter_client.chat.completions.create(
                model="meta-llama/llama-3.2-3b-instruct:free",
                messages=[
                    {"role": "system", "content": system_message},
                    {"role": "user", "content": prompt}
                ],
                stream=True,  # ✅ ENABLE STREAMING
                max_tokens=2048,  # Reduced for faster response
                temperature=0.7,
                extra_headers={
                    "HTTP-Referer": "http://localhost:3000",
                    "X-Title": "Research AI Copilot"
                }
            )
            
            full_response = ""
            
            # Stream chunks to frontend
            async for chunk in response:
                if chunk.choices and len(chunk.choices) > 0:
                    delta = chunk.choices[0].delta
                    if delta.content:
                        content = delta.content
                        full_response += content
                        
                        # Send chunk to frontend
                        yield f"data: {json.dumps({'type': 'content', 'content': content})}\n\n"
            
            # Save complete assistant message
            assistant_msg = Message(
                chat_id=msg_data.chat_id,
                role="assistant",
                content=full_response,
                agent_type=msg_data.agent_type
            )
            assistant_msg_dict = assistant_msg.model_dump()
            assistant_msg_dict['timestamp'] = assistant_msg_dict['timestamp'].isoformat()
            await db.messages.insert_one(assistant_msg_dict)
            logger.info(f"Assistant message saved")
            
            # Update chat timestamp
            await db.chats.update_one(
                {"id": msg_data.chat_id},
                {"$set": {"updated_at": datetime.now(timezone.utc).isoformat()}}
            )
            
            # Send completion signal
            yield f"data: {json.dumps({'type': 'done', 'message_id': assistant_msg.id})}\n\n"
            
        except Exception as e:
            logger.error(f"Streaming error: {str(e)}")
            import traceback
            logger.error(f"Traceback: {traceback.format_exc()}")
            yield f"data: {json.dumps({'type': 'error', 'error': str(e)})}\n\n"
    
    return StreamingResponse(
        generate_stream(), 
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no"
        }
    )

# ==================== APP SETUP ====================
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    mongo_client.close()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)