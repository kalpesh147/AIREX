# AIREX — Autonomous Intelligent Research & Execution System

> A production-grade multi-agent AI research copilot that autonomously fetches, indexes, and reasons over research papers using LLM pipelines, vector search, and specialized AI agents.

---

## What is AIREX?

AIREX is an end-to-end AI-powered research assistant backend built with FastAPI. It enables researchers and students to upload or fetch research papers (including from arXiv), and interact with them through four specialized AI agents — each designed for a distinct research workflow.

Rather than a simple chatbot, AIREX routes user queries to the most appropriate agent, retrieves semantically relevant paper chunks via vector search, and streams responses in real time.

---

## Core Architecture

```
User Request
     │
     ▼
FastAPI Backend (JWT Auth)
     │
     ├──▶ MongoDB          — Users, Chats, Messages, Papers
     ├──▶ ChromaDB         — Vector embeddings for semantic search
     ├──▶ arXiv API        — Autonomous paper fetching
     ├──▶ OpenRouter LLM   — Streaming inference (Llama 3.2)
     └──▶ SentenceTransformers — all-MiniLM-L6-v2 embeddings
```

---

## Four Specialized AI Agents

| Agent | Role |
|---|---|
| **Research Q&A** | Answers questions grounded in uploaded papers using RAG |
| **Idea Agent** | Identifies research gaps and generates novel research directions |
| **Coding Agent** | Generates full code implementations from paper methodologies |
| **Benchmarking Agent** | Extracts and compares performance metrics across papers |

Each agent has its own enhanced system prompt, context retrieval strategy, and welcome message — activated dynamically based on the user's selected mode.

---

## Key Features

- **JWT Authentication** — Secure signup/login with bcrypt password hashing and 7-day token expiry
- **PDF Upload & Parsing** — Extracts and chunks text from uploaded research PDFs using PyPDF2
- **arXiv Integration** — Fetches papers by domain/keyword directly from arXiv
- **Vector Search (RAG)** — ChromaDB stores sentence-transformer embeddings; top-k semantic retrieval on every query
- **Streaming Responses** — Server-Sent Events (SSE) for real-time token-by-token LLM output
- **Multi-chat Support** — Users can maintain separate chat sessions per research topic
- **Paper Comparison** — Compare benchmarks and methodologies across multiple papers

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend Framework | FastAPI + Uvicorn |
| Database | MongoDB (Motor async driver) |
| Vector Store | ChromaDB |
| LLM Provider | OpenRouter (Llama 3.2 3B Instruct) |
| Embeddings | SentenceTransformers (all-MiniLM-L6-v2) |
| Auth | JWT + Bcrypt (Passlib) |
| PDF Parsing | PyPDF2 |
| Paper Fetching | arXiv Python SDK |
| Streaming | Server-Sent Events (SSE) |

---

## Getting Started

### 1. Clone the repo
```bash
git clone https://github.com/kalpesh147/AIREX.git
cd AIREX
```

### 2. Install dependencies
```bash
pip install -r requirements.txt
```

### 3. Set up environment variables
Create a `.env` file in the root directory:
```env
MONGO_URL=your_mongodb_connection_string
DB_NAME=airex_db
OPENROUTER_API_KEY=your_openrouter_api_key
JWT_SECRET=your_jwt_secret
JWT_ALGORITHM=HS256
```

### 4. Run the server
```bash
python server.py
```
Server runs at `http://localhost:8000`

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/login` | Login and get JWT token |
| GET | `/api/chats` | List all user chats |
| POST | `/api/chats` | Create new chat session |
| POST | `/api/papers/upload` | Upload a PDF paper |
| POST | `/api/papers/fetch` | Fetch papers from arXiv |
| POST | `/api/chat/message` | Send message to an agent |
| POST | `/api/chat/message-stream` | Stream response from agent (SSE) |
| POST | `/api/papers/compare` | Compare benchmarks across papers |

---

## How RAG Works in AIREX

1. Paper is uploaded or fetched from arXiv
2. Text is extracted and split into chunks (~1000 tokens each)
3. Each chunk is embedded using `all-MiniLM-L6-v2` and stored in ChromaDB
4. On every user message, top-5 semantically similar chunks are retrieved
5. Retrieved context is injected into the LLM prompt alongside the user query
6. Agent-specific system prompt shapes the response style and focus

---

## Project Status

> Currently in active development. Frontend integration in progress.

---

## Author

**Kalpesh Devre**
B.Tech CSE (AI) — Vishwakarma Institute of Technology, Pune
[LinkedIn](https://linkedin.com/in/kalpesh147) · [GitHub](https://github.com/kalpesh147)

---

## Related Work

This system is part of a broader research initiative on multi-agent AI architectures. A patent application has been filed for the dynamic semantic contexting and adaptive validation methodology used in the agent pipeline.
