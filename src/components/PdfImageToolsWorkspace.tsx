/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  FileImage,
  FileText,
  Hash,
  Layers,
  Maximize2,
  RefreshCw,
  RotateCcw,
  Scissors,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import {
  applyPageNumbersToPdf,
  bundleSplitPdfsIntoZip,
  computeResizedImageDimensions,
  convertImagesToFormattedPdf,
  executeSplitPdfTool,
  formatPageNumberLabel,
  getPdfResizePaperDimensions,
  mergeMultiplePdfs,
  parseSelectedPageNumbers,
  PDF_IMAGE_TOOLS_SEO_REGISTRY,
  resizePdfVectorPages,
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
  type PdfCompressionDpi,
  type PdfImageToolRoute,
  type PdfResizeOptions,
  type PdfResizeTargetPaper,
  type SplitPdfToolMode,
} from '../utils/pdfImageUtilities';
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
}

interface PdfQueueFile {
  id: string;
  fileName: string;
  sizeBytes: number;
  pageCount: number;
  firstPageSize: { width: number; height: number };
  bytes: Uint8Array;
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

/**
 * Downsamples and compresses a PDF at 150, 200, or 300 DPI via pdfjs-dist + HTML5 <canvas> + pdf-lib.
 */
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
  const jpegQuality = dpi === 150 ? 0.68 : dpi === 200 ? 0.78 : 0.88;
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

/**
 * Renders an image file onto an HTML5 <canvas> with target dimensions, background fill color,
 * and output format ('image/jpeg' | 'image/png' | 'image/webp').
 */
async function processImageViaCanvas(
  item: ImageQueueFile,
  targetWidth: number,
  targetHeight: number,
  outputMime: 'image/jpeg' | 'image/png' | 'image/webp',
  qualityZeroToOne: number,
  backgroundFillHex = '#FFFFFF'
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

        // Fill background color when exporting to JPEG or when user specified fill
        if (outputMime === 'image/jpeg' || backgroundFillHex) {
          ctx.fillStyle = backgroundFillHex || '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);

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

export const PdfImageToolsWorkspace: React.FC<PdfImageToolsWorkspaceProps> = ({
  route,
  onAppendAuditLog,
}) => {
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);

  const seoConfig = PDF_IMAGE_TOOLS_SEO_REGISTRY[route];
  const isPdfTool =
    route === '/resize-pdf' ||
    route === '/split-pdf' ||
    route === '/add-page-numbers-pdf' ||
    route === '/merge-pdf';

  // PDF Queue State
  const [pdfQueue, setPdfQueue] = useState<PdfQueueFile[]>([]);
  // Image Queue State
  const [imageQueue, setImageQueue] = useState<ImageQueueFile[]>([]);

  const [isDragOver, setIsDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 1. /resize-pdf options
  const [resizeOptions, setResizeOptions] = useState<PdfResizeOptions>({
    targetPaper: 'letter',
    customScalePercent: 100,
    marginInches: 0.5,
    compressionDpi: 'none',
  });
  const [lastResizeComparison, setLastResizeComparison] = useState<{
    beforeBytes: number;
    afterBytes: number;
  } | null>(null);

  // 2. /split-pdf options
  const [splitMode, setSplitMode] = useState<SplitPdfToolMode>('custom_ranges');
  const [splitCustomRanges, setSplitCustomRanges] = useState<string>('1-2, 3');
  const [splitSelectedPages, setSplitSelectedPages] = useState<number[]>([1, 2]);
  const [splitEveryN, setSplitEveryN] = useState<number>(1);

  // 3. /add-page-numbers-pdf options
  const [pageNumConfig, setPageNumConfig] = useState<AddPageNumbersConfig>({
    position: 'bottom-center',
    format: 'page_n_of_total',
    startNumber: 1,
    skipCoverPage: false,
    fontSize: 11,
    marginPt: 32,
  });

  // 5. /image-resizer options
  const [imgResizeConfig, setImgResizeConfig] = useState<ImageResizeConfig>({
    mode: 'exact_px',
    targetWidthPx: 1200,
    targetHeightPx: 900,
    lockAspectRatio: true,
    percentage: 75,
    presetId: 'web_hd_1920',
    qualityPercent: 85,
    stripExifAndGps: true,
  });

  // 6. /png-to-jpg options
  const [convertTargetFormat, setConvertTargetFormat] = useState<'jpg' | 'png' | 'webp'>('jpg');
  const [convertBgColor, setConvertBgColor] = useState<string>('#FFFFFF');
  const [convertQualityPct, setConvertQualityPct] = useState<number>(90);

  // 7. /images-to-pdf options
  const [imagesToPdfConfig, setImagesToPdfConfig] = useState<ImagesToPdfConfig>({
    pageSize: 'letter',
    orientation: 'portrait',
    margin: 'standard',
  });

  const loadSampleDataForRoute = useCallback(async () => {
    setIsProcessing(true);
    setErrorMessage(null);
    setLastResizeComparison(null);
    try {
      if (isPdfTool) {
        const bytes1 = await generateSampleLegalPdf();
        const doc1 = await PDFDocument.load(bytes1);
        const p1 = doc1.getPage(0).getSize();
        const item1: PdfQueueFile = {
          id: 'sample-pdf-1',
          fileName: '01_Apex_Litigation_Discovery_Bundle.pdf',
          sizeBytes: bytes1.byteLength,
          pageCount: doc1.getPageCount(),
          firstPageSize: { width: Math.round(p1.width), height: Math.round(p1.height) },
          bytes: bytes1,
        };

        if (route === '/merge-pdf') {
          const bytes2 = await generateSecondaryDiscoveryPdf();
          const doc2 = await PDFDocument.load(bytes2);
          const p2 = doc2.getPage(0).getSize();
          const item2: PdfQueueFile = {
            id: 'sample-pdf-2',
            fileName: '02_Supplemental_Custodial_Exhibit_Vol2.pdf',
            sizeBytes: bytes2.byteLength,
            pageCount: doc2.getPageCount(),
            firstPageSize: { width: Math.round(p2.width), height: Math.round(p2.height) },
            bytes: bytes2,
          };
          setPdfQueue([item1, item2]);
          setStatusMessage(
            'Loaded 2 sample PDF documents locally in browser memory. Reorder or drop your own PDFs to merge.'
          );
        } else {
          setPdfQueue([item1]);
          setSplitSelectedPages([1, 2]);
          setStatusMessage(
            `Loaded sample ${item1.pageCount}-page PDF locally in browser memory. Configure options on the right or drop your own PDF.`
          );
        }
      } else {
        const sampleImgs = await generateSampleImageQueue();
        setImageQueue(sampleImgs);
        setStatusMessage(
          'Loaded 2 sample images locally in browser memory. Drop your own JPG, PNG, or WebP files to process.'
        );
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to initialize sample files.');
    } finally {
      setIsProcessing(false);
    }
  }, [isPdfTool, route]);

  useEffect(() => {
    loadSampleDataForRoute();
  }, [loadSampleDataForRoute]);

  const handlePdfFilesSelected = async (fileList: FileList | null) => {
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
        const doc = await PDFDocument.load(bytes);
        const firstSize = doc.getPage(0).getSize();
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
        });
      }

      if (added.length > 0) {
        if (route === '/merge-pdf') {
          const onlySample =
            pdfQueue.length > 0 && pdfQueue.every((p) => p.id.startsWith('sample-pdf-'));
          setPdfQueue(onlySample ? added : [...pdfQueue, ...added]);
        } else {
          setPdfQueue([added[0]]);
          setSplitSelectedPages([1]);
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

  const handleExecutePrimaryAction = async () => {
    setErrorMessage(null);
    setIsProcessing(true);

    try {
      if (route === '/resize-pdf') {
        const activePdf = pdfQueue[0];
        if (!activePdf) throw new Error('Please upload a PDF file first.');

        const res = await compressAndResizePdfWithCanvasDpi(activePdf.bytes, resizeOptions);
        const outName = `resized_${activePdf.fileName}`;
        triggerDownload(res.pdfBytes, outName, 'application/pdf');
        setLastResizeComparison({
          beforeBytes: activePdf.sizeBytes,
          afterBytes: res.pdfBytes.byteLength,
        });

        setStatusMessage(
          `Exported "${outName}" (${res.pageCount} pages standardized to ${
            res.targetPaperLabel
          } • ${formatBytes(activePdf.sizeBytes)} → ${formatBytes(res.pdfBytes.byteLength)}).`
        );

        onAppendAuditLog({
          operation: 'Metadata Sanitization',
          fileName: outName,
          pageCount: res.pageCount,
          summary: `Resized to ${res.targetPaperLabel} with ${resizeOptions.marginInches}" margins and DPI=${resizeOptions.compressionDpi}.`,
          metadataStripped: true,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      } else if (route === '/split-pdf') {
        const activePdf = pdfQueue[0];
        if (!activePdf) throw new Error('Please upload a PDF file first.');

        const outputs = await executeSplitPdfTool(
          activePdf.bytes,
          activePdf.fileName,
          splitMode,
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
          summary: `Split PDF via mode "${splitMode}" into ${outputs.length} output file(s).`,
          metadataStripped: true,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      } else if (route === '/add-page-numbers-pdf') {
        const activePdf = pdfQueue[0];
        if (!activePdf) throw new Error('Please upload a PDF file first.');

        const res = await applyPageNumbersToPdf(activePdf.bytes, pageNumConfig);
        const outName = `numbered_${activePdf.fileName}`;
        triggerDownload(res.pdfBytes, outName, 'application/pdf');
        setStatusMessage(
          `Stamped page numbers (${res.firstLabel} .. ${res.lastLabel}) across ${res.numberedCount} pages and downloaded "${outName}".`
        );

        onAppendAuditLog({
          operation: 'Bates Stamping',
          fileName: outName,
          pageCount: activePdf.pageCount,
          summary: `Added page numbers (${res.firstLabel}..${res.lastLabel}) at ${pageNumConfig.position}.`,
          batesRange: `${res.firstLabel}..${res.lastLabel}`,
          metadataStripped: true,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      } else if (route === '/merge-pdf') {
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
      } else if (route === '/image-resizer') {
        if (imageQueue.length === 0) throw new Error('Please add at least one image first.');

        const processedFiles: Array<{ fileName: string; data: Uint8Array }> = [];
        for (const item of imageQueue) {
          const targetDims = computeResizedImageDimensions(
            item.width,
            item.height,
            imgResizeConfig
          );
          const outMime: 'image/jpeg' | 'image/png' | 'image/webp' =
            item.mimeType === 'image/png'
              ? 'image/png'
              : item.mimeType === 'image/webp'
              ? 'image/webp'
              : 'image/jpeg';
          const ext = outMime === 'image/png' ? 'png' : outMime === 'image/webp' ? 'webp' : 'jpg';
          const res = await processImageViaCanvas(
            item,
            targetDims.width,
            targetDims.height,
            outMime,
            imgResizeConfig.qualityPercent / 100,
            '#FFFFFF'
          );
          const base = item.fileName.replace(/\.(jpe?g|png|webp)$/i, '');
          processedFiles.push({
            fileName: `${base}_${res.width}x${res.height}.${ext}`,
            data: res.bytes,
          });
        }

        if (processedFiles.length === 1) {
          const single = processedFiles[0];
          triggerDownload(single.data, single.fileName, 'image/jpeg');
          setStatusMessage(
            `Resized & downloaded "${single.fileName}" (${formatBytes(single.data.byteLength)}).`
          );
        } else {
          const zipBytes = buildStoreZipArchive(processedFiles);
          const outZip = 'Resized-Images-Batch.zip';
          triggerDownload(zipBytes, outZip, 'application/zip');
          setStatusMessage(
            `Resized ${processedFiles.length} images and downloaded "${outZip}" (${formatBytes(
              zipBytes.byteLength
            )}).`
          );
        }

        onAppendAuditLog({
          operation: 'Metadata Sanitization',
          fileName:
            processedFiles.length === 1 ? processedFiles[0].fileName : 'Resized-Images-Batch.zip',
          pageCount: processedFiles.length,
          summary: `Batch resized ${processedFiles.length} image(s) with EXIF/GPS metadata stripped via HTML5 Canvas.`,
          metadataStripped: imgResizeConfig.stripExifAndGps,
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
          setStatusMessage(
            `Converted & downloaded "${converted[0].fileName}" (${formatBytes(
              converted[0].data.byteLength
            )}).`
          );
        } else {
          const zipBytes = buildStoreZipArchive(converted);
          const zipName = `Converted-${convertTargetFormat.toUpperCase()}-Images.zip`;
          triggerDownload(zipBytes, zipName, 'application/zip');
          setStatusMessage(
            `Converted ${converted.length} images to ${convertTargetFormat.toUpperCase()} and downloaded "${zipName}".`
          );
        }

        onAppendAuditLog({
          operation: 'Metadata Sanitization',
          fileName:
            converted.length === 1
              ? converted[0].fileName
              : `Converted-${convertTargetFormat.toUpperCase()}-Images.zip`,
          pageCount: converted.length,
          summary: `Converted ${converted.length} image(s) to ${convertTargetFormat.toUpperCase()} with background fill ${convertBgColor}.`,
          metadataStripped: true,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      } else if (route === '/images-to-pdf') {
        if (imageQueue.length === 0) throw new Error('Please add at least one image first.');

        const embeddedItems: EmbeddedImagePdfItem[] = [];
        for (const item of imageQueue) {
          const res = await processImageViaCanvas(
            item,
            item.width,
            item.height,
            'image/jpeg',
            0.9,
            '#FFFFFF'
          );
          embeddedItems.push({
            fileName: item.fileName,
            jpegBytes: res.bytes,
            widthPx: res.width,
            heightPx: res.height,
          });
        }

        const pdfRes = await convertImagesToFormattedPdf(embeddedItems, imagesToPdfConfig);
        const outName = 'Images-Converted-Document.pdf';
        triggerDownload(pdfRes.pdfBytes, outName, 'application/pdf');
        setStatusMessage(
          `Compiled ${embeddedItems.length} image${
            embeddedItems.length === 1 ? '' : 's'
          } into "${outName}" (${pdfRes.pageCount} pages, ${imagesToPdfConfig.pageSize.toUpperCase()} ${
            imagesToPdfConfig.orientation
          }).`
        );

        onAppendAuditLog({
          operation: 'Metadata Sanitization',
          fileName: outName,
          pageCount: pdfRes.pageCount,
          summary: `Converted ${embeddedItems.length} images into a ${pdfRes.pageCount}-page formatted PDF (${imagesToPdfConfig.pageSize}, ${imagesToPdfConfig.orientation}).`,
          metadataStripped: true,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const activePdf = pdfQueue[0] || null;

  return (
    <div
      className="space-y-12"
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
        if (isPdfTool) {
          handlePdfFilesSelected(e.dataTransfer.files);
        } else {
          handleImageFilesSelected(e.dataTransfer.files);
        }
      }}
    >
      {/* Hidden File Inputs */}
      <input
        ref={pdfInputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple={route === '/merge-pdf'}
        onChange={(e) => handlePdfFilesSelected(e.target.files)}
        className="sr-only"
        aria-label="Upload PDF File"
      />
      <input
        ref={imgInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        multiple
        onChange={(e) => handleImageFilesSelected(e.target.files)}
        className="sr-only"
        aria-label="Upload Image Files"
      />

      {/* Hero Section */}
      <section className="text-center max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-blue-50 border border-blue-200 text-[11px] font-semibold uppercase tracking-wider text-[#2563EB] mb-3">
          {isPdfTool ? <FileText className="w-3.5 h-3.5" /> : <FileImage className="w-3.5 h-3.5" />}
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
                  onClick={() => setErrorMessage(null)}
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
        <div className="lg:col-span-7 space-y-5">
          {/* Dropzone */}
          <button
            type="button"
            onClick={() =>
              isPdfTool ? pdfInputRef.current?.click() : imgInputRef.current?.click()
            }
            className={`w-full min-h-[164px] rounded-2xl border-2 border-dashed transition-all px-6 py-7 flex flex-col items-center justify-center text-center cursor-pointer bg-white ${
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
                : isPdfTool
                ? 'Drag & drop a PDF file here'
                : 'Drag & drop JPG, PNG, or WebP images here'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Up to 50MB • No server upload • Processed 100% locally in your browser
            </p>
          </button>

          {/* Left Workspace Content for PDF Tools */}
          {isPdfTool && (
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
                      : activePdf
                      ? activePdf.fileName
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

              {/* /resize-pdf Left Preview + Before/After File Size Comparison */}
              {route === '/resize-pdf' && activePdf && (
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
                          : 'Standardized Vector Output'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* /split-pdf Interactive Thumbnail Grid */}
              {route === '/split-pdf' && activePdf && (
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
                          onClick={() => {
                            setSplitSelectedPages((prev) =>
                              prev.includes(pageNum)
                                ? prev.filter((p) => p !== pageNum)
                                : [...prev, pageNum].sort((a, b) => a - b)
                            );
                          }}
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

              {/* /add-page-numbers-pdf Live Page 1 Placement Preview */}
              {route === '/add-page-numbers-pdf' && activePdf && (
                <div className="p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col items-center">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                    Live Page 1 Number Placement Preview
                  </div>
                  <div className="relative w-56 aspect-[8.5/11] bg-white rounded-lg border-2 border-slate-300 shadow-xs p-4 flex flex-col justify-between">
                    {/* Top Row */}
                    <div className="flex items-center justify-between text-[11px] font-mono font-bold text-[#2563EB] min-h-[18px]">
                      <span />
                      {pageNumConfig.position === 'top-center' && !pageNumConfig.skipCoverPage && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200">
                          {formatPageNumberLabel(
                            pageNumConfig.format,
                            pageNumConfig.startNumber,
                            activePdf.pageCount
                          )}
                        </span>
                      )}
                      {pageNumConfig.position === 'top-right' && !pageNumConfig.skipCoverPage && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200">
                          {formatPageNumberLabel(
                            pageNumConfig.format,
                            pageNumConfig.startNumber,
                            activePdf.pageCount
                          )}
                        </span>
                      )}
                    </div>

                    {/* Center Mock Document Lines */}
                    <div className="space-y-2 my-auto px-2">
                      <div className="h-2.5 w-3/4 bg-slate-200 rounded" />
                      <div className="h-2 w-full bg-slate-100 rounded" />
                      <div className="h-2 w-5/6 bg-slate-100 rounded" />
                      <div className="h-2 w-full bg-slate-100 rounded" />
                      {pageNumConfig.skipCoverPage && (
                        <div className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1 text-center mt-2">
                          Cover Page Skipped (Numbering starts on Page 2)
                        </div>
                      )}
                    </div>

                    {/* Bottom Row */}
                    <div className="flex items-center justify-between text-[11px] font-mono font-bold text-[#2563EB] min-h-[18px]">
                      {pageNumConfig.position === 'bottom-left' && !pageNumConfig.skipCoverPage ? (
                        <span className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200">
                          {formatPageNumberLabel(
                            pageNumConfig.format,
                            pageNumConfig.startNumber,
                            activePdf.pageCount
                          )}
                        </span>
                      ) : (
                        <span />
                      )}
                      {pageNumConfig.position === 'bottom-center' &&
                        !pageNumConfig.skipCoverPage && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200">
                            {formatPageNumberLabel(
                              pageNumConfig.format,
                              pageNumConfig.startNumber,
                              activePdf.pageCount
                            )}
                          </span>
                        )}
                      {pageNumConfig.position === 'bottom-right' &&
                      !pageNumConfig.skipCoverPage ? (
                        <span className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200">
                          {formatPageNumberLabel(
                            pageNumConfig.format,
                            pageNumConfig.startNumber,
                            activePdf.pageCount
                          )}
                        </span>
                      ) : (
                        <span />
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* /merge-pdf Sortable Queue */}
              {route === '/merge-pdf' && (
                <div className="space-y-2.5" data-testid="merge-pdf-queue-list">
                  {pdfQueue.map((item, idx) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-200 text-xs font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#0F172A] truncate">
                            {item.fileName}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {item.pageCount} {item.pageCount === 1 ? 'Page' : 'Pages'} •{' '}
                            {formatBytes(item.sizeBytes)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            setPdfQueue((prev) => {
                              const copy = [...prev];
                              const [m] = copy.splice(idx, 1);
                              copy.splice(idx - 1, 0, m);
                              return copy;
                            });
                          }}
                          aria-label={`Move ${item.fileName} up`}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 disabled:opacity-40"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === pdfQueue.length - 1}
                          onClick={() => {
                            setPdfQueue((prev) => {
                              const copy = [...prev];
                              const [m] = copy.splice(idx, 1);
                              copy.splice(idx + 1, 0, m);
                              return copy;
                            });
                          }}
                          aria-label={`Move ${item.fileName} down`}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 disabled:opacity-40"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPdfQueue((prev) => prev.filter((f) => f.id !== item.id))
                          }
                          aria-label={`Remove ${item.fileName}`}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Left Workspace Content for Image Tools */}
          {!isPdfTool && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <FileImage className="w-4 h-4 text-[#2563EB]" />
                  <h2 className="text-sm font-bold text-[#0F172A]">
                    Image Batch Queue ({imageQueue.length}{' '}
                    {imageQueue.length === 1 ? 'image' : 'images'})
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

              <div className="space-y-3" data-testid="image-utility-queue-list">
                {imageQueue.map((img, idx) => {
                  const previewDims =
                    route === '/image-resizer'
                      ? computeResizedImageDimensions(img.width, img.height, imgResizeConfig)
                      : { width: img.width, height: img.height };
                  return (
                    <div
                      key={img.id}
                      className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={img.dataUrl}
                          alt={img.fileName}
                          className="w-16 h-12 rounded-lg object-cover bg-white border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#0F172A] truncate">
                            {img.fileName}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-slate-500 mt-0.5">
                            <span>
                              Original: {img.width}×{img.height}px ({formatBytes(img.sizeBytes)})
                            </span>
                            {route === '/image-resizer' && (
                              <>
                                <span>→</span>
                                <span className="text-[#2563EB] font-semibold">
                                  New: {previewDims.width}×{previewDims.height}px
                                </span>
                              </>
                            )}
                            {route === '/png-to-jpg' && (
                              <>
                                <span>→</span>
                                <span className="text-[#2563EB] font-semibold uppercase">
                                  .{convertTargetFormat}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            setImageQueue((prev) => {
                              const copy = [...prev];
                              const [m] = copy.splice(idx, 1);
                              copy.splice(idx - 1, 0, m);
                              return copy;
                            });
                          }}
                          aria-label={`Move ${img.fileName} up`}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 disabled:opacity-40"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === imageQueue.length - 1}
                          onClick={() => {
                            setImageQueue((prev) => {
                              const copy = [...prev];
                              const [m] = copy.splice(idx, 1);
                              copy.splice(idx + 1, 0, m);
                              return copy;
                            });
                          }}
                          aria-label={`Move ${img.fileName} down`}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 disabled:opacity-40"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setImageQueue((prev) => prev.filter((item) => item.id !== img.id))
                          }
                          aria-label={`Remove ${img.fileName}`}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (5 cols): Processing Options Card */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Settings className="w-4 h-4 text-[#2563EB]" />
            <h2 className="text-base font-bold text-[#0F172A]">Processing Options</h2>
          </div>

          {/* 1. /resize-pdf controls */}
          {route === '/resize-pdf' && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="pdf-resize-paper"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Resize Mode — Target Page Size
                </label>
                <select
                  id="pdf-resize-paper"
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
                  <option value="custom_scale">Custom Scale %</option>
                </select>
              </div>

              {resizeOptions.targetPaper === 'custom_scale' && (
                <div>
                  <label
                    htmlFor="pdf-custom-scale-pct"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Custom Scale Percentage ({resizeOptions.customScalePercent}%)
                  </label>
                  <input
                    id="pdf-custom-scale-pct"
                    type="number"
                    min={25}
                    max={200}
                    value={resizeOptions.customScalePercent}
                    onChange={(e) =>
                      setResizeOptions((prev) => ({
                        ...prev,
                        customScalePercent: Math.max(
                          25,
                          Math.min(200, Number(e.target.value) || 100)
                        ),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
                  />
                </div>
              )}

              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Safe Margin Padding (Prevents Edge Clipping)
                </span>
                <div className="grid grid-cols-5 gap-1.5">
                  {([0, 0.25, 0.5, 0.75, 1.0] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        setResizeOptions((prev) => ({ ...prev, marginInches: m }))
                      }
                      className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        resizeOptions.marginInches === m
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {m === 0 ? 'None' : `${m}"`}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="pdf-compression-dpi"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Compression Mode — Rasterized DPI Downsampling
                </label>
                <select
                  id="pdf-compression-dpi"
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
                  <option value="none">Vector Standardize Only (No Raster Compression)</option>
                  <option value="150">150 DPI Screen / Email (Smallest File Size)</option>
                  <option value="200">200 DPI Balanced eFiling</option>
                  <option value="300">300 DPI Archival Print</option>
                </select>
              </div>
            </div>
          )}

          {/* 2. /split-pdf controls */}
          {route === '/split-pdf' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700">Split Mode</span>
                {[
                  {
                    id: 'custom_ranges' as SplitPdfToolMode,
                    title: 'Split by Custom Ranges',
                    sub: 'Create separate PDFs for each comma-separated range (e.g., 1-2, 3)',
                  },
                  {
                    id: 'extract_single' as SplitPdfToolMode,
                    title: 'Extract Selected Pages into One PDF',
                    sub: 'Combine all selected pages from the left grid into one PDF file',
                  },
                  {
                    id: 'every_n' as SplitPdfToolMode,
                    title: 'Split Every N Pages',
                    sub: 'Break document into uniform N-page PDF files (e.g., 1 page per PDF)',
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
                    <span>
                      <span className="block text-xs font-semibold text-[#0F172A]">
                        {opt.title}
                      </span>
                      <span className="block text-[11px] text-slate-500">{opt.sub}</span>
                    </span>
                  </label>
                ))}
              </div>

              {splitMode === 'custom_ranges' && (
                <div>
                  <label
                    htmlFor="split-custom-ranges"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Custom Page Ranges
                  </label>
                  <input
                    id="split-custom-ranges"
                    type="text"
                    value={splitCustomRanges}
                    onChange={(e) => {
                      setSplitCustomRanges(e.target.value);
                      if (activePdf) {
                        setSplitSelectedPages(
                          parseSelectedPageNumbers(e.target.value, activePdf.pageCount)
                        );
                      }
                    }}
                    placeholder="1-3, 4-8, 9-12"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
                  />
                </div>
              )}

              {splitMode === 'every_n' && (
                <div>
                  <label
                    htmlFor="split-every-n"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Pages per Split PDF File (N)
                  </label>
                  <input
                    id="split-every-n"
                    type="number"
                    min={1}
                    max={500}
                    value={splitEveryN}
                    onChange={(e) =>
                      setSplitEveryN(Math.max(1, parseInt(e.target.value, 10) || 1))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
                  />
                </div>
              )}
            </div>
          )}

          {/* 3. /add-page-numbers-pdf controls */}
          {route === '/add-page-numbers-pdf' && (
            <div className="space-y-4">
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

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="pagenum-start"
                    className="block text-[11px] font-semibold text-slate-600 mb-1"
                  >
                    Start Number
                  </label>
                  <input
                    id="pagenum-start"
                    type="number"
                    min={1}
                    value={pageNumConfig.startNumber}
                    onChange={(e) =>
                      setPageNumConfig((prev) => ({
                        ...prev,
                        startNumber: Math.max(1, parseInt(e.target.value, 10) || 1),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pagenum-fontsize"
                    className="block text-[11px] font-semibold text-slate-600 mb-1"
                  >
                    Font Size (9–14pt)
                  </label>
                  <input
                    id="pagenum-fontsize"
                    type="number"
                    min={9}
                    max={14}
                    value={pageNumConfig.fontSize}
                    onChange={(e) =>
                      setPageNumConfig((prev) => ({
                        ...prev,
                        fontSize: Math.max(
                          9,
                          Math.min(14, parseInt(e.target.value, 10) || 11)
                        ),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pagenum-margin"
                    className="block text-[11px] font-semibold text-slate-600 mb-1"
                  >
                    Margin (pt)
                  </label>
                  <input
                    id="pagenum-margin"
                    type="number"
                    min={18}
                    max={72}
                    value={pageNumConfig.marginPt}
                    onChange={(e) =>
                      setPageNumConfig((prev) => ({
                        ...prev,
                        marginPt: Math.max(
                          18,
                          Math.min(72, parseInt(e.target.value, 10) || 32)
                        ),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono"
                  />
                </div>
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

          {/* 4. /merge-pdf summary controls */}
          {route === '/merge-pdf' && (
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-1.5">
                <div className="text-xs font-bold text-[#0F172A]">
                  Combined Document Summary
                </div>
                <div className="text-xs text-slate-600">
                  Files in Queue: <span className="font-mono font-bold">{pdfQueue.length}</span>
                </div>
                <div className="text-xs text-slate-600">
                  Total Combined Pages:{' '}
                  <span className="font-mono font-bold">
                    {pdfQueue.reduce((s, f) => s + f.pageCount, 0)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 5. /image-resizer controls */}
          {route === '/image-resizer' && (
            <div className="space-y-4">
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Resize Method
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'exact_px' as ImageResizeMode, label: 'Exact Pixels' },
                    { id: 'percentage' as ImageResizeMode, label: 'Percentage %' },
                    { id: 'preset' as ImageResizeMode, label: 'Presets' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setImgResizeConfig((prev) => ({ ...prev, mode: m.id }))
                      }
                      className={`py-2 px-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                        imgResizeConfig.mode === m.id
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {imgResizeConfig.mode === 'exact_px' && (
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
                        value={imgResizeConfig.targetWidthPx}
                        onChange={(e) =>
                          setImgResizeConfig((prev) => ({
                            ...prev,
                            targetWidthPx: Math.max(16, parseInt(e.target.value, 10) || 800),
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono"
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
                        disabled={imgResizeConfig.lockAspectRatio}
                        value={imgResizeConfig.targetHeightPx}
                        onChange={(e) =>
                          setImgResizeConfig((prev) => ({
                            ...prev,
                            targetHeightPx: Math.max(16, parseInt(e.target.value, 10) || 600),
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono disabled:opacity-50"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={imgResizeConfig.lockAspectRatio}
                      onChange={(e) =>
                        setImgResizeConfig((prev) => ({
                          ...prev,
                          lockAspectRatio: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-[#2563EB]"
                    />
                    <span>Lock Aspect Ratio</span>
                  </label>
                </div>
              )}

              {imgResizeConfig.mode === 'percentage' && (
                <div>
                  <label
                    htmlFor="img-resize-pct"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Scale Percentage ({imgResizeConfig.percentage}% • Range 25%–200%)
                  </label>
                  <input
                    id="img-resize-pct"
                    type="range"
                    min={25}
                    max={200}
                    step={5}
                    value={imgResizeConfig.percentage}
                    onChange={(e) =>
                      setImgResizeConfig((prev) => ({
                        ...prev,
                        percentage: Number(e.target.value) || 100,
                      }))
                    }
                    className="w-full accent-[#2563EB]"
                  />
                </div>
              )}

              {imgResizeConfig.mode === 'preset' && (
                <div>
                  <label
                    htmlFor="img-resize-preset"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Social / Document Preset
                  </label>
                  <select
                    id="img-resize-preset"
                    value={imgResizeConfig.presetId}
                    onChange={(e) =>
                      setImgResizeConfig((prev) => ({
                        ...prev,
                        presetId: e.target.value as ImageResizePresetId,
                      }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F172A]"
                  >
                    <option value="passport_600">Passport / ID Photo (600 × 600 px)</option>
                    <option value="web_hd_1920">Web HD (1920 px max width)</option>
                    <option value="document_1200">Court Exhibit / Document (1200 px)</option>
                    <option value="thumbnail_800">Compact Thumbnail (800 px)</option>
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="img-quality-slider"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Compression Quality ({imgResizeConfig.qualityPercent}%)
                </label>
                <input
                  id="img-quality-slider"
                  type="range"
                  min={10}
                  max={100}
                  value={imgResizeConfig.qualityPercent}
                  onChange={(e) =>
                    setImgResizeConfig((prev) => ({
                      ...prev,
                      qualityPercent: Number(e.target.value) || 85,
                    }))
                  }
                  className="w-full accent-[#2563EB]"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs font-semibold text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={imgResizeConfig.stripExifAndGps}
                  onChange={(e) =>
                    setImgResizeConfig((prev) => ({
                      ...prev,
                      stripExifAndGps: e.target.checked,
                    }))
                  }
                  className="rounded border-slate-300 text-[#2563EB]"
                />
                <span>Strip EXIF/GPS Metadata via HTML5 Canvas</span>
              </label>
            </div>
          )}

          {/* 6. /png-to-jpg controls */}
          {route === '/png-to-jpg' && (
            <div className="space-y-4">
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Target Output Format
                </span>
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
              </div>

              <div>
                <label
                  htmlFor="convert-bg-fill"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Transparent Background Fill Color (Default #FFFFFF White)
                </label>
                <div className="flex items-center gap-2.5">
                  <input
                    id="convert-bg-fill"
                    type="color"
                    value={convertBgColor}
                    onChange={(e) => setConvertBgColor(e.target.value)}
                    className="w-10 h-9 rounded border border-slate-200 bg-white cursor-pointer"
                  />
                  <input
                    type="text"
                    value={convertBgColor}
                    onChange={(e) => setConvertBgColor(e.target.value)}
                    aria-label="Transparent Background Fill Hex Code"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono text-[#0F172A]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="convert-quality-slider"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Encoding Quality ({convertQualityPct}%)
                </label>
                <input
                  id="convert-quality-slider"
                  type="range"
                  min={10}
                  max={100}
                  value={convertQualityPct}
                  onChange={(e) => setConvertQualityPct(Number(e.target.value) || 90)}
                  className="w-full accent-[#2563EB]"
                />
              </div>
            </div>
          )}

          {/* 7. /images-to-pdf controls */}
          {route === '/images-to-pdf' && (
            <div className="space-y-4">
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

          {/* Primary Action Button */}
          <button
            type="button"
            disabled={
              isProcessing ||
              (isPdfTool ? pdfQueue.length === 0 : imageQueue.length === 0)
            }
            onClick={handleExecutePrimaryAction}
            data-testid="pdf-image-tool-primary-btn"
            className="w-full py-3.5 px-5 rounded-xl bg-[#2563EB] hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-sm shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>
              {isProcessing
                ? 'Processing Locally in Browser...'
                : route === '/resize-pdf'
                ? 'Resize / Compress & Download PDF'
                : route === '/split-pdf'
                ? 'Split & Download PDF / ZIP'
                : route === '/add-page-numbers-pdf'
                ? 'Add Page Numbers & Download PDF'
                : route === '/merge-pdf'
                ? 'Merge & Download PDF'
                : route === '/image-resizer'
                ? `Resize & Download (${imageQueue.length > 1 ? '.ZIP' : 'Image'})`
                : route === '/png-to-jpg'
                ? `Convert to .${convertTargetFormat.toUpperCase()} & Download`
                : 'Convert Images & Download PDF'}
            </span>
          </button>
        </div>
      </section>

      {/* Concise 3-Step "How It Works" + FAQ Block for SEO on all 7 routes */}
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
      </section>
    </div>
  );
};
