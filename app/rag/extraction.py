"""
Document validation and text extraction for the RAG ingestion pipeline.

Supports .pdf (PyMuPDF), .docx (python-docx), legacy .doc (LibreOffice headless
conversion or antiword), and .txt (encoding detection). Extraction is based on
the actual file format, never the filename extension alone, and never executes
document content.
"""

import shutil
import subprocess
import tempfile
import zipfile
from dataclasses import dataclass, field
from pathlib import Path
from typing import List, Optional

SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".doc", ".txt"}

# OLE2 Compound File magic for legacy .doc
_OLE2_MAGIC = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"


class ExtractionError(Exception):
    """Raised when a document cannot be validated or its text extracted."""


@dataclass
class PageText:
    page_number: int
    text: str


@dataclass
class ExtractedDocument:
    text: str
    file_type: str
    pages: List[PageText] = field(default_factory=list)
    page_count: int = 0


def _clean_text(text: str) -> str:
    """Normalize whitespace and strip extraction artifacts without losing meaning."""
    if not text:
        return ""
    text = text.replace("\x00", "")
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    # Normalize non-breaking spaces and tabs.
    text = text.replace("\u00a0", " ").replace("\t", " ")
    lines = [line.rstrip() for line in text.split("\n")]
    cleaned = "\n".join(lines)
    # Collapse runs of 3+ blank lines into a single paragraph break.
    while "\n\n\n" in cleaned:
        cleaned = cleaned.replace("\n\n\n", "\n\n")
    return cleaned.strip()


def _detect_text_encoding(raw: bytes) -> str:
    """Decode text bytes using detection with safe fallbacks."""
    try:
        from charset_normalizer import from_bytes

        best = from_bytes(raw).best()
        if best is not None:
            return str(best)
    except Exception:
        pass

    for encoding in ("utf-8-sig", "utf-8", "utf-16", "cp1252", "latin-1"):
        try:
            return raw.decode(encoding)
        except (UnicodeDecodeError, UnicodeError):
            continue
    # Last resort: never fail, replace undecodable bytes.
    return raw.decode("utf-8", errors="replace")


def _looks_binary(raw: bytes) -> bool:
    """Heuristic: a text file should be mostly printable / valid whitespace."""
    if not raw:
        return False
    sample = raw[:4096]
    if b"\x00" in sample:
        return True
    printable = sum(1 for b in sample if 32 <= b <= 126 or b in (9, 10, 13))
    return (printable / len(sample)) < 0.6


def validate_file(path: Path, max_size_mb: int = 25) -> None:
    """
    Validate extension, size, emptiness and actual file format.

    Raises :class:`ExtractionError` with a clear message on any violation.
    """
    if not path.exists():
        raise ExtractionError(f"File does not exist: {path}")
    if not path.is_file():
        raise ExtractionError(f"Path is not a file: {path}")

    suffix = path.suffix.lower()
    if suffix not in SUPPORTED_EXTENSIONS:
        raise ExtractionError(
            f"Unsupported file type '{suffix or '(none)'}'. Supported: "
            + ", ".join(sorted(SUPPORTED_EXTENSIONS))
        )

    size = path.stat().st_size
    if size == 0:
        raise ExtractionError("File is empty.")
    max_bytes = max_size_mb * 1024 * 1024
    if size > max_bytes:
        raise ExtractionError(
            f"File exceeds the {max_size_mb} MB size limit ({size} bytes)."
        )

    with path.open("rb") as handle:
        head = handle.read(4096)

    if suffix == ".pdf":
        if b"%PDF" not in head[:1024]:
            raise ExtractionError("File does not appear to be a valid PDF document.")
    elif suffix == ".docx":
        if not zipfile.is_zipfile(str(path)):
            raise ExtractionError("File does not appear to be a valid DOCX (ZIP) document.")
        try:
            with zipfile.ZipFile(str(path)) as archive:
                if "word/document.xml" not in archive.namelist():
                    raise ExtractionError("DOCX archive is missing word/document.xml.")
        except zipfile.BadZipFile as exc:
            raise ExtractionError(f"Corrupted DOCX file: {exc}") from exc
    elif suffix == ".doc":
        if not head.startswith(_OLE2_MAGIC):
            raise ExtractionError(
                "File does not appear to be a legacy Word (.doc) binary document. "
                "If this is a .docx, rename it to .docx."
            )
    elif suffix == ".txt":
        if _looks_binary(head):
            raise ExtractionError("File does not appear to be plain text.")


def _extract_pdf(path: Path) -> ExtractedDocument:
    try:
        import pymupdf
    except ImportError as exc:  # pragma: no cover - dependency installed in env
        raise ExtractionError("PyMuPDF is required for PDF extraction.") from exc

    pages: List[PageText] = []
    try:
        with pymupdf.open(str(path)) as doc:
            if doc.page_count == 0:
                raise ExtractionError("PDF contains no pages.")
            for index, page in enumerate(doc, start=1):
                page_text = _clean_text(page.get_text("text") or "")
                pages.append(PageText(page_number=index, text=page_text))
    except ExtractionError:
        raise
    except Exception as exc:
        raise ExtractionError(f"Failed to parse PDF: {exc}") from exc

    combined = _clean_text("\n\n".join(p.text for p in pages if p.text))
    if not combined:
        raise ExtractionError(
            "PDF contains no extractable text. It may be a scanned/image-only PDF "
            "requiring OCR, which is not supported."
        )
    return ExtractedDocument(
        text=combined, file_type="pdf", pages=pages, page_count=len(pages)
    )


def _extract_docx(path: Path) -> ExtractedDocument:
    try:
        import docx
    except ImportError as exc:  # pragma: no cover
        raise ExtractionError("python-docx is required for DOCX extraction.") from exc

    try:
        document = docx.Document(str(path))
    except Exception as exc:
        raise ExtractionError(f"Failed to parse DOCX: {exc}") from exc

    parts: List[str] = []
    for paragraph in document.paragraphs:
        text = paragraph.text.strip()
        if text:
            parts.append(text)
    for table in getattr(document, "tables", []):
        for row in table.rows:
            cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if cells:
                parts.append(" | ".join(cells))

    combined = _clean_text("\n".join(parts))
    if not combined:
        raise ExtractionError("DOCX contains no extractable text.")
    return ExtractedDocument(
        text=combined,
        file_type="docx",
        pages=[PageText(page_number=1, text=combined)],
        page_count=1,
    )


def _find_soffice() -> Optional[str]:
    """Locate a LibreOffice executable for legacy .doc conversion."""
    candidates = [
        os_path
        for os_path in (
            shutil.which("soffice"),
            shutil.which("libreoffice"),
            r"C:\Program Files\LibreOffice\program\soffice.exe",
            r"C:\Program Files (x86)\LibreOffice\program\soffice.exe",
            "/Applications/LibreOffice.app/Contents/MacOS/soffice",
            "/usr/bin/soffice",
            "/usr/local/bin/soffice",
        )
        if os_path
    ]
    for candidate in candidates:
        if Path(candidate).exists():
            return str(candidate)
    return None


def _extract_doc_via_libreoffice(path: Path) -> Optional[ExtractedDocument]:
    soffice = _find_soffice()
    if not soffice:
        return None
    with tempfile.TemporaryDirectory(prefix="rag_doc_") as tmp_dir:
        try:
            completed = subprocess.run(
                [
                    soffice,
                    "--headless",
                    "--norestore",
                    "--convert-to",
                    "docx",
                    "--outdir",
                    tmp_dir,
                    str(path),
                ],
                capture_output=True,
                text=True,
                timeout=90,
                check=False,
            )
        except (OSError, subprocess.SubprocessError) as exc:
            raise ExtractionError(f"LibreOffice conversion failed: {exc}") from exc

        converted = Path(tmp_dir) / (path.stem + ".docx")
        if not converted.exists():
            raise ExtractionError(
                "LibreOffice did not produce a DOCX (exit "
                f"{completed.returncode}). stderr: {completed.stderr[:300]}"
            )
        extract_doc = _extract_docx(converted)
        return ExtractedDocument(
            text=extract_doc.text,
            file_type="doc",
            pages=[PageText(page_number=1, text=extract_doc.text)],
            page_count=1,
        )


def _extract_doc_via_antiword(path: Path) -> Optional[ExtractedDocument]:
    antiword = shutil.which("antiword")
    if not antiword:
        return None
    try:
        completed = subprocess.run(
            [antiword, str(path)],
            capture_output=True,
            timeout=60,
            check=False,
        )
    except (OSError, subprocess.SubprocessError) as exc:
        raise ExtractionError(f"antiword extraction failed: {exc}") from exc
    if completed.returncode != 0 or not completed.stdout.strip():
        raise ExtractionError("antiword could not extract text from the .doc file.")
    text = _clean_text(_detect_text_encoding(completed.stdout))
    return ExtractedDocument(
        text=text,
        file_type="doc",
        pages=[PageText(page_number=1, text=text)],
        page_count=1,
    )


def _extract_doc(path: Path) -> ExtractedDocument:
    """Extract legacy .doc using LibreOffice, falling back to antiword."""
    result = _extract_doc_via_libreoffice(path)
    if result is not None and result.text.strip():
        return result
    result = _extract_doc_via_antiword(path)
    if result is not None and result.text.strip():
        return result
    raise ExtractionError(
        "Legacy .doc extraction requires LibreOffice (soffice) or antiword, "
        "neither of which is available. Install LibreOffice "
        "(https://www.libreoffice.org/download/) or antiword, then retry."
    )


def _extract_txt(path: Path) -> ExtractedDocument:
    raw = path.read_bytes()
    text = _clean_text(_detect_text_encoding(raw))
    if not text:
        raise ExtractionError("Text file contains no readable content.")
    return ExtractedDocument(
        text=text,
        file_type="txt",
        pages=[PageText(page_number=1, text=text)],
        page_count=1,
    )


def extract_document(path: Path, max_size_mb: int = 25) -> ExtractedDocument:
    """
    Validate and extract text from a supported document.

    Dispatches to a format-specific extractor after validating the true format.
    Raises :class:`ExtractionError` on any failure; never silently reports success.
    """
    path = Path(path)
    validate_file(path, max_size_mb=max_size_mb)
    suffix = path.suffix.lower()

    if suffix == ".pdf":
        return _extract_pdf(path)
    if suffix == ".docx":
        return _extract_docx(path)
    if suffix == ".doc":
        return _extract_doc(path)
    return _extract_txt(path)
