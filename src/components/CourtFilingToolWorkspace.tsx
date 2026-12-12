import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  Scissors,
  Settings,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import {
  clampPaddingDigits,
  MAX_PDF_FILE_SIZE_BYTES,
  validatePdfFile,
  type AuditLogEntry,
} from '../utils/legalWorkflows';
import { generateSampleLegalPdf } from '../utils/pdfEngine';
import {
  DEFAULT_NORMALIZE_MARGINS_OPTIONS,
  DEFAULT_PRIVILEGE_STAMP_OPTIONS,
  DEFAULT_SPLIT_DISCOVERY_OPTIONS,
  applyPrivilegeAndConfidentialityStampsPdf,
  computeSplitRangeSegments,
  getTargetPaperDimensions,
  normalizePdfPageSizeAndMargins,
  resolvePrivilegeBannerText,
  splitDiscoveryPdf,
  type NormalizeMarginsOptions,
  type PrivilegeDesignationPreset,
  type PrivilegePlacement,
  type PrivilegeStampOptions,
  type SplitDiscoveryMode,
  type SplitDiscoveryOptions,
  type TargetCourtPaperSize,
} from '../utils/courtFilingTools';
import {
  RelatedToolsInternalLinks,
  ToolBreadcrumbs,
} from './InternalLinkingSection';

export type SpecializedToolRoute =
  | '/privilege-watermark-pdf'
  | '/split-discovery-pdf'
  | '/normalize-pdf-margins';

interface CourtFilingToolWorkspaceProps {
  route: SpecializedToolRoute;
  onAppendAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
  onNavigateToRoute?: (route: string) => void;
}

interface ActivePdfFile {
  name: string;
  sizeBytes: number;
  pageCount: number;
  bytes: Uint8Array;
  pageDimensions: Array<{ width: number; height: number }>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export const CourtFilingToolWorkspace: React.FC<CourtFilingToolWorkspaceProps> = ({
  route,
  onAppendAuditLog,
  onNavigateToRoute,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlsRef = useRef<string[]>([]);

  const [activeFile, setActiveFile] = useState<ActivePdfFile | null>(null);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [downloads, setDownloads] = useState<Array<{ name: string; url: string }>>([]);

  // Tool states
  const [privilegeOptions, setPrivilegeOptions] = useState<PrivilegeStampOptions>(
    DEFAULT_PRIVILEGE_STAMP_OPTIONS
  );
  const [splitOptions, setSplitOptions] = useState<SplitDiscoveryOptions>(
    DEFAULT_SPLIT_DISCOVERY_OPTIONS
  );
  const [normalizeOptions, setNormalizeOptions] = useState<NormalizeMarginsOptions>(
    DEFAULT_NORMALIZE_MARGINS_OPTIONS
  );

  const registerUrl = (url: string) => {
    objectUrlsRef.current.push(url);
    return url;
  };

  const revokeUrls = useCallback(() => {
    for (const url of objectUrlsRef.current) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore
      }
    }
    objectUrlsRef.current = [];
    setDownloads([]);
  }, []);

  const inspectAndLoadPdfBytes = useCallback(
    async (bytes: Uint8Array, name: string) => {
      const pdfDoc = await PDFDocument.load(bytes);
      const pages = pdfDoc.getPages();
      const pageDimensions = pages.map((p) => {
        const s = p.getSize();
        return { width: Math.round(s.width), height: Math.round(s.height) };
      });
      setActiveFile({
        name,
        sizeBytes: bytes.byteLength,
        pageCount: pages.length,
        bytes,
        pageDimensions,
      });
    },
    []
  );

  const loadSampleDocument = useCallback(async () => {
    setIsProcessing(true);
    setErrorMessage(null);
    revokeUrls();
    try {
      const sampleBytes = await generateSampleLegalPdf();
      await inspectAndLoadPdfBytes(
        sampleBytes,
        '01_Apex_Litigation_Discovery_and_HIPAA_Bundle.pdf'
      );
      setStatusMessage(
        'Loaded 3-page sample litigation discovery PDF locally in browser memory.'
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to generate sample PDF.'
      );
    } finally {
      setIsProcessing(false);
    }
  }, [inspectAndLoadPdfBytes, revokeUrls]);

  useEffect(() => {
    loadSampleDocument();
    return () => {
      revokeUrls();
    };
  }, [route, loadSampleDocument, revokeUrls]);

  const handleFileUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const file = fileList[0];
    setErrorMessage(null);
    setIsProcessing(true);
    revokeUrls();

    try {
      if (file.size > MAX_PDF_FILE_SIZE_BYTES) {
        setErrorMessage('File exceeds the 50 MB local browser limit.');
        return;
      }
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const validation = validatePdfFile(file.name, file.size, bytes.slice(0, 8));
      if (!validation.valid) {
        setErrorMessage(validation.error || 'Invalid PDF file.');
        return;
      }
      await inspectAndLoadPdfBytes(bytes, file.name);
      setStatusMessage(
        `Loaded "${file.name}" (${formatBytes(file.size)}) locally in browser.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to parse uploaded PDF.'
      );
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const splitSegmentsPreview = useMemo(() => {
    if (!activeFile) return [];
    return computeSplitRangeSegments(activeFile.pageCount, splitOptions);
  }, [activeFile, splitOptions]);

  const handleExecuteTool = async () => {
    if (!activeFile) {
      setErrorMessage('Please load a PDF file first.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    revokeUrls();

    try {
      if (route === '/privilege-watermark-pdf') {
        const result = await applyPrivilegeAndConfidentialityStampsPdf(
          activeFile.bytes,
          privilegeOptions
        );
        const outName = `privileged_${activeFile.name}`;
        const blob = new Blob([new Uint8Array(result.bytes)], { type: 'application/pdf' });
        const url = registerUrl(URL.createObjectURL(blob));
        setDownloads([{ name: outName, url }]);

        const a = document.createElement('a');
        a.href = url;
        a.download = outName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        const batesNote =
          result.firstBates && result.lastBates
            ? ` • Bates: ${result.firstBates}..${result.lastBates}`
            : '';
        setStatusMessage(
          `Stamped "${result.bannerText}" across ${result.pageCount} pages${batesNote}.`
        );

        onAppendAuditLog({
          operation: 'Bates Stamping',
          fileName: outName,
          pageCount: result.pageCount,
          summary: `Stamped protective designation "${result.bannerText}" (${privilegeOptions.placement}).`,
          batesRange:
            result.firstBates && result.lastBates
              ? `${result.firstBates}..${result.lastBates}`
              : undefined,
          metadataStripped: privilegeOptions.sanitizeMetadata,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      } else if (route === '/split-discovery-pdf') {
        const parts = await splitDiscoveryPdf(activeFile.bytes, splitOptions);
        const generatedDownloads: Array<{ name: string; url: string }> = [];

        for (const part of parts) {
          const blob = new Blob([new Uint8Array(part.bytes)], { type: 'application/pdf' });
          const url = registerUrl(URL.createObjectURL(blob));
          generatedDownloads.push({ name: part.segment.fileName, url });

          const a = document.createElement('a');
          a.href = url;
          a.download = part.segment.fileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }

        setDownloads(generatedDownloads);
        setStatusMessage(
          `Split "${activeFile.name}" (${activeFile.pageCount} pages) into ${parts.length} standalone production PDFs.`
        );

        onAppendAuditLog({
          operation: 'Bates Stamping',
          fileName: `${activeFile.name} (${parts.length} split volumes)`,
          pageCount: activeFile.pageCount,
          summary: `Split production into ${parts.length} volumes (${parts[0]?.segment.volumeLabel}..${
            parts[parts.length - 1]?.segment.volumeLabel
          }).`,
          metadataStripped: splitOptions.sanitizeMetadata,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      } else if (route === '/normalize-pdf-margins') {
        const result = await normalizePdfPageSizeAndMargins(
          activeFile.bytes,
          normalizeOptions
        );
        const outName = `normalized_letter_${activeFile.name}`;
        const blob = new Blob([new Uint8Array(result.bytes)], { type: 'application/pdf' });
        const url = registerUrl(URL.createObjectURL(blob));
        setDownloads([{ name: outName, url }]);

        const a = document.createElement('a');
        a.href = url;
        a.download = outName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        setStatusMessage(
          `Normalized ${result.pageCount} pages to ${result.targetDimensions.label} with ${normalizeOptions.safeMarginPt}pt safe Bates margins.`
        );

        onAppendAuditLog({
          operation: 'Metadata Sanitization',
          fileName: outName,
          pageCount: result.pageCount,
          summary: `Normalized page geometry to ${result.targetDimensions.label} (${normalizeOptions.safeMarginPt}pt margin).`,
          metadataStripped: normalizeOptions.sanitizeMetadata,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'PDF processing failed.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const heroMeta = useMemo(() => {
    if (route === '/privilege-watermark-pdf') {
      return {
        badge: 'Privilege & Protective Order Designation',
        title: 'Stamp Privilege & Confidentiality Banners Across PDFs Locally',
        subtitle:
          'Batch-apply protective order headers, Attorneys’ Eyes Only designations, and Attorney-Client Privilege watermarks with sequential Bates numbering in your browser.',
        cta: 'Apply Privilege Stamps & Download PDF',
        icon: <ShieldAlert className="w-3.5 h-3.5" />,
      };
    }
    if (route === '/split-discovery-pdf') {
      return {
        badge: 'Discovery Volume Splitter',
        title: 'Split Large Discovery Productions by Bates Range or Bookmarks',
        subtitle:
          'Break multi-document discovery productions into individual court exhibit files by page interval, custom page ranges, or single-page volumes locally in your browser.',
        cta: 'Split Production & Download PDFs',
        icon: <Scissors className="w-3.5 h-3.5" />,
      };
    }
    return {
      badge: 'Court E-Filing Geometry Normalizer',
      title: 'Standardize Mixed PDF Page Sizes & Add Safe Bates Margins',
      subtitle:
        'Safely resize mixed discovery scans, receipts, and A4/Legal pages onto standard US Letter (8.5×11 in) with protected margins so Bates stamps never overlap body text.',
      cta: 'Normalize Margins & Download PDF',
      icon: <Maximize2 className="w-3.5 h-3.5" />,
    };
  }, [route]);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) {
          setIsDragOver(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        handleFileUpload(e.dataTransfer.files);
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={(e) => handleFileUpload(e.target.files)}
        className="sr-only"
        aria-label="Upload PDF File"
      />

      <div className="mb-6">
        <ToolBreadcrumbs route={route} onNavigate={onNavigateToRoute} />
      </div>

      {/* Centered Hero */}
      <section className="text-center max-w-5xl mx-auto mb-11">
        <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-widest text-[#2563EB] bg-blue-50 border border-blue-200 px-3 py-1 rounded-md mb-3">
          {heroMeta.icon}
          <span>{heroMeta.badge}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#0F172A] tracking-tight">
          {heroMeta.title}
        </h1>
        <p className="text-base sm:text-lg text-slate-600 mt-4 leading-relaxed">
          {heroMeta.subtitle}
        </p>

        {(errorMessage || statusMessage) && (
          <div className="mt-6 max-w-3xl mx-auto space-y-2 text-left">
            {errorMessage && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-900"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                  <span className="font-medium">{errorMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorMessage(null)}
                  className="text-xs font-semibold underline hover:text-red-700"
                >
                  Dismiss
                </button>
              </div>
            )}

            {statusMessage && (
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 shadow-2xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0" />
                  <span className="font-medium text-slate-800">{statusMessage}</span>
                </div>
                {downloads.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3">
                    {downloads.map((d) => (
                      <a
                        key={d.url}
                        href={d.url}
                        download={d.name}
                        title={`Download ${d.name}`}
                        className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{d.name}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Two-Column Tool Workspace */}
      <section aria-label={heroMeta.title} className="pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Dropzone + Active Document Inspection Card */}
          <div className="lg:col-span-6 space-y-6">
            <div
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label="Drag and drop a PDF file here or click to browse"
              className={`flex flex-col items-center justify-center text-center bg-white border-2 border-dashed rounded-2xl px-8 py-12 transition-colors cursor-pointer ${
                isDragOver
                  ? 'border-[#2563EB] bg-blue-50/40'
                  : 'border-slate-300 hover:border-[#2563EB]'
              }`}
            >
              <Upload className="w-10 h-10 text-slate-400 stroke-[1.75] mb-3" />
              <p className="text-lg font-medium text-[#0F172A]">Drag &amp; drop a PDF file here</p>
              <p className="text-sm text-slate-600 mt-1.5">
                Up to 50MB • No server upload • Processed locally
              </p>
            </div>

            {/* Active Document Summary Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-5 h-5 text-[#2563EB] shrink-0" />
                  <h2 className="text-lg font-bold text-[#0F172A] truncate">
                    {activeFile ? activeFile.name : 'No PDF Loaded'}
                  </h2>
                </div>
                {activeFile && (
                  <span className="text-xs font-mono font-semibold text-[#2563EB] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md shrink-0 tabular-nums">
                    {activeFile.pageCount} Pages • {formatBytes(activeFile.sizeBytes)}
                  </span>
                )}
              </div>

              {activeFile && (
                <div className="p-4 bg-[#F8FAFC] border border-slate-200 rounded-xl space-y-2.5 text-xs">
                  {route === '/privilege-watermark-pdf' && (
                    <>
                      <div className="font-semibold text-slate-800">
                        Live Privilege Designation Preview
                      </div>
                      <div className="p-3 bg-white border border-slate-200 rounded-lg font-mono text-center text-[#0F172A] font-semibold tracking-wide">
                        {resolvePrivilegeBannerText(privilegeOptions)}
                      </div>
                      <div className="flex items-center justify-between text-slate-600">
                        <span>Placement: {privilegeOptions.placement}</span>
                        <span>
                          {privilegeOptions.includeBatesNumber
                            ? `Bates: ${privilegeOptions.batesPrefix}${String(
                                privilegeOptions.batesStartNumber
                              ).padStart(privilegeOptions.batesPadding, '0')}`
                            : 'Bates Disabled'}
                        </span>
                      </div>
                    </>
                  )}

                  {route === '/split-discovery-pdf' && (
                    <>
                      <div className="flex items-center justify-between font-semibold text-slate-800">
                        <span>Planned Output Volumes ({splitSegmentsPreview.length})</span>
                        <span className="font-mono text-[#2563EB]">
                          {activeFile.pageCount} Total Pages
                        </span>
                      </div>
                      <div className="divide-y divide-slate-100 bg-white border border-slate-200 rounded-lg max-h-40 overflow-y-auto">
                        {splitSegmentsPreview.map((seg) => (
                          <div
                            key={seg.volumeLabel}
                            className="px-3 py-1.5 flex items-center justify-between"
                          >
                            <span className="font-mono font-semibold text-slate-900">
                              {seg.fileName}
                            </span>
                            <span className="text-slate-600 font-mono">
                              {seg.startPage === seg.endPage
                                ? `Page ${seg.startPage}`
                                : `Pages ${seg.startPage}–${seg.endPage}`}{' '}
                              ({seg.pageCount} pg)
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {route === '/normalize-pdf-margins' && (
                    <>
                      <div className="flex items-center justify-between font-semibold text-slate-800">
                        <span>Source Page Geometry Inspection</span>
                        <span className="font-mono text-[#2563EB]">
                          Target: {getTargetPaperDimensions(normalizeOptions.targetPaperSize).label}
                        </span>
                      </div>
                      <div className="divide-y divide-slate-100 bg-white border border-slate-200 rounded-lg max-h-40 overflow-y-auto">
                        {activeFile.pageDimensions.map((dim, i) => (
                          <div
                            key={i}
                            className="px-3 py-1.5 flex items-center justify-between font-mono"
                          >
                            <span className="text-slate-800">Page {i + 1}</span>
                            <span className="text-slate-600">
                              {dim.width}×{dim.height} pt → Normalized with{' '}
                              {normalizeOptions.safeMarginPt}pt margin
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#2563EB] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Select Different PDF</span>
                </button>
                <button
                  type="button"
                  onClick={loadSampleDocument}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reload Sample PDF</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Processing Options Card */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-7 shadow-2xs space-y-6">
            <div className="flex items-center gap-2.5">
              <Settings className="w-5 h-5 text-[#2563EB]" />
              <h2 className="text-xl font-bold text-[#0F172A]">Processing Options</h2>
            </div>

            {route === '/privilege-watermark-pdf' && (
              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="privilege-preset-select"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Protective Order / Privilege Designation
                  </label>
                  <select
                    id="privilege-preset-select"
                    value={privilegeOptions.preset}
                    onChange={(e) =>
                      setPrivilegeOptions((prev) => ({
                        ...prev,
                        preset: e.target.value as PrivilegeDesignationPreset,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="confidential-protective-order">
                      CONFIDENTIAL — SUBJECT TO PROTECTIVE ORDER
                    </option>
                    <option value="attorneys-eyes-only">
                      HIGHLY CONFIDENTIAL — ATTORNEYS&apos; EYES ONLY
                    </option>
                    <option value="attorney-client-privileged">
                      PRIVILEGED &amp; CONFIDENTIAL — ATTORNEY-CLIENT COMMUNICATION
                    </option>
                    <option value="work-product-doctrine">
                      PROTECTED ATTORNEY WORK PRODUCT — DO NOT DISCLOSE
                    </option>
                    <option value="custom">Custom Protective Banner Text...</option>
                  </select>
                </div>

                {privilegeOptions.preset === 'custom' && (
                  <div>
                    <label
                      htmlFor="custom-privilege-banner"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Custom Banner Text
                    </label>
                    <input
                      id="custom-privilege-banner"
                      type="text"
                      value={privilegeOptions.customBannerText}
                      onChange={(e) =>
                        setPrivilegeOptions((prev) => ({
                          ...prev,
                          customBannerText: e.target.value,
                        }))
                      }
                      className="w-full px-4 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                )}

                <div>
                  <span className="block text-sm font-medium text-slate-700 mb-2">
                    Stamp Placement
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        { value: 'bottom-banner' as PrivilegePlacement, label: 'Bottom Footer' },
                        {
                          value: 'top-and-bottom-banner' as PrivilegePlacement,
                          label: 'Header & Footer',
                        },
                        {
                          value: 'diagonal-watermark' as PrivilegePlacement,
                          label: 'Diagonal Watermark',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setPrivilegeOptions((prev) => ({ ...prev, placement: opt.value }))
                        }
                        className={`px-3 py-2 text-xs font-semibold border rounded-xl transition-colors ${
                          privilegeOptions.placement === opt.value
                            ? 'bg-[#2563EB] text-white border-[#2563EB]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-[#F8FAFC]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-4">
                  <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={privilegeOptions.includeBatesNumber}
                      onChange={(e) =>
                        setPrivilegeOptions((prev) => ({
                          ...prev,
                          includeBatesNumber: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded border-slate-300 accent-[#2563EB]"
                    />
                    <span className="text-sm font-medium text-slate-900">
                      Include Sequential Bates Numbering alongside Privilege Banner
                    </span>
                  </label>

                  {privilegeOptions.includeBatesNumber && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pl-6">
                      <div>
                        <label
                          htmlFor="priv-bates-prefix"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Bates Prefix
                        </label>
                        <input
                          id="priv-bates-prefix"
                          type="text"
                          value={privilegeOptions.batesPrefix}
                          onChange={(e) =>
                            setPrivilegeOptions((prev) => ({
                              ...prev,
                              batesPrefix: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="priv-bates-start"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Start Number
                        </label>
                        <input
                          id="priv-bates-start"
                          type="number"
                          min={1}
                          value={privilegeOptions.batesStartNumber}
                          onChange={(e) =>
                            setPrivilegeOptions((prev) => ({
                              ...prev,
                              batesStartNumber: Math.max(
                                1,
                                parseInt(e.target.value || '1', 10)
                              ),
                            }))
                          }
                          className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="priv-bates-pad"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Zero Padding (3–8)
                        </label>
                        <input
                          id="priv-bates-pad"
                          type="number"
                          min={3}
                          max={8}
                          value={privilegeOptions.batesPadding}
                          onChange={(e) =>
                            setPrivilegeOptions((prev) => ({
                              ...prev,
                              batesPadding: clampPaddingDigits(
                                parseInt(e.target.value || '5', 10)
                              ),
                            }))
                          }
                          className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {route === '/split-discovery-pdf' && (
              <div className="space-y-5">
                <div>
                  <span className="block text-sm font-medium text-slate-700 mb-2">
                    Split Method
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        { value: 'fixed-interval' as SplitDiscoveryMode, label: 'Every N Pages' },
                        { value: 'custom-ranges' as SplitDiscoveryMode, label: 'Custom Ranges' },
                        { value: 'single-pages' as SplitDiscoveryMode, label: '1 Page Per File' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setSplitOptions((prev) => ({ ...prev, mode: opt.value }))
                        }
                        className={`px-3 py-2 text-xs font-semibold border rounded-xl transition-colors ${
                          splitOptions.mode === opt.value
                            ? 'bg-[#2563EB] text-white border-[#2563EB]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-[#F8FAFC]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {splitOptions.mode === 'fixed-interval' && (
                  <div>
                    <label
                      htmlFor="split-pages-per-file"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Pages Per Output Volume
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease Pages Per File"
                        onClick={() =>
                          setSplitOptions((prev) => ({
                            ...prev,
                            pagesPerFile: Math.max(1, prev.pagesPerFile - 1),
                          }))
                        }
                        className="w-10 h-10 flex items-center justify-center border border-slate-200 rounded-xl bg-white hover:bg-slate-50"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <input
                        id="split-pages-per-file"
                        type="number"
                        min={1}
                        value={splitOptions.pagesPerFile}
                        onChange={(e) =>
                          setSplitOptions((prev) => ({
                            ...prev,
                            pagesPerFile: Math.max(1, parseInt(e.target.value || '1', 10)),
                          }))
                        }
                        className="w-20 h-10 text-center text-sm font-semibold bg-white border border-slate-200 rounded-xl"
                      />
                      <button
                        type="button"
                        aria-label="Increase Pages Per File"
                        onClick={() =>
                          setSplitOptions((prev) => ({
                            ...prev,
                            pagesPerFile: prev.pagesPerFile + 1,
                          }))
                        }
                        className="w-10 h-10 flex items-center justify-center border border-slate-200 rounded-xl bg-white hover:bg-slate-50"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {splitOptions.mode === 'custom-ranges' && (
                  <div>
                    <label
                      htmlFor="split-custom-ranges"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Page Ranges (Comma-Separated)
                    </label>
                    <input
                      id="split-custom-ranges"
                      type="text"
                      value={splitOptions.customRangesInput}
                      onChange={(e) =>
                        setSplitOptions((prev) => ({
                          ...prev,
                          customRangesInput: e.target.value,
                        }))
                      }
                      placeholder="1-2, 3"
                      className="w-full px-4 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="split-output-prefix"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Output Bates / Volume Prefix
                    </label>
                    <input
                      id="split-output-prefix"
                      type="text"
                      value={splitOptions.outputPrefix}
                      onChange={(e) =>
                        setSplitOptions((prev) => ({
                          ...prev,
                          outputPrefix: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="split-start-vol"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Starting Volume Number
                    </label>
                    <input
                      id="split-start-vol"
                      type="number"
                      min={1}
                      value={splitOptions.startVolumeNumber}
                      onChange={(e) =>
                        setSplitOptions((prev) => ({
                          ...prev,
                          startVolumeNumber: Math.max(
                            1,
                            parseInt(e.target.value || '1', 10)
                          ),
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>
              </div>
            )}

            {route === '/normalize-pdf-margins' && (
              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="target-court-paper-size"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Target Court Filing Paper Size
                  </label>
                  <select
                    id="target-court-paper-size"
                    value={normalizeOptions.targetPaperSize}
                    onChange={(e) =>
                      setNormalizeOptions((prev) => ({
                        ...prev,
                        targetPaperSize: e.target.value as TargetCourtPaperSize,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="us-letter">US Letter (8.5 × 11 in / 612 × 792 pt)</option>
                    <option value="us-legal">US Legal (8.5 × 14 in / 612 × 1008 pt)</option>
                    <option value="iso-a4">ISO A4 (210 × 297 mm / 595 × 842 pt)</option>
                  </select>
                </div>

                <div>
                  <span className="block text-sm font-medium text-slate-700 mb-2">
                    Protected Bates &amp; Header Margin Padding
                  </span>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { pt: 36, label: '0.5 in (36 pt)' },
                      { pt: 48, label: '0.67 in (48 pt)' },
                      { pt: 72, label: '1.0 in (72 pt)' },
                    ].map((opt) => (
                      <button
                        key={opt.pt}
                        type="button"
                        onClick={() =>
                          setNormalizeOptions((prev) => ({ ...prev, safeMarginPt: opt.pt }))
                        }
                        className={`px-3 py-2 text-xs font-semibold border rounded-xl transition-colors ${
                          normalizeOptions.safeMarginPt === opt.pt
                            ? 'bg-[#2563EB] text-white border-[#2563EB]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-[#F8FAFC]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 pt-2">
                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={normalizeOptions.preserveAspectRatio}
                      onChange={(e) =>
                        setNormalizeOptions((prev) => ({
                          ...prev,
                          preserveAspectRatio: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded border-slate-300 accent-[#2563EB]"
                    />
                    <span className="text-sm font-medium text-slate-900">
                      Preserve Original Aspect Ratio (Center without distortion)
                    </span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={normalizeOptions.drawSubtleBatesMarginGuide}
                      onChange={(e) =>
                        setNormalizeOptions((prev) => ({
                          ...prev,
                          drawSubtleBatesMarginGuide: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded border-slate-300 accent-[#2563EB]"
                    />
                    <span className="text-sm font-medium text-slate-900">
                      Draw Subtle Safe-Margin Frame Border around Normalized Content
                    </span>
                  </label>
                </div>
              </div>
            )}

            {/* Primary Export Action */}
            <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
              <button
                type="button"
                onClick={handleExecuteTool}
                disabled={!activeFile || isProcessing}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#2563EB] rounded-xl hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-600 disabled:border disabled:border-slate-300 disabled:cursor-not-allowed transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>{heroMeta.cta}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 sm:p-8 mt-4">
        <RelatedToolsInternalLinks
          route={route}
          onNavigate={onNavigateToRoute}
          heading="Related Legal & Discovery PDF Tools"
        />
      </section>
    </div>
  );
};
