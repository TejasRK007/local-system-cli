"""
Configurable document chunking with overlap and page-number preservation.

Chunks are sized in characters and split with a sliding window so adjacent
chunks share context. Each chunk records the originating page (0 when the source
format has no page concept) and its sequential index within the document.
"""

from dataclasses import dataclass
from typing import List, Sequence


@dataclass
class Chunk:
    index: int
    text: str
    page_number: int


@dataclass
class _Page:
    page_number: int
    text: str


def chunk_pages(
    pages: Sequence[object],
    chunk_size: int,
    overlap: int,
) -> List[Chunk]:
    """
    Chunk a sequence of page objects (each exposing ``page_number`` and ``text``).

    Returns globally-indexed chunks preserving per-page metadata.
    """
    if chunk_size <= 0:
        raise ValueError("chunk_size must be positive")
    if overlap < 0:
        overlap = 0
    if overlap >= chunk_size:
        overlap = max(0, chunk_size // 5)

    chunks: List[Chunk] = []
    next_index = 0

    for page in pages:
        page_number = int(getattr(page, "page_number", 0) or 0)
        text = str(getattr(page, "text", "") or "").strip()
        if not text:
            continue

        step = max(1, chunk_size - overlap)
        position = 0
        length = len(text)
        while position < length:
            piece = text[position:position + chunk_size].strip()
            if piece:
                chunks.append(Chunk(index=next_index, text=piece, page_number=page_number))
                next_index += 1
            if position + chunk_size >= length:
                break
            position += step

    return chunks


def chunk_text(text: str, chunk_size: int, overlap: int) -> List[Chunk]:
    """Convenience wrapper for callers that only have a flat string."""
    return chunk_pages([_Page(page_number=1, text=text)], chunk_size, overlap)
