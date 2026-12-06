"""
LegalBates Production Backend (FastAPI + PyMuPDF)
Provides server-side Bates stamping, high-DPI permanent redaction & flattening,
XMP/Document Info metadata sanitization, magic-byte MIME validation, slowapi
rate limiting, and ReDoS-safe regex pattern scanning with per-call timeouts.
"""

from __future__ import annotations

import io
import json
import logging
import time
from typing import Dict, List, Literal, Optional

import fitz  # PyMuPDF
try:
    import magic  # python-magic / python-magic-bin
except ImportError:
    magic = None  # type: ignore[assignment]
import regex
from fastapi import FastAPI, File, Form, HTTPException, Request, Response, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

logger = logging.getLogger("legalbates.api")
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")


class Settings(BaseSettings):
    """Environment-driven configuration for LegalBates API."""

    app_name: str = "LegalBates Processing Engine"
    app_version: str = "2.4.0"
    allowed_origins: str = (
        "https://legalbates.com,https://www.legalbates.com,"
        "https://legalbates.vercel.app,http://localhost:3000,http://localhost:5173"
    )
    max_file_size_bytes: int = 50 * 1024 * 1024  # 50 MB hard cap
    regex_timeout_seconds: float = 1.5
    redact_render_dpi: int = 300

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origins(self) -> List[str]:
        origins = [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]
        return origins or ["https://legalbates.com", "https://legalbates.vercel.app"]


settings = Settings()
limiter = Limiter(key_func=get_remote_address, default_limits=["60/minute"])

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "High-assurance legal PDF Bates numbering, permanent rasterized redaction, "
        "and forensic metadata sanitization API."
    ),
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Accept", "X-Requested-With"],
    expose_headers=["X-LegalBates-Audit", "X-Processed-Pages", "X-Redactions-Applied", "Content-Disposition"],
)


@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    response: Response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    return response


AlignmentType = Literal[
    "top-left",
    "top-center",
    "top-right",
    "bottom-left",
    "bottom-center",
    "bottom-right",
]

FontFamilyType = Literal["Helvetica", "Times-Roman", "Courier"]

PYMUPDF_FONT_MAP: Dict[str, str] = {
    "Helvetica": "helv",
    "Times-Roman": "tiro",
    "Courier": "cour",
}

PRESET_REGEX_CATALOG: Dict[str, List[Dict[str, str]]] = {
    "ssn_pii": [
        {"label": "US SSN", "pattern": r"\b(?!000|666|9\d{2})\d{3}[- ](?!00)\d{2}[- ](?!0000)\d{4}\b"},
        {"label": "Aadhaar 12-Digit", "pattern": r"\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b"},
        {"label": "Email Address", "pattern": r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,10}\b"},
        {"label": "Phone Number", "pattern": r"\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b"},
    ],
    "financial": [
        {"label": "IBAN", "pattern": r"\b[A-Z]{2}\d{2}[A-Z0-9]{4}\d{7}(?:[A-Z0-9]?){0,16}\b"},
        {"label": "SWIFT / BIC", "pattern": r"\b(?:SWIFT|BIC)[:\s#-]*([A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?)\b"},
        {"label": "ABA Routing", "pattern": r"\b(?:Routing|ABA)[:\s#-]*(\d{9})\b"},
        {"label": "Account Number", "pattern": r"\b(?:Account|Acct|A/C)(?:\s*(?:No|Num|Number|#))?[:\s#-]*([0-9-]{6,17})\b"},
        {"label": "Payment Card", "pattern": r"\b(?:\d{4}[-\s]){3}\d{4}\b"},
    ],
    "hipaa": [
        {"label": "MRN / Medical Record", "pattern": r"\b(?:MRN|Medical Record|Patient ID)[:\s#-]*([A-Z0-9-]{5,14})\b"},
        {"label": "Patient Name Header", "pattern": r"\b(?:Patient Name|Patient|Subscriber|Insured)[:\s]+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2})\b"},
        {"label": "Date of Birth / Admission", "pattern": r"\b(?:0[1-9]|1[0-2])[/-](?:0[1-9]|[12]\d|3[01])[/-](?:19|20)\d{2}\b"},
        {"label": "Health Plan / Beneficiary ID", "pattern": r"\b(?:Medicare|Medicaid|Policy|Member ID)[:\s#-]*([A-Z0-9-]{6,15})\b"},
        {"label": "US SSN", "pattern": r"\b(?!000|666|9\d{2})\d{3}[- ](?!00)\d{2}[- ](?!0000)\d{4}\b"},
        {"label": "Contact Email", "pattern": r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,10}\b"},
        {"label": "Contact Phone", "pattern": r"\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b"},
    ],
}


class ManualRedactionBox(BaseModel):
    page: int = Field(..., ge=1, description="1-indexed page number")
    x: float = Field(..., ge=0.0, le=1.0, description="Normalized left coordinate (0..1)")
    y: float = Field(..., ge=0.0, le=1.0, description="Normalized top coordinate (0..1)")
    width: float = Field(..., gt=0.0, le=1.0, description="Normalized width (0..1)")
    height: float = Field(..., gt=0.0, le=1.0, description="Normalized height (0..1)")
    label: Optional[str] = "Manual Redaction"


async def read_and_validate_pdf(upload: UploadFile) -> bytes:
    """Validates file size (<= 50MB) and verifies true PDF MIME type via python-magic-bin."""
    raw_bytes = await upload.read()
    if not raw_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(raw_bytes) > settings.max_file_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"PDF exceeds maximum allowed size of {settings.max_file_size_bytes // (1024 * 1024)}MB.",
        )

    detected_mime = (
        magic.from_buffer(raw_bytes[:4096], mime=True)
        if magic is not None
        else ("application/pdf" if raw_bytes.startswith(b"%PDF-") else "application/octet-stream")
    )
    if detected_mime != "application/pdf" or not raw_bytes.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Invalid file format ({detected_mime}). Only authentic PDF documents are permitted.",
        )
    return raw_bytes


def strip_document_metadata(doc: fitz.Document) -> None:
    """Purges standard PDF info dictionary, XMP XML metadata stream, and embedded thumbnails."""
    doc.set_metadata({})
    try:
        doc.del_xml_metadata()
    except Exception:
        pass
    doc.scrub(
        attached_files=True,
        clean_pages=True,
        embedded_files=True,
        hidden_text=True,
        javascript=True,
        metadata=True,
        redactions=False,
        remove_links=False,
        reset_fields=False,
        reset_responses=False,
        thumbnails=True,
        xml_metadata=True,
    )


def compute_stamp_coordinates(
    rect: fitz.Rect,
    text: str,
    font_name: str,
    font_size: float,
    alignment: AlignmentType,
    margin: float = 36.0,
) -> fitz.Point:
    text_width = fitz.get_text_length(text, fontname=font_name, fontsize=font_size)
    if "left" in alignment:
        x = rect.x0 + margin
    elif "center" in alignment:
        x = rect.x0 + (rect.width - text_width) / 2.0
    else:
        x = rect.x1 - margin - text_width

    if alignment.startswith("top"):
        y = rect.y0 + margin + font_size
    else:
        y = rect.y1 - margin

    return fitz.Point(max(rect.x0 + 12.0, x), max(rect.y0 + font_size, min(rect.y1 - 12.0, y)))


def safe_find_regex_matches(page_text: str, pattern_str: str, timeout_s: float) -> List[str]:
    """
    Executes regex matching with timeout passed directly inside regex.finditer()
    rather than regex.compile() to prevent ReDoS without raising TypeError.
    """
    matched_strings: List[str] = []
    try:
        for match in regex.finditer(
            pattern_str,
            page_text,
            flags=regex.IGNORECASE,
            timeout=timeout_s,
        ):
            value = match.group(0).strip()
            if value and value not in matched_strings:
                matched_strings.append(value)
    except TimeoutError as exc:
        logger.warning("Regex pattern timed out after %.2fs: %s", timeout_s, pattern_str)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Custom pattern exceeded safe execution time limit (ReDoS protection triggered).",
        ) from exc
    except regex.error as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid regular expression syntax: {str(exc)}",
        ) from exc
    return matched_strings


@app.get("/health")
@app.get("/api/health")
@limiter.limit("120/minute")
async def health_check(request: Request):
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "engine": f"PyMuPDF {fitz.VersionBind}",
        "max_file_size_mb": settings.max_file_size_bytes // (1024 * 1024),
        "cors_origins": settings.cors_origins,
    }


@app.post("/api/bates-stamp")
@app.post("/api/v1/bates-stamp")
@limiter.limit("25/minute")
async def bates_stamp_pdf(
    request: Request,
    file: UploadFile = File(...),
    prefix: str = Form("EXHIBIT-A-"),
    suffix: str = Form(""),
    start_number: int = Form(1, ge=0, le=99999999),
    padding: int = Form(4, ge=3, le=8),
    font_family: FontFamilyType = Form("Times-Roman"),
    font_size: int = Form(11, ge=7, le=24),
    alignment: AlignmentType = Form("top-right"),
    sanitize_metadata: bool = Form(True),
):
    started_at = time.perf_counter()
    pdf_bytes = await read_and_validate_pdf(file)

    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Unable to parse PDF structure.") from exc

    if doc.is_encrypted:
        doc.close()
        raise HTTPException(status_code=422, detail="Encrypted PDFs must be unlocked prior to Bates stamping.")

    fitz_font = PYMUPDF_FONT_MAP.get(font_family, "helv")
    total_pages = len(doc)
    first_stamp = ""
    last_stamp = ""

    for idx, page in enumerate(doc):
        seq_num = start_number + idx
        bates_code = f"{prefix}{str(seq_num).zfill(padding)}{suffix}"
        if idx == 0:
            first_stamp = bates_code
        if idx == total_pages - 1:
            last_stamp = bates_code

        point = compute_stamp_coordinates(
            rect=page.rect,
            text=bates_code,
            font_name=fitz_font,
            font_size=float(font_size),
            alignment=alignment,
        )
        page.insert_text(
            point,
            bates_code,
            fontname=fitz_font,
            fontsize=float(font_size),
            color=(0.07, 0.09, 0.15),
        )

    if sanitize_metadata:
        strip_document_metadata(doc)

    output_stream = io.BytesIO()
    doc.save(output_stream, garbage=4, deflate=True, clean=True)
    doc.close()
    output_stream.seek(0)

    elapsed_ms = round((time.perf_counter() - started_at) * 1000, 2)
    audit_payload = {
        "operation": "bates_stamp",
        "filename": file.filename or "document.pdf",
        "pages": total_pages,
        "range": f"{first_stamp}..{last_stamp}",
        "font": f"{font_family} {font_size}pt",
        "alignment": alignment,
        "metadata_sanitized": sanitize_metadata,
        "elapsed_ms": elapsed_ms,
    }

    return StreamingResponse(
        output_stream,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="bates_{file.filename or "stamped.pdf"}"',
            "X-Processed-Pages": str(total_pages),
            "X-LegalBates-Audit": json.dumps(audit_payload),
        },
    )


@app.post("/api/redact")
@app.post("/api/v1/redact")
@limiter.limit("20/minute")
async def redact_and_flatten_pdf(
    request: Request,
    file: UploadFile = File(...),
    preset_mode: Literal["ssn_pii", "financial", "hipaa", "custom", "manual_only"] = Form("ssn_pii"),
    custom_regex: Optional[str] = Form(None),
    keywords_csv: Optional[str] = Form(None),
    manual_boxes_json: Optional[str] = Form(None),
    flatten_high_dpi: bool = Form(True),
    sanitize_metadata: bool = Form(True),
):
    started_at = time.perf_counter()
    pdf_bytes = await read_and_validate_pdf(file)

    manual_boxes: List[ManualRedactionBox] = []
    if manual_boxes_json:
        try:
            raw_list = json.loads(manual_boxes_json)
            manual_boxes = [ManualRedactionBox(**item) for item in raw_list]
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Invalid manual_boxes_json format: {str(exc)}") from exc

    try:
        src_doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Unable to parse PDF structure.") from exc

    if src_doc.is_encrypted:
        src_doc.close()
        raise HTTPException(status_code=422, detail="Encrypted PDFs cannot be redacted without unlocking.")

    active_patterns: List[str] = []
    if preset_mode in PRESET_REGEX_CATALOG:
        active_patterns.extend(item["pattern"] for item in PRESET_REGEX_CATALOG[preset_mode])

    if custom_regex and custom_regex.strip():
        if len(custom_regex.strip()) > 256:
            src_doc.close()
            raise HTTPException(status_code=400, detail="Custom regex exceeds 256-character security limit.")
        active_patterns.append(custom_regex.strip())

    extra_keywords: List[str] = []
    if keywords_csv and keywords_csv.strip():
        extra_keywords = [kw.strip() for kw in keywords_csv.split(",") if kw.strip()]

    redaction_count = 0
    total_pages = len(src_doc)

    for page_index, page in enumerate(src_doc):
        page_num = page_index + 1
        page_text = page.get_text("text") or ""

        matched_tokens: List[str] = []
        for pat in active_patterns:
            matched_tokens.extend(
                safe_find_regex_matches(page_text, pat, timeout_s=settings.regex_timeout_seconds)
            )
        for kw in extra_keywords:
            if kw not in matched_tokens:
                matched_tokens.append(kw)

        for token in matched_tokens:
            quads = page.search_for(token, quads=True)
            for quad in quads:
                page.add_redact_annot(quad, fill=(0, 0, 0))
                redaction_count += 1

        page_rect = page.rect
        for box in manual_boxes:
            if box.page == page_num:
                target_rect = fitz.Rect(
                    page_rect.x0 + box.x * page_rect.width,
                    page_rect.y0 + box.y * page_rect.height,
                    page_rect.x0 + (box.x + box.width) * page_rect.width,
                    page_rect.y0 + (box.y + box.height) * page_rect.height,
                )
                page.add_redact_annot(target_rect, fill=(0, 0, 0))
                redaction_count += 1

        page.apply_redactions(images=fitz.PDF_REDACT_IMAGE_PIXELS)

    if flatten_high_dpi:
        flattened_doc = fitz.open()
        for page in src_doc:
            pix = page.get_pixmap(dpi=settings.redact_render_dpi, alpha=False)
            new_page = flattened_doc.new_page(width=page.rect.width, height=page.rect.height)
            new_page.insert_image(new_page.rect, pixmap=pix)
        src_doc.close()
        out_doc = flattened_doc
    else:
        out_doc = src_doc

    if sanitize_metadata:
        strip_document_metadata(out_doc)

    output_stream = io.BytesIO()
    out_doc.save(output_stream, garbage=4, deflate=True, clean=True)
    out_doc.close()
    output_stream.seek(0)

    elapsed_ms = round((time.perf_counter() - started_at) * 1000, 2)
    audit_payload = {
        "operation": "permanent_redaction",
        "filename": file.filename or "document.pdf",
        "preset_mode": preset_mode,
        "pages": total_pages,
        "redactions_applied": redaction_count,
        "flattened_dpi": settings.redact_render_dpi if flatten_high_dpi else 0,
        "metadata_sanitized": sanitize_metadata,
        "elapsed_ms": elapsed_ms,
    }

    return StreamingResponse(
        output_stream,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="redacted_{file.filename or "document.pdf"}"',
            "X-Processed-Pages": str(total_pages),
            "X-Redactions-Applied": str(redaction_count),
            "X-LegalBates-Audit": json.dumps(audit_payload),
        },
    )
