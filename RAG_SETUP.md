# Document Intelligence & Secret Redaction — RAG Setup

This document covers the credentials, dependencies, and external tools required
by the chat-isolated RAG subsystem (Gemini embeddings + Pinecone + Groq).

## 1. Python dependencies

```bash
pip install -r requirements.txt
```

Key additions: `google-genai` (Gemini embeddings), `pinecone` (vector store),
`python-docx`, `pymupdf` (PDF), `python-multipart` (file uploads),
`charset-normalizer` (text encoding detection).

## 2. Environment configuration

Copy `.env.example` to `.env` and fill in:

| Variable | Purpose |
|----------|---------|
| `GEMINI_API_KEY` | Google AI Studio key for embeddings |
| `GEMINI_EMBEDDING_MODEL` | Default `gemini-embedding-001` |
| `GEMINI_EMBEDDING_DIM` | Optional; leave blank for the model default (3072) |
| `PINECONE_API_KEY` | Pinecone key |
| `PINECONE_INDEX_NAME` | Default `rag-index` (one shared index) |
| `PINECONE_CLOUD` / `PINECONE_REGION` | Serverless spec, default `aws` / `us-east-1` |
| `GROQ_API_KEY` / `GROQ_MODEL` | Grounded answer generation |
| `RAG_TOP_K`, `RAG_CHUNK_SIZE`, `RAG_CHUNK_OVERLAP` | Retrieval/chunking config |
| `DOCUMENT_MAX_FILE_SIZE_MB` | Per-file upload limit (default 25) |

API keys are read only on the backend and are never exposed to the frontend.
The Pinecone index is created automatically on first upload with the embedding
dimension and a cosine metric; if the index already exists its dimension is
validated against the Gemini embedding dimension before use.

## 3. Legacy `.doc` support (required external tool)

`.doc` is the legacy Word binary format and **cannot** be read by `python-docx`.
Extraction requires one of:

- **LibreOffice** (recommended). Install from
  <https://www.libreoffice.org/download/>. The backend invokes
  `soffice --headless --convert-to docx` in a temporary directory. `soffice`
  is auto-detected on `PATH` and at the standard install locations.
- **antiword** (alternative, Linux/macOS): install via your package manager
  (e.g. `apt-get install antiword` or `brew install antiword`).

If neither is available, `.doc` uploads fail with a clear error and are **not**
silently reported as successful. `.docx`, `.pdf`, and `.txt` do not need any
external tool.

## 4. How isolation works

- One Pinecone index (`PINECONE_INDEX_NAME`).
- One **namespace per chat** (`namespace == chat_id`).
- Every vector carries `chat_id`, `document_id`, `filename`, `file_type`,
  `chunk_id`, `page_number`, and the chunk `text`.
- All queries are scoped to the current chat's namespace; document operations
  verify `chat_id` ownership before touching the vector store.

## 5. Running

```bash
python -m app.main serve   # or: python -m uvicorn app.server:server_app
```

Upload documents from the chat dock or the **Documents** tab; chat questions are
 answered from the uploaded documents once they reach the **Ready** status.
