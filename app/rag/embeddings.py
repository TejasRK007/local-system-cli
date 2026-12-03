"""
Gemini embedding generation for the RAG subsystem.

Uses the current Google GenAI SDK (``google-genai``). The same embedding model and
vector dimensionality is used for both document chunks and user queries so that
similarity search is always dimension-compatible. Batches requests, retries on
transient/rate-limit errors, and never logs API keys.
"""

import logging
import time
from typing import List, Optional, Sequence

from app.rag.config import RAGConfig

logger = logging.getLogger(__name__)

# Gemini task types for asymmetric retrieval.
TASK_DOCUMENT = "RETRIEVAL_DOCUMENT"
TASK_QUERY = "RETRIEVAL_QUERY"

DEFAULT_BATCH_SIZE = 32
MAX_RETRIES = 3
BASE_BACKOFF_SECONDS = 1.0


class EmbeddingError(Exception):
    """Raised when embedding generation fails after retries."""


class GeminiEmbedder:
    """Generate embeddings using the Gemini embedding API."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        model: Optional[str] = None,
        output_dimensionality: Optional[int] = None,
        client: Optional[object] = None,
        batch_size: int = DEFAULT_BATCH_SIZE,
        max_retries: int = MAX_RETRIES,
    ):
        config = RAGConfig.from_env()
        self.api_key = api_key if api_key is not None else config.gemini_api_key
        self.model = model or config.gemini_embedding_model
        self.output_dimensionality = (
            output_dimensionality
            if output_dimensionality is not None
            else config.gemini_embedding_dim
        )
        self._client = client
        self.batch_size = max(1, batch_size)
        self.max_retries = max(1, max_retries)
        self._dimension: Optional[int] = None

    # ------------------------------------------------------------------
    def _get_client(self) -> object:
        if self._client is not None:
            return self._client
        if not self.api_key:
            raise EmbeddingError(
                "GEMINI_API_KEY is not configured. Set it in your environment/.env file."
            )
        try:
            from google import genai
        except ImportError as exc:  # pragma: no cover
            raise EmbeddingError(
                "google-genai is not installed. Run: pip install google-genai"
            ) from exc
        self._client = genai.Client(api_key=self.api_key)
        return self._client

    def _embed_batch(self, texts: Sequence[str], task_type: str) -> List[List[float]]:
        from google.genai import types

        client = self._get_client()
        # NOTE: auto_truncate is only valid in Gemini Enterprise Agent Platform
        # mode; passing it with an API-key (Gemini Developer API) client raises
        # ValueError. Chunk sizes are bounded well below the model limit, so we
        # rely on the configured chunk size instead.
        config = types.EmbedContentConfig(
            task_type=task_type,
            output_dimensionality=self.output_dimensionality,
        )

        last_error: Optional[Exception] = None
        for attempt in range(self.max_retries):
            try:
                response = client.models.embed_content(  # type: ignore[attr-defined]
                    model=self.model,
                    contents=list(texts),
                    config=config,
                )
                embeddings = getattr(response, "embeddings", None) or []
                vectors: List[List[float]] = []
                for emb in embeddings:
                    values = getattr(emb, "values", None)
                    if values is None:
                        raise EmbeddingError("Gemini returned an embedding without values.")
                    vectors.append([float(v) for v in values])
                if len(vectors) != len(texts):
                    raise EmbeddingError(
                        f"Expected {len(texts)} embeddings, received {len(vectors)}."
                    )
                return vectors
            except EmbeddingError:
                raise
            except Exception as exc:  # noqa: BLE001 - classify below
                last_error = exc
                if attempt < self.max_retries - 1:
                    sleep_for = BASE_BACKOFF_SECONDS * (2 ** attempt)
                    logger.warning(
                        "Gemini embedding attempt %d failed (%s); retrying in %.1fs",
                        attempt + 1,
                        type(exc).__name__,
                        sleep_for,
                    )
                    time.sleep(sleep_for)
        detail = f"{type(last_error).__name__}: {last_error}" if last_error else "unknown error"
        raise EmbeddingError(
            f"Gemini embedding request failed after {self.max_retries} attempts: {detail}"
        )

    # ------------------------------------------------------------------
    def embed_documents(self, texts: Sequence[str]) -> List[List[float]]:
        """Embed a list of chunk texts, batching requests."""
        clean = [t if t and t.strip() else " " for t in texts]
        if not clean:
            return []

        vectors: List[List[float]] = []
        for start in range(0, len(clean), self.batch_size):
            batch = clean[start:start + self.batch_size]
            vectors.extend(self._embed_batch(batch, TASK_DOCUMENT))
        if vectors:
            self._dimension = len(vectors[0])
        return vectors

    def embed_query(self, text: str) -> List[float]:
        """Embed a single user query using the query task type."""
        query = (text or "").strip()
        if not query:
            raise EmbeddingError("Cannot embed an empty query.")
        vectors = self._embed_batch([query], TASK_QUERY)
        if not vectors:
            raise EmbeddingError("Gemini returned no embedding for the query.")
        self._dimension = len(vectors[0])
        return vectors[0]

    @property
    def dimension(self) -> Optional[int]:
        return self._dimension
