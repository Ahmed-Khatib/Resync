"""Detect possible regulatory citations without treating them as verified evidence."""

from __future__ import annotations

import re

_CODE_FAMILIES = r"IRC|IBC|IECC|IPC|IMC|IFC|IEBC|NEC|NFPA|UPC|UMC|CBC|CRC|CEC|FBC"
_SECTION = r"[A-Z]{0,2}\d+(?:\.\d+)*(?:\([A-Z0-9]+\))*"
_REFERENCE = re.compile(
    rf"\b(?:(?:19|20)\d{{2}}\s+)?(?:{_CODE_FAMILIES})\s+(?:(?:Section|Article|Table)\s+)?{_SECTION}(?![\w(])"
    rf"|\b(?:Section|Article|Table)\s+{_SECTION}(?![\w(])"
    rf"|§\s*{_SECTION}"
    r"|\b[RMNEPG]\d{3}(?:\.\d+)+(?:\([A-Z0-9]+\))*",
    re.IGNORECASE,
)


def code_references(*texts: str | None) -> list[str]:
    """Return literal candidate references from the estimate; no adoption or applicability inferred."""
    found: dict[str, str] = {}
    for text in texts:
        for match in _REFERENCE.finditer(text or ""):
            reference = match.group(0)
            found.setdefault(reference.casefold(), reference)
    return list(found.values())


def is_regulatory_reference(value: str) -> bool:
    return _REFERENCE.fullmatch(value.strip()) is not None
