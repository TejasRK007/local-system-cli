"""
Pinecone vector storage for the RAG subsystem.

A single shared index holds every chat's vectors, isolated by namespace
(``namespace == chat_id``). The index is created automatically with the embedding
dimension and cosine metric when missing, and validated for compatibility when it
already exists. All reads/writes are namespace-scoped so chats can never observe
one another's documents.
"""

import logging
import time
from typing import Any, Dict, List, Optional, Sequence

from app.rag.config import RAGConfig

logger = logging.getLogger(__name__)

UPSERT_BATCH_SIZE = 100
INDEX_READY_TIMEOUT_SECONDS = 120
MAX_METADATA_TEXT_CHARS = 30000


class VectorStoreError(Exception):
    """Raised on Pinecone configuration or operation failures."""


class PineconeVectorStore:
    """Thin, namespace-isolated wrapper around a single Pinecone index."""

    def __init__(
        self,
        config: Optional[RAGConfig] = None,
        api_key: Optional[str] = None,
        index_name: Optional[str] = None,
        cloud: Optional[str] = None,
        region: Optional[str] = None,
        client: Optional[object] = None,
        index: Optional[object] = None,
    ):
        cfg = config or RAGConfig.from_env()
        self.api_key = api_key if api_key is not None else cfg.pinecone_api_key
        self.index_name = index_name or cfg.pinecone_index_name
        self.cloud = cloud or cfg.pinecone_cloud
        self.region = region or cfg.pinecone_region
        self._client = client
        self._index = index
        self._dimension: Optional[int] = None

    # ------------------------------------------------------------------
    def _get_client(self) -> object:
        if self._client is not None:
            return self._client
        if not self.api_key:
            raise VectorStoreError(
                "PINECONE_API_KEY is not configured. Set it in your environment/.env file."
            )
        try:
            from pinecone import Pinecone
        except ImportError as exc:  # pragma: no cover
            raise VectorStoreError(
                "pinecone is not installed. Run: pip install pinecone"
            ) from exc
        self._client = Pinecone(api_key=self.api_key)
        return self._client

    @staticmethod
    def _index_names(client: object) -> List[str]:
        try:
            listing = client.list_indexes()  # type: ignore[attr-defined]
        except Exception as exc:  # noqa: BLE001
            raise VectorStoreError(f"Unable to list Pinecone indexes: {exc}") from exc
        names: List[str] = []
        for item in listing or []:
            name = getattr(item, "name", None)
            if name is None and isinstance(item, dict):
                name = item.get("name")
            if name:
                names.append(str(name))
        return names

    def _wait_until_ready(self, client: object) -> None:
        deadline = time.time() + INDEX_READY_TIMEOUT_SECONDS
        while time.time() < deadline:
            try:
                desc = client.describe_index(self.index_name)  # type: ignore[attr-defined]
                status = getattr(desc, "status", None)
                ready = bool(getattr(status, "ready", False))
                if ready:
                    return
            except Exception:  # noqa: BLE001 - keep polling while index provisions
                pass
            time.sleep(3.0)
        raise VectorStoreError(
            f"Pinecone index '{self.index_name}' was not ready within "
            f"{INDEX_READY_TIMEOUT_SECONDS}s."
        )

    def ensure_index(self, dimension: int) -> object:
        """Ensure the shared index exists with a compatible dimension, return index handle."""
        if dimension <= 0:
            raise VectorStoreError("Invalid embedding dimension for Pinecone index.")
        if self._index is not None:
            self._dimension = dimension
            return self._index

        client = self._get_client()
        try:
            existing = self._index_names(client)
        except VectorStoreError:
            raise

        if self.index_name in existing:
            try:
                desc = client.describe_index(self.index_name)  # type: ignore[attr-defined]
            except Exception as exc:  # noqa: BLE001
                raise VectorStoreError(
                    f"Unable to describe Pinecone index '{self.index_name}': {exc}"
                ) from exc
            desc_dim = int(getattr(desc, "dimension", 0) or 0)
            metric = str(getattr(desc, "metric", "cosine") or "cosine").lower()
            if desc_dim and desc_dim != dimension:
                raise VectorStoreError(
                    f"Pinecone index '{self.index_name}' dimension ({desc_dim}) does not "
                    f"match the Gemini embedding dimension ({dimension}). Reconfigure "
                    f"GEMINI_EMBEDDING_MODEL/INDEX or use a compatible index."
                )
            if metric != "cosine":
                logger.warning(
                    "Pinecone index '%s' uses metric '%s' (expected cosine).",
                    self.index_name,
                    metric,
                )
            self._index = client.Index(self.index_name)  # type: ignore[attr-defined]
            self._dimension = dimension
            return self._index

        # Create a new serverless index with the embedding dimension.
        try:
            from pinecone import ServerlessSpec

            client.create_index(  # type: ignore[attr-defined]
                name=self.index_name,
                dimension=int(dimension),
                metric="cosine",
                spec=ServerlessSpec(cloud=self.cloud, region=self.region),
            )
        except Exception as exc:  # noqa: BLE001
            raise VectorStoreError(
                f"Failed to create Pinecone index '{self.index_name}': {exc}"
            ) from exc

        self._wait_until_ready(client)
        self._index = client.Index(self.index_name)  # type: ignore[attr-defined]
        self._dimension = dimension
        return self._index

    @property
    def dimension(self) -> Optional[int]:
        return self._dimension

    def _ensure_handle(self) -> object:
        """Return an index handle without enforcing/creating a dimension."""
        if self._index is not None:
            return self._index
        client = self._get_client()
        try:
            self._index = client.Index(self.index_name)  # type: ignore[attr-defined]
        except Exception as exc:  # noqa: BLE001
            raise VectorStoreError(
                f"Unable to open Pinecone index '{self.index_name}': {exc}"
            ) from exc
        return self._index

    # ------------------------------------------------------------------
    @staticmethod
    def _normalize_metadata(metadata: Dict[str, Any]) -> Dict[str, Any]:
        normalized: Dict[str, Any] = {}
        for key, value in metadata.items():
            if value is None:
                continue
            if key == "text":
                normalized[key] = str(value)[:MAX_METADATA_TEXT_CHARS]
            elif isinstance(value, (str, int, float, bool)):
                normalized[key] = value
            elif isinstance(value, (list, tuple)):
                normalized[key] = [v for v in value if isinstance(v, (str, int, float, bool))]
            else:
                normalized[key] = str(value)
        return normalized

    def upsert(
        self,
        namespace: str,
        vectors: Sequence[Dict[str, Any]],
        dimension: int,
    ) -> int:
        """
        Upsert vectors: each item has ``id``, ``values`` and ``metadata``.

        Returns the number of vectors upserted.
        """
        if not namespace:
            raise VectorStoreError("Namespace (chat id) is required for upsert.")
        if not vectors:
            return 0

        index = self.ensure_index(dimension)
        total = 0
        for start in range(0, len(vectors), UPSERT_BATCH_SIZE):
            batch = vectors[start:start + UPSERT_BATCH_SIZE]
            payload = [
                (item["id"], item["values"], self._normalize_metadata(item.get("metadata", {})))
                for item in batch
            ]
            try:
                index.upsert(vectors=payload, namespace=namespace)  # type: ignore[attr-defined]
            except Exception as exc:  # noqa: BLE001
                raise VectorStoreError(f"Pinecone upsert failed: {exc}") from exc
            total += len(payload)
        return total

    def query(
        self,
        namespace: str,
        vector: Sequence[float],
        top_k: int,
        metadata_filter: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        """Query a single namespace and return matches with scores and metadata."""
        if not namespace:
            raise VectorStoreError("Namespace (chat id) is required for query.")
        index = self._ensure_handle()
        try:
            response = index.query(  # type: ignore[attr-defined]
                namespace=namespace,
                vector=list(vector),
                top_k=max(1, top_k),
                include_metadata=True,
                filter=metadata_filter,
            )
        except Exception as exc:  # noqa: BLE001
            raise VectorStoreError(f"Pinecone query failed: {exc}") from exc

        matches = getattr(response, "matches", None)
        if matches is None and isinstance(response, dict):
            matches = response.get("matches", [])

        results: List[Dict[str, Any]] = []
        for match in matches or []:
            if isinstance(match, dict):
                results.append(match)
            else:
                results.append(
                    {
                        "id": getattr(match, "id", None),
                        "score": getattr(match, "score", None),
                        "metadata": getattr(match, "metadata", {}) or {},
                    }
                )
        return results

    def delete_ids(self, namespace: str, ids: Sequence[str]) -> None:
        if not namespace or not ids:
            return
        index = self._ensure_handle()
        try:
            index.delete(namespace=namespace, ids=list(ids))  # type: ignore[attr-defined]
        except Exception as exc:  # noqa: BLE001
            raise VectorStoreError(f"Pinecone delete failed: {exc}") from exc

    def delete_document(self, namespace: str, document_id: str) -> None:
        """Delete all vectors for a document by metadata filter (best-effort)."""
        if not namespace or not document_id:
            return
        index = self._ensure_handle()
        try:
            index.delete(  # type: ignore[attr-defined]
                namespace=namespace,
                filter={"document_id": {"$eq": document_id}},
            )
        except Exception as exc:  # noqa: BLE001
            logger.warning("Metadata-filter delete failed (%s); caller may retry by ids", exc)

    def namespace_stats(self, namespace: str) -> Dict[str, Any]:
        index = self._ensure_handle()
        try:
            stats = index.describe_index_stats()  # type: ignore[attr-defined]
        except Exception as exc:  # noqa: BLE001
            raise VectorStoreError(f"Pinecone stats failed: {exc}") from exc
        namespaces = getattr(stats, "namespaces", None)
        if namespaces is None and isinstance(stats, dict):
            namespaces = stats.get("namespaces", {})
        entry = (namespaces or {}).get(namespace)
        if entry is None:
            return {"vector_count": 0}
        count = getattr(entry, "vector_count", None)
        if count is None and isinstance(entry, dict):
            count = entry.get("vector_count", 0)
        return {"vector_count": int(count or 0)}
