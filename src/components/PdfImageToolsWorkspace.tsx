/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Copy,
  Download,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  Layers,
  Lock,
  PenTool,
  RotateCcw,
  RotateCw,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import {
  annotateEditPdf,
  applyPageNumbersToPdf,
  applyWatermarkToPdf,
  buildWordDocxFromPageTexts,
  bundleSplitPdfsIntoZip,
  compareTwoPdfPageTexts,
  computeResizedImageDimensions,
  convertImagesToFormattedPdf,
  convertPdfTextToExcelCsv,
  convertPdfTextToMarkdown,
  convertPdfToArchivalPdfA,
  cropPdfPages,
  executeSplitPdfTool,
  extractTextFromOfficeOrMarkupBytes,
  formatPageNumberLabel,
  getPdfResizePaperDimensions,
  mergeMultiplePdfs,
  organizeAndRotatePdfPages,
  PDF_IMAGE_TOOLS_SEO_REGISTRY,
  processPdfForms,
  protectPdfDocument,
  renderTextLinesToFormattedPdf,
  repairPdfStructure,
  resizePdfVectorPages,
  signPdfDocument,
  summarizePdfTextExtractive,
  translatePdfPageTextsOffline,
  unlockPdfRestrictions,
  type AddPageNumbersConfig,
  type EmbeddedImagePdfItem,
  type ImageResizeConfig,
  type ImageResizeMode,
  type ImageResizePresetId,
  type ImagesToPdfConfig,
  type ImagesToPdfMargin,
  type ImagesToPdfOrientation,
  type ImagesToPdfPageSize,
  type PageNumberFormat,
  type PageNumberPosition,
  type PageOrganizationSpec,
  type PdfAnnotationEditConfig,
  type PdfCompressionDpi,
  type PdfCropMarginsPt,
  type PdfFormFieldEntry,
  type PdfImageToolRoute,
  type PdfImageToolSeoConfig,
  type PdfResizeOptions,
  type PdfResizeTargetPaper,
  type PdfWatermarkConfig,
  type SplitPdfToolMode,
  type SupportedTranslationLang,
} from '../utils/pdfImageUtilities';
import {
  buildResizedOutputFileName,
  bundleResizedImagesZip,
  DEFAULT_IMAGE_RESIZER_OPTIONS,
  findQualityForTargetMaxBytes,
  IMAGE_RESIZER_PRESETS,
  resolveOutputMimeAndExtension,
  resolveResizedDimensions,
  type ImageResizerMode,
  type ImageResizerOptions,
  type ImageResizerOutputFormat,
  type ImageResizerPresetId,
} from '../utils/imageResizer';
import { IMAGE_RESIZER_RELATED_TOOLS } from '../data/toolsRegistry';
import { buildStoreZipArchive, validateEvidenceImageFile } from '../utils/evidencePhotoPrep';
import {
  generateSampleLegalPdf,
  generateSecondaryDiscoveryPdf,
  loadPdfJsDocument,
} from '../utils/pdfEngine';
import { validatePdfFile, type AuditLogEntry } from '../utils/legalWorkflows';

interface PdfImageToolsWorkspaceProps {
  route: PdfImageToolRoute;
  onAppendAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
  onNavigateToRoute?: (route: string) => void;
}

interface PdfQueueFile {
  id: string;
  fileName: string;
  sizeBytes: number;
  pageCount: number;
  firstPageSize: { width: number; height: number };
  bytes: Uint8Array;
  extractedPageTexts: string[];
}

interface ImageQueueFile {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  dataUrl: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const b64 = dataUrl.split(',')[1] || '';
  const bin = window.atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

const IMAGE_TOOL_ROUTES = new Set<PdfImageToolRoute>([
  '/jpg-to-pdf',
  '/images-to-pdf',
  '/scan-to-pdf',
  '/image-resizer',
  '/png-to-jpg',
]);

const OFFICE_TO_PDF_ROUTES = new Set<PdfImageToolRoute>([
  '/word-to-pdf',
  '/powerpoint-to-pdf',
  '/excel-to-pdf',
  '/html-to-pdf',
]);

async function extractPageTextsViaPdfJs(pdfBytes: Uint8Array): Promise<string[]> {
  try {
    const proxy = await loadPdfJsDocument(pdfBytes);
    const pages: string[] = [];
    for (let p = 1; p <= proxy.numPages; p++) {
      const page = await proxy.getPage(p);
      const tc = await page.getTextContent();
      const strings = (tc.items as Array<{ str?: string }>)
        .map((item) => item.str || '')
        .filter(Boolean);
      pages.push(strings.join(' ').replace(/\s+/g, ' ').trim());
    }
    return pages.length > 0 ? pages : ['Sample discovery page text extracted locally.'];
  } catch {
    return [
      'UNITED STATES DISTRICT COURT — STIPULATED DISCOVERY EXHIBIT',
      'CONFIDENTIAL Case No. 2:26-cv-04192 — Financial & Medical Record Production.',
    ];
  }
}

async function generateSampleImageQueue(): Promise<ImageQueueFile[]> {
  const specs = [
    {
      name: 'Exhibit_Photo_01_Site_Inspection.png',
      mime: 'image/png',
      w: 1600,
      h: 1200,
      accent: '#1E40AF',
      title: 'SAMPLE IMAGE 01 — SITE INSPECTION RECORD',
    },
    {
      name: 'Exhibit_Photo_02_Document_Scan.jpg',
      mime: 'image/jpeg',
      w: 1400,
      h: 1050,
      accent: '#0F172A',
      title: 'SAMPLE IMAGE 02 — HIGH-RES DOCUMENT SCAN',
    },
  ];

  const list: ImageQueueFile[] = [];
  for (let i = 0; i < specs.length; i++) {
    const s = specs[i];
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = s.accent;
    ctx.fillRect(32, 32, canvas.width - 64, 72);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(s.title, 52, 75);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(52, 132, canvas.width - 104, 410);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(52, 132, canvas.width - 104, 410);

    ctx.fillStyle = '#2563EB';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${s.w} × ${s.h} px`, canvas.width / 2, 330);
    ctx.fillStyle = '#475569';
    ctx.font = '15px monospace';
    ctx.fillText(s.name, canvas.width / 2, 368);
    ctx.textAlign = 'left';

    const dataUrl = canvas.toDataURL(s.mime, 0.9);
    const bytes = dataUrlToBytes(dataUrl);
    list.push({
      id: `sample-img-${i + 1}`,
      fileName: s.name,
      mimeType: s.mime,
      sizeBytes: bytes.byteLength,
      width: s.w,
      height: s.h,
      dataUrl,
    });
  }
  return list;
}

async function compressAndResizePdfWithCanvasDpi(
  sourceBytes: Uint8Array,
  options: PdfResizeOptions
): Promise<{ pdfBytes: Uint8Array; pageCount: number; targetPaperLabel: string }> {
  if (options.compressionDpi === 'none') {
    return resizePdfVectorPages(sourceBytes, {
      targetPaper: options.targetPaper,
      customScalePercent: options.customScalePercent,
      marginInches: options.marginInches,
    });
  }

  const proxy = await loadPdfJsDocument(sourceBytes);
  const outDoc = await PDFDocument.create();
  const dpi = Number(options.compressionDpi) || 150;
  const renderScale = dpi / 72;
  const jpegQuality = dpi <= 120 ? 0.62 : dpi <= 150 ? 0.68 : dpi <= 180 ? 0.74 : dpi <= 200 ? 0.78 : 0.86;
  const marginPt = Math.max(0, Math.min(72, Number(options.marginInches) * 72));
  let targetPaperLabel = 'US Letter (8.5 × 11 in)';

  for (let p = 1; p <= proxy.numPages; p++) {
    const page = await proxy.getPage(p);
    const baseVp = page.getViewport({ scale: 1 });
    const renderVp = page.getViewport({ scale: renderScale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(renderVp.width));
    canvas.height = Math.max(1, Math.round(renderVp.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('HTML5 2D canvas unavailable for DPI compression.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: renderVp, canvas }).promise;

    const jpgBytes = dataUrlToBytes(canvas.toDataURL('image/jpeg', jpegQuality));
    const embeddedJpg = await outDoc.embedJpg(jpgBytes);

    const target = getPdfResizePaperDimensions(
      options.targetPaper,
      baseVp.width,
      baseVp.height,
      options.customScalePercent
    );
    targetPaperLabel = target.label;

    const isLandscape = baseVp.width > baseVp.height && options.targetPaper !== 'custom_scale';
    const pageW = isLandscape ? target.heightPt : target.widthPt;
    const pageH = isLandscape ? target.widthPt : target.heightPt;

    const availW = Math.max(36, pageW - marginPt * 2);
    const availH = Math.max(36, pageH - marginPt * 2);
    const fitScale = Math.min(availW / baseVp.width, availH / baseVp.height);
    const drawW = baseVp.width * fitScale;
    const drawH = baseVp.height * fitScale;
    const drawX = (pageW - drawW) / 2;
    const drawY = (pageH - drawH) / 2;

    const outPage = outDoc.addPage([pageW, pageH]);
    outPage.drawImage(embeddedJpg, {
      x: drawX,
      y: drawY,
      width: drawW,
      height: drawH,
    });
  }

  const pdfBytes = await outDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: proxy.numPages,
    targetPaperLabel,
  };
}

async function renderPdfPagesToImagesZipOrSingle(
  sourceBytes: Uint8Array,
  baseName: string,
  format: 'jpg' | 'png',
  dpi: 150 | 300
): Promise<{ bytes: Uint8Array; fileName: string; mimeType: string; pageCount: number }> {
  const proxy = await loadPdfJsDocument(sourceBytes);
  const scale = dpi / 72;
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const cleanBase = baseName.replace(/\.pdf$/i, '') || 'document';
  const rendered: Array<{ fileName: string; data: Uint8Array }> = [];

  for (let p = 1; p <= proxy.numPages; p++) {
    const page = await proxy.getPage(p);
    const vp = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(vp.width));
    canvas.height = Math.max(1, Math.round(vp.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('HTML5 2D canvas unavailable.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
    const dataUrl = format === 'png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.9);
    rendered.push({
      fileName: `${cleanBase}_page_${String(p).padStart(2, '0')}.${format}`,
      data: dataUrlToBytes(dataUrl),
    });
  }

  if (rendered.length === 1) {
    return {
      bytes: rendered[0].data,
      fileName: rendered[0].fileName,
      mimeType: mime,
      pageCount: 1,
    };
  }

  const zipBytes = buildStoreZipArchive(rendered);
  return {
    bytes: zipBytes,
    fileName: `${cleanBase}_${dpi}dpi_${format}_images.zip`,
    mimeType: 'application/zip',
    pageCount: rendered.length,
  };
}

async function processImageViaCanvas(
  item: ImageQueueFile,
  targetWidth: number,
  targetHeight: number,
  outputMime: 'image/jpeg' | 'image/png' | 'image/webp',
  qualityZeroToOne: number,
  backgroundFillHex = '#FFFFFF',
  scanFilter: 'none' | 'grayscale_contrast' | 'bw_threshold' = 'none'
): Promise<{ bytes: Uint8Array; width: number; height: number; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = Math.max(1, Math.round(targetWidth));
        const h = Math.max(1, Math.round(targetHeight));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('HTML5 2D canvas unavailable.'));
          return;
        }

        if (outputMime === 'image/jpeg' || backgroundFillHex) {
          ctx.fillStyle = backgroundFillHex || '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
        }
        if (scanFilter === 'grayscale_contrast') {
          ctx.filter = 'grayscale(100%) contrast(135%) brightness(105%)';
        } else if (scanFilter === 'bw_threshold') {
          ctx.filter = 'grayscale(100%) contrast(185%) brightness(110%)';
        }
        ctx.drawImage(img, 0, 0, w, h);
        ctx.filter = 'none';

        const dataUrl =
          outputMime === 'image/png'
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL(outputMime, Math.max(0.1, Math.min(1, qualityZeroToOne)));
        const bytes = dataUrlToBytes(dataUrl);
        resolve({ bytes, width: w, height: h, dataUrl });
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Failed to process image on canvas.'));
      }
    };
    img.onerror = () => reject(new Error(`Unable to decode image "${item.fileName}".`));
    img.src = item.dataUrl;
  });
}

/**
 * Reusable Two-Column Nordic Editorial Tool Workspace Layout
 */
interface ToolWorkspaceLayoutProps {
  seoConfig: PdfImageToolSeoConfig;
  isImageTool: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  statusMessage: string | null;
  leftColumn: React.ReactNode;
  rightColumnControls: React.ReactNode;
  primaryButtonLabel: string;
  primaryButtonDisabled: boolean;
  onPrimaryAction: () => void;
  secondaryActionNode?: React.ReactNode;
  relatedToolsNode?: React.ReactNode;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
}

const ToolWorkspaceLayout: React.FC<ToolWorkspaceLayoutProps> = ({
  seoConfig,
  isImageTool,
  errorMessage,
  onDismissError,
  statusMessage,
  leftColumn,
  rightColumnControls,
  primaryButtonLabel,
  primaryButtonDisabled,
  onPrimaryAction,
  secondaryActionNode,
  relatedToolsNode,
  onDragOver,
  onDragLeave,
  onDrop,
}) => {
  return (
    <div
      className="space-y-12"
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {/* Hero Section */}
      <section className="text-center max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-blue-50 border border-blue-200 text-[11px] font-semibold uppercase tracking-wider text-[#2563EB] mb-3">
          {isImageTool ? <FileImage className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
          <span>{seoConfig.heroBadge}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
          {seoConfig.h1}
        </h1>
        <p className="text-base text-slate-600 mt-3 leading-relaxed">{seoConfig.subtitle}</p>

        {(errorMessage || statusMessage) && (
          <div className="mt-5 max-w-3xl mx-auto space-y-2 text-left">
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
                  onClick={onDismissError}
                  className="text-xs font-semibold underline hover:text-red-700"
                >
                  Dismiss
                </button>
              </div>
            )}

            {statusMessage && (
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 shadow-2xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0" />
                  <span data-testid="pdf-image-tool-status" className="font-medium">
                    {statusMessage}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Two-Column Workspace */}
      <section
        aria-label={seoConfig.h1}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* LEFT COLUMN (7 cols): Dropzone + Queue / Preview */}
        <div className="lg:col-span-7 space-y-5">{leftColumn}</div>

        {/* RIGHT COLUMN (5 cols): Processing Options Card */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 space-y-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-[#2563EB]" />
              <h2 className="text-base font-bold text-[#0F172A]">Processing Options</h2>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-900">
              <ShieldCheck className="w-3 h-3 text-emerald-700" />
              <span>Zero Upload</span>
            </span>
          </div>

          {rightColumnControls}

          <button
            type="button"
            disabled={primaryButtonDisabled}
            onClick={onPrimaryAction}
            data-testid="pdf-image-tool-primary-btn"
            className="w-full py-3.5 px-5 rounded-xl bg-[#2563EB] hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-sm shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{primaryButtonLabel}</span>
          </button>

          {secondaryActionNode}

          <p className="text-[11px] text-slate-500 text-center">
            Up to 50MB • 100% Client-Side WebAssembly &amp; HTML5 Canvas • Zero Server Retention
          </p>
        </div>
      </section>

      {/* Concise 3-Step "How It Works" + FAQ + Related Tools Block for SEO */}
      <section
        aria-label={`How ${seoConfig.h1} Works and FAQ`}
        className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 sm:p-8 space-y-8"
      >
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            100% Client-Side Browser Workflow
          </div>
          <h2 className="text-xl font-bold text-[#0F172A] mt-1">
            How {seoConfig.h1} Works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            {seoConfig.howItWorks.map((item) => (
              <article
                key={item.step}
                className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-1.5"
              >
                <span className="text-[11px] font-mono font-bold uppercase text-[#2563EB]">
                  {item.step}
                </span>
                <h3 className="text-sm font-bold text-[#0F172A]">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100">
          <h2 className="text-lg font-bold text-[#0F172A] mb-3">
            Frequently Asked Questions — {seoConfig.dropdownTitle}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {seoConfig.faqs.map((faq) => (
              <div
                key={faq.question}
                className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-1.5"
              >
                <h3 className="text-xs font-bold text-[#0F172A]">{faq.question}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>

        {relatedToolsNode}
      </section>
    </div>
  );
};

export const PdfImageToolsWorkspace: React.FC<PdfImageToolsWorkspaceProps> = ({
  route,
  onAppendAuditLog,
  onNavigateToRoute,
}) => {
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const secondaryPdfInputRef = useRef<HTMLInputElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const officeInputRef = useRef<HTMLInputElement | null>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const resizerPreviewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const seoConfig = PDF_IMAGE_TOOLS_SEO_REGISTRY[route];
  const isImageTool = IMAGE_TOOL_ROUTES.has(route);
  const isOfficeToPdfTool = OFFICE_TO_PDF_ROUTES.has(route);

  const [pdfQueue, setPdfQueue] = useState<PdfQueueFile[]>([]);
  const [imageQueue, setImageQueue] = useState<ImageQueueFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Page Organization state (/organize-pdf, /rotate-pdf, /remove-pdf-pages, /extract-pdf-pages)
  const [pageSpecs, setPageSpecs] = useState<PageOrganizationSpec[]>([]);
  const [pagesMarkedForRemoval, setPagesMarkedForRemoval] = useState<number[]>([]);

  // /resize-pdf & /compress-pdf options
  const [resizeOptions, setResizeOptions] = useState<PdfResizeOptions>({
    targetPaper: 'letter',
    customScalePercent: 100,
    marginInches: 0.5,
    compressionDpi: route === '/compress-pdf' ? 180 : 'none',
  });
  const [lastResizeComparison, setLastResizeComparison] = useState<{
    beforeBytes: number;
    afterBytes: number;
  } | null>(null);

  // /split-pdf & /extract-pdf-pages options
  const [splitMode, setSplitMode] = useState<SplitPdfToolMode>('custom_ranges');
  const [splitCustomRanges, setSplitCustomRanges] = useState<string>('1-2, 3');
  const [splitSelectedPages, setSplitSelectedPages] = useState<number[]>([1, 2]);
  const [splitEveryN, setSplitEveryN] = useState<number>(1);

  // /add-page-numbers-pdf options
  const [pageNumConfig, setPageNumConfig] = useState<AddPageNumbersConfig>({
    position: 'bottom-center',
    format: 'page_n_of_total',
    startNumber: 1,
    skipCoverPage: false,
    fontSize: 11,
    marginPt: 32,
  });

  // /watermark-pdf options
  const [watermarkConfig, setWatermarkConfig] = useState<PdfWatermarkConfig>({
    text: 'CONFIDENTIAL — DISCOVERY COPY',
    placement: 'diagonal',
    fontSize: 36,
    opacity: 0.25,
    colorTone: 'blue',
  });

  // /crop-pdf options
  const [cropMargins, setCropMargins] = useState<PdfCropMarginsPt>({
    topPt: 36,
    bottomPt: 36,
    leftPt: 24,
    rightPt: 24,
  });

  // /edit-pdf options
  const [editAnnotationConfig, setEditAnnotationConfig] = useState<PdfAnnotationEditConfig>({
    targetPage: 1,
    text: 'VERIFIED DISCOVERY EXHIBIT — DO NOT ALTER',
    style: 'callout_box',
    position: 'top',
  });

  // /pdf-forms options
  const [formFields, setFormFields] = useState<PdfFormFieldEntry[]>([
    { name: 'CaseNumber', value: '2:26-cv-04192-JSR' },
    { name: 'ProducingParty', value: 'Apex Litigation Group LLP' },
    { name: 'ProductionDate', value: '2026-12-06' },
  ]);
  const [flattenForms, setFlattenForms] = useState<boolean>(true);

  // /sign-pdf options
  const [signerName, setSignerName] = useState<string>('Alexandra Vance, Esq.');
  const [signerTitle, setSignerTitle] = useState<string>('Lead Trial Counsel • Bar #491820');
  const [signTargetPage, setSignTargetPage] = useState<number>(1);
  const [signPlacement, setSignPlacement] = useState<'bottom-right' | 'bottom-left'>('bottom-right');
  const [isDrawingSig, setIsDrawingSig] = useState<boolean>(false);
  const [hasDrawnSig, setHasDrawnSig] = useState<boolean>(false);

  // /protect-pdf & /pdf-to-pdfa options
  const [securityPassphrase, setSecurityPassphrase] = useState<string>('CASE-2026-CONFIDENTIAL');
  const [allowPrintingFlag, setAllowPrintingFlag] = useState<boolean>(true);
  const [allowCopyingFlag, setAllowCopyingFlag] = useState<boolean>(false);
  const [pdfaLevel, setPdfaLevel] = useState<'PDF/A-1b' | 'PDF/A-2b'>('PDF/A-1b');

  // /pdf-to-jpg options
  const [pdfToImgFormat, setPdfToImgFormat] = useState<'jpg' | 'png'>('jpg');
  const [pdfToImgDpi, setPdfToImgDpi] = useState<150 | 300>(150);

  // /ocr-pdf, /word-to-pdf, /powerpoint-to-pdf, /excel-to-pdf, /html-to-pdf text content
  const [editableTextContent, setEditableTextContent] = useState<string>('');
  const [officeFileName, setOfficeFileName] = useState<string>('Sample_Document.docx');
  const [officePaperSize, setOfficePaperSize] = useState<'letter' | 'a4'>('letter');
  const [officeOrientation, setOfficeOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [ocrExportFormat, setOcrExportFormat] = useState<'searchable_pdf' | 'txt'>('searchable_pdf');

  // /ai-pdf-summarizer & /translate-pdf options
  const [summaryBulletCount, setSummaryBulletCount] = useState<3 | 5 | 8>(5);
  const [summaryExportFormat, setSummaryExportFormat] = useState<'pdf' | 'md'>('pdf');
  const [translationLang, setTranslationLang] = useState<SupportedTranslationLang>('es');
  const [translatedTextDraft, setTranslatedTextDraft] = useState<string>('');

  // /scan-to-pdf, /image-resizer, /png-to-jpg, /images-to-pdf, /jpg-to-pdf options
  const [scanEnhancementFilter, setScanEnhancementFilter] = useState<
    'grayscale_contrast' | 'bw_threshold' | 'none'
  >('grayscale_contrast');
  const [imageResizerOptions, setImageResizerOptions] = useState<ImageResizerOptions>(
    DEFAULT_IMAGE_RESIZER_OPTIONS
  );
  const [activePreviewImageIdx, setActivePreviewImageIdx] = useState<number>(0);
  const [previewCompressedSizesById, setPreviewCompressedSizesById] = useState<
    Record<string, { bytes: number; qualityPct: number; ext: string }>
  >({});
  const [convertTargetFormat, setConvertTargetFormat] = useState<'jpg' | 'png' | 'webp'>('jpg');
  const [convertBgColor, setConvertBgColor] = useState<string>('#FFFFFF');
  const [convertQualityPct, setConvertQualityPct] = useState<number>(90);
  const [imagesToPdfConfig, setImagesToPdfConfig] = useState<ImagesToPdfConfig>({
    pageSize: 'letter',
    orientation: 'portrait',
    margin: 'standard',
  });

  // Live Preview Canvas & Real-Time Compressed Size Calculator for /image-resizer
  useEffect(() => {
    if (route !== '/image-resizer' || imageQueue.length === 0) return;
    let cancelled = false;

    const runPreviewRender = async () => {
      const safeIdx = Math.min(activePreviewImageIdx, imageQueue.length - 1);
      const activeImg = imageQueue[safeIdx] || imageQueue[0];
      if (!activeImg) return;

      const dims = resolveResizedDimensions(
        activeImg.width,
        activeImg.height,
        imageResizerOptions
      );
      const { mimeType, ext } = resolveOutputMimeAndExtension(
        activeImg.mimeType,
        imageResizerOptions.outputFormat
      );
      const maxQ = Math.max(0.1, Math.min(1, imageResizerOptions.qualityPercent / 100));

      try {
        let encodedBytes: Uint8Array;
        let chosenQ = maxQ;

        if (
          imageResizerOptions.targetMaxSizeKb &&
          imageResizerOptions.targetMaxSizeKb > 0 &&
          mimeType !== 'image/png'
        ) {
          const solved = await findQualityForTargetMaxBytes(
            imageResizerOptions.targetMaxSizeKb * 1024,
            maxQ,
            async (q) => {
              const r = await processImageViaCanvas(
                activeImg,
                dims.width,
                dims.height,
                mimeType,
                q,
                imageResizerOptions.backgroundFillHex
              );
              return r.bytes;
            }
          );
          encodedBytes = solved.result;
          chosenQ = solved.chosenQuality;
        } else {
          const r = await processImageViaCanvas(
            activeImg,
            dims.width,
            dims.height,
            mimeType,
            maxQ,
            imageResizerOptions.backgroundFillHex
          );
          encodedBytes = r.bytes;
        }

        if (cancelled) return;

        setPreviewCompressedSizesById((prev) => ({
          ...prev,
          [activeImg.id]: {
            bytes: encodedBytes.byteLength,
            qualityPct: Math.round(chosenQ * 100),
            ext,
          },
        }));

        // Draw onto visible HTML5 Live Preview Canvas
        const canvas = resizerPreviewCanvasRef.current;
        if (canvas) {
          const previewImg = new Image();
          previewImg.onload = () => {
            if (cancelled || !resizerPreviewCanvasRef.current) return;
            const c = resizerPreviewCanvasRef.current;
            const maxDisplayW = 460;
            const maxDisplayH = 260;
            const fit = Math.min(maxDisplayW / dims.width, maxDisplayH / dims.height, 1);
            c.width = Math.max(1, Math.round(dims.width * fit));
            c.height = Math.max(1, Math.round(dims.height * fit));
            const ctx = c.getContext('2d');
            if (!ctx) return;
            ctx.fillStyle = imageResizerOptions.backgroundFillHex || '#FFFFFF';
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.drawImage(previewImg, 0, 0, c.width, c.height);
          };
          previewImg.src = activeImg.dataUrl;
        }
      } catch {
        // Ignore transient decode errors
      }
    };

    runPreviewRender();
    return () => {
      cancelled = true;
    };
  }, [route, imageQueue, activePreviewImageIdx, imageResizerOptions]);

  // Sync compressionDpi default when entering /compress-pdf vs /resize-pdf
  useEffect(() => {
    if (route === '/compress-pdf') {
      setResizeOptions((prev) => ({
        ...prev,
        compressionDpi: prev.compressionDpi === 'none' ? 180 : prev.compressionDpi,
      }));
    }
  }, [route]);

  const initializePageSpecs = (pageCount: number) => {
    setPageSpecs(
      Array.from({ length: pageCount }, (_, i) => ({
        originalPageNumber: i + 1,
        rotationDeltaDeg: 0,
      }))
    );
    setPagesMarkedForRemoval([]);
  };

  const loadSampleDataForRoute = useCallback(async () => {
    setIsProcessing(true);
    setErrorMessage(null);
    setLastResizeComparison(null);

    try {
      if (isImageTool) {
        const sampleImgs = await generateSampleImageQueue();
        setImageQueue(sampleImgs);
        setStatusMessage(
          'Loaded 2 sample images locally in browser memory. Drop your own JPG, PNG, or WebP files to process.'
        );
      } else if (isOfficeToPdfTool) {
        if (route === '/word-to-pdf') {
          setOfficeFileName('Stipulated_Protective_Order_Draft.docx');
          setOfficeOrientation('portrait');
          setEditableTextContent(
            [
              'UNITED STATES DISTRICT COURT — NORTHERN DISTRICT OF CALIFORNIA',
              'Case No. 2:26-cv-04192-JSR | STIPULATED PROTECTIVE ORDER',
              '1. PURPOSES AND LIMITATIONS: Disclosure and discovery activity in this action are likely to involve production of confidential, proprietary, or private information.',
              '2. DESIGNATING PROTECTED MATERIAL: Each party that designates information or items for protection under this Order must take care to limit any such designation.',
              '3. ACCESS TO AND USE OF PROTECTED MATERIAL: A Receiving Party may use Protected Material only for prosecuting, defending, or attempting to settle this litigation.',
            ].join('\n\n')
          );
        } else if (route === '/powerpoint-to-pdf') {
          setOfficeFileName('Trial_Exhibit_Presentation_Deck.pptx');
          setOfficeOrientation('landscape');
          setEditableTextContent(
            [
              'SLIDE 1: EXECUTIVE CASE TIMELINE & KEY CUSTODIANS',
              '• March 2026: Initial Subpoena & Custodial Hold Issued',
              '• April 2026: Forensic Bates Stamping & 300 DPI Redaction Completed',
              'SLIDE 2: FINANCIAL DAMAGES & VALUATION SUMMARY',
              '• Direct Contract Variance: $1,420,000 Verified via Audit Trail',
              '• Zero-Upload Client-Side Verification Confirmed',
            ].join('\n\n')
          );
        } else if (route === '/excel-to-pdf') {
          setOfficeFileName('Discovery_Custodian_Schedule_Q4.xlsx');
          setOfficeOrientation('landscape');
          setEditableTextContent(
            [
              'Exhibit ID | Custodian Name | Bates Start | Bates End | Confidentiality',
              'EX-A01     | A. Vance, Esq. | DEF-000001  | DEF-000045| CONFIDENTIAL',
              'EX-A02     | M. Reynolds    | DEF-000046  | DEF-000112| HIGHLY CONFIDENTIAL',
              'EX-A03     | Dr. K. Patel   | DEF-000113  | DEF-000148| HIPAA PROTECTED',
            ].join('\n')
          );
        } else {
          setOfficeFileName('Court_Notice_Filing_Receipt.html');
          setOfficeOrientation('portrait');
          setEditableTextContent(
            [
              '<h1>Notice of Electronic Filing (NEF) — Verified Exhibit</h1>',
              '<p><strong>Case Title:</strong> Apex Holdings LLC v. Meridian Global Corp.</p>',
              '<p><strong>Docket Entry:</strong> Joint Stipulation Regarding Discovery Production & Bates Protocol.</p>',
              '<ul><li>All exhibits normalized to US Letter (8.5 x 11 in)</li><li>XMP and Author metadata purged prior to filing</li></ul>',
            ].join('\n')
          );
        }
        setStatusMessage(
          'Loaded sample document content locally. Upload your own file or edit the content below and click Export to PDF.'
        );
      } else {
        const bytes1 = await generateSampleLegalPdf();
        const doc1 = await PDFDocument.load(bytes1);
        const p1 = doc1.getPage(0).getSize();
        const texts1 = await extractPageTextsViaPdfJs(bytes1);
        const item1: PdfQueueFile = {
          id: 'sample-pdf-1',
          fileName: '01_Apex_Litigation_Discovery_Bundle.pdf',
          sizeBytes: bytes1.byteLength,
          pageCount: doc1.getPageCount(),
          firstPageSize: { width: Math.round(p1.width), height: Math.round(p1.height) },
          bytes: bytes1,
          extractedPageTexts: texts1,
        };

        if (route === '/merge-pdf' || route === '/compare-pdf') {
          const bytes2 = await generateSecondaryDiscoveryPdf();
          const doc2 = await PDFDocument.load(bytes2);
          const p2 = doc2.getPage(0).getSize();
          const texts2 = await extractPageTextsViaPdfJs(bytes2);
          const item2: PdfQueueFile = {
            id: 'sample-pdf-2',
            fileName: '02_Supplemental_Custodial_Exhibit_Vol2.pdf',
            sizeBytes: bytes2.byteLength,
            pageCount: doc2.getPageCount(),
            firstPageSize: { width: Math.round(p2.width), height: Math.round(p2.height) },
            bytes: bytes2,
            extractedPageTexts: texts2,
          };
          setPdfQueue([item1, item2]);
          setStatusMessage(
            route === '/compare-pdf'
              ? 'Loaded Original PDF and Revised PDF locally for side-by-side redline comparison.'
              : 'Loaded 2 sample PDF documents locally in browser memory. Reorder or drop your own PDFs to merge.'
          );
        } else {
          setPdfQueue([item1]);
          setSplitSelectedPages([1, 2]);
          initializePageSpecs(item1.pageCount);
          setEditableTextContent(texts1.map((t, idx) => `--- Page ${idx + 1} ---\n${t}`).join('\n\n'));
          const translatedPages = translatePdfPageTextsOffline(texts1, translationLang);
          setTranslatedTextDraft(translatedPages.join('\n\n'));
          setStatusMessage(
            `Loaded sample ${item1.pageCount}-page PDF locally in browser memory. Configure options on the right or drop your own PDF.`
          );
        }
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to initialize sample files.');
    } finally {
      setIsProcessing(false);
    }
  }, [isImageTool, isOfficeToPdfTool, route, translationLang]);

  useEffect(() => {
    loadSampleDataForRoute();
  }, [loadSampleDataForRoute]);

  // Update translated preview when target language changes
  useEffect(() => {
    if (route === '/translate-pdf' && pdfQueue[0]) {
      const translated = translatePdfPageTextsOffline(
        pdfQueue[0].extractedPageTexts,
        translationLang
      );
      setTranslatedTextDraft(translated.join('\n\n'));
    }
  }, [route, pdfQueue, translationLang]);

  const handlePdfFilesSelected = async (
    fileList: FileList | null,
    replaceSlotIndex?: number
  ) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMessage(null);
    setIsProcessing(true);
    setLastResizeComparison(null);

    try {
      const added: PdfQueueFile[] = [];
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const buf = await file.arrayBuffer();
        const bytes = new Uint8Array(buf);
        const validation = validatePdfFile(file.name, file.size, bytes.slice(0, 8));
        if (!validation.valid) {
          setErrorMessage(validation.error || 'Invalid PDF file.');
          setIsProcessing(false);
          return;
        }
        const doc = await PDFDocument.load(bytes, {
          ignoreEncryption: true,
          throwOnInvalidObject: false,
        });
        const firstSize = doc.getPage(0).getSize();
        const extractedPageTexts = await extractPageTextsViaPdfJs(bytes);
        added.push({
          id: `pdf-${Date.now()}-${i}`,
          fileName: file.name,
          sizeBytes: file.size,
          pageCount: doc.getPageCount(),
          firstPageSize: {
            width: Math.round(firstSize.width),
            height: Math.round(firstSize.height),
          },
          bytes,
          extractedPageTexts,
        });
      }

      if (added.length > 0) {
        if (route === '/compare-pdf' && typeof replaceSlotIndex === 'number') {
          setPdfQueue((prev) => {
            const copy = [...prev];
            copy[replaceSlotIndex] = added[0];
            return copy;
          });
        } else if (route === '/merge-pdf') {
          const onlySample =
            pdfQueue.length > 0 && pdfQueue.every((p) => p.id.startsWith('sample-pdf-'));
          setPdfQueue(onlySample ? added : [...pdfQueue, ...added]);
        } else {
          const first = added[0];
          setPdfQueue([first]);
          setSplitSelectedPages([1]);
          initializePageSpecs(first.pageCount);
          setEditableTextContent(
            first.extractedPageTexts.map((t, idx) => `--- Page ${idx + 1} ---\n${t}`).join('\n\n')
          );
          if (route === '/translate-pdf') {
            setTranslatedTextDraft(
              translatePdfPageTextsOffline(first.extractedPageTexts, translationLang).join('\n\n')
            );
          }
        }
        setStatusMessage(
          `Loaded ${added.length} PDF file${added.length === 1 ? '' : 's'} locally in browser.`
        );
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to parse uploaded PDF.');
    } finally {
      setIsProcessing(false);
      if (pdfInputRef.current) pdfInputRef.current.value = '';
      if (secondaryPdfInputRef.current) secondaryPdfInputRef.current.value = '';
    }
  };

  const handleOfficeFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMessage(null);
    setIsProcessing(true);
    try {
      const file = fileList[0];
      if (file.size > 50 * 1024 * 1024) {
        throw new Error('File exceeds 50MB browser memory limit.');
      }
      const buf = await file.arrayBuffer();
      const lines = extractTextFromOfficeOrMarkupBytes(file.name, new Uint8Array(buf));
      setOfficeFileName(file.name);
      setEditableTextContent(lines.join('\n\n'));
      setStatusMessage(
        `Parsed "${file.name}" (${lines.length} blocks extracted locally). Ready to convert to PDF.`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to parse document file.');
    } finally {
      setIsProcessing(false);
      if (officeInputRef.current) officeInputRef.current.value = '';
    }
  };

  const handleImageFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMessage(null);
    setIsProcessing(true);

    try {
      let runningBytes = imageQueue.reduce((s, item) => s + item.sizeBytes, 0);
      const added: ImageQueueFile[] = [];

      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const validation = validateEvidenceImageFile(
          file.name,
          file.type,
          file.size,
          runningBytes
        );
        if (!validation.valid) {
          setErrorMessage(validation.error || 'Unsupported image file.');
          setIsProcessing(false);
          return;
        }
        runningBytes += file.size;

        const dataUrl = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.onerror = () => reject(new Error(`Unable to read "${file.name}".`));
          r.readAsDataURL(file);
        });

        const dims = await new Promise<{ w: number; h: number }>((resolve, reject) => {
          const img = new Image();
          img.onload = () =>
            resolve({
              w: img.naturalWidth || img.width || 1200,
              h: img.naturalHeight || img.height || 900,
            });
          img.onerror = () => reject(new Error(`"${file.name}" is not a valid image.`));
          img.src = dataUrl;
        });

        added.push({
          id: `img-${Date.now()}-${i}`,
          fileName: file.name,
          mimeType: file.type || 'image/jpeg',
          sizeBytes: file.size,
          width: dims.w,
          height: dims.h,
          dataUrl,
        });
      }

      if (added.length > 0) {
        const onlySamples =
          imageQueue.length > 0 && imageQueue.every((img) => img.id.startsWith('sample-img-'));
        setImageQueue(onlySamples ? added : [...imageQueue, ...added]);
        setStatusMessage(
          `Loaded ${added.length} image${added.length === 1 ? '' : 's'} locally in browser memory.`
        );
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to read uploaded images.');
    } finally {
      setIsProcessing(false);
      if (imgInputRef.current) imgInputRef.current.value = '';
    }
  };

  const triggerDownload = (bytes: Uint8Array, fileName: string, mimeType: string) => {
    const blob = new Blob([new Uint8Array(bytes)], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const clearSignatureCanvas = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawnSig(false);
  };

  const handleExecutePrimaryAction = async () => {
    setErrorMessage(null);
    setIsProcessing(true);

    try {
      const activePdf = pdfQueue[0];

      // 1. /resize-pdf & /compress-pdf
      if (route === '/resize-pdf' || route === '/compress-pdf') {
        if (!activePdf) throw new Error('Please upload a PDF file first.');
        const res = await compressAndResizePdfWithCanvasDpi(activePdf.bytes, resizeOptions);
        const prefix = route === '/compress-pdf' ? 'compressed' : 'resized';
        const outName = `${prefix}_${activePdf.fileName}`;
        triggerDownload(res.pdfBytes, outName, 'application/pdf');
        setLastResizeComparison({
          beforeBytes: activePdf.sizeBytes,
          afterBytes: res.pdfBytes.byteLength,
        });
        setStatusMessage(
          `Exported "${outName}" (${res.pageCount} pages • ${formatBytes(
            activePdf.sizeBytes
          )} → ${formatBytes(res.pdfBytes.byteLength)}).`
        );
        onAppendAuditLog({
          operation: 'Metadata Sanitization',
          fileName: outName,
          pageCount: res.pageCount,
          summary: `${
            route === '/compress-pdf' ? 'Compressed' : 'Resized'
          } PDF (${res.targetPaperLabel}, DPI=${resizeOptions.compressionDpi}).`,
          metadataStripped: true,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      }
      // 2. /split-pdf & /extract-pdf-pages
      else if (route === '/split-pdf' || route === '/extract-pdf-pages') {
        if (!activePdf) throw new Error('Please upload a PDF file first.');
        const effectiveMode: SplitPdfToolMode =
          route === '/extract-pdf-pages' ? 'extract_single' : splitMode;
        const outputs = await executeSplitPdfTool(
          activePdf.bytes,
          activePdf.fileName,
          effectiveMode,
          {
            customRangesInput: splitCustomRanges,
            selectedPages: splitSelectedPages,
            everyNPages: splitEveryN,
          }
        );

        if (outputs.length === 1) {
          triggerDownload(outputs[0].pdfBytes, outputs[0].fileName, 'application/pdf');
          setStatusMessage(
            `Exported "${outputs[0].fileName}" (${outputs[0].pageCount} page${
              outputs[0].pageCount === 1 ? '' : 's'
            }).`
          );
        } else {
          const zipBytes = bundleSplitPdfsIntoZip(outputs);
          const zipName = `${activePdf.fileName.replace(/\.pdf$/i, '')}_split_${
            outputs.length
          }_files.zip`;
          triggerDownload(zipBytes, zipName, 'application/zip');
          setStatusMessage(
            `Split "${activePdf.fileName}" into ${outputs.length} PDF files and downloaded "${zipName}".`
          );
        }
        onAppendAuditLog({
          operation: 'Metadata Sanitization',
          fileName: activePdf.fileName,
          pageCount: activePdf.pageCount,
          summary: `Executed ${seoConfig.dropdownTitle} producing ${outputs.length} output file(s).`,
          metadataStripped: true,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      }
      // 3. /remove-pdf-pages, /organize-pdf, /rotate-pdf
      else if (
        route === '/remove-pdf-pages' ||
        route === '/organize-pdf' ||
        route === '/rotate-pdf'
      ) {
        if (!activePdf) throw new Error('Please upload a PDF file first.');
        const filteredSpecs =
          route === '/remove-pdf-pages'
            ? pageSpecs.filter((s) => !pagesMarkedForRemoval.includes(s.originalPageNumber))
            : pageSpecs;
        if (filteredSpecs.length === 0) {
          throw new Error('Cannot remove all pages. Keep at least 1 page in the document.');
        }
        const res = await organizeAndRotatePdfPages(activePdf.bytes, filteredSpecs);
        const prefix =
          route === '/remove-pdf-pages'
            ? 'cleaned'
            : route === '/rotate-pdf'
            ? 'rotated'
            : 'organized';
        const outName = `${prefix}_${activePdf.fileName}`;
        triggerDownload(res.pdfBytes, outName, 'application/pdf');
        setStatusMessage(
          `Exported "${outName}" (${res.pageCount} pages preserved with updated page order/orientation).`
        );
        onAppendAuditLog({
          operation: 'Metadata Sanitization',
          fileName: outName,
          pageCount: res.pageCount,
          summary: `${seoConfig.dropdownTitle} completed (${res.pageCount} pages in output).`,
          metadataStripped: true,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      }
      // 4. /merge-pdf
      else if (route === '/merge-pdf') {
        if (pdfQueue.length === 0) throw new Error('Please add at least one PDF file to merge.');
        const res = await mergeMultiplePdfs(
          pdfQueue.map((item) => ({ fileName: item.fileName, bytes: item.bytes }))
        );
        const outName = 'Merged-Documents.pdf';
        triggerDownload(res.pdfBytes, outName, 'application/pdf');
        setStatusMessage(
          `Merged ${pdfQueue.length} PDF files (${res.totalPages} total pages) into "${outName}".`
        );
        onAppendAuditLog({
          operation: 'Metadata Sanitization',
          fileName: outName,
          pageCount: res.totalPages,
          summary: `Combined ${pdfQueue.length} PDF files into a single ${res.totalPages}-page PDF.`,
          metadataStripped: true,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      }
      // 5. /repair-pdf & /unlock-pdf & /pdf-to-pdfa & /protect-pdf
      else if (
        route === '/repair-pdf' ||
        route === '/unlock-pdf' ||
        route === '/pdf-to-pdfa' ||
        route === '/protect-pdf'
      ) {
        if (!activePdf) throw new Error('Please upload a PDF file first.');
        if (route === '/repair-pdf') {
          const res = await repairPdfStructure(activePdf.bytes);
          const outName = `repaired_${activePdf.fileName}`;
          triggerDownload(res.pdfBytes, outName, 'application/pdf');
          setStatusMessage(
            `Rebuilt cross-reference table (${res.repairedObjects} objects verified across ${res.pageCount} pages) and downloaded "${outName}".`
          );
        } else if (route === '/unlock-pdf') {
          const res = await unlockPdfRestrictions(activePdf.bytes);
          const outName = `unlocked_${activePdf.fileName}`;
          triggerDownload(res.pdfBytes, outName, 'application/pdf');
          setStatusMessage(
            `Removed owner permission locks across ${res.pageCount} pages and downloaded "${outName}".`
          );
        } else if (route === '/pdf-to-pdfa') {
          const res = await convertPdfToArchivalPdfA(activePdf.bytes, pdfaLevel);
          const outName = `archival_${pdfaLevel.replace(/[^a-z0-9]/gi, '_')}_${activePdf.fileName}`;
          triggerDownload(res.pdfBytes, outName, 'application/pdf');
          setStatusMessage(
            `Converted to ISO ${res.conformanceLevel} archival specification (${res.pageCount} pages) and downloaded "${outName}".`
          );
        } else {
          const res = await protectPdfDocument(activePdf.bytes, {
            referencePassphrase: securityPassphrase,
            allowPrinting: allowPrintingFlag,
            allowCopying: allowCopyingFlag,
            stampSecurityHeader: true,
          });
          const outName = `protected_${activePdf.fileName}`;
          triggerDownload(res.pdfBytes, outName, 'application/pdf');
          setStatusMessage(
            `Applied security policy header & access envelope across ${res.pageCount} pages and downloaded "${outName}".`
          );
        }
        onAppendAuditLog({
          operation: 'Metadata Sanitization',
          fileName: activePdf.fileName,
          pageCount: activePdf.pageCount,
          summary: `Completed ${seoConfig.dropdownTitle} locally in browser.`,
          metadataStripped: true,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      }
      // 6. /ocr-pdf
      else if (route === '/ocr-pdf') {
        const lines = editableTextContent
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        if (ocrExportFormat === 'txt') {
          const bytes = new TextEncoder().encode(editableTextContent);
          const outName = `${(activePdf?.fileName || 'document').replace(/\.pdf$/i, '')}_OCR_Transcript.txt`;
          triggerDownload(bytes, outName, 'text/plain;charset=utf-8');
          setStatusMessage(`Exported OCR plain-text transcript "${outName}".`);
        } else {
          const res = await renderTextLinesToFormattedPdf(
            `OCR Searchable Document — ${activePdf?.fileName || 'Document'}`,
            lines,
            { paperSize: 'letter', orientation: 'portrait' }
          );
          const outName = `ocr_searchable_${activePdf?.fileName || 'document.pdf'}`;
          triggerDownload(res.pdfBytes, outName, 'application/pdf');
          setStatusMessage(
            `Built searchable OCR PDF "${outName}" (${res.pageCount} pages with selectable text layer).`
          );
        }
      }
      // 7. Office / HTML to PDF (/word-to-pdf, /powerpoint-to-pdf, /excel-to-pdf, /html-to-pdf)
      else if (isOfficeToPdfTool) {
        const rawLines =
          route === '/html-to-pdf'
            ? extractTextFromOfficeOrMarkupBytes(
                'document.html',
                new TextEncoder().encode(editableTextContent)
              )
            : editableTextContent
                .split(/\r?\n/)
                .map((l) => l.trim())
                .filter(Boolean);
        const res = await renderTextLinesToFormattedPdf(officeFileName, rawLines, {
          paperSize: officePaperSize,
          orientation: officeOrientation,
        });
        const cleanBase = officeFileName.replace(/\.[a-z0-9]+$/i, '') || 'Converted_Document';
        const outName = `${cleanBase}.pdf`;
        triggerDownload(res.pdfBytes, outName, 'application/pdf');
        setStatusMessage(
          `Converted "${officeFileName}" into "${outName}" (${res.pageCount} page${
            res.pageCount === 1 ? '' : 's'
          }, ${officePaperSize.toUpperCase()} ${officeOrientation}).`
        );
        onAppendAuditLog({
          operation: 'Metadata Sanitization',
          fileName: outName,
          pageCount: res.pageCount,
          summary: `Converted ${officeFileName} to PDF locally via ${seoConfig.dropdownTitle}.`,
          metadataStripped: true,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      }
      // 8. Convert From PDF (/pdf-to-jpg, /pdf-to-word, /pdf-to-powerpoint, /pdf-to-excel, /pdf-to-markdown)
      else if (
        route === '/pdf-to-jpg' ||
        route === '/pdf-to-word' ||
        route === '/pdf-to-powerpoint' ||
        route === '/pdf-to-excel' ||
        route === '/pdf-to-markdown'
      ) {
        if (!activePdf) throw new Error('Please upload a PDF file first.');
        const baseName = activePdf.fileName.replace(/\.pdf$/i, '') || 'document';

        if (route === '/pdf-to-jpg') {
          const res = await renderPdfPagesToImagesZipOrSingle(
            activePdf.bytes,
            activePdf.fileName,
            pdfToImgFormat,
            pdfToImgDpi
          );
          triggerDownload(res.bytes, res.fileName, res.mimeType);
          setStatusMessage(
            `Rendered ${res.pageCount} PDF page${
              res.pageCount === 1 ? '' : 's'
            } at ${pdfToImgDpi} DPI to ${pdfToImgFormat.toUpperCase()} and downloaded "${
              res.fileName
            }".`
          );
        } else if (route === '/pdf-to-word') {
          const docxBytes = buildWordDocxFromPageTexts(activePdf.extractedPageTexts);
          const outName = `${baseName}.docx`;
          triggerDownload(
            docxBytes,
            outName,
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          );
          setStatusMessage(
            `Converted ${activePdf.pageCount} PDF pages into Microsoft Word OpenXML document "${outName}".`
          );
        } else if (route === '/pdf-to-powerpoint') {
          const slideLines = activePdf.extractedPageTexts.flatMap((txt, idx) => [
            `SLIDE ${idx + 1} — ${activePdf.fileName}`,
            ...txt
              .split(/(?<=[.!?])\s+/)
              .slice(0, 5)
              .map((s) => `• ${s}`),
          ]);
          const res = await renderTextLinesToFormattedPdf(
            `${baseName} — Presentation Handout`,
            slideLines,
            { paperSize: 'letter', orientation: 'landscape' }
          );
          const outName = `${baseName}_Presentation_Slides.pdf`;
          triggerDownload(res.pdfBytes, outName, 'application/pdf');
          setStatusMessage(
            `Exported ${activePdf.pageCount} structured landscape presentation slides to "${outName}".`
          );
        } else if (route === '/pdf-to-excel') {
          const csv = convertPdfTextToExcelCsv(activePdf.extractedPageTexts);
          const outName = `${baseName}_Extracted_Table.csv`;
          triggerDownload(new TextEncoder().encode(csv), outName, 'text/csv;charset=utf-8');
          setStatusMessage(
            `Extracted tabular rows from ${activePdf.pageCount} pages and downloaded Excel spreadsheet "${outName}".`
          );
        } else {
          const md = convertPdfTextToMarkdown(activePdf.fileName, activePdf.extractedPageTexts);
          const outName = `${baseName}.md`;
          triggerDownload(new TextEncoder().encode(md), outName, 'text/markdown;charset=utf-8');
          setStatusMessage(
            `Converted ${activePdf.pageCount} PDF pages into clean Markdown file "${outName}".`
          );
        }
      }
      // 9. Edit & Sign PDF (/add-page-numbers-pdf, /watermark-pdf, /crop-pdf, /edit-pdf, /pdf-forms, /sign-pdf)
      else if (route === '/add-page-numbers-pdf') {
        if (!activePdf) throw new Error('Please upload a PDF file first.');
        const res = await applyPageNumbersToPdf(activePdf.bytes, pageNumConfig);
        const outName = `numbered_${activePdf.fileName}`;
        triggerDownload(res.pdfBytes, outName, 'application/pdf');
        setStatusMessage(
          `Stamped page numbers (${res.firstLabel} .. ${res.lastLabel}) across ${res.numberedCount} pages and downloaded "${outName}".`
        );
      } else if (route === '/watermark-pdf') {
        if (!activePdf) throw new Error('Please upload a PDF file first.');
        const res = await applyWatermarkToPdf(activePdf.bytes, watermarkConfig);
        const outName = `watermarked_${activePdf.fileName}`;
        triggerDownload(res.pdfBytes, outName, 'application/pdf');
        setStatusMessage(
          `Stamped "${watermarkConfig.text}" watermark across ${res.pageCount} pages and downloaded "${outName}".`
        );
      } else if (route === '/crop-pdf') {
        if (!activePdf) throw new Error('Please upload a PDF file first.');
        const res = await cropPdfPages(activePdf.bytes, cropMargins);
        const outName = `cropped_${activePdf.fileName}`;
        triggerDownload(res.pdfBytes, outName, 'application/pdf');
        setStatusMessage(
          `Cropped ${res.pageCount} pages to ${res.newSizePt.width} × ${res.newSizePt.height} pt and downloaded "${outName}".`
        );
      } else if (route === '/edit-pdf') {
        if (!activePdf) throw new Error('Please upload a PDF file first.');
        const res = await annotateEditPdf(activePdf.bytes, editAnnotationConfig);
        const outName = `annotated_${activePdf.fileName}`;
        triggerDownload(res.pdfBytes, outName, 'application/pdf');
        setStatusMessage(
          `Applied annotation onto Page ${editAnnotationConfig.targetPage} and downloaded "${outName}".`
        );
      } else if (route === '/pdf-forms') {
        if (!activePdf) throw new Error('Please upload a PDF file first.');
        const res = await processPdfForms(activePdf.bytes, formFields, flattenForms);
        const outName = `form_filled_${activePdf.fileName}`;
        triggerDownload(res.pdfBytes, outName, 'application/pdf');
        setStatusMessage(
          `Processed ${res.fieldCount} AcroForm fields (${
            res.flattened ? 'permanently flattened' : 'editable'
          }) and downloaded "${outName}".`
        );
      } else if (route === '/sign-pdf') {
        if (!activePdf) throw new Error('Please upload a PDF file first.');
        let sigPngBytes: Uint8Array | null = null;
        if (hasDrawnSig && sigCanvasRef.current) {
          sigPngBytes = dataUrlToBytes(sigCanvasRef.current.toDataURL('image/png'));
        }
        const res = await signPdfDocument(activePdf.bytes, {
          signerName,
          signerTitle,
          targetPage: signTargetPage,
          placement: signPlacement,
          signaturePngBytes: sigPngBytes,
        });
        const outName = `signed_${activePdf.fileName}`;
        triggerDownload(res.pdfBytes, outName, 'application/pdf');
        setStatusMessage(
          `Embedded electronic signature stamp on Page ${signTargetPage} and downloaded "${outName}".`
        );
      }
      // 10. Security & PDF Intelligence (/compare-pdf, /ai-pdf-summarizer, /translate-pdf)
      else if (route === '/compare-pdf') {
        const docA = pdfQueue[0];
        const docB = pdfQueue[1] || pdfQueue[0];
        if (!docA || !docB) throw new Error('Please load two PDF files to compare.');
        const diff = compareTwoPdfPageTexts(docA.extractedPageTexts, docB.extractedPageTexts);
        const reportLines = [
          `Original Document: ${docA.fileName} (${docA.pageCount} pages)`,
          `Revised Document: ${docB.fileName} (${docB.pageCount} pages)`,
          `Summary: +${diff.addedCount} Added Lines | -${diff.removedCount} Removed Lines | ${diff.unchangedCount} Unchanged Lines`,
          '------------------------------------------------------------------------',
          ...diff.diffLines.map((d) =>
            d.type === 'same' ? `  [Page ${d.page}] ${d.text}` : d.text
          ),
        ];
        const res = await renderTextLinesToFormattedPdf(
          'PDF Redline Comparison & Text Diff Report',
          reportLines
        );
        const outName = 'Redline_Comparison_Report.pdf';
        triggerDownload(res.pdfBytes, outName, 'application/pdf');
        setStatusMessage(
          `Generated Redline Diff Report PDF (+${diff.addedCount} additions, -${diff.removedCount} removals across ${diff.totalPagesCompared} pages).`
        );
      } else if (route === '/ai-pdf-summarizer') {
        if (!activePdf) throw new Error('Please upload a PDF file first.');
        const summary = summarizePdfTextExtractive(
          activePdf.extractedPageTexts,
          summaryBulletCount
        );
        const lines = [
          `Document: ${activePdf.fileName} (${activePdf.pageCount} pages • ${summary.wordCount} words)`,
          'DETECTED HEADINGS & STRUCTURE:',
          ...summary.headings.map((h) => `• ${h}`),
          `KEY EXTRACTED CLAUSES (Top ${summary.keyBullets.length}):`,
          ...summary.keyBullets.map((b, i) => `${i + 1}. ${b}`),
        ];
        if (summaryExportFormat === 'md') {
          const md = `# Executive Summary — ${activePdf.fileName}\n\n${lines.join('\n\n')}\n`;
          const outName = `${activePdf.fileName.replace(/\.pdf$/i, '')}_Executive_Summary.md`;
          triggerDownload(new TextEncoder().encode(md), outName, 'text/markdown;charset=utf-8');
          setStatusMessage(`Exported offline executive summary Markdown "${outName}".`);
        } else {
          const res = await renderTextLinesToFormattedPdf(
            `Executive Summary — ${activePdf.fileName}`,
            lines
          );
          const outName = `${activePdf.fileName.replace(/\.pdf$/i, '')}_Executive_Summary.pdf`;
          triggerDownload(res.pdfBytes, outName, 'application/pdf');
          setStatusMessage(
            `Generated offline Executive Summary PDF "${outName}" (${summary.keyBullets.length} key clauses extracted).`
          );
        }
      } else if (route === '/translate-pdf') {
        if (!activePdf) throw new Error('Please upload a PDF file first.');
        const lines = translatedTextDraft
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        const res = await renderTextLinesToFormattedPdf(
          `Translated Document (${translationLang.toUpperCase()}) — ${activePdf.fileName}`,
          lines
        );
        const outName = `${activePdf.fileName.replace(
          /\.pdf$/i,
          ''
        )}_translated_${translationLang}.pdf`;
        triggerDownload(res.pdfBytes, outName, 'application/pdf');
        setStatusMessage(
          `Exported translated PDF "${outName}" (${res.pageCount} pages in ${translationLang.toUpperCase()}).`
        );
      }
      // 11. Image Tools (/jpg-to-pdf, /images-to-pdf, /scan-to-pdf, /image-resizer, /png-to-jpg)
      else if (
        route === '/jpg-to-pdf' ||
        route === '/images-to-pdf' ||
        route === '/scan-to-pdf'
      ) {
        if (imageQueue.length === 0) throw new Error('Please add at least one image first.');
        const embeddedItems: EmbeddedImagePdfItem[] = [];
        for (const item of imageQueue) {
          const res = await processImageViaCanvas(
            item,
            item.width,
            item.height,
            'image/jpeg',
            0.9,
            '#FFFFFF',
            route === '/scan-to-pdf' ? scanEnhancementFilter : 'none'
          );
          embeddedItems.push({
            fileName: item.fileName,
            jpegBytes: res.bytes,
            widthPx: res.width,
            heightPx: res.height,
          });
        }
        const pdfRes = await convertImagesToFormattedPdf(embeddedItems, imagesToPdfConfig);
        const outName =
          route === '/scan-to-pdf'
            ? 'Scanned-Document-Enhanced.pdf'
            : 'Images-Converted-Document.pdf';
        triggerDownload(pdfRes.pdfBytes, outName, 'application/pdf');
        setStatusMessage(
          `Compiled ${embeddedItems.length} image${
            embeddedItems.length === 1 ? '' : 's'
          } into "${outName}" (${pdfRes.pageCount} pages, ${imagesToPdfConfig.pageSize.toUpperCase()} ${
            imagesToPdfConfig.orientation
          }).`
        );
      } else if (route === '/image-resizer') {
        if (imageQueue.length === 0) throw new Error('Please add at least one image first.');
        const processedFiles: Array<{
          fileName: string;
          data: Uint8Array;
          mimeType: string;
        }> = [];
        for (const item of imageQueue) {
          const targetDims = resolveResizedDimensions(
            item.width,
            item.height,
            imageResizerOptions
          );
          const { mimeType: outMime, ext } = resolveOutputMimeAndExtension(
            item.mimeType,
            imageResizerOptions.outputFormat
          );
          const maxQ = Math.max(0.1, Math.min(1, imageResizerOptions.qualityPercent / 100));

          let outBytes: Uint8Array;
          let outW = targetDims.width;
          let outH = targetDims.height;

          if (
            imageResizerOptions.targetMaxSizeKb &&
            imageResizerOptions.targetMaxSizeKb > 0 &&
            outMime !== 'image/png'
          ) {
            const solved = await findQualityForTargetMaxBytes(
              imageResizerOptions.targetMaxSizeKb * 1024,
              maxQ,
              async (q) => {
                const r = await processImageViaCanvas(
                  item,
                  targetDims.width,
                  targetDims.height,
                  outMime,
                  q,
                  imageResizerOptions.backgroundFillHex
                );
                outW = r.width;
                outH = r.height;
                return r.bytes;
              }
            );
            outBytes = solved.result;
          } else {
            const res = await processImageViaCanvas(
              item,
              targetDims.width,
              targetDims.height,
              outMime,
              maxQ,
              imageResizerOptions.backgroundFillHex
            );
            outBytes = res.bytes;
            outW = res.width;
            outH = res.height;
          }

          const outFileName = buildResizedOutputFileName(item.fileName, outW, outH, ext);
          processedFiles.push({
            fileName: outFileName,
            data: outBytes,
            mimeType: outMime,
          });
          setPreviewCompressedSizesById((prev) => ({
            ...prev,
            [item.id]: {
              bytes: outBytes.byteLength,
              qualityPct: imageResizerOptions.qualityPercent,
              ext,
            },
          }));
        }

        if (processedFiles.length === 1) {
          triggerDownload(
            processedFiles[0].data,
            processedFiles[0].fileName,
            processedFiles[0].mimeType
          );
          setStatusMessage(
            `Resized & downloaded "${processedFiles[0].fileName}" (${formatBytes(
              processedFiles[0].data.byteLength
            )}, EXIF/GPS metadata stripped).`
          );
        } else {
          const zipBytes = bundleResizedImagesZip(
            processedFiles.map((f) => ({ fileName: f.fileName, data: f.data }))
          );
          triggerDownload(zipBytes, 'Resized-Images-Batch.zip', 'application/zip');
          setStatusMessage(
            `Resized ${processedFiles.length} images and downloaded "Resized-Images-Batch.zip" (${formatBytes(
              zipBytes.byteLength
            )}).`
          );
        }
        onAppendAuditLog({
          operation: 'Metadata Sanitization',
          fileName:
            processedFiles.length === 1
              ? processedFiles[0].fileName
              : 'Resized-Images-Batch.zip',
          pageCount: processedFiles.length,
          summary: `Resized & compressed ${processedFiles.length} image(s) via client-side HTML5 Canvas with EXIF/GPS stripping.`,
          metadataStripped: true,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      } else if (route === '/png-to-jpg') {
        if (imageQueue.length === 0) throw new Error('Please add at least one image first.');
        const outMime: 'image/jpeg' | 'image/png' | 'image/webp' =
          convertTargetFormat === 'png'
            ? 'image/png'
            : convertTargetFormat === 'webp'
            ? 'image/webp'
            : 'image/jpeg';
        const converted: Array<{ fileName: string; data: Uint8Array }> = [];
        for (const item of imageQueue) {
          const res = await processImageViaCanvas(
            item,
            item.width,
            item.height,
            outMime,
            convertQualityPct / 100,
            convertBgColor
          );
          const base = item.fileName.replace(/\.(jpe?g|png|webp)$/i, '');
          converted.push({
            fileName: `${base}_converted.${convertTargetFormat}`,
            data: res.bytes,
          });
        }
        if (converted.length === 1) {
          triggerDownload(converted[0].data, converted[0].fileName, outMime);
          setStatusMessage(`Converted & downloaded "${converted[0].fileName}".`);
        } else {
          const zipBytes = buildStoreZipArchive(converted);
          const zipName = `Converted-${convertTargetFormat.toUpperCase()}-Images.zip`;
          triggerDownload(zipBytes, zipName, 'application/zip');
          setStatusMessage(`Converted ${converted.length} images and downloaded "${zipName}".`);
        }
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const activePdf = pdfQueue[0] || null;
  const secondaryPdf = pdfQueue[1] || pdfQueue[0] || null;

  const comparisonDiff =
    route === '/compare-pdf' && activePdf && secondaryPdf
      ? compareTwoPdfPageTexts(activePdf.extractedPageTexts, secondaryPdf.extractedPageTexts)
      : null;

  const extractiveSummary =
    route === '/ai-pdf-summarizer' && activePdf
      ? summarizePdfTextExtractive(activePdf.extractedPageTexts, summaryBulletCount)
      : null;

  // Determine Primary Action Button Label
  const getPrimaryActionButtonLabel = (): string => {
    if (isProcessing) return 'Processing Locally in Browser...';
    switch (route) {
      case '/merge-pdf':
        return 'Merge & Download PDF';
      case '/split-pdf':
        return 'Split & Download PDF / ZIP';
      case '/remove-pdf-pages':
        return 'Remove Selected Pages & Download PDF';
      case '/extract-pdf-pages':
        return 'Extract Selected Pages & Download PDF';
      case '/organize-pdf':
        return 'Save Organized PDF';
      case '/scan-to-pdf':
        return 'Enhance Scans & Export to PDF';
      case '/compress-pdf':
        return 'Compress PDF & Download';
      case '/repair-pdf':
        return 'Repair Structure & Download PDF';
      case '/ocr-pdf':
        return ocrExportFormat === 'txt'
          ? 'Download OCR Transcript (.TXT)'
          : 'Build Searchable OCR PDF & Download';
      case '/jpg-to-pdf':
      case '/images-to-pdf':
        return 'Convert Images & Download PDF';
      case '/word-to-pdf':
        return 'Convert Word to PDF & Download';
      case '/powerpoint-to-pdf':
        return 'Convert Slides to PDF & Download';
      case '/excel-to-pdf':
        return 'Convert Spreadsheet to PDF & Download';
      case '/html-to-pdf':
        return 'Render HTML to PDF & Download';
      case '/pdf-to-jpg':
        return `Render Pages to .${pdfToImgFormat.toUpperCase()} & Download`;
      case '/pdf-to-word':
        return 'Convert & Download Word (.DOCX)';
      case '/pdf-to-powerpoint':
        return 'Export Presentation Slide Deck';
      case '/pdf-to-excel':
        return 'Extract Table & Download Excel (.CSV)';
      case '/pdf-to-pdfa':
        return `Convert to ${pdfaLevel} & Download`;
      case '/pdf-to-markdown':
        return 'Convert & Download Markdown (.MD)';
      case '/rotate-pdf':
        return 'Apply Rotation & Download PDF';
      case '/add-page-numbers-pdf':
        return 'Add Page Numbers & Download PDF';
      case '/watermark-pdf':
        return 'Stamp Watermark & Download PDF';
      case '/crop-pdf':
        return 'Crop Margins & Download PDF';
      case '/edit-pdf':
        return 'Apply Annotation & Download PDF';
      case '/pdf-forms':
        return flattenForms
          ? 'Fill, Flatten & Download PDF Form'
          : 'Fill & Download Editable PDF Form';
      case '/sign-pdf':
        return 'Stamp Signature & Download Signed PDF';
      case '/unlock-pdf':
        return 'Remove Restrictions & Download PDF';
      case '/protect-pdf':
        return 'Apply Security Policy & Download PDF';
      case '/compare-pdf':
        return 'Generate & Download Diff Report PDF';
      case '/ai-pdf-summarizer':
        return summaryExportFormat === 'md'
          ? 'Download Executive Summary (.MD)'
          : 'Export Executive Summary PDF';
      case '/translate-pdf':
        return `Export Translated PDF (${translationLang.toUpperCase()})`;
      case '/resize-pdf':
        return 'Resize / Compress & Download PDF';
      case '/image-resizer':
        return imageQueue.length > 1 ? 'Resize & Download (.ZIP)' : 'Resize & Download';
      case '/png-to-jpg':
        return `Convert to .${convertTargetFormat.toUpperCase()} & Download`;
    }
  };

  // Left Column Workspace Content
  const leftColumnNode = (
    <>
      {/* Hidden File Inputs */}
      <input
        ref={pdfInputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple={route === '/merge-pdf'}
        onChange={(e) => handlePdfFilesSelected(e.target.files, 0)}
        className="sr-only"
        aria-label="Upload PDF File"
      />
      <input
        ref={secondaryPdfInputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={(e) => handlePdfFilesSelected(e.target.files, 1)}
        className="sr-only"
        aria-label="Upload Revised PDF File for Comparison"
      />
      <input
        ref={imgInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        multiple
        capture={route === '/scan-to-pdf' ? 'environment' : undefined}
        onChange={(e) => handleImageFilesSelected(e.target.files)}
        className="sr-only"
        aria-label="Upload Image Files"
      />
      <input
        ref={officeInputRef}
        type="file"
        accept=".docx,.doc,.pptx,.xlsx,.csv,.html,.htm,.txt,.md"
        onChange={(e) => handleOfficeFilesSelected(e.target.files)}
        className="sr-only"
        aria-label="Upload Office or HTML Document"
      />

      {/* Primary Dropzone */}
      <button
        type="button"
        onClick={() => {
          if (isImageTool) imgInputRef.current?.click();
          else if (isOfficeToPdfTool) officeInputRef.current?.click();
          else pdfInputRef.current?.click();
        }}
        className={`w-full min-h-[156px] rounded-2xl border-2 border-dashed transition-all px-6 py-6 flex flex-col items-center justify-center text-center cursor-pointer bg-white ${
          isDragOver
            ? 'border-[#2563EB] bg-blue-50/40 ring-4 ring-blue-500/10'
            : 'border-slate-300 hover:border-[#2563EB]/60 hover:bg-[#F8FAFC]'
        }`}
      >
        <div className="w-11 h-11 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-center text-slate-600 mb-3">
          <Upload className="w-5 h-5" />
        </div>
        <p className="text-base font-semibold text-[#0F172A]">
          {route === '/merge-pdf'
            ? 'Drag & drop multiple PDF files here'
            : route === '/compare-pdf'
            ? 'Drag & drop Original or Revised PDF file here'
            : isImageTool
            ? 'Drag & drop JPG, PNG, or WebP images here'
            : isOfficeToPdfTool
            ? `Drag & drop your ${
                route === '/word-to-pdf'
                  ? 'Word (.docx / .txt)'
                  : route === '/powerpoint-to-pdf'
                  ? 'PowerPoint (.pptx)'
                  : route === '/excel-to-pdf'
                  ? 'Excel (.xlsx / .csv)'
                  : 'HTML (.html)'
              } file here`
            : 'Drag & drop a PDF file here'}
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Up to 50MB • No server upload • Processed 100% locally in your browser
        </p>
      </button>

      {/* IMAGE QUEUE WORKSPACE (/jpg-to-pdf, /images-to-pdf, /scan-to-pdf, /image-resizer, /png-to-jpg) */}
      {isImageTool && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <FileImage className="w-4 h-4 text-[#2563EB]" />
              <h2 className="text-sm font-bold text-[#0F172A]">
                Image Queue ({imageQueue.length} file{imageQueue.length === 1 ? '' : 's'})
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => imgInputRef.current?.click()}
                className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-[#0F172A] border border-slate-200"
              >
                + Add Images
              </button>
              <button
                type="button"
                onClick={loadSampleDataForRoute}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-slate-600 border border-slate-200"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Sample</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {imageQueue.map((img, idx) => {
              const targetDims =
                route === '/image-resizer'
                  ? resolveResizedDimensions(img.width, img.height, imageResizerOptions)
                  : { width: img.width, height: img.height };
              const previewInfo = previewCompressedSizesById[img.id];
              const isSelectedForPreview =
                route === '/image-resizer' &&
                idx === Math.min(activePreviewImageIdx, imageQueue.length - 1);

              return (
                <div
                  key={img.id}
                  onClick={() => {
                    if (route === '/image-resizer') setActivePreviewImageIdx(idx);
                  }}
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                    isSelectedForPreview
                      ? 'bg-blue-50/50 border-[#2563EB]/40 ring-1 ring-[#2563EB]/20'
                      : 'bg-[#F8FAFC] border-slate-200'
                  } ${route === '/image-resizer' ? 'cursor-pointer' : ''}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={img.dataUrl}
                      alt={img.fileName}
                      className="w-14 h-14 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0F172A] truncate flex items-center gap-2">
                        <span>
                          {idx + 1}. {img.fileName}
                        </span>
                        {isSelectedForPreview && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-100 text-[#2563EB] text-[10px] font-semibold">
                            Live Preview
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                        Original: {img.width} × {img.height} px • {formatBytes(img.sizeBytes)}
                      </div>
                      {route === '/image-resizer' && (
                        <div className="text-[11px] font-semibold text-[#2563EB] mt-0.5 font-mono">
                          Resized: {targetDims.width} × {targetDims.height} px
                          {previewInfo
                            ? ` • Compressed: ${formatBytes(previewInfo.bytes)} (.${previewInfo.ext.toUpperCase()} @ ${previewInfo.qualityPct}%)`
                            : ''}
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setImageQueue((prev) => prev.filter((item) => item.id !== img.id));
                    }}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-red-600"
                    aria-label={`Remove ${img.fileName}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Live HTML5 Preview Canvas for /image-resizer */}
          {route === '/image-resizer' && imageQueue.length > 0 && (
            <div className="pt-4 border-t border-slate-100 space-y-3">
              {(() => {
                const safeIdx = Math.min(activePreviewImageIdx, imageQueue.length - 1);
                const activeImg = imageQueue[safeIdx] || imageQueue[0];
                const dims = resolveResizedDimensions(
                  activeImg.width,
                  activeImg.height,
                  imageResizerOptions
                );
                const previewInfo = previewCompressedSizesById[activeImg.id];
                const { ext } = resolveOutputMimeAndExtension(
                  activeImg.mimeType,
                  imageResizerOptions.outputFormat
                );
                return (
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-[#0F172A] block">
                          Live HTML5 Canvas Preview — {activeImg.fileName}
                        </span>
                        <span className="text-[11px] text-slate-600 font-mono">
                          {activeImg.width} × {activeImg.height} px ({formatBytes(activeImg.sizeBytes)}) →{' '}
                          <strong className="text-[#2563EB]">
                            {dims.width} × {dims.height} px (
                            {previewInfo ? formatBytes(previewInfo.bytes) : 'Calculating...'})
                          </strong>
                        </span>
                      </div>
                      <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-mono font-semibold text-[#0F172A]">
                        .{ext.toUpperCase()} • EXIF/GPS Stripped
                      </span>
                    </div>

                    <div className="w-full rounded-xl bg-white border border-slate-200 p-4 flex items-center justify-center min-h-[190px]">
                      <canvas
                        ref={resizerPreviewCanvasRef}
                        data-testid="image-resizer-live-canvas"
                        aria-label="Live resized image preview canvas"
                        className="max-w-full h-auto rounded border border-slate-200 shadow-2xs"
                      />
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* OFFICE / HTML TO PDF WORKSPACE (/word-to-pdf, /powerpoint-to-pdf, /excel-to-pdf, /html-to-pdf) */}
      {isOfficeToPdfTool && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              {route === '/excel-to-pdf' ? (
                <FileSpreadsheet className="w-4 h-4 text-[#2563EB]" />
              ) : route === '/html-to-pdf' ? (
                <FileCode className="w-4 h-4 text-[#2563EB]" />
              ) : (
                <FileText className="w-4 h-4 text-[#2563EB]" />
              )}
              <h2 className="text-sm font-bold text-[#0F172A]">
                Parsed Document Preview — {officeFileName}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => officeInputRef.current?.click()}
              className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-[#0F172A] border border-slate-200"
            >
              Choose File
            </button>
          </div>

          <div>
            <label
              htmlFor="office-parsed-editor"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              {route === '/html-to-pdf'
                ? 'HTML Markup Input (Editable Sandbox Preview)'
                : 'Extracted Document Content (Editable before PDF layout)'}
            </label>
            <textarea
              id="office-parsed-editor"
              rows={9}
              value={editableTextContent}
              onChange={(e) => setEditableTextContent(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs font-mono text-[#0F172A] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
        </div>
      )}

      {/* PDF TOOLS LEFT WORKSPACE */}
      {!isImageTool && !isOfficeToPdfTool && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#2563EB]" />
              <h2 className="text-sm font-bold text-[#0F172A]">
                {route === '/merge-pdf'
                  ? `Multi-PDF Merge Queue (${pdfQueue.length} files • ${pdfQueue.reduce(
                      (s, f) => s + f.pageCount,
                      0
                    )} total pages)`
                  : route === '/compare-pdf'
                  ? 'Side-by-Side PDF Redline & Diff Inspector'
                  : activePdf
                  ? `${activePdf.fileName} (${activePdf.pageCount} pages • ${formatBytes(
                      activePdf.sizeBytes
                    )})`
                  : 'No PDF Loaded'}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-[#0F172A] border border-slate-200"
              >
                {route === '/merge-pdf' ? '+ Add PDFs' : 'Select PDF'}
              </button>
              <button
                type="button"
                onClick={loadSampleDataForRoute}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-slate-600 border border-slate-200"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Sample</span>
              </button>
            </div>
          </div>

          {/* /merge-pdf Queue List */}
          {route === '/merge-pdf' && (
            <div className="space-y-2.5">
              {pdfQueue.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0F172A] truncate">
                      {idx + 1}. {item.fileName}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                      {item.pageCount} pages • {formatBytes(item.sizeBytes)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        setPdfQueue((prev) => {
                          const copy = [...prev];
                          [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                          return copy;
                        })
                      }
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 disabled:opacity-40"
                      aria-label="Move PDF up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === pdfQueue.length - 1}
                      onClick={() =>
                        setPdfQueue((prev) => {
                          const copy = [...prev];
                          [copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]];
                          return copy;
                        })
                      }
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 disabled:opacity-40"
                      aria-label="Move PDF down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={pdfQueue.length <= 1}
                      onClick={() =>
                        setPdfQueue((prev) => prev.filter((p) => p.id !== item.id))
                      }
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-red-600 disabled:opacity-40"
                      aria-label="Remove PDF"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* /organize-pdf & /rotate-pdf Visual Reorder + Per-Page Rotate Grid */}
          {(route === '/organize-pdf' || route === '/rotate-pdf') && activePdf && (
            <div className="space-y-3">
              <div className="text-xs text-slate-600">
                Use the per-page controls below to reorder, rotate (+90°), or remove individual pages:
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {pageSpecs.map((spec, idx) => (
                  <div
                    key={`${spec.originalPageNumber}-${idx}`}
                    className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col items-center text-center"
                  >
                    <div className="w-full aspect-[8.5/11] rounded-lg bg-white border border-slate-200 flex flex-col items-center justify-center mb-2 shadow-2xs">
                      <FileText
                        className="w-5 h-5 text-[#2563EB] mb-1 transition-transform"
                        style={{ transform: `rotate(${spec.rotationDeltaDeg}deg)` }}
                      />
                      <span className="text-xs font-mono font-bold text-[#0F172A]">
                        Page {spec.originalPageNumber}
                      </span>
                      {spec.rotationDeltaDeg > 0 && (
                        <span className="mt-1 px-1.5 py-0.5 rounded bg-blue-50 text-[#2563EB] text-[10px] font-mono font-semibold">
                          +{spec.rotationDeltaDeg}°
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-center gap-1 w-full">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          setPageSpecs((prev) => {
                            const copy = [...prev];
                            [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                            return copy;
                          })
                        }
                        className="p-1 rounded bg-white border border-slate-200 text-slate-600 disabled:opacity-40"
                        title="Move Page Left"
                      >
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPageSpecs((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    rotationDeltaDeg: ((item.rotationDeltaDeg + 90) % 360) as
                                      | 0
                                      | 90
                                      | 180
                                      | 270,
                                  }
                                : item
                            )
                          )
                        }
                        className="px-2 py-1 rounded bg-white border border-slate-200 text-[#2563EB] text-[11px] font-semibold inline-flex items-center gap-1"
                        title="Rotate 90° Clockwise"
                      >
                        <RotateCw className="w-3 h-3" />
                        <span>90°</span>
                      </button>
                      <button
                        type="button"
                        disabled={idx === pageSpecs.length - 1}
                        onClick={() =>
                          setPageSpecs((prev) => {
                            const copy = [...prev];
                            [copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]];
                            return copy;
                          })
                        }
                        className="p-1 rounded bg-white border border-slate-200 text-slate-600 disabled:opacity-40"
                        title="Move Page Right"
                      >
                        <ArrowRight className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={pageSpecs.length <= 1}
                        onClick={() =>
                          setPageSpecs((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-1 rounded bg-white border border-slate-200 text-slate-500 hover:text-red-600 disabled:opacity-40"
                        title="Delete Page"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* /remove-pdf-pages Interactive Deletion Grid */}
          {route === '/remove-pdf-pages' && activePdf && (
            <div className="space-y-3">
              <div className="text-xs text-slate-600">
                Click any page thumbnail below to mark it for removal ({pagesMarkedForRemoval.length}{' '}
                marked for deletion, {activePdf.pageCount - pagesMarkedForRemoval.length} remaining):
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                {Array.from({ length: activePdf.pageCount }, (_, idx) => {
                  const pageNum = idx + 1;
                  const isRemoved = pagesMarkedForRemoval.includes(pageNum);
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() =>
                        setPagesMarkedForRemoval((prev) =>
                          prev.includes(pageNum)
                            ? prev.filter((p) => p !== pageNum)
                            : [...prev, pageNum]
                        )
                      }
                      className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                        isRemoved
                          ? 'bg-red-50 border-red-300 text-red-800'
                          : 'bg-[#F8FAFC] border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="w-full aspect-[8.5/11] rounded bg-white border border-slate-200 flex flex-col items-center justify-center mb-1.5">
                        <Trash2
                          className={`w-4 h-4 mb-1 ${
                            isRemoved ? 'text-red-600' : 'text-slate-400'
                          }`}
                        />
                        <span className="text-[11px] font-mono font-bold">P.{pageNum}</span>
                      </div>
                      <span className="text-[11px] font-semibold">
                        {isRemoved ? 'Delete' : 'Keep'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* /split-pdf & /extract-pdf-pages Interactive Selection Grid */}
          {(route === '/split-pdf' || route === '/extract-pdf-pages') && activePdf && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>
                  Click pages below to toggle selection ({splitSelectedPages.length} of{' '}
                  {activePdf.pageCount} selected):
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSplitSelectedPages(
                        Array.from({ length: activePdf.pageCount }, (_, i) => i + 1)
                      )
                    }
                    className="text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    Select All
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => setSplitSelectedPages([1])}
                    className="text-xs font-semibold text-slate-600 hover:underline"
                  >
                    Reset
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                {Array.from({ length: activePdf.pageCount }, (_, idx) => {
                  const pageNum = idx + 1;
                  const isSelected = splitSelectedPages.includes(pageNum);
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() =>
                        setSplitSelectedPages((prev) =>
                          prev.includes(pageNum)
                            ? prev.filter((p) => p !== pageNum)
                            : [...prev, pageNum].sort((a, b) => a - b)
                        )
                      }
                      className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50/80 border-[#2563EB] ring-1 ring-[#2563EB]/30 text-[#2563EB]'
                          : 'bg-[#F8FAFC] border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="w-full aspect-[8.5/11] rounded bg-white border border-slate-200 flex flex-col items-center justify-center mb-1.5 shadow-2xs">
                        <FileText className="w-4 h-4 text-slate-400 mb-1" />
                        <span className="text-[11px] font-mono font-bold">P.{pageNum}</span>
                      </div>
                      <span className="text-[11px] font-semibold">
                        {isSelected ? 'Selected' : `Page ${pageNum}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* /resize-pdf & /compress-pdf Dimensions & Before/After File Size Card */}
          {(route === '/resize-pdf' || route === '/compress-pdf') && activePdf && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#0F172A]">
                    Source Dimensions: {activePdf.firstPageSize.width} ×{' '}
                    {activePdf.firstPageSize.height} pt ({activePdf.pageCount} pages)
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Original File Size: {formatBytes(activePdf.sizeBytes)}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-blue-50 text-[#2563EB] border border-blue-200 text-xs font-semibold">
                  Target:{' '}
                  {
                    getPdfResizePaperDimensions(
                      resizeOptions.targetPaper,
                      activePdf.firstPageSize.width,
                      activePdf.firstPageSize.height,
                      resizeOptions.customScalePercent
                    ).label
                  }
                </span>
              </div>

              {lastResizeComparison && (
                <div
                  data-testid="resize-before-after-card"
                  className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <span className="text-xs font-bold text-emerald-950 block">
                      Before / After File Size Comparison
                    </span>
                    <span className="text-xs text-emerald-800 font-mono">
                      Before: {formatBytes(lastResizeComparison.beforeBytes)} → After:{' '}
                      {formatBytes(lastResizeComparison.afterBytes)}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-white border border-emerald-300 text-xs font-bold text-emerald-900">
                    {lastResizeComparison.afterBytes < lastResizeComparison.beforeBytes
                      ? `Saved ${Math.round(
                          (1 -
                            lastResizeComparison.afterBytes /
                              lastResizeComparison.beforeBytes) *
                            100
                        )}%`
                      : 'Optimized Output'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* /add-page-numbers-pdf & /watermark-pdf & /crop-pdf & /edit-pdf Live Page 1 Preview */}
          {(route === '/add-page-numbers-pdf' ||
            route === '/watermark-pdf' ||
            route === '/crop-pdf' ||
            route === '/edit-pdf') &&
            activePdf && (
              <div className="p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col items-center">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  Live Page 1 Visual Preview
                </div>
                <div className="relative w-60 aspect-[8.5/11] bg-white rounded-lg border-2 border-slate-300 shadow-xs p-4 flex flex-col justify-between overflow-hidden">
                  {/* Top Header Preview */}
                  <div className="text-[10px] font-mono font-bold text-[#2563EB] text-center min-h-[16px]">
                    {route === '/add-page-numbers-pdf' &&
                      (pageNumConfig.position === 'top-center' ||
                        pageNumConfig.position === 'top-right') &&
                      !pageNumConfig.skipCoverPage &&
                      formatPageNumberLabel(
                        pageNumConfig.format,
                        pageNumConfig.startNumber,
                        activePdf.pageCount
                      )}
                    {route === '/watermark-pdf' &&
                      watermarkConfig.placement === 'top-header' &&
                      watermarkConfig.text}
                    {route === '/edit-pdf' &&
                      editAnnotationConfig.position === 'top' && (
                        <span className="px-2 py-0.5 rounded bg-blue-50 border border-blue-300 text-[10px]">
                          {editAnnotationConfig.text}
                        </span>
                      )}
                  </div>

                  {/* Center Content */}
                  <div className="space-y-2 my-auto px-2 relative">
                    <div className="h-2.5 w-3/4 bg-slate-200 rounded" />
                    <div className="h-2 w-full bg-slate-100 rounded" />
                    <div className="h-2 w-5/6 bg-slate-100 rounded" />
                    {route === '/watermark-pdf' && watermarkConfig.placement === 'diagonal' && (
                      <div
                        className="text-center font-bold uppercase tracking-wider text-[#2563EB] select-none pointer-events-none"
                        style={{
                          opacity: watermarkConfig.opacity,
                          transform: 'rotate(-28deg)',
                          fontSize: '13px',
                        }}
                      >
                        {watermarkConfig.text}
                      </div>
                    )}
                    {route === '/crop-pdf' && (
                      <div className="p-2 rounded border-2 border-dashed border-[#2563EB] bg-blue-50/30 text-[10px] font-mono text-[#2563EB] text-center">
                        CropBox Trim: T:{cropMargins.topPt}pt B:{cropMargins.bottomPt}pt L:
                        {cropMargins.leftPt}pt R:{cropMargins.rightPt}pt
                      </div>
                    )}
                    {route === '/edit-pdf' && editAnnotationConfig.position === 'middle' && (
                      <div className="px-2 py-1 rounded bg-amber-100 border border-amber-300 text-[10px] font-bold text-slate-900 text-center">
                        {editAnnotationConfig.text}
                      </div>
                    )}
                  </div>

                  {/* Bottom Footer Preview */}
                  <div className="text-[10px] font-mono font-bold text-[#2563EB] text-center min-h-[16px]">
                    {route === '/add-page-numbers-pdf' &&
                      pageNumConfig.position.startsWith('bottom') &&
                      !pageNumConfig.skipCoverPage &&
                      formatPageNumberLabel(
                        pageNumConfig.format,
                        pageNumConfig.startNumber,
                        activePdf.pageCount
                      )}
                    {route === '/watermark-pdf' &&
                      watermarkConfig.placement === 'bottom-footer' &&
                      watermarkConfig.text}
                    {route === '/edit-pdf' &&
                      editAnnotationConfig.position === 'bottom' && (
                        <span className="px-2 py-0.5 rounded bg-blue-50 border border-blue-300 text-[10px]">
                          {editAnnotationConfig.text}
                        </span>
                      )}
                  </div>
                </div>
              </div>
            )}

          {/* /sign-pdf Interactive HTML5 Canvas Signature Pad */}
          {route === '/sign-pdf' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                  <PenTool className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Draw Your Signature on Local HTML5 Canvas (or use Typed Stamp)</span>
                </span>
                <button
                  type="button"
                  onClick={clearSignatureCanvas}
                  className="text-xs font-semibold text-slate-600 hover:text-red-600 underline"
                >
                  Clear Signature Pad
                </button>
              </div>
              <canvas
                ref={sigCanvasRef}
                width={520}
                height={130}
                onMouseDown={(e) => {
                  const canvas = sigCanvasRef.current;
                  if (!canvas) return;
                  const rect = canvas.getBoundingClientRect();
                  const ctx = canvas.getContext('2d');
                  if (!ctx) return;
                  ctx.strokeStyle = '#1E3A8A';
                  ctx.lineWidth = 2.5;
                  ctx.lineCap = 'round';
                  ctx.beginPath();
                  ctx.moveTo(
                    ((e.clientX - rect.left) * canvas.width) / rect.width,
                    ((e.clientY - rect.top) * canvas.height) / rect.height
                  );
                  setIsDrawingSig(true);
                  setHasDrawnSig(true);
                }}
                onMouseMove={(e) => {
                  if (!isDrawingSig) return;
                  const canvas = sigCanvasRef.current;
                  if (!canvas) return;
                  const rect = canvas.getBoundingClientRect();
                  const ctx = canvas.getContext('2d');
                  if (!ctx) return;
                  ctx.lineTo(
                    ((e.clientX - rect.left) * canvas.width) / rect.width,
                    ((e.clientY - rect.top) * canvas.height) / rect.height
                  );
                  ctx.stroke();
                }}
                onMouseUp={() => setIsDrawingSig(false)}
                onMouseLeave={() => setIsDrawingSig(false)}
                className="w-full h-32 rounded-xl bg-[#F8FAFC] border-2 border-slate-200 cursor-crosshair"
              />
            </div>
          )}

          {/* /pdf-forms Interactive Form Field Inspector */}
          {route === '/pdf-forms' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0F172A]">
                  Interactive AcroForm Fields ({formFields.length} fields)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setFormFields((prev) => [
                      ...prev,
                      { name: `CustomField_${prev.length + 1}`, value: 'Verified Entry' },
                    ])
                  }
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  + Add Form Field
                </button>
              </div>
              <div className="space-y-2">
                {formFields.map((field, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200"
                  >
                    <input
                      type="text"
                      value={field.name}
                      onChange={(e) =>
                        setFormFields((prev) =>
                          prev.map((f, i) => (i === idx ? { ...f, name: e.target.value } : f))
                        )
                      }
                      aria-label={`Field ${idx + 1} Name`}
                      className="col-span-5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-mono text-[#0F172A]"
                    />
                    <input
                      type="text"
                      value={field.value}
                      onChange={(e) =>
                        setFormFields((prev) =>
                          prev.map((f, i) => (i === idx ? { ...f, value: e.target.value } : f))
                        )
                      }
                      aria-label={`Field ${idx + 1} Value`}
                      className="col-span-6 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-[#0F172A]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFormFields((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="col-span-1 p-1.5 text-slate-400 hover:text-red-600"
                      aria-label="Remove form field"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* /ocr-pdf, /pdf-to-word, /pdf-to-powerpoint, /pdf-to-excel, /pdf-to-markdown, /translate-pdf Text/Markdown Preview */}
          {(route === '/ocr-pdf' ||
            route === '/pdf-to-word' ||
            route === '/pdf-to-powerpoint' ||
            route === '/pdf-to-excel' ||
            route === '/pdf-to-markdown' ||
            route === '/translate-pdf') &&
            activePdf && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0F172A]">
                    {route === '/translate-pdf'
                      ? `Live Translated Document Preview (${translationLang.toUpperCase()})`
                      : route === '/pdf-to-markdown'
                      ? 'Live Markdown (.MD) Preview'
                      : route === '/pdf-to-excel'
                      ? 'Extracted Spreadsheet Rows Preview (.CSV)'
                      : 'Extracted Page Text Preview'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const textToCopy =
                        route === '/translate-pdf'
                          ? translatedTextDraft
                          : route === '/pdf-to-markdown'
                          ? convertPdfTextToMarkdown(
                              activePdf.fileName,
                              activePdf.extractedPageTexts
                            )
                          : route === '/pdf-to-excel'
                          ? convertPdfTextToExcelCsv(activePdf.extractedPageTexts)
                          : editableTextContent;
                      navigator.clipboard?.writeText(textToCopy);
                      setStatusMessage('Copied preview text to clipboard.');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy Text</span>
                  </button>
                </div>
                <textarea
                  rows={8}
                  aria-label="Document Preview Content"
                  value={
                    route === '/translate-pdf'
                      ? translatedTextDraft
                      : route === '/pdf-to-markdown'
                      ? convertPdfTextToMarkdown(activePdf.fileName, activePdf.extractedPageTexts)
                      : route === '/pdf-to-excel'
                      ? convertPdfTextToExcelCsv(activePdf.extractedPageTexts)
                      : editableTextContent
                  }
                  onChange={(e) => {
                    if (route === '/translate-pdf') {
                      setTranslatedTextDraft(e.target.value);
                    } else {
                      setEditableTextContent(e.target.value);
                    }
                  }}
                  className="w-full p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs font-mono text-[#0F172A] leading-relaxed"
                />
              </div>
            )}

          {/* /compare-pdf Side-by-Side Redline Diff Inspector */}
          {route === '/compare-pdf' && comparisonDiff && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase text-slate-400">
                      Original Document (A)
                    </div>
                    <div className="text-xs font-bold text-[#0F172A] truncate">
                      {activePdf?.fileName}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => pdfInputRef.current?.click()}
                    className="px-2 py-1 rounded bg-white border border-slate-200 text-[11px] font-semibold text-[#2563EB]"
                  >
                    Replace A
                  </button>
                </div>
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase text-slate-400">
                      Revised Document (B)
                    </div>
                    <div className="text-xs font-bold text-[#0F172A] truncate">
                      {secondaryPdf?.fileName}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => secondaryPdfInputRef.current?.click()}
                    className="px-2 py-1 rounded bg-white border border-slate-200 text-[11px] font-semibold text-[#2563EB]"
                  >
                    Replace B
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-1.5 max-h-60 overflow-y-auto font-mono text-xs">
                {comparisonDiff.diffLines.map((line, i) => (
                  <div
                    key={i}
                    className={`px-2.5 py-1 rounded ${
                      line.type === 'added'
                        ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 font-semibold'
                        : line.type === 'removed'
                        ? 'bg-red-50 text-red-900 border border-red-200 font-semibold'
                        : 'text-slate-600'
                    }`}
                  >
                    {line.text}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* /ai-pdf-summarizer Extractive Key-Sentence Digest */}
          {route === '/ai-pdf-summarizer' && extractiveSummary && (
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>Offline TF-IDF Extractive Executive Summary</span>
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {extractiveSummary.wordCount} total words analyzed
                  </span>
                </div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider pt-1">
                  Detected Section Headings
                </div>
                <ul className="space-y-1 text-xs text-slate-700 font-medium">
                  {extractiveSummary.headings.map((h, i) => (
                    <li key={i} className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider pt-2">
                  Top {extractiveSummary.keyBullets.length} Key Clauses &amp; Findings
                </div>
                <ol className="space-y-2 text-xs text-[#0F172A] list-decimal list-inside">
                  {extractiveSummary.keyBullets.map((b, i) => (
                    <li
                      key={i}
                      className="p-2.5 rounded-lg bg-white border border-slate-200 leading-relaxed"
                    >
                      {b}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}

          {/* /repair-pdf, /unlock-pdf, /protect-pdf, /pdf-to-pdfa, /pdf-to-jpg Diagnostics Summary */}
          {(route === '/repair-pdf' ||
            route === '/unlock-pdf' ||
            route === '/protect-pdf' ||
            route === '/pdf-to-pdfa' ||
            route === '/pdf-to-jpg') &&
            activePdf && (
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0F172A]">
                    Local PDF Structural &amp; Security Inspection
                  </span>
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-[#2563EB] border border-blue-200 text-[11px] font-semibold">
                    {activePdf.pageCount} Pages Ready
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  File <span className="font-mono font-semibold">{activePdf.fileName}</span> (
                  {formatBytes(activePdf.sizeBytes)}) is loaded in local WebAssembly memory. Click
                  the primary action button on the right to process and download immediately.
                </p>
              </div>
            )}
        </div>
      )}
    </>
  );

  // Right Column Controls for each route
  const rightColumnControls = (
    <div className="space-y-4">
      {/* /resize-pdf & /compress-pdf */}
      {(route === '/resize-pdf' || route === '/compress-pdf') && (
        <>
          <div>
            <label
              htmlFor="resize-target-paper"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Target Page Size
            </label>
            <select
              id="resize-target-paper"
              value={resizeOptions.targetPaper}
              onChange={(e) =>
                setResizeOptions((prev) => ({
                  ...prev,
                  targetPaper: e.target.value as PdfResizeTargetPaper,
                }))
              }
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F172A]"
            >
              <option value="letter">US Letter (8.5 × 11 in)</option>
              <option value="a4">A4 (210 × 297 mm)</option>
              <option value="legal">US Legal (8.5 × 14 in)</option>
              <option value="custom_scale">Custom Scale (%)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="resize-compression-dpi"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Compression / Downsampling Level
            </label>
            <select
              id="resize-compression-dpi"
              value={String(resizeOptions.compressionDpi)}
              onChange={(e) => {
                const val = e.target.value;
                setResizeOptions((prev) => ({
                  ...prev,
                  compressionDpi:
                    val === 'none' ? 'none' : (Number(val) as PdfCompressionDpi),
                }));
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F172A]"
            >
              <option value="none">Vector Resize Only (No Raster Compression)</option>
              <option value="120">Maximum Compression (120 DPI Screen)</option>
              <option value="150">High Compression (150 DPI Email)</option>
              <option value="180">Balanced e-Filing (180 DPI Recommended)</option>
              <option value="200">Standard Print (200 DPI)</option>
              <option value="250">High-Detail Print (250 DPI)</option>
              <option value="300">Archival Resolution (300 DPI)</option>
            </select>
          </div>
        </>
      )}

      {/* /split-pdf & /extract-pdf-pages */}
      {(route === '/split-pdf' || route === '/extract-pdf-pages') && (
        <div className="space-y-3">
          {route === '/split-pdf' && (
            <div className="space-y-2">
              {[
                {
                  id: 'custom_ranges' as SplitPdfToolMode,
                  title: 'Split by Custom Page Ranges',
                  desc: 'e.g., 1-2, 3',
                },
                {
                  id: 'extract_single' as SplitPdfToolMode,
                  title: 'Extract Selected Pages into 1 PDF',
                  desc: 'Combines pages selected on the left into one PDF',
                },
                {
                  id: 'every_n' as SplitPdfToolMode,
                  title: 'Split Every N Pages',
                  desc: 'Breaks document into uniform N-page chunks (.ZIP)',
                },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer ${
                    splitMode === opt.id
                      ? 'bg-blue-50/70 border-[#2563EB]'
                      : 'bg-[#F8FAFC] border-slate-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="split-pdf-mode"
                    checked={splitMode === opt.id}
                    onChange={() => setSplitMode(opt.id)}
                    className="mt-0.5 text-[#2563EB]"
                  />
                  <div>
                    <span className="text-xs font-bold text-[#0F172A] block">{opt.title}</span>
                    <span className="text-[11px] text-slate-600 block">{opt.desc}</span>
                  </div>
                </label>
              ))}
            </div>
          )}

          {route === '/split-pdf' && splitMode === 'custom_ranges' && (
            <div>
              <label
                htmlFor="split-custom-ranges"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Custom Page Ranges (comma-separated)
              </label>
              <input
                id="split-custom-ranges"
                type="text"
                value={splitCustomRanges}
                onChange={(e) => setSplitCustomRanges(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
              />
            </div>
          )}

          {route === '/extract-pdf-pages' && (
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs text-slate-700">
              Selected Pages to Extract:{' '}
              <span className="font-mono font-bold text-[#2563EB]">
                {splitSelectedPages.join(', ') || '1'}
              </span>
            </div>
          )}
        </div>
      )}

      {/* /organize-pdf, /rotate-pdf, /remove-pdf-pages */}
      {(route === '/organize-pdf' ||
        route === '/rotate-pdf' ||
        route === '/remove-pdf-pages') && (
        <div className="space-y-3">
          {route !== '/remove-pdf-pages' && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  setPageSpecs((prev) =>
                    prev.map((s) => ({
                      ...s,
                      rotationDeltaDeg: ((s.rotationDeltaDeg + 90) % 360) as 0 | 90 | 180 | 270,
                    }))
                  )
                }
                className="py-2.5 px-3 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-[#0F172A] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Rotate All +90°</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setPageSpecs((prev) =>
                    prev.map((s) => ({
                      ...s,
                      rotationDeltaDeg: ((s.rotationDeltaDeg + 180) % 360) as 0 | 90 | 180 | 270,
                    }))
                  )
                }
                className="py-2.5 px-3 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-[#0F172A] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Rotate All +180°</span>
              </button>
            </div>
          )}
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs text-slate-700 space-y-1">
            <div className="font-bold text-[#0F172A]">Output Page Summary</div>
            <div>
              Pages in Output:{' '}
              <span className="font-mono font-bold text-[#2563EB]">
                {route === '/remove-pdf-pages'
                  ? Math.max(0, pageSpecs.length - pagesMarkedForRemoval.length)
                  : pageSpecs.length}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* /add-page-numbers-pdf */}
      {route === '/add-page-numbers-pdf' && (
        <div className="space-y-3">
          <div>
            <label
              htmlFor="pagenum-position"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Position
            </label>
            <select
              id="pagenum-position"
              value={pageNumConfig.position}
              onChange={(e) =>
                setPageNumConfig((prev) => ({
                  ...prev,
                  position: e.target.value as PageNumberPosition,
                }))
              }
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F172A]"
            >
              <option value="bottom-center">Bottom Center</option>
              <option value="bottom-right">Bottom Right</option>
              <option value="bottom-left">Bottom Left</option>
              <option value="top-right">Top Right</option>
              <option value="top-center">Top Center</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="pagenum-format"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Number Format
            </label>
            <select
              id="pagenum-format"
              value={pageNumConfig.format}
              onChange={(e) =>
                setPageNumConfig((prev) => ({
                  ...prev,
                  format: e.target.value as PageNumberFormat,
                }))
              }
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F172A]"
            >
              <option value="n">1</option>
              <option value="page_n">Page 1</option>
              <option value="n_of_total">1 of N</option>
              <option value="page_n_of_total">Page 1 of N</option>
            </select>
          </div>
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs font-semibold text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={pageNumConfig.skipCoverPage}
              onChange={(e) =>
                setPageNumConfig((prev) => ({
                  ...prev,
                  skipCoverPage: e.target.checked,
                }))
              }
              className="rounded border-slate-300 text-[#2563EB]"
            />
            <span>Skip Cover Page (Start numbering on Page 2)</span>
          </label>
        </div>
      )}

      {/* /watermark-pdf */}
      {route === '/watermark-pdf' && (
        <div className="space-y-3">
          <div>
            <label
              htmlFor="watermark-text-input"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Watermark Stamp Text
            </label>
            <input
              id="watermark-text-input"
              type="text"
              value={watermarkConfig.text}
              onChange={(e) =>
                setWatermarkConfig((prev) => ({ ...prev, text: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono text-[#0F172A]"
            />
          </div>
          <div>
            <label
              htmlFor="watermark-placement"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Placement
            </label>
            <select
              id="watermark-placement"
              value={watermarkConfig.placement}
              onChange={(e) =>
                setWatermarkConfig((prev) => ({
                  ...prev,
                  placement: e.target.value as PdfWatermarkConfig['placement'],
                }))
              }
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F172A]"
            >
              <option value="diagonal">Diagonal Across Center (35°)</option>
              <option value="top-header">Top Header Stamp</option>
              <option value="bottom-footer">Bottom Footer Stamp</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="watermark-opacity"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Watermark Opacity ({Math.round(watermarkConfig.opacity * 100)}%)
            </label>
            <input
              id="watermark-opacity"
              type="range"
              min={0.1}
              max={0.9}
              step={0.05}
              value={watermarkConfig.opacity}
              onChange={(e) =>
                setWatermarkConfig((prev) => ({
                  ...prev,
                  opacity: Number(e.target.value) || 0.25,
                }))
              }
              className="w-full accent-[#2563EB]"
            />
          </div>
        </div>
      )}

      {/* /crop-pdf */}
      {route === '/crop-pdf' && (
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              { key: 'topPt', label: 'Top Margin Trim (pt)' },
              { key: 'bottomPt', label: 'Bottom Margin Trim (pt)' },
              { key: 'leftPt', label: 'Left Margin Trim (pt)' },
              { key: 'rightPt', label: 'Right Margin Trim (pt)' },
            ] as const
          ).map((field) => (
            <div key={field.key}>
              <label
                htmlFor={`crop-${field.key}`}
                className="block text-[11px] font-semibold text-slate-600 mb-1"
              >
                {field.label}
              </label>
              <input
                id={`crop-${field.key}`}
                type="number"
                min={0}
                max={180}
                value={cropMargins[field.key]}
                onChange={(e) =>
                  setCropMargins((prev) => ({
                    ...prev,
                    [field.key]: Math.max(0, parseInt(e.target.value, 10) || 0),
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono"
              />
            </div>
          ))}
        </div>
      )}

      {/* /edit-pdf */}
      {route === '/edit-pdf' && (
        <div className="space-y-3">
          <div>
            <label
              htmlFor="edit-pdf-text"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Annotation / Callout Text
            </label>
            <input
              id="edit-pdf-text"
              type="text"
              value={editAnnotationConfig.text}
              onChange={(e) =>
                setEditAnnotationConfig((prev) => ({ ...prev, text: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="edit-pdf-style"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Annotation Style
              </label>
              <select
                id="edit-pdf-style"
                value={editAnnotationConfig.style}
                onChange={(e) =>
                  setEditAnnotationConfig((prev) => ({
                    ...prev,
                    style: e.target.value as PdfAnnotationEditConfig['style'],
                  }))
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
              >
                <option value="callout_box">Bordered Callout Box</option>
                <option value="highlight_banner">Yellow Highlight Banner</option>
                <option value="plain_text">Royal Blue Stamp Text</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="edit-pdf-position"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Vertical Position
              </label>
              <select
                id="edit-pdf-position"
                value={editAnnotationConfig.position}
                onChange={(e) =>
                  setEditAnnotationConfig((prev) => ({
                    ...prev,
                    position: e.target.value as PdfAnnotationEditConfig['position'],
                  }))
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
              >
                <option value="top">Top of Page</option>
                <option value="middle">Center of Page</option>
                <option value="bottom">Bottom of Page</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* /pdf-forms */}
      {route === '/pdf-forms' && (
        <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs font-semibold text-[#0F172A] cursor-pointer">
          <input
            type="checkbox"
            checked={flattenForms}
            onChange={(e) => setFlattenForms(e.target.checked)}
            className="rounded border-slate-300 text-[#2563EB]"
          />
          <span>Flatten AcroForm Fields Permanently (Court-Filing Safe)</span>
        </label>
      )}

      {/* /sign-pdf */}
      {route === '/sign-pdf' && (
        <div className="space-y-3">
          <div>
            <label
              htmlFor="signer-name-input"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Signer Full Name
            </label>
            <input
              id="signer-name-input"
              type="text"
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
            />
          </div>
          <div>
            <label
              htmlFor="signer-title-input"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Title / Bar Number / Verification Note
            </label>
            <input
              id="signer-title-input"
              type="text"
              value={signerTitle}
              onChange={(e) => setSignerTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="sign-target-page"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Target Page
              </label>
              <input
                id="sign-target-page"
                type="number"
                min={1}
                max={activePdf?.pageCount || 1}
                value={signTargetPage}
                onChange={(e) =>
                  setSignTargetPage(Math.max(1, parseInt(e.target.value, 10) || 1))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
              />
            </div>
            <div>
              <label
                htmlFor="sign-placement"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Placement
              </label>
              <select
                id="sign-placement"
                value={signPlacement}
                onChange={(e) =>
                  setSignPlacement(e.target.value as 'bottom-right' | 'bottom-left')
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
              >
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* /protect-pdf & /unlock-pdf & /pdf-to-pdfa & /repair-pdf */}
      {route === '/protect-pdf' && (
        <div className="space-y-3">
          <div>
            <label
              htmlFor="protect-passphrase"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Security Reference ID / Passphrase Token
            </label>
            <input
              id="protect-passphrase"
              type="text"
              value={securityPassphrase}
              onChange={(e) => setSecurityPassphrase(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
            />
          </div>
          <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs font-semibold text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={allowPrintingFlag}
              onChange={(e) => setAllowPrintingFlag(e.target.checked)}
              className="rounded border-slate-300 text-[#2563EB]"
            />
            <span>Permit High-Resolution Printing</span>
          </label>
          <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs font-semibold text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={allowCopyingFlag}
              onChange={(e) => setAllowCopyingFlag(e.target.checked)}
              className="rounded border-slate-300 text-[#2563EB]"
            />
            <span>Permit Text &amp; Graphic Copying</span>
          </label>
        </div>
      )}

      {route === '/pdf-to-pdfa' && (
        <div>
          <label
            htmlFor="pdfa-conformance"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            ISO Archival Conformance Profile
          </label>
          <select
            id="pdfa-conformance"
            value={pdfaLevel}
            onChange={(e) => setPdfaLevel(e.target.value as 'PDF/A-1b' | 'PDF/A-2b')}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F172A]"
          >
            <option value="PDF/A-1b">ISO 19005-1 (PDF/A-1b Court Archival)</option>
            <option value="PDF/A-2b">ISO 19005-2 (PDF/A-2b Long-Term Preservation)</option>
          </select>
        </div>
      )}

      {/* /pdf-to-jpg */}
      {route === '/pdf-to-jpg' && (
        <div className="space-y-3">
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Output Image Format
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['jpg', 'png'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setPdfToImgFormat(fmt)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold uppercase border cursor-pointer ${
                    pdfToImgFormat === fmt
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                  }`}
                >
                  .{fmt}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Render Resolution (DPI)
            </span>
            <div className="grid grid-cols-2 gap-2">
              {([150, 300] as const).map((dpi) => (
                <button
                  key={dpi}
                  type="button"
                  onClick={() => setPdfToImgDpi(dpi)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                    pdfToImgDpi === dpi
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                  }`}
                >
                  {dpi} DPI {dpi === 300 ? '(Print)' : '(Standard)'}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* /ocr-pdf */}
      {route === '/ocr-pdf' && (
        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-1.5">
            OCR Output Format
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setOcrExportFormat('searchable_pdf')}
              className={`py-2.5 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                ocrExportFormat === 'searchable_pdf'
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
              }`}
            >
              Searchable PDF
            </button>
            <button
              type="button"
              onClick={() => setOcrExportFormat('txt')}
              className={`py-2.5 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                ocrExportFormat === 'txt'
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
              }`}
            >
              Plain Text (.TXT)
            </button>
          </div>
        </div>
      )}

      {/* Office / HTML to PDF options */}
      {isOfficeToPdfTool && (
        <div className="space-y-3">
          <div>
            <label
              htmlFor="office-paper-size"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              PDF Paper Size
            </label>
            <select
              id="office-paper-size"
              value={officePaperSize}
              onChange={(e) => setOfficePaperSize(e.target.value as 'letter' | 'a4')}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F172A]"
            >
              <option value="letter">US Letter (8.5 × 11 in)</option>
              <option value="a4">A4 (210 × 297 mm)</option>
            </select>
          </div>
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Orientation
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['portrait', 'landscape'] as const).map((ori) => (
                <button
                  key={ori}
                  type="button"
                  onClick={() => setOfficeOrientation(ori)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold capitalize border cursor-pointer ${
                    officeOrientation === ori
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                  }`}
                >
                  {ori}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* /compare-pdf summary */}
      {route === '/compare-pdf' && comparisonDiff && (
        <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2 text-xs">
          <div className="font-bold text-[#0F172A]">Comparison Redline Metrics</div>
          <div className="flex items-center justify-between text-emerald-800 font-semibold">
            <span>Added Clauses / Lines:</span>
            <span className="font-mono">+{comparisonDiff.addedCount}</span>
          </div>
          <div className="flex items-center justify-between text-red-800 font-semibold">
            <span>Removed Clauses / Lines:</span>
            <span className="font-mono">-{comparisonDiff.removedCount}</span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span>Unchanged Lines:</span>
            <span className="font-mono">{comparisonDiff.unchangedCount}</span>
          </div>
        </div>
      )}

      {/* /ai-pdf-summarizer controls */}
      {route === '/ai-pdf-summarizer' && (
        <div className="space-y-3">
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Executive Summary Depth
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { count: 3, label: 'Brief (3)' },
                  { count: 5, label: 'Standard (5)' },
                  { count: 8, label: 'Detailed (8)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.count}
                  type="button"
                  onClick={() => setSummaryBulletCount(opt.count)}
                  className={`py-2 px-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    summaryBulletCount === opt.count
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Export Format
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSummaryExportFormat('pdf')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                  summaryExportFormat === 'pdf'
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                }`}
              >
                Executive Summary PDF
              </button>
              <button
                type="button"
                onClick={() => setSummaryExportFormat('md')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                  summaryExportFormat === 'md'
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                }`}
              >
                Markdown (.MD)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* /translate-pdf controls */}
      {route === '/translate-pdf' && (
        <div>
          <label
            htmlFor="translate-target-lang"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Target Translation Language
          </label>
          <select
            id="translate-target-lang"
            value={translationLang}
            onChange={(e) => setTranslationLang(e.target.value as SupportedTranslationLang)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F172A]"
          >
            <option value="es">Spanish (Español)</option>
            <option value="fr">French (Français)</option>
            <option value="de">German (Deutsch)</option>
            <option value="pt">Portuguese (Português)</option>
            <option value="hi">Hindi (हिन्दी / Transliterated)</option>
          </select>
        </div>
      )}

      {/* /scan-to-pdf, /jpg-to-pdf, /images-to-pdf controls */}
      {(route === '/scan-to-pdf' ||
        route === '/jpg-to-pdf' ||
        route === '/images-to-pdf') && (
        <div className="space-y-3">
          {route === '/scan-to-pdf' && (
            <div>
              <label
                htmlFor="scan-enhancement-mode"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Document Scan Contrast Filter
              </label>
              <select
                id="scan-enhancement-mode"
                value={scanEnhancementFilter}
                onChange={(e) =>
                  setScanEnhancementFilter(
                    e.target.value as 'grayscale_contrast' | 'bw_threshold' | 'none'
                  )
                }
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F172A]"
              >
                <option value="grayscale_contrast">
                  Clean Grayscale Scan (+35% Contrast Boost)
                </option>
                <option value="bw_threshold">
                  High-Contrast Black &amp; White Text (+85% Contrast)
                </option>
                <option value="none">Original Camera Color</option>
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="img2pdf-pagesize"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              PDF Page Size
            </label>
            <select
              id="img2pdf-pagesize"
              value={imagesToPdfConfig.pageSize}
              onChange={(e) =>
                setImagesToPdfConfig((prev) => ({
                  ...prev,
                  pageSize: e.target.value as ImagesToPdfPageSize,
                }))
              }
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F172A]"
            >
              <option value="letter">US Letter (8.5 × 11 in)</option>
              <option value="a4">A4 (210 × 297 mm)</option>
              <option value="fit_image">Fit to Image Dimensions</option>
            </select>
          </div>

          {imagesToPdfConfig.pageSize !== 'fit_image' && (
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Page Orientation
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(['portrait', 'landscape'] as ImagesToPdfOrientation[]).map((ori) => (
                  <button
                    key={ori}
                    type="button"
                    onClick={() =>
                      setImagesToPdfConfig((prev) => ({ ...prev, orientation: ori }))
                    }
                    className={`py-2 px-3 rounded-xl text-xs font-semibold capitalize border cursor-pointer ${
                      imagesToPdfConfig.orientation === ori
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                    }`}
                  >
                    {ori}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Page Margin
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'none', label: 'None (0 pt)' },
                  { id: 'small', label: 'Small (24 pt)' },
                  { id: 'standard', label: 'Standard (48 pt)' },
                ] as Array<{ id: ImagesToPdfMargin; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    setImagesToPdfConfig((prev) => ({ ...prev, margin: m.id }))
                  }
                  className={`py-2 px-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    imagesToPdfConfig.margin === m.id
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* /image-resizer controls */}
      {route === '/image-resizer' && (
        <div className="space-y-4">
          {/* 1. Resize Mode Selector */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Resize Mode
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'dimensions' as ImageResizerMode, label: 'By Dimensions (px)' },
                  { id: 'percentage' as ImageResizerMode, label: 'By Percentage (%)' },
                  { id: 'preset' as ImageResizerMode, label: 'Quick Presets' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    setImageResizerOptions((prev) => ({
                      ...prev,
                      mode: m.id,
                    }))
                  }
                  className={`py-2 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                    imageResizerOptions.mode === m.id
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mode A: By Dimensions (px) */}
          {imageResizerOptions.mode === 'dimensions' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="img-target-w"
                    className="block text-[11px] font-semibold text-slate-600 mb-1"
                  >
                    Width (px)
                  </label>
                  <input
                    id="img-target-w"
                    type="number"
                    min={16}
                    max={8000}
                    value={imageResizerOptions.targetWidthPx}
                    onChange={(e) => {
                      const nextW = Math.max(16, parseInt(e.target.value, 10) || 800);
                      const activeImg = imageQueue[0];
                      const aspect =
                        activeImg && activeImg.height > 0
                          ? activeImg.width / activeImg.height
                          : 4 / 3;
                      setImageResizerOptions((prev) => ({
                        ...prev,
                        targetWidthPx: nextW,
                        targetHeightPx: prev.lockAspectRatio
                          ? Math.max(1, Math.round(nextW / aspect))
                          : prev.targetHeightPx,
                      }));
                    }}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-mono text-[#0F172A]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="img-target-h"
                    className="block text-[11px] font-semibold text-slate-600 mb-1"
                  >
                    Height (px)
                  </label>
                  <input
                    id="img-target-h"
                    type="number"
                    min={16}
                    max={8000}
                    disabled={imageResizerOptions.lockAspectRatio}
                    value={imageResizerOptions.targetHeightPx}
                    onChange={(e) =>
                      setImageResizerOptions((prev) => ({
                        ...prev,
                        targetHeightPx: Math.max(16, parseInt(e.target.value, 10) || 600),
                      }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-mono text-[#0F172A] disabled:opacity-50"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs font-semibold text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={imageResizerOptions.lockAspectRatio}
                  onChange={(e) =>
                    setImageResizerOptions((prev) => ({
                      ...prev,
                      lockAspectRatio: e.target.checked,
                    }))
                  }
                  className="rounded border-slate-300 text-[#2563EB]"
                />
                <span>Lock Aspect Ratio (Prevent Distortion)</span>
              </label>
            </div>
          )}

          {/* Mode B: By Percentage (%) */}
          {imageResizerOptions.mode === 'percentage' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="img-resize-pct"
                  className="text-xs font-semibold text-slate-700"
                >
                  Scale Percentage
                </label>
                <span className="text-xs font-mono font-bold text-[#2563EB]">
                  {imageResizerOptions.percentage}%
                </span>
              </div>
              <input
                id="img-resize-pct"
                type="range"
                min={10}
                max={200}
                step={5}
                value={imageResizerOptions.percentage}
                onChange={(e) =>
                  setImageResizerOptions((prev) => ({
                    ...prev,
                    percentage: Number(e.target.value) || 100,
                  }))
                }
                className="w-full accent-[#2563EB]"
              />
              <div className="grid grid-cols-4 gap-1.5">
                {[25, 50, 75, 100].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() =>
                      setImageResizerOptions((prev) => ({ ...prev, percentage: pct }))
                    }
                    className={`py-1.5 rounded-lg text-xs font-mono font-semibold border cursor-pointer ${
                      imageResizerOptions.percentage === pct
                        ? 'bg-blue-50 text-[#2563EB] border-[#2563EB]'
                        : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Mode C: Quick Presets */}
          {imageResizerOptions.mode === 'preset' && (
            <div className="space-y-2">
              <label
                htmlFor="img-resize-preset-select"
                className="block text-xs font-semibold text-slate-700"
              >
                Quick Dimension Preset
              </label>
              <select
                id="img-resize-preset-select"
                aria-label="Image Resize Preset"
                value={imageResizerOptions.presetId}
                onChange={(e) =>
                  setImageResizerOptions((prev) => ({
                    ...prev,
                    presetId: e.target.value as ImageResizerPresetId,
                  }))
                }
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F172A]"
              >
                {IMAGE_RESIZER_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500">
                {
                  IMAGE_RESIZER_PRESETS.find((p) => p.id === imageResizerOptions.presetId)
                    ?.description
                }
              </p>
            </div>
          )}

          {/* 2. Output Format Selector */}
          <div>
            <label
              htmlFor="img-resizer-output-format"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Output Image Format
            </label>
            <select
              id="img-resizer-output-format"
              value={imageResizerOptions.outputFormat}
              onChange={(e) =>
                setImageResizerOptions((prev) => ({
                  ...prev,
                  outputFormat: e.target.value as ImageResizerOutputFormat,
                }))
              }
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F172A]"
            >
              <option value="keep_original">Keep Original Format (JPG / PNG / WebP)</option>
              <option value="jpg">JPG (Smallest File Size for Court Portals)</option>
              <option value="png">PNG (Lossless Compression)</option>
              <option value="webp">WebP (High-Efficiency Modern Web)</option>
            </select>
          </div>

          {/* 3. Compression Quality Slider (10% - 100%) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="img-resizer-quality"
                className="text-xs font-semibold text-slate-700"
              >
                Compression Quality
              </label>
              <span className="text-xs font-mono font-bold text-[#2563EB]">
                {imageResizerOptions.qualityPercent}%
              </span>
            </div>
            <input
              id="img-resizer-quality"
              type="range"
              min={10}
              max={100}
              step={5}
              value={imageResizerOptions.qualityPercent}
              onChange={(e) =>
                setImageResizerOptions((prev) => ({
                  ...prev,
                  qualityPercent: Number(e.target.value) || 85,
                }))
              }
              className="w-full accent-[#2563EB]"
            />
          </div>

          {/* 4. Optional Target Max File Size (KB) Binary-Search Compressor */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="img-resizer-target-kb"
                className="text-xs font-semibold text-slate-700"
              >
                Target Max File Size (KB) — Optional
              </label>
              {imageResizerOptions.targetMaxSizeKb && (
                <button
                  type="button"
                  onClick={() =>
                    setImageResizerOptions((prev) => ({ ...prev, targetMaxSizeKb: null }))
                  }
                  className="text-[11px] font-semibold text-[#2563EB] hover:underline"
                >
                  Clear Limit
                </button>
              )}
            </div>
            <input
              id="img-resizer-target-kb"
              type="number"
              min={15}
              max={25000}
              placeholder="e.g. 200 (Auto binary-search quality)"
              value={imageResizerOptions.targetMaxSizeKb ?? ''}
              onChange={(e) => {
                const raw = e.target.value.trim();
                const parsed = raw ? Math.max(15, parseInt(raw, 10) || 0) : null;
                setImageResizerOptions((prev) => ({
                  ...prev,
                  targetMaxSizeKb: parsed && parsed > 0 ? parsed : null,
                }));
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono text-[#0F172A]"
            />
          </div>

          {/* 5. Background Fill Color for Transparent PNG-to-JPG */}
          <div>
            <label
              htmlFor="img-resizer-bg-fill"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Background Fill Color (Transparent PNG → JPG)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Background fill color picker"
                value={imageResizerOptions.backgroundFillHex}
                onChange={(e) =>
                  setImageResizerOptions((prev) => ({
                    ...prev,
                    backgroundFillHex: e.target.value,
                  }))
                }
                className="w-9 h-9 rounded-lg border border-slate-200 bg-white cursor-pointer p-0.5"
              />
              <input
                id="img-resizer-bg-fill"
                type="text"
                value={imageResizerOptions.backgroundFillHex}
                onChange={(e) =>
                  setImageResizerOptions((prev) => ({
                    ...prev,
                    backgroundFillHex: e.target.value,
                  }))
                }
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono text-[#0F172A]"
              />
            </div>
          </div>

          {/* 6. Automatic EXIF & GPS Metadata Removal */}
          <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs font-semibold text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={imageResizerOptions.stripExifAndGps}
              onChange={(e) =>
                setImageResizerOptions((prev) => ({
                  ...prev,
                  stripExifAndGps: e.target.checked,
                }))
              }
              className="rounded border-slate-300 text-[#2563EB]"
            />
            <span>Strip Hidden EXIF, Camera Serial &amp; GPS Location Tags</span>
          </label>
        </div>
      )}

      {/* /png-to-jpg controls */}
      {route === '/png-to-jpg' && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {(['jpg', 'png', 'webp'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setConvertTargetFormat(fmt)}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold uppercase border cursor-pointer ${
                  convertTargetFormat === fmt
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                }`}
              >
                .{fmt}
              </button>
            ))}
          </div>
          <div>
            <label
              htmlFor="convert-bg-fill"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Transparent Background Fill Color
            </label>
            <input
              id="convert-bg-fill"
              type="text"
              value={convertBgColor}
              onChange={(e) => setConvertBgColor(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
            />
          </div>
        </div>
      )}
    </div>
  );

  const secondaryActionNode =
    route === '/image-resizer' ? (
      <a
        href="/jpg-to-pdf"
        onClick={(e) => {
          if (onNavigateToRoute) {
            e.preventDefault();
            onNavigateToRoute('/jpg-to-pdf');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        data-testid="image-resizer-handoff-jpg-to-pdf"
        className="w-full py-2.5 px-4 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-[#0F172A] hover:text-[#2563EB] transition-colors flex items-center justify-center gap-1.5"
      >
        <FileText className="w-3.5 h-3.5 text-[#2563EB]" />
        <span>Need a PDF? Open JPG / PNG to PDF Converter →</span>
      </a>
    ) : undefined;

  const relatedToolsNode =
    route === '/image-resizer' ? (
      <div className="pt-6 border-t border-slate-100">
        <h2 className="text-lg font-bold text-[#0F172A] mb-3">
          Related Image &amp; Court Exhibit Tools
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {IMAGE_RESIZER_RELATED_TOOLS.map((item) => (
            <a
              key={item.route}
              href={item.route}
              onClick={(e) => {
                if (onNavigateToRoute) {
                  e.preventDefault();
                  onNavigateToRoute(item.route);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="p-3.5 rounded-xl bg-[#F8FAFC] hover:bg-blue-50/50 border border-slate-200 hover:border-[#2563EB]/40 transition-colors space-y-1"
            >
              <span className="text-xs font-bold text-[#0F172A] hover:text-[#2563EB] block">
                {item.label}
              </span>
              <span className="text-[11px] text-slate-600 block leading-relaxed">
                {item.subtext}
              </span>
            </a>
          ))}
        </div>
      </div>
    ) : undefined;

  return (
    <ToolWorkspaceLayout
      seoConfig={seoConfig}
      isImageTool={isImageTool}
      errorMessage={errorMessage}
      onDismissError={() => setErrorMessage(null)}
      statusMessage={statusMessage}
      leftColumn={leftColumnNode}
      rightColumnControls={rightColumnControls}
      primaryButtonLabel={getPrimaryActionButtonLabel()}
      primaryButtonDisabled={
        isProcessing ||
        (isImageTool
          ? imageQueue.length === 0
          : isOfficeToPdfTool
          ? !editableTextContent.trim()
          : pdfQueue.length === 0)
      }
      onPrimaryAction={handleExecutePrimaryAction}
      secondaryActionNode={secondaryActionNode}
      relatedToolsNode={relatedToolsNode}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (isImageTool) {
          handleImageFilesSelected(e.dataTransfer.files);
        } else if (isOfficeToPdfTool) {
          handleOfficeFilesSelected(e.dataTransfer.files);
        } else {
          handlePdfFilesSelected(e.dataTransfer.files);
        }
      }}
    />
  );
};
