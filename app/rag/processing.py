"""
Document ingestion pipeline.

Pipeline:
    upload -> validation -> text extraction -> cleaning -> chunking ->
    Gemini embedding -> Pinecone upsert -> indexing verification -> Ready

Status transitions are recorded in SQLite so the UI can reflect progress, and
failures are captured with a clear error while allowing retries. Processing runs
on a daemon thread to keep uploads responsive, with a guard against duplicate
concurrent processing of the same document.
"""

import logging
import threading
from pathlib import Path
from typing import Any, Dict, List, Optional, Set

from app.rag import records
from app.rag.chunking import Chunk, chunk_pages
from app.rag.config import RAGConfig
from app.rag.embeddings import EmbeddingError, GeminiEmbedder
from app.rag.extraction import ExtractionError, extract_document
from app.rag.redaction import redact_to_string
from app.rag.vector_store import PineconeVectorStore, VectorStoreError

logger = logging.getLogger(__name__)

_INFLIGHT: Set[str] = set()
_INFLIGHT_LOCK = threading.Lock()


def build_vector_id(chat_id: str, document_id: str, chunk_index: int) -> str:
    """Deterministic vector id enabling idempotent reprocessing."""
    return f"{chat_id}__{document_id}__{chunk_index:05d}"


def _prepare_chunks(raw_chunks: List[Chunk], chat_id: str, document_id: str) -> List[Dict]:
    prepared: List[Dict[str, Any]] = []
    for chunk in raw_chunks:
        # Redact credentials before sending text to cloud embedding/vector services.
        safe_text = redact_to_string(chunk.text, include_pii=False)
        prepared.append(
            {
                "chunk_index": chunk.index,
                "page_number": chunk.page_number,
                "text": safe_text,
                "vector_id": build_vector_id(chat_id, document_id, chunk.index),
            }
        )
    return prepared


def process_document(
    document_id: str,
    config: Optional[RAGConfig] = None,
    embedder: Optional[GeminiEmbedder] = None,
    store: Optional[PineconeVectorStore] = None,
) -> Dict[str, Any]:
    """
    Run the full ingestion pipeline synchronously for a document record.

    Returns ``{"success": bool, ...}`` and always leaves a terminal status
    (``ready`` or ``failed``) in the database.
    """
    cfg = config or RAGConfig.from_env()
    doc = records.get_document(document_id)
    if not doc:
        return {"success": False, "error": f"Document '{document_id}' not found."}

    chat_id = records.validate_chat_id(doc["chat_id"])
    # Pinecone namespace is the chat id; never mix chat vectors.
    namespace = chat_id
    stored_path = Path(doc["stored_path"])

    try:
        records.set_status(document_id, records.STATUS_EXTRACTING)
        extracted = extract_document(stored_path, max_size_mb=cfg.max_file_size_mb)
        records.update_document(document_id, page_count=extracted.page_count)

        records.set_status(document_id, records.STATUS_CHUNKING)
        raw_chunks = chunk_pages(extracted.pages, cfg.chunk_size, cfg.chunk_overlap)
        if not raw_chunks:
            raise ExtractionError("No text chunks were produced from the document.")
        prepared = _prepare_chunks(raw_chunks, chat_id, document_id)
        records.save_chunks(document_id, chat_id, prepared)

        records.set_status(
            document_id, records.STATUS_EMBEDDING, chunk_count=len(prepared)
        )
        embedder = embedder or GeminiEmbedder(
            api_key=cfg.gemini_api_key,
            model=cfg.gemini_embedding_model,
            output_dimensionality=cfg.gemini_embedding_dim,
        )
        vectors = embedder.embed_documents([item["text"] for item in prepared])
        if not vectors:
            raise EmbeddingError("Embedding generation produced no vectors.")
        dimension = len(vectors[0])

        records.set_status(document_id, records.STATUS_INDEXING)
        store = store or PineconeVectorStore(config=cfg)
        payload = []
        for item, vector in zip(prepared, vectors):
            if len(vector) != dimension:
                raise EmbeddingError("Inconsistent embedding dimensions in batch.")
            payload.append(
                {
                    "id": item["vector_id"],
                    "values": vector,
                    "metadata": {
                        "chat_id": chat_id,
                        "document_id": document_id,
                        "filename": doc["filename"],
                        "file_type": doc["file_type"],
                        "chunk_id": int(item["chunk_index"]),
                        "page_number": int(item["page_number"]),
                        "text": item["text"],
                    },
                }
            )
        store.upsert(namespace, payload, dimension)

        # Best-effort verification that vectors are visible in the namespace.
        try:
            stats = store.namespace_stats(namespace)
            if int(stats.get("vector_count", 0)) <= 0:
                logger.warning(
                    "Namespace '%s' reports zero vectors immediately after upsert "
                    "(eventual consistency); marking document ready.",
                    namespace,
                )
        except VectorStoreError as exc:
            logger.warning("Post-upsert verification failed: %s", exc)

        records.set_status(
            document_id,
            records.STATUS_READY,
            chunk_count=len(prepared),
            page_count=extracted.page_count,
        )
        return {
            "success": True,
            "document_id": document_id,
            "chat_id": chat_id,
            "status": records.STATUS_READY,
            "chunk_count": len(prepared),
            "page_count": extracted.page_count,
        }
    except (ExtractionError, EmbeddingError, VectorStoreError, records.ChatIdError) as exc:
        logger.warning("Document %s processing failed: %s", document_id, exc)
        records.set_status(document_id, records.STATUS_FAILED, error=str(exc))
        return {"success": False, "document_id": document_id, "error": str(exc)}
    except Exception as exc:  # noqa: BLE001 - record any unexpected failure
        logger.exception("Unexpected processing failure for %s", document_id)
        records.set_status(document_id, records.STATUS_FAILED, error=str(exc))
        return {"success": False, "document_id": document_id, "error": str(exc)}


def start_processing(
    document_id: str,
    config: Optional[RAGConfig] = None,
    embedder: Optional[GeminiEmbedder] = None,
    store: Optional[PineconeVectorStore] = None,
) -> bool:
    """
    Start asynchronous background processing.

    Returns False if the same document is already being processed.
    """
    with _INFLIGHT_LOCK:
        if document_id in _INFLIGHT:
            return False
        _INFLIGHT.add(document_id)

    def _runner() -> None:
        try:
            process_document(document_id, config=config, embedder=embedder, store=store)
        finally:
            with _INFLIGHT_LOCK:
                _INFLIGHT.discard(document_id)

    thread = threading.Thread(target=_runner, name=f"rag-{document_id}", daemon=True)
    thread.start()
    return True


def retry_document(
    document_id: str,
    config: Optional[RAGConfig] = None,
    embedder: Optional[GeminiEmbedder] = None,
    store: Optional[PineconeVectorStore] = None,
) -> bool:
    """Reset a document for reprocessing and start it again in the background."""
    doc = records.get_document(document_id)
    if not doc:
        return False
    records.set_status(document_id, records.STATUS_UPLOADED, error=None)
    return start_processing(document_id, config=config, embedder=embedder, store=store)
