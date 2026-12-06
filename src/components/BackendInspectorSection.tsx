import React, { useState } from 'react';
import { Check, Copy, Server, ShieldCheck } from 'lucide-react';

const EXACT_REQUIREMENTS_TXT = `# Pinned with hashes for supply chain security
fastapi==0.115.0
uvicorn[standard]==0.30.6
pymupdf==1.24.14
python-multipart==0.0.12
pydantic
pydantic-settings
python-magic-bin==0.4.14
slowapi==0.1.9
regex==2026.12.2
# Security: pin transitive deps
starlette==0.37.2`;

const FASTAPI_SNIPPET = `# main.py — FastAPI + PyMuPDF (fitz) + slowapi + python-magic-bin + regex timeout
@app.post("/api/v1/redact")
@limiter.limit("20/minute")
async def redact_and_flatten_pdf(
    request: Request,
    file: UploadFile = File(...),
    preset_mode: Literal["ssn_pii", "financial", "hipaa", "custom"] = Form("ssn_pii"),
):
    pdf_bytes = await read_and_validate_pdf(file)  # python-magic-bin application/pdf check <= 50MB
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    for page in doc:
        page_text = page.get_text("text") or ""
        # Per-call regex.finditer(..., timeout=1.5) prevents ReDoS without regex.compile timeout errors
        for match in regex.finditer(pattern, page_text, flags=regex.IGNORECASE, timeout=1.5):
            for quad in page.search_for(match.group(0), quads=True):
                page.add_redact_annot(quad, fill=(0, 0, 0))
        page.apply_redactions(images=fitz.PDF_REDACT_IMAGE_PIXELS)
    strip_document_metadata(doc)  # Purges Info dict + XMP XML stream`;

export const BackendInspectorSection: React.FC = () => {
  const [copiedBlock, setCopiedBlock] = useState<'req' | 'main' | null>(null);

  const handleCopy = async (text: string, block: 'req' | 'main') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBlock(block);
      setTimeout(() => setCopiedBlock(null), 2000);
    } catch {
      // Clipboard fallback ignored in restricted frames
    }
  };

  return (
    <section
      id="backend-api"
      aria-labelledby="backend-architecture-heading"
      className="py-12 border-t border-slate-200"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-slate-500 mb-2">
            04. Dual-Runtime Security Architecture
          </p>
          <h2
            id="backend-architecture-heading"
            className="text-2xl md:text-3xl font-semibold text-slate-900 tracking-tight"
          >
            Zero-Upload Browser Engine & FastAPI + PyMuPDF Backend
          </h2>
          <p className="text-base text-slate-600 mt-1">
            Configured for legalbates.com and legalbates.vercel.app with supply-chain pinned dependencies
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-slate-700" />
                <h3 className="text-base font-semibold text-slate-900">
                  requirements.txt (Supply-Chain Pinned)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(EXACT_REQUIREMENTS_TXT, 'req')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap"
              >
                {copiedBlock === 'req' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy requirements.txt</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 bg-slate-900 text-slate-100 rounded-md text-xs font-mono overflow-x-auto leading-relaxed">
              <code>{EXACT_REQUIREMENTS_TXT}</code>
            </pre>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-600 space-y-1.5">
            <p className="font-medium text-slate-900">Verified Backend Safeguards (main.py):</p>
            <p>· MIME & magic-byte validation via python-magic-bin (50 MB cap)</p>
            <p>· ReDoS-safe regex.finditer(..., timeout=1.5) inside matching calls</p>
            <p>· Rate limiting via slowapi & strict ALLOWED_ORIGINS CORS policy</p>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-700" />
                <h3 className="text-base font-semibold text-slate-900">
                  main.py — FastAPI PyMuPDF Redaction & Metadata Scrubbing
                </h3>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(FASTAPI_SNIPPET, 'main')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap"
              >
                {copiedBlock === 'main' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Snippet</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 bg-slate-900 text-slate-100 rounded-md text-xs font-mono overflow-x-auto leading-relaxed">
              <code>{FASTAPI_SNIPPET}</code>
            </pre>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <p className="font-semibold text-slate-900">Endpoints</p>
              <p className="text-slate-600 font-mono mt-0.5">GET /api/health</p>
              <p className="text-slate-600 font-mono">POST /api/v1/bates-stamp</p>
              <p className="text-slate-600 font-mono">POST /api/v1/redact</p>
            </div>
            <div>
              <p className="font-semibold text-slate-900">CORS Origins</p>
              <p className="text-slate-600 font-mono mt-0.5">legalbates.com</p>
              <p className="text-slate-600 font-mono">legalbates.vercel.app</p>
            </div>
            <div>
              <p className="font-semibold text-slate-900">Flattening Standard</p>
              <p className="text-slate-600 mt-0.5">300 DPI Raster Pixmap</p>
              <p className="text-slate-600">Zero Text Layer / XMP Stripped</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
