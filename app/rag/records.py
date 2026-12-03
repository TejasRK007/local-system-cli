"""
SQLite persistence for RAG documents, chunks, and chat messages.

The application database remains the source of truth for document processing
records and conversation history. Pinecone only holds searchable embeddings.
Every document and chunk row is scoped to a ``chat_id`` so ownership can be
verified on the backend before any vector operation.
"""

import json
import re
import sqlite3
from datetime import datetime
from typing import Any, Dict, List, Optional

import app.database as db

# Processing statuses (mirrored in the frontend)
STATUS_UPLOADED = "uploaded"
STATUS_EXTRACTING = "extracting"
STATUS_CHUNKING = "chunking"
STATUS_EMBEDDING = "embedding"
STATUS_INDEXING = "indexing"
STATUS_READY = "ready"
STATUS_FAILED = "failed"

_VALID_STATUSES = {
    STATUS_UPLOADED,
    STATUS_EXTRACTING,
    STATUS_CHUNKING,
    STATUS_EMBEDDING,
    STATUS_INDEXING,
    STATUS_READY,
    STATUS_FAILED,
}

_CHAT_ID_RE = re.compile(r"^[A-Za-z0-9_\-]{1,80}$")


class ChatIdError(ValueError):
    """Raised when a chat id / namespace is missing or malformed."""


def validate_chat_id(chat_id: Optional[str]) -> str:
    """Validate and normalize a chat id used as a Pinecone namespace."""
    if not chat_id or not str(chat_id).strip():
        raise ChatIdError("A chat_id is required.")
    value = str(chat_id).strip()
    if not _CHAT_ID_RE.match(value):
        raise ChatIdError(
            "Invalid chat_id. Use 1-80 characters of letters, digits, '_' or '-'."
        )
    return value


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(str(db.get_db_path()))
    conn.row_factory = sqlite3.Row
    return conn


def _now() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def ensure_tables() -> None:
    """Create RAG persistence tables if they do not yet exist."""
    conn = _connect()
    try:
        with conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS rag_documents (
                    document_id TEXT PRIMARY KEY,
                    chat_id TEXT NOT NULL,
                    filename TEXT NOT NULL,
                    file_type TEXT NOT NULL,
                    stored_path TEXT NOT NULL,
                    size_bytes INTEGER NOT NULL DEFAULT 0,
                    status TEXT NOT NULL,
                    error TEXT,
                    page_count INTEGER NOT NULL DEFAULT 0,
                    chunk_count INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
                """
            )
            conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_rag_docs_chat ON rag_documents(chat_id);"
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS rag_chunks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    document_id TEXT NOT NULL,
                    chat_id TEXT NOT NULL,
                    chunk_index INTEGER NOT NULL,
                    page_number INTEGER NOT NULL DEFAULT 0,
                    text TEXT NOT NULL,
                    vector_id TEXT NOT NULL,
                    UNIQUE(document_id, chunk_index)
                );
                """
            )
            conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_rag_chunks_doc ON rag_chunks(document_id);"
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS rag_chat_messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    chat_id TEXT NOT NULL,
                    role TEXT NOT NULL,
                    content TEXT NOT NULL,
                    sources_json TEXT,
                    created_at TEXT NOT NULL
                );
                """
            )
            conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_rag_msgs_chat ON rag_chat_messages(chat_id);"
            )
    finally:
        conn.close()


# -----------------------------------------------------------------------------
# Document records
# -----------------------------------------------------------------------------
def create_document(
    document_id: str,
    chat_id: str,
    filename: str,
    file_type: str,
    stored_path: str,
    size_bytes: int = 0,
    status: str = STATUS_UPLOADED,
) -> Dict[str, Any]:
    ensure_tables()
    now = _now()
    conn = _connect()
    try:
        with conn:
            conn.execute(
                """
                INSERT INTO rag_documents
                    (document_id, chat_id, filename, file_type, stored_path, size_bytes,
                     status, error, page_count, chunk_count, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, NULL, 0, 0, ?, ?)
                """,
                (
                    document_id,
                    chat_id,
                    filename,
                    file_type,
                    stored_path,
                    int(size_bytes),
                    status,
                    now,
                    now,
                ),
            )
    finally:
        conn.close()
    return get_document(document_id) or {}


def get_document(document_id: str) -> Optional[Dict[str, Any]]:
    ensure_tables()
    conn = _connect()
    try:
        row = conn.execute(
            "SELECT * FROM rag_documents WHERE document_id = ?;", (document_id,)
        ).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def get_document_for_chat(document_id: str, chat_id: str) -> Optional[Dict[str, Any]]:
    """Return a document only if it belongs to the given chat (ownership check)."""
    doc = get_document(document_id)
    if not doc or doc.get("chat_id") != chat_id:
        return None
    return doc


def list_documents(chat_id: str) -> List[Dict[str, Any]]:
    ensure_tables()
    conn = _connect()
    try:
        rows = conn.execute(
            "SELECT * FROM rag_documents WHERE chat_id = ? ORDER BY created_at ASC;",
            (chat_id,),
        ).fetchall()
        return [dict(row) for row in rows]
    finally:
        conn.close()


def list_ready_documents(chat_id: str) -> List[Dict[str, Any]]:
    ensure_tables()
    conn = _connect()
    try:
        rows = conn.execute(
            "SELECT * FROM rag_documents WHERE chat_id = ? AND status = ? "
            "ORDER BY created_at ASC;",
            (chat_id, STATUS_READY),
        ).fetchall()
        return [dict(row) for row in rows]
    finally:
        conn.close()


def has_ready_documents(chat_id: str) -> bool:
    return bool(list_ready_documents(chat_id))


def update_document(document_id: str, **fields: Any) -> None:
    """Update allow-listed document fields."""
    allowed = {"status", "error", "page_count", "chunk_count", "filename", "file_type"}
    updates = {k: v for k, v in fields.items() if k in allowed}
    if not updates:
        return
    if "status" in updates and updates["status"] not in _VALID_STATUSES:
        raise ValueError(f"Invalid document status: {updates['status']}")
    updates["updated_at"] = _now()
    assignments = ", ".join(f"{key} = ?" for key in updates)
    values = list(updates.values()) + [document_id]
    ensure_tables()
    conn = _connect()
    try:
        with conn:
            conn.execute(
                f"UPDATE rag_documents SET {assignments} WHERE document_id = ?;", values
            )
    finally:
        conn.close()


def set_status(
    document_id: str,
    status: str,
    error: Optional[str] = None,
    page_count: Optional[int] = None,
    chunk_count: Optional[int] = None,
) -> None:
    fields: Dict[str, Any] = {"status": status, "error": error}
    if page_count is not None:
        fields["page_count"] = int(page_count)
    if chunk_count is not None:
        fields["chunk_count"] = int(chunk_count)
    update_document(document_id, **fields)


def delete_document_record(document_id: str) -> bool:
    ensure_tables()
    conn = _connect()
    try:
        with conn:
            conn.execute("DELETE FROM rag_chunks WHERE document_id = ?;", (document_id,))
            cur = conn.execute(
                "DELETE FROM rag_documents WHERE document_id = ?;", (document_id,)
            )
            return cur.rowcount > 0
    finally:
        conn.close()


# -----------------------------------------------------------------------------
# Chunk records
# -----------------------------------------------------------------------------
def save_chunks(document_id: str, chat_id: str, chunks: List[Dict[str, Any]]) -> None:
    """Replace all chunk rows for a document (idempotent reprocessing)."""
    ensure_tables()
    conn = _connect()
    try:
        with conn:
            conn.execute("DELETE FROM rag_chunks WHERE document_id = ?;", (document_id,))
            for chunk in chunks:
                conn.execute(
                    """
                    INSERT INTO rag_chunks
                        (document_id, chat_id, chunk_index, page_number, text, vector_id)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        document_id,
                        chat_id,
                        int(chunk["chunk_index"]),
                        int(chunk.get("page_number", 0) or 0),
                        str(chunk["text"]),
                        str(chunk["vector_id"]),
                    ),
                )
    finally:
        conn.close()


def get_chunks(document_id: str, chat_id: Optional[str] = None) -> List[Dict[str, Any]]:
    ensure_tables()
    conn = _connect()
    try:
        if chat_id:
            rows = conn.execute(
                "SELECT * FROM rag_chunks WHERE document_id = ? AND chat_id = ? "
                "ORDER BY chunk_index ASC;",
                (document_id, chat_id),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM rag_chunks WHERE document_id = ? ORDER BY chunk_index ASC;",
                (document_id,),
            ).fetchall()
        return [dict(row) for row in rows]
    finally:
        conn.close()


def delete_chunks(document_id: str) -> None:
    ensure_tables()
    conn = _connect()
    try:
        with conn:
            conn.execute("DELETE FROM rag_chunks WHERE document_id = ?;", (document_id,))
    finally:
        conn.close()


# -----------------------------------------------------------------------------
# Chat messages (server-side RAG history, co-exists with frontend storage)
# -----------------------------------------------------------------------------
def save_message(
    chat_id: str,
    role: str,
    content: str,
    sources: Optional[List[Dict[str, Any]]] = None,
) -> None:
    ensure_tables()
    conn = _connect()
    try:
        with conn:
            conn.execute(
                """
                INSERT INTO rag_chat_messages (chat_id, role, content, sources_json, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    chat_id,
                    role,
                    content,
                    json.dumps(sources or []),
                    _now(),
                ),
            )
    finally:
        conn.close()


def get_messages(chat_id: str, limit: int = 20) -> List[Dict[str, Any]]:
    ensure_tables()
    conn = _connect()
    try:
        rows = conn.execute(
            """
            SELECT role, content, sources_json, created_at FROM rag_chat_messages
            WHERE chat_id = ? ORDER BY id DESC LIMIT ?;
            """,
            (chat_id, max(1, limit)),
        ).fetchall()
        messages = [dict(row) for row in reversed(rows)]
        for message in messages:
            try:
                message["sources"] = json.loads(message.pop("sources_json") or "[]")
            except Exception:
                message["sources"] = []
        return messages
    finally:
        conn.close()


def clear_messages(chat_id: str) -> None:
    ensure_tables()
    conn = _connect()
    try:
        with conn:
            conn.execute("DELETE FROM rag_chat_messages WHERE chat_id = ?;", (chat_id,))
    finally:
        conn.close()
