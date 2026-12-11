/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Camera,
  CheckCircle2,
  Download,
  FileImage,
  Lock,
  RotateCcw,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  buildSanitizedPhotoFileName,
  calculateTargetPhotoDimensions,
  DEFAULT_EVIDENCE_PHOTO_CONFIG,
  generateEvidencePhotosPdf,
  generateSanitizedPhotosZip,
  inferDefaultPhotoCaption,
  resolveResolutionPresetParams,
  validateEvidenceImageFile,
  type EvidencePhotoOutputFormat,
  type EvidencePhotoProcessingConfig,
  type EvidenceResolutionPreset,
  type SanitizedEvidencePhotoInput,
} from '../utils/evidencePhotoPrep';
import type { AuditLogEntry } from '../utils/legalWorkflows';
import {
  RelatedToolsInternalLinks,
  ToolBreadcrumbs,
} from './InternalLinkingSection';

interface EvidencePhotoQueueItem {
  id: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  originalWidth: number;
  originalHeight: number;
  thumbnailDataUrl: string;
  sourceDataUrl: string;
  caption: string;
}

interface EvidencePhotoPrepWorkspaceProps {
  onAppendAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
  onSendPdfToBatesStamper: (pdfBytes: Uint8Array, fileName: string) => Promise<void> | void;
  onNavigateToRoute?: (route: string) => void;
}

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64Part = dataUrl.split(',')[1] || '';
  const binaryStr = window.atob(base64Part);
  const out = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    out[i] = binaryStr.charCodeAt(i);
  }
  return out;
}

/**
 * Generates two realistic sample forensic evidence photos via HTML5 <canvas>
 * so users immediately see thumbnails, dimensions, file sizes, and editable Exhibit Captions.
 */
async function createSampleEvidencePhotoQueue(): Promise<EvidencePhotoQueueItem[]> {
  const specs = [
    {
      fileName: 'IMG_4821_front_bumper_damage.jpg',
      caption: 'Front bumper damage - Exhibit 1',
      width: 1920,
      height: 1440,
      accent: '#1E40AF',
      headline: 'EVIDENCE PHOTO 01 — FRONT BUMPER IMPACT ZONE',
      subline: 'Case No. 1:26-cv-04819 • Vehicle Inspection Bay A • 38mm Equivalent',
      tag: 'GPS: 37°46\'29.7"N 122°25\'10.0"W (Stripped on Canvas Re-encode)',
    },
    {
      fileName: 'IMG_4824_northbound_skid_marks.jpg',
      caption: 'Northbound lane skid marks & debris field - Exhibit 2',
      width: 2048,
      height: 1536,
      accent: '#0F172A',
      headline: 'EVIDENCE PHOTO 02 — NORTHBOUND SKID MARKS & DEBRIS',
      subline: 'Case No. 1:26-cv-04819 • Mile Marker 14.2 • Forensic Scale Reference',
      tag: 'Device Serial & EXIF Timestamp Purged via HTML5 Canvas',
    },
  ];

  const items: EvidencePhotoQueueItem[] = [];

  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    // Clean architectural technical drawing card representing a forensic photo
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle measurement grid
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    for (let x = 40; x < canvas.width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 40; y < canvas.height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Header band
    ctx.fillStyle = spec.accent;
    ctx.fillRect(36, 36, canvas.width - 72, 84);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(spec.headline, 60, 74);

    ctx.fillStyle = '#DBEAFE';
    ctx.font = '16px monospace';
    ctx.fillText(spec.subline, 60, 102);

    // Center forensic evidence diagram frame
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(60, 152, canvas.width - 120, 420);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.strokeRect(60, 152, canvas.width - 120, 420);

    // Forensic scale ruler at bottom of diagram
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(96, 496, canvas.width - 192, 42);
    for (let seg = 0; seg < 8; seg++) {
      ctx.fillStyle = seg % 2 === 0 ? '#0F172A' : '#FFFFFF';
      const segW = (canvas.width - 192) / 8;
      ctx.fillRect(96 + seg * segW, 496, segW, 20);
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('FORENSIC PHOTOGRAPHIC SCALE — 10 CM REFERENCE BAR', 112, 531);

    // Impact / evidence marker circle
    ctx.beginPath();
    ctx.arc(canvas.width / 2, 320, 92, 0, Math.PI * 2);
    ctx.fillStyle = '#EFF6FF';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#2563EB';
    ctx.stroke();

    ctx.fillStyle = '#1E3A8A';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`EXHIBIT ${i + 1}`, canvas.width / 2, 316);
    ctx.font = '16px monospace';
    ctx.fillText(`${spec.width} × ${spec.height} px`, canvas.width / 2, 346);
    ctx.textAlign = 'left';

    // Footer metadata strip notice
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(spec.tag, 60, 622);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    const bytes = dataUrlToUint8Array(dataUrl);

    items.push({
      id: `sample-photo-${i + 1}`,
      fileName: spec.fileName,
      mimeType: 'image/jpeg',
      fileSizeBytes: bytes.byteLength,
      originalWidth: spec.width,
      originalHeight: spec.height,
      thumbnailDataUrl: dataUrl,
      sourceDataUrl: dataUrl,
      caption: spec.caption,
    });
  }

  return items;
}

/**
 * Redraws a photo onto an offscreen HTML5 <canvas> at the requested target resolution
 * and exports a fresh JPEG binary stream, which permanently strips all EXIF, GPS,
 * camera serial numbers, thumbnails, and XMP metadata blocks.
 */
async function redrawPhotoViaCanvasAndStripExif(
  item: EvidencePhotoQueueItem,
  maxWidthPx: number,
  jpegQuality: number
): Promise<{
  jpegBytes: Uint8Array;
  outputWidth: number;
  outputHeight: number;
}> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const naturalW = item.originalWidth || img.naturalWidth || img.width || 1600;
        const naturalH = item.originalHeight || img.naturalHeight || img.height || 1200;
        const targetDims = calculateTargetPhotoDimensions(naturalW, naturalH, maxWidthPx);

        const canvas = document.createElement('canvas');
        canvas.width = targetDims.width;
        canvas.height = targetDims.height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('HTML5 2D canvas context unavailable.'));
          return;
        }

        // Fill pure white background before drawing in case source is transparent PNG/WebP
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetDims.width, targetDims.height);
        ctx.drawImage(img, 0, 0, targetDims.width, targetDims.height);

        const cleanJpegDataUrl = canvas.toDataURL('image/jpeg', jpegQuality);
        const jpegBytes = dataUrlToUint8Array(cleanJpegDataUrl);

        resolve({
          jpegBytes,
          outputWidth: targetDims.width,
          outputHeight: targetDims.height,
        });
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Failed to redraw image on canvas.'));
      }
    };
    img.onerror = () => {
      reject(new Error(`Unable to decode image "${item.fileName}".`));
    };
    img.src = item.sourceDataUrl;
  });
}

/**
 * Decodes an uploaded File into a data URL and reads its pixel dimensions.
 */
async function readImageFileToQueueItem(
  file: File,
  index: number
): Promise<EvidencePhotoQueueItem> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Unable to read "${file.name}".`));
    reader.readAsDataURL(file);
  });

  const dims = await new Promise<{ width: number; height: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || img.width || 1600,
        height: img.naturalHeight || img.height || 1200,
      });
    img.onerror = () => reject(new Error(`"${file.name}" is not a valid image file.`));
    img.src = dataUrl;
  });

  return {
    id: `photo-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    fileName: file.name,
    mimeType: file.type || 'image/jpeg',
    fileSizeBytes: file.size,
    originalWidth: dims.width,
    originalHeight: dims.height,
    thumbnailDataUrl: dataUrl,
    sourceDataUrl: dataUrl,
    caption: inferDefaultPhotoCaption(file.name, index),
  };
}

export const EVIDENCE_PHOTO_PREP_FAQ_ITEMS = [
  {
    question: 'How does redrawing photos via HTML5 Canvas remove EXIF and GPS metadata?',
    answer:
      'Camera files (JPG, PNG, WebP) store hidden EXIF, GPS latitude/longitude coordinates, device serial numbers, and timestamps in header segments outside the pixel array. When LegalBates decodes the image and paints only the raw RGB pixels onto a fresh HTML5 <canvas>, the browser re-encodes a brand-new JPEG stream containing zero EXIF or GPS tags.',
  },
  {
    question: 'Are my evidence photos uploaded to any external server?',
    answer:
      'No. All image decoding, canvas EXIF stripping, resolution downscaling, and US Letter PDF assembly run 100% locally inside your browser using HTML5 Canvas and WebAssembly.',
  },
  {
    question: 'Can I Bates-stamp the generated photo exhibit PDF immediately?',
    answer:
      'Yes. Click "Send PDF to Bates Stamper" after or alongside processing to transfer your newly assembled US Letter photo exhibit PDF directly into the LegalBates stamping workspace with one click.',
  },
];

export const EvidencePhotoPrepWorkspace: React.FC<EvidencePhotoPrepWorkspaceProps> = ({
  onAppendAuditLog,
  onSendPdfToBatesStamper,
  onNavigateToRoute,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photos, setPhotos] = useState<EvidencePhotoQueueItem[]>([]);
  const [config, setConfig] = useState<EvidencePhotoProcessingConfig>(DEFAULT_EVIDENCE_PHOTO_CONFIG);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSendingToBates, setIsSendingToBates] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadSamplePhotos = useCallback(async () => {
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const sampleItems = await createSampleEvidencePhotoQueue();
      setPhotos(sampleItems);
      setStatusMessage(
        'Loaded 2 sample forensic evidence photos locally in browser memory. Edit captions or upload your own JPG, PNG, or WebP photos.'
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to generate sample photos.');
    } finally {
      setIsProcessing(false);
    }
  }, []);

  useEffect(() => {
    loadSamplePhotos();
  }, [loadSamplePhotos]);

  const totalQueueBytes = photos.reduce((sum, p) => sum + p.fileSizeBytes, 0);
  const presetParams = resolveResolutionPresetParams(
    config.resolutionPreset,
    config.customMaxWidthPx
  );

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMessage(null);
    setIsProcessing(true);

    try {
      let runningBytes = totalQueueBytes;
      const addedItems: EvidencePhotoQueueItem[] = [];

      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const validation = validateEvidenceImageFile(
          file.name,
          file.type,
          file.size,
          runningBytes
        );
        if (!validation.valid) {
          setErrorMessage(validation.error || 'Invalid image file.');
          setIsProcessing(false);
          return;
        }
        runningBytes += file.size;
        const item = await readImageFileToQueueItem(file, photos.length + addedItems.length);
        addedItems.push(item);
      }

      if (addedItems.length > 0) {
        // If only sample photos were present, replace them with the user's real uploads; otherwise append
        const onlySamplesLoaded =
          photos.length > 0 && photos.every((p) => p.id.startsWith('sample-photo-'));
        const nextQueue = onlySamplesLoaded
          ? addedItems.map((item, idx) => ({
              ...item,
              caption: inferDefaultPhotoCaption(item.fileName, idx),
            }))
          : [...photos, ...addedItems];

        setPhotos(nextQueue);
        setStatusMessage(
          `Added ${addedItems.length} photo${addedItems.length === 1 ? '' : 's'} to Evidence Photo Queue for local HTML5 Canvas EXIF stripping.`
        );
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load uploaded image files.');
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleUpdateCaption = (id: string, nextCaption: string) => {
    setPhotos((prev) =>
      prev.map((item) => (item.id === id ? { ...item, caption: nextCaption } : item))
    );
  };

  const handleMovePhoto = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= photos.length) return;
    setPhotos((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, moved);
      return copy;
    });
  };

  const handleRemovePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((item) => item.id !== id));
  };

  const buildSanitizedPhotoInputs = async (): Promise<SanitizedEvidencePhotoInput[]> => {
    const sanitizedList: SanitizedEvidencePhotoInput[] = [];
    for (let i = 0; i < photos.length; i++) {
      const item = photos[i];
      const redrawn = await redrawPhotoViaCanvasAndStripExif(
        item,
        presetParams.maxWidthPx,
        presetParams.jpegQuality
      );
      sanitizedList.push({
        id: item.id,
        originalFileName: item.fileName,
        sanitizedFileName: buildSanitizedPhotoFileName(item.fileName, i),
        caption: item.caption.trim() || `Exhibit ${i + 1}`,
        originalWidth: item.originalWidth,
        originalHeight: item.originalHeight,
        outputWidth: redrawn.outputWidth,
        outputHeight: redrawn.outputHeight,
        originalSizeBytes: item.fileSizeBytes,
        jpegBytes: redrawn.jpegBytes,
      });
    }
    return sanitizedList;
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

  const handleProcessAndDownload = async () => {
    if (photos.length === 0) {
      setErrorMessage('Please upload at least one JPG, PNG, or WebP evidence photo first.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const sanitizedPhotos = await buildSanitizedPhotoInputs();

      if (config.outputFormat === 'sanitized_zip') {
        const zipBytes = generateSanitizedPhotosZip(sanitizedPhotos);
        const outName = 'Evidence-Photos-Exhibit.zip';
        triggerDownload(zipBytes, outName, 'application/zip');

        setStatusMessage(
          `Processed & downloaded "${outName}" (${sanitizedPhotos.length} EXIF-stripped JPEGs at ${presetParams.maxWidthPx}px max width + Manifest).`
        );

        onAppendAuditLog({
          operation: 'Metadata Sanitization',
          fileName: outName,
          pageCount: sanitizedPhotos.length,
          summary: `Redrew ${sanitizedPhotos.length} evidence photos via HTML5 Canvas (${presetParams.label}) and stripped all EXIF/GPS metadata into ZIP archive.`,
          metadataStripped: true,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      } else {
        const pdfResult = await generateEvidencePhotosPdf(
          sanitizedPhotos,
          config.outputFormat
        );
        const outName = 'Evidence-Photos-Exhibit.pdf';
        triggerDownload(pdfResult.pdfBytes, outName, 'application/pdf');

        const layoutDesc =
          config.outputFormat === 'court_letter_single'
            ? '1 Photo per US Letter Page with Caption & Bates Margins'
            : 'Contact Sheet (2 Photos per US Letter Page)';

        setStatusMessage(
          `Processed & downloaded "${outName}" (${pdfResult.pageCount} US Letter page${
            pdfResult.pageCount === 1 ? '' : 's'
          }, ${layoutDesc}, 100% EXIF & GPS stripped).`
        );

        onAppendAuditLog({
          operation: 'Metadata Sanitization',
          fileName: outName,
          pageCount: pdfResult.pageCount,
          summary: `Compiled ${sanitizedPhotos.length} EXIF-stripped evidence photos into "${outName}" (${layoutDesc}, ${presetParams.label}).`,
          metadataStripped: true,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to process evidence photos.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSendToBatesStamper = async () => {
    if (photos.length === 0) {
      setErrorMessage('Please add at least one photo before sending a PDF to the Bates Stamper.');
      return;
    }

    setIsSendingToBates(true);
    setErrorMessage(null);

    try {
      const sanitizedPhotos = await buildSanitizedPhotoInputs();
      const targetPdfFormat: 'court_letter_single' | 'contact_sheet_two_up' =
        config.outputFormat === 'contact_sheet_two_up'
          ? 'contact_sheet_two_up'
          : 'court_letter_single';

      const pdfResult = await generateEvidencePhotosPdf(sanitizedPhotos, targetPdfFormat);
      const outName = 'Evidence-Photos-Exhibit.pdf';

      onAppendAuditLog({
        operation: 'Metadata Sanitization',
        fileName: outName,
        pageCount: pdfResult.pageCount,
        summary: `Prepared ${sanitizedPhotos.length} EXIF-stripped evidence photos (${pdfResult.pageCount} US Letter pages) and handed off to Bates Stamper.`,
        metadataStripped: true,
        executionMode: 'Zero-Upload Browser (WASM)',
      });

      await onSendPdfToBatesStamper(pdfResult.pdfBytes, outName);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to send PDF to Bates Stamper.'
      );
    } finally {
      setIsSendingToBates(false);
    }
  };

  return (
    <div
      className="space-y-10"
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
        handleFilesSelected(e.dataTransfer.files);
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        multiple
        onChange={(e) => handleFilesSelected(e.target.files)}
        className="sr-only"
        aria-label="Upload Evidence Photos Input"
      />

      <ToolBreadcrumbs route="/evidence-photo-prep" onNavigate={onNavigateToRoute} />

      {/* Hero Header */}
      <section className="text-center max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-blue-50 border border-blue-200 text-[11px] font-semibold uppercase tracking-wider text-[#2563EB] mb-3">
          <Camera className="w-3.5 h-3.5" />
          <span>Court Filing &amp; Forensic Evidence Photo Sanitizer</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
          Strip EXIF Metadata &amp; Format Evidence Photos into Court PDFs
        </h1>
        <p className="text-base text-slate-600 mt-3 leading-relaxed">
          Strip hidden GPS coordinates, camera serial numbers, and EXIF metadata via HTML5 Canvas,
          add exhibit captions, and export court-ready US Letter PDFs with reserved Bates margins.
        </p>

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
                  <span data-testid="evidence-photo-status-banner" className="font-medium">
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
        aria-label="Evidence Photo Prep & EXIF Stripper Workspace"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* LEFT PANEL (7 columns): Multi-Image Dropzone, EXIF Privacy Badge & Queue */}
        <div className="lg:col-span-7 space-y-5">
          {/* Dropzone */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`w-full min-h-[168px] rounded-2xl border-2 border-dashed transition-all px-6 py-7 flex flex-col items-center justify-center text-center cursor-pointer bg-white ${
              isDragOver
                ? 'border-[#2563EB] bg-blue-50/40 ring-4 ring-blue-500/10'
                : 'border-slate-300 hover:border-[#2563EB]/60 hover:bg-[#F8FAFC]'
            }`}
          >
            <div className="w-11 h-11 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-center text-slate-600 mb-3">
              <Upload className="w-5 h-5" />
            </div>
            <p className="text-base font-semibold text-[#0F172A]">
              Drag &amp; drop JPG, PNG, or WebP evidence photos here
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Up to 50MB combined • No server upload • Processed locally via HTML5 &lt;canvas&gt;
            </p>
          </button>

          {/* Privacy Badge confirming HTML5 Canvas EXIF/GPS Stripping */}
          <div
            data-testid="canvas-exif-privacy-badge"
            className="flex items-start gap-3 p-4 rounded-xl bg-[#F8FAFC] border border-slate-200"
          >
            <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#0F172A]">
                  Zero-EXIF &amp; GPS Canvas Sanitization Active
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-semibold">
                  100% Local Pixel Re-encode
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Redrawing each uploaded photo onto an offscreen HTML5{' '}
                <code className="font-mono text-[11px] text-[#0F172A]">&lt;canvas&gt;</code>{' '}
                automatically strips hidden GPS coordinates, smartphone device IDs, capture
                timestamps, and embedded thumbnail EXIF headers before creating your PDF or ZIP.
              </p>
            </div>
          </div>

          {/* Queue Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileImage className="w-4 h-4 text-[#2563EB]" />
                <h2 className="text-sm font-bold text-[#0F172A]">
                  Evidence Photo Queue ({photos.length}{' '}
                  {photos.length === 1 ? 'photo' : 'photos'})
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-slate-600 bg-[#F8FAFC] px-2.5 py-1 rounded-md border border-slate-200">
                  Total: {formatByteSize(totalQueueBytes)} / 50 MB
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-[#0F172A] border border-slate-200 transition-colors"
                >
                  + Add Photos
                </button>
                <button
                  type="button"
                  onClick={loadSamplePhotos}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-slate-600 border border-slate-200 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Sample</span>
                </button>
              </div>
            </div>

            {photos.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm font-medium text-slate-600">
                  No evidence photos in the queue yet.
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
                  >
                    Browse JPG / PNG / WebP
                  </button>
                  <button
                    type="button"
                    onClick={loadSamplePhotos}
                    className="px-4 py-2 rounded-lg bg-[#F8FAFC] text-slate-700 border border-slate-200 text-xs font-semibold hover:bg-slate-100 transition-colors"
                  >
                    Load Sample Evidence Photos
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3" data-testid="evidence-photo-queue-list">
                {photos.map((photo, index) => {
                  const targetDims = calculateTargetPhotoDimensions(
                    photo.originalWidth,
                    photo.originalHeight,
                    presetParams.maxWidthPx
                  );
                  return (
                    <div
                      key={photo.id}
                      data-testid={`evidence-photo-row-${index}`}
                      className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row items-start gap-3.5"
                    >
                      {/* Thumbnail Preview */}
                      <div className="w-24 h-20 rounded-lg overflow-hidden bg-white border border-slate-200 shrink-0 flex items-center justify-center">
                        <img
                          src={photo.thumbnailDataUrl}
                          alt={photo.caption || photo.fileName}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Photo Info + Editable Exhibit Caption */}
                      <div className="min-w-0 flex-1 w-full space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-blue-50 text-[#2563EB] border border-blue-200 text-[10px] font-bold uppercase tracking-wider">
                                Photo #{index + 1}
                              </span>
                              <span className="text-xs font-bold text-[#0F172A] truncate">
                                {photo.fileName}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 mt-0.5 font-mono">
                              <span>
                                Original: {photo.originalWidth} × {photo.originalHeight} px
                              </span>
                              <span>•</span>
                              <span className="text-[#2563EB] font-semibold">
                                Output: {targetDims.width} × {targetDims.height} px
                              </span>
                              <span>•</span>
                              <span>{formatByteSize(photo.fileSizeBytes)}</span>
                            </div>
                          </div>

                          {/* Reorder & Remove Controls */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleMovePhoto(index, -1)}
                              disabled={index === 0}
                              aria-label={`Move ${photo.fileName} up`}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-[#0F172A] disabled:opacity-40"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMovePhoto(index, 1)}
                              disabled={index === photos.length - 1}
                              aria-label={`Move ${photo.fileName} down`}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-[#0F172A] disabled:opacity-40"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemovePhoto(photo.id)}
                              aria-label={`Remove ${photo.fileName}`}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Editable Exhibit Caption Input */}
                        <div>
                          <label
                            htmlFor={`photo-caption-${photo.id}`}
                            className="block text-[11px] font-semibold text-slate-700 mb-1"
                          >
                            Exhibit Caption
                          </label>
                          <input
                            id={`photo-caption-${photo.id}`}
                            type="text"
                            value={photo.caption}
                            onChange={(e) => handleUpdateCaption(photo.id, e.target.value)}
                            placeholder={`Front bumper damage - Exhibit ${index + 1}`}
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL (5 columns): Processing Options & Handoff */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Settings className="w-4 h-4 text-[#2563EB]" />
            <h2 className="text-base font-bold text-[#0F172A]">Processing Options</h2>
          </div>

          {/* 1. Resolution / Compression Preset */}
          <div className="space-y-2">
            <label
              htmlFor="evidence-resolution-preset"
              className="block text-xs font-semibold text-slate-700"
            >
              Resolution / Compression Preset
            </label>
            <select
              id="evidence-resolution-preset"
              value={config.resolutionPreset}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  resolutionPreset: e.target.value as EvidenceResolutionPreset,
                }))
              }
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option value="efiling">
                Court E-Filing Optimized (1600px max width, 82% JPEG — Small File Size)
              </option>
              <option value="archival">
                High-Detail Print / Archival (2400px max width, 92% JPEG)
              </option>
              <option value="custom">Custom Max Width (px)</option>
            </select>

            {config.resolutionPreset === 'custom' && (
              <div className="pt-2">
                <label
                  htmlFor="custom-max-width-px"
                  className="block text-[11px] font-semibold text-slate-600 mb-1"
                >
                  Custom Max Width (400 – 4800 px)
                </label>
                <input
                  id="custom-max-width-px"
                  type="number"
                  min={400}
                  max={4800}
                  step={50}
                  value={config.customMaxWidthPx}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      customMaxWidthPx: Math.max(
                        400,
                        Math.min(4800, Number(e.target.value) || 1600)
                      ),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono text-[#0F172A]"
                />
              </div>
            )}
          </div>

          {/* 2. Output Format */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700">Output Format</span>
            <div className="space-y-2" role="radiogroup" aria-label="Output Format">
              {[
                {
                  id: 'court_letter_single' as EvidencePhotoOutputFormat,
                  title:
                    'Court-Ready US Letter PDF (1 Photo per Page with Caption & Bates Margins)',
                  sub: '612 × 792 pt pages with centered photo frame, caption box, and reserved Bates stamp margins',
                },
                {
                  id: 'contact_sheet_two_up' as EvidencePhotoOutputFormat,
                  title: 'Contact Sheet PDF (2 Photos per US Letter Page)',
                  sub: 'Compact two-up litigation photo log with captions and dimensions',
                },
                {
                  id: 'sanitized_zip' as EvidencePhotoOutputFormat,
                  title: 'Sanitized Images Only (.ZIP of EXIF-stripped JPGs)',
                  sub: 'Download clean JPEG files + Chain-of-Custody Manifest in a single .ZIP archive',
                },
              ].map((option) => {
                const selected = config.outputFormat === option.id;
                return (
                  <label
                    key={option.id}
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                      selected
                        ? 'bg-blue-50/70 border-[#2563EB] ring-1 ring-[#2563EB]/25'
                        : 'bg-[#F8FAFC] border-slate-200 hover:bg-slate-100/70'
                    }`}
                  >
                    <input
                      type="radio"
                      name="evidence-output-format"
                      value={option.id}
                      checked={selected}
                      onChange={() =>
                        setConfig((prev) => ({
                          ...prev,
                          outputFormat: option.id,
                        }))
                      }
                      className="mt-0.5 text-[#2563EB] focus:ring-[#2563EB]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-[#0F172A]">
                        {option.title}
                      </span>
                      <span className="block text-[11px] text-slate-600 mt-0.5">
                        {option.sub}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 3. Locked EXIF / GPS Sanitization Checkbox */}
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200">
            <label className="flex items-start gap-2.5 text-xs font-semibold text-[#0F172A] cursor-not-allowed">
              <input
                type="checkbox"
                checked={true}
                disabled={true}
                readOnly
                aria-label="Strip all EXIF, GPS location, and camera device metadata"
                className="mt-0.5 rounded border-slate-300 text-[#2563EB]"
              />
              <span className="flex-1">
                <span className="flex items-center gap-1.5">
                  <span>Strip all EXIF, GPS location, and camera device metadata</span>
                  <Lock className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                </span>
                <span className="block text-[11px] font-normal text-slate-600 mt-0.5">
                  Enforced by default: every photo is redrawn through an HTML5 canvas and PDF
                  Catalog XMP streams are purged.
                </span>
              </span>
            </label>
          </div>

          {/* 4. Primary Export Button & Secondary Bates Stamper Handoff */}
          <div className="space-y-3 pt-1">
            <button
              type="button"
              disabled={isProcessing || isSendingToBates || photos.length === 0}
              onClick={handleProcessAndDownload}
              data-testid="evidence-photo-process-download-btn"
              className="w-full py-3.5 px-5 rounded-xl bg-[#2563EB] hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-600 disabled:border disabled:border-slate-300 disabled:shadow-none disabled:cursor-not-allowed text-white font-semibold text-sm shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>
                {isProcessing
                  ? 'Sanitizing Photos via Canvas...'
                  : `Process & Download (${
                      config.outputFormat === 'sanitized_zip'
                        ? 'Evidence-Photos-Exhibit.zip'
                        : 'Evidence-Photos-Exhibit.pdf'
                    })`}
              </span>
            </button>

            <button
              type="button"
              disabled={isProcessing || isSendingToBates || photos.length === 0}
              onClick={handleSendToBatesStamper}
              data-testid="send-photo-pdf-to-bates-btn"
              className="w-full py-2.5 px-4 rounded-xl bg-[#F8FAFC] hover:bg-blue-50/60 border border-slate-200 hover:border-[#2563EB]/40 text-xs font-semibold text-[#2563EB] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>
                {isSendingToBates
                  ? 'Building Photo Exhibit PDF for Bates Stamper...'
                  : 'Send PDF to Bates Stamper'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 sm:p-8">
        <RelatedToolsInternalLinks
          route="/evidence-photo-prep"
          onNavigate={onNavigateToRoute}
          heading="Related Evidence Photo & Court Exhibit Tools"
        />
      </section>
    </div>
  );
};
