"""
Centralized configuration for the RAG / Document Intelligence subsystem.

Reads all settings from environment variables (never hardcoded), validates them
before use, and surfaces clear error messages when required credentials are
missing. API keys are never logged or returned to the frontend.
"""

import os
from dataclasses import dataclass
from typing import List, Optional

try:  # Load .env once so direct module use behaves like the rest of the app.
    from dotenv import load_dotenv

    load_dotenv()
except Exception:  # pragma: no cover - dotenv is optional at runtime
    pass

# Defaults (also documented in .env.example)
DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b"
DEFAULT_GEMINI_EMBEDDING_MODEL = "gemini-embedding-001"
DEFAULT_PINECONE_INDEX = "rag-index"
DEFAULT_PINECONE_CLOUD = "aws"
DEFAULT_PINECONE_REGION = "us-east-1"
DEFAULT_TOP_K = 5
DEFAULT_CHUNK_SIZE = 1000
DEFAULT_CHUNK_OVERLAP = 200
DEFAULT_MAX_FILE_SIZE_MB = 25

# Minimum sensible chunk parameters.
MIN_CHUNK_SIZE = 100


def _env_int(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None or str(raw).strip() == "":
        return default
    try:
        return int(str(raw).strip())
    except (TypeError, ValueError):
        return default


@dataclass
class RAGConfig:
    """Immutable snapshot of the RAG configuration derived from the environment."""

    groq_api_key: str = ""
    groq_model: str = DEFAULT_GROQ_MODEL
    gemini_api_key: str = ""
    gemini_embedding_model: str = DEFAULT_GEMINI_EMBEDDING_MODEL
    gemini_embedding_dim: Optional[int] = None
    pinecone_api_key: str = ""
    pinecone_index_name: str = DEFAULT_PINECONE_INDEX
    pinecone_cloud: str = DEFAULT_PINECONE_CLOUD
    pinecone_region: str = DEFAULT_PINECONE_REGION
    top_k: int = DEFAULT_TOP_K
    chunk_size: int = DEFAULT_CHUNK_SIZE
    chunk_overlap: int = DEFAULT_CHUNK_OVERLAP
    max_file_size_mb: int = DEFAULT_MAX_FILE_SIZE_MB

    @classmethod
    def from_env(cls) -> "RAGConfig":
        """Build a configuration object from current environment variables."""
        dim_raw = os.getenv("GEMINI_EMBEDDING_DIM", "").strip()
        dim: Optional[int] = None
        if dim_raw:
            try:
                dim = int(dim_raw)
                if dim <= 0:
                    dim = None
            except ValueError:
                dim = None

        chunk_size = _env_int("RAG_CHUNK_SIZE", DEFAULT_CHUNK_SIZE)
        chunk_overlap = _env_int("RAG_CHUNK_OVERLAP", DEFAULT_CHUNK_OVERLAP)
        # Guard against invalid chunking configurations.
        if chunk_size < MIN_CHUNK_SIZE:
            chunk_size = MIN_CHUNK_SIZE
        if chunk_overlap < 0:
            chunk_overlap = 0
        if chunk_overlap >= chunk_size:
            chunk_overlap = max(0, chunk_size // 5)

        top_k = _env_int("RAG_TOP_K", DEFAULT_TOP_K)
        if top_k < 1:
            top_k = DEFAULT_TOP_K

        max_mb = _env_int("DOCUMENT_MAX_FILE_SIZE_MB", DEFAULT_MAX_FILE_SIZE_MB)
        if max_mb < 1:
            max_mb = DEFAULT_MAX_FILE_SIZE_MB

        return cls(
            groq_api_key=os.getenv("GROQ_API_KEY", "").strip(),
            groq_model=os.getenv("GROQ_MODEL", DEFAULT_GROQ_MODEL).strip()
            or DEFAULT_GROQ_MODEL,
            gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
            gemini_embedding_model=os.getenv(
                "GEMINI_EMBEDDING_MODEL", DEFAULT_GEMINI_EMBEDDING_MODEL
            ).strip()
            or DEFAULT_GEMINI_EMBEDDING_MODEL,
            gemini_embedding_dim=dim,
            pinecone_api_key=os.getenv("PINECONE_API_KEY", "").strip(),
            pinecone_index_name=os.getenv("PINECONE_INDEX_NAME", DEFAULT_PINECONE_INDEX).strip()
            or DEFAULT_PINECONE_INDEX,
            pinecone_cloud=os.getenv("PINECONE_CLOUD", DEFAULT_PINECONE_CLOUD).strip()
            or DEFAULT_PINECONE_CLOUD,
            pinecone_region=os.getenv("PINECONE_REGION", DEFAULT_PINECONE_REGION).strip()
            or DEFAULT_PINECONE_REGION,
            top_k=top_k,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            max_file_size_mb=max_mb,
        )

    # ------------------------------------------------------------------
    # Validation helpers
    # ------------------------------------------------------------------
    def missing_embedding(self) -> List[str]:
        return [] if self.gemini_api_key else ["GEMINI_API_KEY"]

    def missing_vector(self) -> List[str]:
        return [] if self.pinecone_api_key else ["PINECONE_API_KEY"]

    def missing_llm(self) -> List[str]:
        # Groq is the primary RAG generator; absence is not fatal (Ollama fallback).
        return [] if self.groq_api_key else ["GROQ_API_KEY"]

    def require_embedding(self) -> None:
        missing = self.missing_embedding()
        if missing:
            raise ValueError(
                "RAG embeddings are not configured. Missing: " + ", ".join(missing) +
                ". Set GEMINI_API_KEY in your environment/.env file."
            )

    def require_vector(self) -> None:
        missing = self.missing_vector()
        if missing:
            raise ValueError(
                "RAG vector storage is not configured. Missing: " + ", ".join(missing) +
                ". Set PINECONE_API_KEY in your environment/.env file."
            )

    def require_ingestion(self) -> None:
        self.require_embedding()
        self.require_vector()


def rag_configured() -> bool:
    """True when both Gemini and Pinecone credentials are present."""
    cfg = RAGConfig.from_env()
    return bool(cfg.gemini_api_key and cfg.pinecone_api_key)
