"""
Tests for the Document Intelligence & Secret Redaction RAG subsystem.

External services (Gemini, Pinecone, Groq) are replaced with in-memory fakes so
the real integration paths (extraction -> chunking -> embedding -> vector upsert
-> retrieval -> grounded answer) are exercised deterministically. These are
unit/integration tests with mocked externals; they do not perform live API calls.
"""

from types import SimpleNamespace
from typing import Any, Dict, List

import pytest
from fastapi.testclient import TestClient

import app.database as db
from app.rag import records as rag_records
from app.rag.chunking import chunk_pages
from app.rag.config import RAGConfig
from app.rag.embeddings import EmbeddingError, GeminiEmbedder
from app.rag.extraction import (
    ExtractionError,
    PageText,
    extract_document,
    validate_file,
)
from app.rag.pipeline import analyze_document, answer_query
from app.rag.processing import process_document
from app.rag.redaction import redact_text, redact_to_string
from app.rag.service import redact_document
from app.rag.vector_store import PineconeVectorStore, VectorStoreError
from app.server import app as server_app

client = TestClient(server_app)


# -----------------------------------------------------------------------------
# Fixtures & fakes
# -----------------------------------------------------------------------------
@pytest.fixture(autouse=True)
def isolated_db(tmp_path, monkeypatch):
    """Point the application database at a fresh temp file for each test."""
    db_file = tmp_path / "rag_test.db"
    monkeypatch.setenv("AGENT_DB_PATH", str(db_file))
    monkeypatch.setattr(db, "DB_PATH", db_file)
    db.init_db(db_file)
    rag_records.ensure_tables()
    yield
    monkeypatch.delenv("AGENT_DB_PATH", raising=False)


@pytest.fixture(autouse=True)
def dummy_keys(monkeypatch):
    """Provide placeholder credentials so config validation passes in tests."""
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")
    monkeypatch.setenv("PINECONE_API_KEY", "test-pinecone-key")
    monkeypatch.setenv("GROQ_API_KEY", "test-groq-key")
    monkeypatch.setenv("GROQ_MODEL", "llama-test")
    yield


class FakeEmbedder:
    """Deterministic embedder producing fixed-dimension vectors."""

    def __init__(self, dim: int = 8, raises: bool = False):
        self._dim = dim
        self._raises = raises

    def _vector(self, text: str) -> List[float]:
        seed = float((len(text) % 7) + 1)
        return [seed] * self._dim

    def embed_documents(self, texts):
        if self._raises:
            raise EmbeddingError("forced failure")
        return [self._vector(t) for t in texts]

    def embed_query(self, text):
        if self._raises:
            raise EmbeddingError("forced failure")
        return self._vector(text)

    @property
    def dimension(self):
        return self._dim


class FakeIndex:
    """In-memory Pinecone index emulating namespace isolation."""

    def __init__(self):
        self.data: Dict[str, Dict[str, Dict[str, Any]]] = {}

    def upsert(self, vectors, namespace):
        bucket = self.data.setdefault(namespace, {})
        for vector_id, values, metadata in vectors:
            bucket[vector_id] = {"values": list(values), "metadata": dict(metadata)}

    def query(self, namespace, vector, top_k, include_metadata=True, filter=None):
        matches = []
        for vector_id, item in self.data.get(namespace, {}).items():
            metadata = item["metadata"]
            if filter and "document_id" in filter:
                if metadata.get("document_id") != filter["document_id"]["$eq"]:
                    continue
            matches.append({"id": vector_id, "score": 0.9, "metadata": metadata})
        return SimpleNamespace(matches=matches[:top_k])

    def delete(self, namespace, ids=None, filter=None):
        bucket = self.data.get(namespace, {})
        if ids:
            for vector_id in ids:
                bucket.pop(vector_id, None)
        elif filter and "document_id" in filter:
            target = filter["document_id"]["$eq"]
            for vector_id in list(bucket):
                if bucket[vector_id]["metadata"].get("document_id") == target:
                    bucket.pop(vector_id, None)

    def describe_index_stats(self):
        namespaces = {
            name: SimpleNamespace(vector_count=len(bucket))
            for name, bucket in self.data.items()
        }
        return SimpleNamespace(namespaces=namespaces)


def make_store(index: FakeIndex) -> PineconeVectorStore:
    return PineconeVectorStore(api_key="test-key", index=index)


class FakeLLM:
    def __init__(self, content: str = "Grounded answer [a.txt, page 1]", raises: bool = False):
        self._content = content
        self._raises = raises

    def invoke(self, messages):
        if self._raises:
            raise RuntimeError("llm down")
        return SimpleNamespace(content=self._content)


def make_config(**overrides) -> RAGConfig:
    base = dict(
        gemini_api_key="test-gemini-key",
        pinecone_api_key="test-pinecone-key",
        groq_api_key="test-groq-key",
        groq_model="llama-test",
        chunk_size=200,
        chunk_overlap=40,
        top_k=3,
    )
    base.update(overrides)
    return RAGConfig(**base)


def write_txt(tmp_path, name="a.txt", text="Hello world. "*40):
    path = tmp_path / name
    path.write_text(text, encoding="utf-8")
    return path


def register_doc(tmp_path, chat_id="chat_A", text="Paragraph one. "*30, name="a.txt"):
    path = write_txt(tmp_path, name=name, text=text)
    return rag_records.create_document(
        document_id=f"doc_{name}",
        chat_id=chat_id,
        filename=name,
        file_type="txt",
        stored_path=str(path),
        size_bytes=path.stat().st_size,
    )


# -----------------------------------------------------------------------------
# Extraction tests
# -----------------------------------------------------------------------------
def test_extract_txt(tmp_path):
    path = write_txt(tmp_path, text="Unique content 12345")
    extracted = extract_document(path)
    assert extracted.file_type == "txt"
    assert "Unique content 12345" in extracted.text


def test_extract_docx(tmp_path):
    import docx

    path = tmp_path / "b.docx"
    document = docx.Document()
    document.add_paragraph("Docx paragraph about retrieval.")
    table = document.add_table(rows=1, cols=2)
    table.rows[0].cells[0].text = "Key"
    table.rows[0].cells[1].text = "Value"
    document.save(str(path))

    extracted = extract_document(path)
    assert extracted.file_type == "docx"
    assert "retrieval" in extracted.text
    assert "Key | Value" in extracted.text


def test_extract_pdf(tmp_path):
    import pymupdf

    path = tmp_path / "c.pdf"
    document = pymupdf.open()
    page = document.new_page()
    page.insert_text((72, 72), "PDF page text about machine learning")
    document.save(str(path))
    document.close()

    extracted = extract_document(path)
    assert extracted.file_type == "pdf"
    assert extracted.page_count == 1
    assert "machine learning" in extracted.text
    assert extracted.pages[0].page_number == 1


def test_empty_file_rejected(tmp_path):
    path = tmp_path / "empty.txt"
    path.write_bytes(b"")
    with pytest.raises(ExtractionError):
        extract_document(path)


def test_corrupted_pdf_rejected(tmp_path):
    path = tmp_path / "bad.pdf"
    path.write_bytes(b"this is not a pdf")
    with pytest.raises(ExtractionError):
        extract_document(path)


def test_unsupported_extension_rejected(tmp_path):
    path = tmp_path / "x.exe"
    path.write_bytes(b"MZbinary")
    with pytest.raises(ExtractionError):
        validate_file(path)


def test_legacy_doc_format_validated(tmp_path):
    """A .doc file that is not OLE2 must be rejected, never silently accepted."""
    path = tmp_path / "legacy.doc"
    path.write_bytes(b"not an ole2 compound document")
    with pytest.raises(ExtractionError):
        extract_document(path)


def test_binary_masquerading_as_txt_rejected(tmp_path):
    path = tmp_path / "fake.txt"
    path.write_bytes(b"\x00\x01\x02\x03" * 50)
    with pytest.raises(ExtractionError):
        extract_document(path)


def test_chunking_preserves_page_numbers():
    pages = [
        PageText(page_number=1, text="A" * 500),
        PageText(page_number=2, text="B" * 500),
    ]
    chunks = chunk_pages(pages, chunk_size=200, overlap=40)
    assert chunks
    assert {c.page_number for c in chunks} == {1, 2}
    assert [c.index for c in chunks] == list(range(len(chunks)))
    assert all(len(c.text) <= 200 for c in chunks)


# -----------------------------------------------------------------------------
# Redaction tests
# -----------------------------------------------------------------------------
def test_redaction_masks_secrets_and_pii():
    text = (
        "key=sk-abcdefghijklmnop1234567890 token=ghp_ABCDEFGHIJKLMNOPQRSTUVWX "
        "email user@example.com ssn 123-45-6789"
    )
    result = redact_text(text, include_pii=True)
    assert "sk-abcdefghijklmnop" not in result["text"]
    assert "user@example.com" not in result["text"]
    assert "123-45-6789" not in result["text"]
    assert result["total"] >= 3
    assert result["findings"]["email"] == 1


def test_redaction_credentials_only_keeps_pii():
    text = "gsk_abcdefghijklmnopqrst and call 555-123-4567"
    result = redact_text(text, include_pii=False)
    assert "gsk_abcdefghijklmnopqrst" not in result["text"]
    assert "555-123-4567" in result["text"]


def test_redact_to_string_roundtrip():
    assert "secret" not in redact_to_string("password=supersecretvalue").lower()


# -----------------------------------------------------------------------------
# Embedding tests
# -----------------------------------------------------------------------------
def test_gemini_embedder_retries_then_fails(monkeypatch):
    class BoomClient:
        class models:
            @staticmethod
            def embed_content(**kwargs):
                raise RuntimeError("429 rate limited")

    embedder = GeminiEmbedder(api_key="x", model="m", client=BoomClient(), max_retries=2)
    monkeypatch.setattr("time.sleep", lambda *_: None)
    with pytest.raises(EmbeddingError):
        embedder.embed_query("hello")


def test_gemini_embedder_returns_vectors():
    class OkClient:
        class models:
            @staticmethod
            def embed_content(**kwargs):
                count = len(kwargs["contents"])
                return SimpleNamespace(
                    embeddings=[SimpleNamespace(values=[0.1, 0.2, 0.3]) for _ in range(count)]
                )

    embedder = GeminiEmbedder(api_key="x", model="m", client=OkClient())
    vectors = embedder.embed_documents(["a", "b"])
    assert len(vectors) == 2
    assert embedder.dimension == 3


def test_embedder_requires_api_key():
    embedder = GeminiEmbedder(api_key="", model="m")
    with pytest.raises(EmbeddingError):
        embedder.embed_query("hello")


# -----------------------------------------------------------------------------
# Vector store tests
# -----------------------------------------------------------------------------
def test_vector_store_requires_api_key():
    store = PineconeVectorStore(api_key="")
    with pytest.raises(VectorStoreError):
        store.ensure_index(8)


def test_vector_store_dimension_mismatch():
    class FakeClient:
        def list_indexes(self):
            return [SimpleNamespace(name="rag-index")]

        def describe_index(self, name):
            return SimpleNamespace(dimension=99, metric="cosine")

        def Index(self, name):
            return FakeIndex()

    store = PineconeVectorStore(api_key="x", index_name="rag-index", client=FakeClient())
    with pytest.raises(VectorStoreError):
        store.ensure_index(8)


def test_vector_store_creates_index_when_missing():
    created = {}

    class FakeClient:
        def list_indexes(self):
            return []

        def create_index(self, **kwargs):
            created.update(kwargs)

        def describe_index(self, name):
            return SimpleNamespace(status=SimpleNamespace(ready=True))

        def Index(self, name):
            return FakeIndex()

    store = PineconeVectorStore(api_key="x", index_name="rag-index", client=FakeClient())
    store.ensure_index(16)
    assert created["dimension"] == 16
    assert created["metric"] == "cosine"


def test_namespace_isolation_between_chats():
    index = FakeIndex()
    store = make_store(index)
    store.upsert(
        "chat_A",
        [{"id": "v1", "values": [0.1] * 4, "metadata": {"document_id": "doc1", "text": "alpha"}}],
        dimension=4,
    )
    store.upsert(
        "chat_B",
        [{"id": "v2", "values": [0.2] * 4, "metadata": {"document_id": "doc2", "text": "beta"}}],
        dimension=4,
    )
    results_a = store.query("chat_A", [0.1] * 4, top_k=5)
    results_b = store.query("chat_B", [0.2] * 4, top_k=5)
    assert [m["id"] for m in results_a] == ["v1"]
    assert [m["id"] for m in results_b] == ["v2"]


def test_vector_delete_by_ids():
    index = FakeIndex()
    store = make_store(index)
    store.upsert(
        "chat_A",
        [{"id": "v1", "values": [0.1] * 4, "metadata": {"document_id": "doc1", "text": "a"}}],
        dimension=4,
    )
    store.delete_ids("chat_A", ["v1"])
    assert store.query("chat_A", [0.1] * 4, top_k=5) == []


# -----------------------------------------------------------------------------
# Ingestion pipeline tests
# -----------------------------------------------------------------------------
def test_process_document_success(tmp_path):
    doc = register_doc(tmp_path, text="Chunky content line. " * 60)
    index = FakeIndex()
    result = process_document(
        doc["document_id"], config=make_config(), embedder=FakeEmbedder(), store=make_store(index)
    )
    assert result["success"] is True
    stored = rag_records.get_document(doc["document_id"])
    assert stored["status"] == rag_records.STATUS_READY
    assert stored["chunk_count"] > 0
    # Vectors landed in this chat's namespace with the expected metadata.
    bucket = index.data["chat_A"]
    assert bucket
    sample = next(iter(bucket.values()))["metadata"]
    assert sample["chat_id"] == "chat_A"
    assert sample["document_id"] == doc["document_id"]
    assert sample["filename"] == "a.txt"
    assert "text" in sample


def test_process_document_is_idempotent(tmp_path):
    doc = register_doc(tmp_path, text="Repeatable content line. " * 60)
    index = FakeIndex()
    store = make_store(index)
    cfg = make_config()
    process_document(doc["document_id"], config=cfg, embedder=FakeEmbedder(), store=store)
    first_ids = set(index.data["chat_A"].keys())
    process_document(doc["document_id"], config=cfg, embedder=FakeEmbedder(), store=store)
    second_ids = set(index.data["chat_A"].keys())
    assert first_ids == second_ids
    assert len(second_ids) == len(rag_records.get_chunks(doc["document_id"]))


def test_process_document_failure_records_error(tmp_path):
    path = tmp_path / "broken.pdf"
    path.write_bytes(b"not really a pdf")
    doc = rag_records.create_document(
        document_id="doc_broken",
        chat_id="chat_A",
        filename="broken.pdf",
        file_type="pdf",
        stored_path=str(path),
        size_bytes=path.stat().st_size,
    )
    result = process_document(
        doc["document_id"], config=make_config(), embedder=FakeEmbedder(), store=make_store(FakeIndex())
    )
    assert result["success"] is False
    stored = rag_records.get_document(doc["document_id"])
    assert stored["status"] == rag_records.STATUS_FAILED
    assert stored["error"]


# -----------------------------------------------------------------------------
# RAG query pipeline tests
# -----------------------------------------------------------------------------
def test_answer_query_grounded(tmp_path):
    doc = register_doc(tmp_path, text="Machine learning retrieves vectors. " * 40)
    index = FakeIndex()
    store = make_store(index)
    process_document(doc["document_id"], config=make_config(), embedder=FakeEmbedder(), store=store)

    result = answer_query(
        "chat_A",
        "What does the document say about vectors?",
        config=make_config(),
        embedder=FakeEmbedder(),
        store=store,
        llm=FakeLLM("Vectors are retrieved [a.txt, page 1]"),
        llm_provider="groq",
    )
    assert result["success"] is True
    assert "vectors" in result["answer"].lower()
    assert result["sources"]
    assert result["sources"][0]["filename"] == "a.txt"
    assert result["llm_provider"] == "groq"
    # History persisted server-side.
    assert len(rag_records.get_messages("chat_A")) >= 2


def test_answer_query_no_documents(tmp_path):
    result = answer_query(
        "chat_empty",
        "Anything?",
        config=make_config(),
        embedder=FakeEmbedder(),
        store=make_store(FakeIndex()),
        llm=FakeLLM(),
    )
    assert result["success"] is True
    assert result["no_documents"] is True
    assert result["sources"] == []


def test_answer_query_no_matches(tmp_path):
    doc = register_doc(tmp_path, text="Some text here. " * 40)
    # Ready the document but index it in a *different* namespace to force no matches.
    index = FakeIndex()
    store = make_store(index)
    process_document(doc["document_id"], config=make_config(), embedder=FakeEmbedder(), store=store)
    index.data.clear()
    result = answer_query(
        "chat_A",
        "question",
        config=make_config(),
        embedder=FakeEmbedder(),
        store=store,
        llm=FakeLLM(),
    )
    assert result["no_matches"] is True
    assert result["sources"] == []


def test_answer_query_llm_failure_falls_back(tmp_path):
    doc = register_doc(tmp_path, text="Extractive fallback content. " * 40)
    index = FakeIndex()
    store = make_store(index)
    process_document(doc["document_id"], config=make_config(), embedder=FakeEmbedder(), store=store)
    result = answer_query(
        "chat_A",
        "question",
        config=make_config(),
        embedder=FakeEmbedder(),
        store=store,
        llm=FakeLLM(raises=True),
        llm_provider="groq",
    )
    assert result["llm_provider"] == "deterministic-fallback"
    assert result["sources"]
    assert "excerpts" in result["answer"].lower()


def test_answer_query_requires_configuration():
    cfg = make_config(gemini_api_key="", pinecone_api_key="")
    with pytest.raises(ValueError):
        answer_query("chat_A", "q", config=cfg)


def test_analyze_document_uses_stored_chunks(tmp_path):
    doc = register_doc(tmp_path, text="Analysis target content. " * 40)
    index = FakeIndex()
    store = make_store(index)
    process_document(doc["document_id"], config=make_config(), embedder=FakeEmbedder(), store=store)
    result = analyze_document(
        "chat_A",
        doc["document_id"],
        config=make_config(),
        llm=FakeLLM("Overview of the document"),
    )
    assert result["success"] is True
    assert "Overview" in result["answer"]
    assert result["sources"]


def test_analyze_document_wrong_chat(tmp_path):
    doc = register_doc(tmp_path, chat_id="chat_A")
    result = analyze_document(
        "chat_OTHER", doc["document_id"], config=make_config(), llm=FakeLLM()
    )
    assert result["success"] is False


# -----------------------------------------------------------------------------
# Redaction service test (original preservation)
# -----------------------------------------------------------------------------
def test_redact_document_preserves_original(tmp_path):
    path = tmp_path / "secrets.txt"
    original = "contact admin@example.com key sk-abcdefghijklmnop1234"
    path.write_text(original, encoding="utf-8")
    doc = rag_records.create_document(
        document_id="doc_secret",
        chat_id="chat_A",
        filename="secrets.txt",
        file_type="txt",
        stored_path=str(path),
        size_bytes=path.stat().st_size,
    )
    result = redact_document("chat_A", doc["document_id"])
    assert result["success"] is True
    assert result["total_redactions"] >= 2
    assert "admin@example.com" not in result["redacted_text"]
    # Original file untouched.
    assert path.read_text(encoding="utf-8") == original
    from app.rag.service import get_redacted_file

    assert get_redacted_file("chat_A", doc["document_id"]) is not None


def test_redact_document_rejects_wrong_chat(tmp_path):
    doc = register_doc(tmp_path, chat_id="chat_A")
    result = redact_document("chat_B", doc["document_id"])
    assert result["success"] is False


# -----------------------------------------------------------------------------
# API endpoint tests
# -----------------------------------------------------------------------------
def test_api_rag_status():
    response = client.get("/api/rag/status")
    assert response.status_code == 200
    data = response.json()
    assert data["embeddings_configured"] is True
    assert "test-gemini-key" not in response.text


def test_api_upload_and_list(monkeypatch):
    monkeypatch.setattr(
        "app.rag.processing.start_processing", lambda document_id, **kwargs: True
    )
    response = client.post(
        "/api/rag/documents",
        data={"chat_id": "chat_A"},
        files={"file": ("notes.txt", b"uploaded content body", "text/plain")},
    )
    assert response.status_code == 200
    doc = response.json()["document"]
    assert doc["chat_id"] == "chat_A"

    listed = client.get("/api/rag/documents", params={"chat_id": "chat_A"})
    assert listed.status_code == 200
    assert len(listed.json()["documents"]) == 1


def test_api_upload_rejects_bad_type():
    response = client.post(
        "/api/rag/documents",
        data={"chat_id": "chat_A"},
        files={"file": ("bad.exe", b"MZ", "application/octet-stream")},
    )
    assert response.status_code == 400


def test_api_document_ownership_isolation(tmp_path):
    doc = register_doc(tmp_path, chat_id="chat_A")
    # Another chat cannot read this document or list it.
    resp = client.get(
        f"/api/rag/documents/{doc['document_id']}", params={"chat_id": "chat_B"}
    )
    assert resp.status_code == 404
    listed = client.get("/api/rag/documents", params={"chat_id": "chat_B"})
    assert listed.json()["documents"] == []


def test_api_query(monkeypatch):
    monkeypatch.setattr(
        "app.rag.pipeline.answer_query",
        lambda chat_id, message, history=None, top_k=None: {
            "success": True,
            "answer": "Grounded [a.txt]",
            "sources": [{"filename": "a.txt", "page_number": 1}],
            "llm_provider": "groq",
        },
    )
    resp = client.post(
        "/api/rag/query", json={"chat_id": "chat_A", "message": "what?"}
    )
    assert resp.status_code == 200
    assert resp.json()["answer"] == "Grounded [a.txt]"


def test_api_analyze_endpoint(tmp_path, monkeypatch):
    doc = register_doc(tmp_path, chat_id="chat_A")
    monkeypatch.setattr(
        "app.rag.pipeline.analyze_document",
        lambda chat_id, document_id, question=None: {
            "success": True,
            "answer": "Analysis result",
            "sources": [],
        },
    )
    resp = client.post(
        f"/api/rag/documents/{doc['document_id']}/analyze",
        json={"chat_id": "chat_A", "document_id": doc["document_id"]},
    )
    assert resp.status_code == 200
    assert resp.json()["answer"] == "Analysis result"


def test_api_delete_document(tmp_path, monkeypatch):
    doc = register_doc(tmp_path, chat_id="chat_A")
    resp = client.delete(
        f"/api/rag/documents/{doc['document_id']}", params={"chat_id": "chat_A"}
    )
    assert resp.status_code == 200
    assert rag_records.get_document(doc["document_id"]) is None


def test_chat_routes_to_rag_when_documents_ready(monkeypatch):
    monkeypatch.setattr("app.rag.config.rag_configured", lambda: True)
    monkeypatch.setattr("app.rag.records.has_ready_documents", lambda chat_id: True)
    monkeypatch.setattr(
        "app.rag.pipeline.answer_query",
        lambda chat_id, message, history=None, top_k=None: {
            "success": True,
            "answer": "Document-grounded reply",
            "sources": [{"filename": "a.txt"}],
            "llm_provider": "groq",
        },
    )
    resp = client.post("/api/chat", json={"message": "Summarize the doc", "chat_id": "chat_A"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["rag"] is True
    assert data["message"] == "Document-grounded reply"


def test_chat_file_automation_not_hijacked_by_rag(monkeypatch):
    monkeypatch.setattr("app.rag.config.rag_configured", lambda: True)
    monkeypatch.setattr("app.rag.records.has_ready_documents", lambda chat_id: True)
    called = {"rag": False}

    def _fake_answer(*args, **kwargs):
        called["rag"] = True
        return {"success": True, "answer": "x", "sources": []}

    monkeypatch.setattr("app.rag.pipeline.answer_query", _fake_answer)
    resp = client.post(
        "/api/chat", json={"message": "organize my files in the workspace", "chat_id": "chat_A"}
    )
    assert resp.status_code == 200
    assert called["rag"] is False


def test_chat_without_chat_id_unaffected():
    resp = client.post("/api/chat", json={"message": "hello, what are your capabilities?"})
    assert resp.status_code == 200
    assert resp.json()["type"] == "conversation"
