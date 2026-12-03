"""
Document Intelligence & Secret Redaction RAG subsystem.

Provides a chat-isolated Retrieval-Augmented Generation pipeline:
- Document ingestion (pdf/docx/doc/txt) with format validation and text extraction
- Configurable chunking with overlap and page-number preservation
- Gemini embeddings and Pinecone vector storage (one index, one namespace per chat)
- Grounded answer generation via Groq, with source citations
- Secret/sensitive-information detection and redaction

All heavy third-party integrations (Gemini, Pinecone, Groq) are imported lazily
so the rest of the application can run without those credentials configured.
"""

from app.rag.config import RAGConfig, rag_configured

__all__ = ["RAGConfig", "rag_configured"]
