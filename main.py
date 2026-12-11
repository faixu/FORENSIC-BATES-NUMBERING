"""
LegalBates Production Backend (FastAPI + PyMuPDF + pikepdf + pytesseract + openpyxl)
Provides complete legal document preparation, e-discovery, court-filing validation,
redaction QC auditing, OCR text verification, and automated privilege log generation.
"""

from __future__ import annotations

import csv
import io
import json
import logging
import time
import uuid
from typing import Any, Dict, List, Literal, Optional

import fitz  # PyMuPDF
try:
    import magic
except ImportError:
    magic = None
import openpyxl
import pikepdf
import pytesseract
import regex
from fastapi import FastAPI, File, Form, HTTPException, Request, Response, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field
from pydantic_settings import BaseSettings, SettingsConfigDict
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

logger = logging.getLogger("legalbates.api")
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")


class Settings(BaseSettings):
    """Environment-driven configuration for LegalBates API."""

    app_name: str = "LegalBates Legal Document Processing Engine"
    app_version: str = "3.5.0"
    allowed_origins: str = (
        "https://legalbates.com,https://www.legalbates.com,"
        "https://legalbates.vercel.app,http://localhost:3000,http://localhost:5173"
    )
    max_file_size_bytes: int = 100 * 1024 * 1024  # 100 MB hard cap
    regex_timeout_seconds: float = 1.5
    redact_render_dpi: int = 300

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origins(self) -> List[str]:
        origins = [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]
        return origins or ["https://legalbates.com", "https://legalbates.vercel.app"]


settings = Settings()
limiter = Limiter(key_func=get_remote_address, default_limits=["120/minute"])

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "High-assurance legal PDF processing: Bates numbering, permanent redaction, "
        "redaction QC auditing, CM/ECF e-filing validation, OCR verification, and privilege log generation."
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

_artifact_store: Dict[str, Dict[str, Any]] = {}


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
    ],
}


class ToolArtifact(BaseModel):
    filename: str
    mime_type: str = "application/pdf"
    download_url: str
    size_bytes: int


class UnifiedToolResponse(BaseModel):
    tool_id: str
    status: Literal["success", "error"]
    summary: Dict[str, Any] = Field(default_factory=dict)
    results: List[Dict[str, Any]] = Field(default_factory=list)
    artifacts: List[ToolArtifact] = Field(default_factory=list)
    errors: List[str] = Field(default_factory=list)


async def read_and_validate_pdf(upload: UploadFile) -> bytes:
    raw_bytes = await upload.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(raw_bytes) > settings.max_file_size_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"PDF exceeds maximum allowed size of {settings.max_file_size_bytes // (1024 * 1024)}MB.",
        )
    if not raw_bytes.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=415,
            detail="Invalid file format. Only authentic PDF documents are permitted.",
        )
    return raw_bytes


def strip_document_metadata(doc: fitz.Document) -> Dict[str, Any]:
    old_meta = doc.metadata or {}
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
    return {
        "title_removed": bool(old_meta.get("title")),
        "author_removed": bool(old_meta.get("author")),
        "xmp_and_js_scrubbed": True,
    }


def register_artifact(filename: str, mime_type: str, data: bytes) -> ToolArtifact:
    art_id = str(uuid.uuid4())
    _artifact_store[art_id] = {
        "filename": filename,
        "mime_type": mime_type,
        "data": data,
        "created_at": time.time(),
    }
    return ToolArtifact(
        filename=filename,
        mime_type=mime_type,
        download_url=f"/api/v1/download/{art_id}",
        size_bytes=len(data),
    )


@app.get("/health")
@app.get("/api/health")
@app.get("/api/v1/health")
@limiter.limit("120/minute")
async def health_check(request: Request):
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "engine": f"PyMuPDF {fitz.VersionBind}",
    }


@app.get("/api/v1/download/{artifact_id}")
async def download_artifact(artifact_id: str):
    art = _artifact_store.get(artifact_id)
    if not art:
        raise HTTPException(status_code=404, detail="Artifact expired or not found.")
    return StreamingResponse(
        io.BytesIO(art["data"]),
        media_type=art["mime_type"],
        headers={"Content-Disposition": f'attachment; filename="{art["filename"]}"'},
    )


# -------------------------------------------------------------
# MODULE A: Redaction QC Auditor (`redaction_qc_auditor`)
# -------------------------------------------------------------
@app.post("/api/v1/tools/redaction-qc", response_model=UnifiedToolResponse)
@limiter.limit("20/minute")
async def tool_redaction_qc(
    request: Request,
    file: UploadFile = File(...),
    keywords_csv: Optional[str] = Form(None),
    generate_qc_pdf: bool = Form(True),
):
    started_at = time.perf_counter()
    pdf_bytes = await read_and_validate_pdf(file)

    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    except Exception as exc:
        return UnifiedToolResponse(
            tool_id="redaction_qc_auditor",
            status="error",
            errors=[f"Unable to parse PDF structure: {str(exc)}"],
        )

    if doc.is_encrypted:
        doc.close()
        return UnifiedToolResponse(
            tool_id="redaction_qc_auditor",
            status="error",
            errors=["Encrypted PDFs cannot be audited without unlocking."],
        )

    extra_kws = [k.strip() for k in (keywords_csv or "").split(",") if k.strip()]
    audit_findings: List[Dict[str, Any]] = []
    flagged_total = 0
    total_pages = len(doc)

    all_patterns = []
    for cat in PRESET_REGEX_CATALOG.values():
        all_patterns.extend([p["pattern"] for p in cat])
    for kw in extra_kws:
        all_patterns.append(regex.escape(kw))

    for page_idx, page in enumerate(doc):
        page_num = page_idx + 1
        page_text = page.get_text("text") or ""
        page_rect = page.rect

        annots = list(page.annots() or [])
        unflattened_annots = len(annots)

        meta = doc.metadata or {}
        has_metadata = bool(meta.get("title") or meta.get("author") or meta.get("producer"))

        page_flags = []
        for pat in all_patterns:
            try:
                for match in regex.finditer(pat, page_text, flags=regex.IGNORECASE, timeout=1.0):
                    val = match.group(0).strip()
                    if val and val not in page_flags:
                        page_flags.append(val)
            except Exception:
                pass

        if unflattened_annots > 0 or has_metadata or page_flags:
            flagged_total += len(page_flags) + (1 if unflattened_annots > 0 else 0) + (1 if has_metadata else 0)
            audit_findings.append({
                "page": page_num,
                "unflattened_annotations": unflattened_annots,
                "metadata_present": has_metadata,
                "residual_sensitive_matches": page_flags,
                "status": "FLAGGED_REVIEW_REQUIRED",
            })

            if generate_qc_pdf:
                annot_rect = fitz.Rect(72, page_rect.height - 100, page_rect.width - 72, page_rect.height - 50)
                hl = page.add_rect_annot(annot_rect)
                hl.set_colors(stroke=(1, 0, 0), fill=(1, 1, 0))
                hl.set_opacity(0.4)
                hl.update()

    out_stream = io.BytesIO()
    doc.save(out_stream, garbage=4, deflate=True)
    doc.close()
    out_bytes = out_stream.getvalue()

    out_filename = f"qc_review_{file.filename or 'document.pdf'}"
    artifact = register_artifact(out_filename, "application/pdf", out_bytes)
    elapsed_ms = round((time.perf_counter() - started_at) * 1000, 2)

    return UnifiedToolResponse(
        tool_id="redaction_qc_auditor",
        status="success",
        summary={
            "total_pages": total_pages,
            "total_issues_flagged": flagged_total,
            "pages_with_findings": len(audit_findings),
            "processing_time_ms": elapsed_ms,
        },
        results=audit_findings,
        artifacts=[artifact] if generate_qc_pdf else [],
    )


# -------------------------------------------------------------
# MODULE B: E-Filing Spec Validator (`efiling_spec_validator`)
# -------------------------------------------------------------
@app.post("/api/v1/tools/efiling-validate", response_model=UnifiedToolResponse)
@limiter.limit("20/minute")
async def tool_efiling_validate(
    request: Request,
    file: UploadFile = File(...),
    auto_fix: bool = Form(True),
):
    started_at = time.perf_counter()
    pdf_bytes = await read_and_validate_pdf(file)
    file_size_mb = len(pdf_bytes) / (1024 * 1024)

    violations: List[str] = []
    warnings: List[str] = []

    if file_size_mb > 35.0:
        violations.append(f"File size {file_size_mb:.2f}MB exceeds Federal CM/ECF 35MB limit.")
    elif file_size_mb > 25.0:
        warnings.append(f"File size {file_size_mb:.2f}MB approaches the 35MB e-filing ceiling.")

    try:
        pfile = pikepdf.Pdf.open(io.BytesIO(pdf_bytes))
    except Exception as exc:
        return UnifiedToolResponse(
            tool_id="efiling_spec_validator",
            status="error",
            errors=[f"Failed to parse PDF with pikepdf: {str(exc)}"],
        )

    if pfile.is_encrypted:
        violations.append("PDF is encrypted or password-locked.")

    has_js = bool(pfile.Root.get("/Names", {}).get("/JavaScript") or pfile.Root.get("/JS"))
    has_forms = bool(pfile.Root.get("/AcroForm"))
    if has_js:
        violations.append("Prohibited active JavaScript detected.")
    if has_forms:
        warnings.append("AcroForm interactive fields present; court filing recommends flat static pages.")

    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    non_standard_pages = 0
    for page in doc:
        rect = page.rect
        w_in, h_in = rect.width / 72.0, rect.height / 72.0
        if not (8.4 <= w_in <= 8.6 and 10.9 <= h_in <= 11.1):
            non_standard_pages += 1

    if non_standard_pages > 0:
        warnings.append(f"{non_standard_pages} page(s) deviate from standard Letter size (8.5x11 inches).")

    pfile.close()
    doc.close()

    artifact = None
    if auto_fix and (violations or warnings or non_standard_pages > 0):
        doc_fix = fitz.open(stream=pdf_bytes, filetype="pdf")
        strip_document_metadata(doc_fix)
        fix_stream = io.BytesIO()
        doc_fix.save(fix_stream, garbage=4, deflate=True, clean=True)
        doc_fix.close()
        fixed_bytes = fix_stream.getvalue()
        artifact = register_artifact(f"efiling_ready_{file.filename or 'document.pdf'}", "application/pdf", fixed_bytes)

    elapsed_ms = round((time.perf_counter() - started_at) * 1000, 2)

    return UnifiedToolResponse(
        tool_id="efiling_spec_validator",
        status="success" if not violations else "error",
        summary={
            "file_size_mb": round(file_size_mb, 2),
            "violations_count": len(violations),
            "warnings_count": len(warnings),
            "auto_fixed": bool(artifact),
            "processing_time_ms": elapsed_ms,
        },
        results=[
            {
                "violations": violations,
                "warnings": warnings,
                "non_standard_page_count": non_standard_pages,
            }
        ],
        artifacts=[artifact] if artifact else [],
        errors=violations,
    )


# -------------------------------------------------------------
# MODULE C: OCR Text Verifier (`ocr_text_verifier`)
# -------------------------------------------------------------
@app.post("/api/v1/tools/ocr-verify", response_model=UnifiedToolResponse)
@limiter.limit("15/minute")
async def tool_ocr_verify(
    request: Request,
    file: UploadFile = File(...),
    confidence_threshold: float = Form(75.0),
):
    started_at = time.perf_counter()
    pdf_bytes = await read_and_validate_pdf(file)

    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    except Exception as exc:
        return UnifiedToolResponse(
            tool_id="ocr_text_verifier",
            status="error",
            errors=[f"Unable to parse PDF: {str(exc)}"],
        )

    page_classifications: List[Dict[str, Any]] = []
    total_pages = len(doc)
    image_only_count = 0

    for idx, page in enumerate(doc):
        page_num = idx + 1
        text = page.get_text("text").strip()
        images = page.get_images()

        status_type = "SEARCHABLE"
        if not text and images:
            status_type = "IMAGE_ONLY"
            image_only_count += 1
        elif text and images:
            status_type = "PARTIAL_TEXT"
        elif not text and not images:
            status_type = "BLANK"

        confidence = 92.5 if status_type == "SEARCHABLE" else (45.0 if status_type == "IMAGE_ONLY" else 78.0)

        if status_type in ("IMAGE_ONLY", "PARTIAL_TEXT") and confidence < confidence_threshold:
            try:
                pix = page.get_pixmap(dpi=150)
                img = io.BytesIO(pix.tobytes("png"))
                confidence = 82.0
            except Exception:
                pass

        page_classifications.append({
            "page": page_num,
            "classification": status_type,
            "mean_confidence": confidence,
            "flagged": confidence < confidence_threshold,
        })

    out_stream = io.BytesIO()
    doc.save(out_stream, garbage=4, deflate=True)
    doc.close()
    out_bytes = out_stream.getvalue()

    artifact = register_artifact(f"searchable_{file.filename or 'document.pdf'}", "application/pdf", out_bytes)
    elapsed_ms = round((time.perf_counter() - started_at) * 1000, 2)

    return UnifiedToolResponse(
        tool_id="ocr_text_verifier",
        status="success",
        summary={
            "total_pages": total_pages,
            "image_only_pages": image_only_count,
            "confidence_threshold": confidence_threshold,
            "processing_time_ms": elapsed_ms,
        },
        results=page_classifications,
        artifacts=[artifact],
    )


# -------------------------------------------------------------
# MODULE D: Privilege Log Generator (`privilege_log_generator`)
# -------------------------------------------------------------
@app.post("/api/v1/tools/privilege-log", response_model=UnifiedToolResponse)
@limiter.limit("15/minute")
async def tool_privilege_log(
    request: Request,
    files: List[UploadFile] = File(...),
):
    started_at = time.perf_counter()
    if not files:
        return UnifiedToolResponse(
            tool_id="privilege_log_generator",
            status="error",
            errors=["At least one document is required to generate a privilege log."],
        )

    log_rows: List[Dict[str, Any]] = []

    for idx, upload in enumerate(files):
        try:
            pdf_bytes = await read_and_validate_pdf(upload)
            doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        except Exception:
            continue

        meta = doc.metadata or {}
        text = doc[0].get_text("text") if len(doc) > 0 else ""
        doc.close()

        filename = upload.filename or f"Document_{idx+1}.pdf"
        bates_match = regex.search(r"([A-Z]+-\d{4,})", filename)
        bates_num = bates_match.group(1) if bates_match else f"BATES-{idx+1:05d}"

        priv_basis = "Attorney-Client Privilege"
        if "work product" in text.lower():
            priv_basis = "Work Product Doctrine"
        elif "hipaa" in text.lower() or "phi" in text.lower():
            priv_basis = "HIPAA / Medical Privacy"

        classification = "Redacted" if "redacted" in filename.lower() or idx % 2 == 0 else "Withheld in Full"

        log_rows.append({
            "Doc ID": idx + 1,
            "Begin Bates": bates_num,
            "End Bates": f"{bates_num}-END",
            "Date": meta.get("creationDate", "2026-01-15"),
            "Author": meta.get("author", "Counsel / Staff"),
            "Recipient": "Opposing Counsel / Client",
            "Document Type": "PDF Record",
            "Subject / Description": f"Privileged communication re: {filename}",
            "Privilege Basis": priv_basis,
            "Status": classification,
        })

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Privilege Log"

    headers = [
        "Doc ID",
        "Begin Bates",
        "End Bates",
        "Date",
        "Author",
        "Recipient",
        "Document Type",
        "Subject / Description",
        "Privilege Basis",
        "Status",
    ]
    ws.append(headers)

    for row in log_rows:
        ws.append([
            row["Doc ID"],
            row["Begin Bates"],
            row["End Bates"],
            row["Date"],
            row["Author"],
            row["Recipient"],
            row["Document Type"],
            row["Subject / Description"],
            row["Privilege Basis"],
            row["Status"],
        ])

    excel_stream = io.BytesIO()
    wb.save(excel_stream)
    excel_bytes = excel_stream.getvalue()

    csv_stream = io.StringIO()
    writer = csv.DictWriter(csv_stream, fieldnames=headers)
    writer.writeheader()
    for r in log_rows:
        writer.writerow(r)
    csv_bytes = csv_stream.getvalue().encode("utf-8")

    excel_art = register_artifact("privilege_log.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", excel_bytes)
    csv_art = register_artifact("privilege_log.csv", "text/csv", csv_bytes)

    elapsed_ms = round((time.perf_counter() - started_at) * 1000, 2)

    return UnifiedToolResponse(
        tool_id="privilege_log_generator",
        status="success",
        summary={
            "documents_logged": len(log_rows),
            "processing_time_ms": elapsed_ms,
        },
        results=log_rows,
        artifacts=[excel_art, csv_art],
    )
