"""
Secret & Sensitive-Information Redaction Engine.

Detects and masks common credential formats and personally identifiable
information in extracted document text. Redaction is a real text transformation:
callers that persist a redacted copy keep the original file untouched and write a
separate redacted output, so the two are never confused.
"""

import re
from typing import Dict, List, Tuple

# Each entry: (finding_type, compiled_pattern, replacement)
_PATTERNS: List[Tuple[str, "re.Pattern[str]", str]] = [
    (
        "private_key",
        re.compile(
            r"-----BEGIN [A-Z ]*PRIVATE KEY-----.*?-----END [A-Z ]*PRIVATE KEY-----",
            re.DOTALL,
        ),
        "[REDACTED_PRIVATE_KEY]",
    ),
    (
        "jwt",
        re.compile(r"\beyJ[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]{8,}\b"),
        "[REDACTED_JWT]",
    ),
    (
        "aws_access_key",
        re.compile(r"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b"),
        "[REDACTED_AWS_KEY]",
    ),
    (
        "github_token",
        re.compile(r"\bgh[pousr]_[A-Za-z0-9]{20,}\b"),
        "[REDACTED_GITHUB_TOKEN]",
    ),
    (
        "slack_token",
        re.compile(r"\bxox[abprs]-[A-Za-z0-9-]{10,}\b"),
        "[REDACTED_SLACK_TOKEN]",
    ),
    (
        "groq_key",
        re.compile(r"\bgsk_[A-Za-z0-9]{16,}\b"),
        "[REDACTED_GROQ_KEY]",
    ),
    (
        "google_api_key",
        re.compile(r"\bAIza[0-9A-Za-z_-]{20,}\b"),
        "[REDACTED_GOOGLE_KEY]",
    ),
    (
        "openai_key",
        re.compile(r"\bsk-[A-Za-z0-9_-]{16,}\b"),
        "[REDACTED_OPENAI_KEY]",
    ),
    (
        "bearer_token",
        re.compile(r"(?i)\bbearer\s+[A-Za-z0-9._~+/-]{12,}"),
        "Bearer [REDACTED]",
    ),
    (
        "key_value_secret",
        re.compile(
            r"(?i)\b(api[_-]?key|secret|token|password|passwd|pwd|client[_-]?secret)"
            r"\s*[:=]\s*['\"]?([^\s'\",;]{6,})['\"]?"
        ),
        r"\1: [REDACTED]",
    ),
    (
        "credit_card",
        re.compile(r"\b(?:\d[ -]?){13,16}\b"),
        "[REDACTED_CARD]",
    ),
    (
        "ssn",
        re.compile(r"\b\d{3}-\d{2}-\d{4}\b"),
        "[REDACTED_SSN]",
    ),
    (
        "email",
        re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"),
        "[REDACTED_EMAIL]",
    ),
    (
        "phone",
        re.compile(r"(?<![\w.])(?:\+?\d{1,3}[ -]?)?(?:\(?\d{3}\)?[ -]?)\d{3}[ -]?\d{4}(?![\w.])"),
        "[REDACTED_PHONE]",
    ),
]

# Credit-card pattern is intentionally broad; ignore plain long numbers that are
# clearly not card-like (e.g. no separators and not 13-16 digits after cleaning).
_CARD_DIGITS = re.compile(r"\D")


def _looks_like_card(raw: str) -> bool:
    digits = _CARD_DIGITS.sub("", raw)
    return 13 <= len(digits) <= 16


def redact_text(text: str, include_pii: bool = True) -> Dict[str, object]:
    """
    Return ``{"text": redacted, "findings": {type: count}, "total": n}``.

    When ``include_pii`` is False, email/phone/SSN/credit-card masking is skipped
    (useful when those values are contextually important), but credentials are
    always masked.
    """
    if not text:
        return {"text": "", "findings": {}, "total": 0}

    findings: Dict[str, int] = {}
    result = text

    for name, pattern, replacement in _PATTERNS:
        if not include_pii and name in ("email", "phone", "ssn", "credit_card"):
            continue

        if name == "credit_card":
            def _card_sub(match: "re.Match[str]") -> str:
                if _looks_like_card(match.group(0)):
                    findings[name] = findings.get(name, 0) + 1
                    return "[REDACTED_CARD]"
                return match.group(0)

            result = pattern.sub(_card_sub, result)
        else:
            def _sub(match: "re.Match[str]", _name: str = name, _repl: str = replacement) -> str:
                findings[_name] = findings.get(_name, 0) + 1
                return match.expand(_repl) if "\\" in _repl else _repl

            result = pattern.sub(_sub, result)

    total = sum(findings.values())
    return {"text": result, "findings": findings, "total": total}


def redact_to_string(text: str, include_pii: bool = True) -> str:
    """Convenience helper returning only the redacted text."""
    return str(redact_text(text, include_pii=include_pii)["text"])
