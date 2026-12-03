"""
High-level RAG document service used by the API layer.

Handles saving uploads safely, deleting documents (records + vectors + file),
and producing genuine redacted output files while preserving the original.
"""

import logging
import uuid
from pathlib import Path
from typing import Any, Dict, Optional

from app.rag import records
from app.rag.config import RAGConfig
from app.rag.extraction import (
    SUPPORTED_EXTENSIONS,
    ExtractionError,
    extract_document,
    validate_file,
)
from app.rag.redaction import redact_text
from app.rag.vector_store import PineconeVectorStore

logger = logging.getLogger(__name__)

# Project-root relative uploads directory (matches existing `uploads/` usage).
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
UPLOAD_ROOT = PROJECT_ROOT / "uploads" / "rag"
REDACTED_ROOT = PROJECT_ROOT / "uploads" / "redacted"

MAX_REDACTED_PREVIEW_CHARS = 20000


class UploadError(Exception):
    """Raised when an upload cannot be accepted."""


def _safe_filename(filename: str) -> str:
    name = Path(str(filename or "")).name.strip()
    if not name or name in (".", ".."):
        raise UploadError("A valid filename is required.")
    return name


def save_upload(chat_id: str, filename: str, data: bytes) -> Dict[str, Any]:
    """Validate and persist an uploaded document, creating its processing record."""
    namespace = records.validate_chat_id(chat_id)
    safe_name = _safe_filename(filename)
    suffix = Path(safe_name).suffix.lower()
    if suffix not in SUPPORTED_EXTENSIONS:
        raise UploadError(
            f"Unsupported file type '{suffix or '(none)'}'. Supported: "
            + ", ".join(sorted(SUPPORTED_EXTENSIONS))
        )

    cfg = RAGConfig.from_env()
    max_bytes = cfg.max_file_size_mb * 1024 * 1024
    if not data:
        raise UploadError("Uploaded file is empty.")
    if len(data) > max_bytes:
        raise UploadError(f"File exceeds the {cfg.max_file_size_mb} MB size limit.")

    document_id = uuid.uuid4().hex
    target_dir = UPLOAD_ROOT / namespace
    target_dir.mkdir(parents=True, exist_ok=True)
    stored_path = target_dir / f"{document_id}{suffix}"

    try:
        stored_path.write_bytes(data)
    except OSError as exc:
        raise UploadError(f"Failed to store uploaded file: {exc}") from exc

    # Validate the real file format before accepting it into the pipeline.
    try:
        validate_file(stored_path, max_size_mb=cfg.max_file_size_mb)
    except ExtractionError as exc:
        try:
            stored_path.unlink(missing_ok=True)
        except OSError:
            pass
        raise UploadError(str(exc)) from exc

    return records.create_document(
        document_id=document_id,
        chat_id=namespace,
        filename=safe_name,
        file_type=suffix.lstrip("."),
        stored_path=str(stored_path),
        size_bytes=len(data),
    )


def _vector_ids_for_document(document_id: str, chat_id: str) -> list[str]:
    return [str(chunk["vector_id"]) for chunk in records.get_chunks(document_id, chat_id)]


def delete_document(chat_id: str, document_id: str) -> Dict[str, Any]:
    """Delete a document's vectors, record, chunks, and stored file."""
    namespace = records.validate_chat_id(chat_id)
    doc = records.get_document_for_chat(document_id, namespace)
    if not doc:
        return {"success": False, "error": "Document not found for this chat."}

    vector_ids = _vector_ids_for_document(document_id, namespace)
    cfg = RAGConfig.from_env()
    if cfg.pinecone_api_key:
        store = PineconeVectorStore(config=cfg)
        try:
            if vector_ids:
                store.delete_ids(namespace, vector_ids)
            # Belt-and-suspenders: also delete by metadata filter so no stale
            # vectors survive a partial id-delete.
            store.delete_document(namespace, document_id)
        except Exception as exc:  # noqa: BLE001 - do not block record cleanup
            logger.warning("Could not delete vectors for %s: %s", document_id, exc)

    stored_path = Path(doc.get("stored_path", ""))
    if stored_path and stored_path.exists():
        try:
            stored_path.unlink()
        except OSError:
            pass

    deleted = records.delete_document_record(document_id)
    return {"success": deleted, "document_id": document_id, "chat_id": namespace}


def redact_document(chat_id: str, document_id: str) -> Dict[str, Any]:
    """
    Extract the original document, redact secrets/PII into a NEW output file, and
    return findings plus a preview. The original file is never modified.
    """
    namespace = records.validate_chat_id(chat_id)
    doc = records.get_document_for_chat(document_id, namespace)
    if not doc:
        return {"success": False, "error": "Document not found for this chat."}

    stored_path = Path(doc.get("stored_path", ""))
    if not stored_path.exists():
        return {"success": False, "error": "Original document file is missing."}

    cfg = RAGConfig.from_env()
    try:
        extracted = extract_document(stored_path, max_size_mb=cfg.max_file_size_mb)
    except ExtractionError as exc:
        return {"success": False, "error": f"Extraction failed: {exc}"}

    redaction = redact_text(extracted.text, include_pii=True)
    redacted_text = str(redaction["text"])
    findings: Dict[str, int] = dict(redaction["findings"])  # type: ignore[call-overload]
    total = int(redaction["total"])  # type: ignore[call-overload]

    REDACTED_ROOT.mkdir(parents=True, exist_ok=True)
    redacted_name = f"{Path(doc['filename']).stem}.redacted.txt"
    redacted_path = REDACTED_ROOT / f"{document_id}.redacted.txt"
    try:
        redacted_path.write_text(redacted_text, encoding="utf-8")
    except OSError as exc:
        return {"success": False, "error": f"Failed to write redacted output: {exc}"}

    preview = redacted_text[:MAX_REDACTED_PREVIEW_CHARS]
    return {
        "success": True,
        "document_id": document_id,
        "filename": doc["filename"],
        "redacted_filename": redacted_name,
        "findings": findings,
        "total_redactions": total,
        "redacted_text": preview,
        "truncated": len(redacted_text) > MAX_REDACTED_PREVIEW_CHARS,
        "original_preserved": True,
        "download_url": f"/api/rag/documents/{document_id}/redacted?chat_id={namespace}",
    }


def get_redacted_file(chat_id: str, document_id: str) -> Optional[Path]:
    """Return the generated redacted file path for a chat document, if present."""
    namespace = records.validate_chat_id(chat_id)
    doc = records.get_document_for_chat(document_id, namespace)
    if not doc:
        return None
    candidate = REDACTED_ROOT / f"{document_id}.redacted.txt"
    return candidate if candidate.exists() else None
