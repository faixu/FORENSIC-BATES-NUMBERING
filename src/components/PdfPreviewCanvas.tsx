import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eye,
  EyeOff,
  FileUp,
  RotateCcw,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type * as pdfjsLib from 'pdfjs-dist';
import {
  formatBatesLabel,
  type BatesConfig,
  type RedactionBox,
  type StampAlignment,
  type WorkspaceToolMode,
} from '../utils/legalWorkflows';

interface PdfPreviewCanvasProps {
  pdfProxy: pdfjsLib.PDFDocumentProxy | null;
  fileName: string;
  fileSizeBytes: number;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  toolMode: WorkspaceToolMode;
  batesConfig: BatesConfig;
  batchStartOffset: number;
  redactionBoxes: RedactionBox[];
  onAddManualRedactionBox: (box: Omit<RedactionBox, 'id'>) => void;
  onRemoveRedactionBox: (id: string) => void;
  onResetFile: () => void;
  onTriggerFileUpload: () => void;
  onLoadSamplePdf?: () => void;
}

function getCssFontFamily(fontFamily: BatesConfig['fontFamily']): string {
  switch (fontFamily) {
    case 'Times-Roman':
      return '"Times New Roman", Times, Georgia, serif';
    case 'Courier':
      return '"IBM Plex Mono", "Courier New", Courier, monospace';
    case 'Helvetica':
    default:
      return '"Plus Jakarta Sans", Helvetica, Arial, sans-serif';
  }
}

function getOverlayPositionClasses(alignment: StampAlignment): string {
  switch (alignment) {
    case 'top-left':
      return 'top-[4%] left-[5.2%] text-left';
    case 'top-center':
      return 'top-[4%] left-1/2 -translate-x-1/2 text-center';
    case 'top-right':
      return 'top-[4%] right-[5.2%] text-right';
    case 'bottom-left':
      return 'bottom-[4%] left-[5.2%] text-left';
    case 'bottom-center':
      return 'bottom-[4%] left-1/2 -translate-x-1/2 text-center';
    case 'bottom-right':
      return 'bottom-[4%] right-[5.2%] text-right';
  }
}

export const PdfPreviewCanvas: React.FC<PdfPreviewCanvasProps> = ({
  pdfProxy,
  fileName,
  fileSizeBytes,
  currentPage,
  totalPages,
  onPageChange,
  toolMode,
  batesConfig,
  batchStartOffset,
  redactionBoxes,
  onAddManualRedactionBox,
  onRemoveRedactionBox,
  onResetFile,
  onTriggerFileUpload,
  onLoadSamplePdf,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const [zoomScale, setZoomScale] = useState<number>(1.15);
  const [isRendering, setIsRendering] = useState<boolean>(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>({
    width: 612,
    height: 792,
  });
  const [previewOpaqueRedaction, setPreviewOpaqueRedaction] = useState<boolean>(false);

  // Mouse drag state for manual redaction bounding box selection
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    let activeRenderTask: { cancel: () => void; promise: Promise<unknown> } | null = null;

    async function renderPage() {
      if (!pdfProxy || !canvasRef.current) return;
      setIsRendering(true);
      setRenderError(null);

      try {
        const safePage = Math.max(1, Math.min(pdfProxy.numPages, currentPage));
        const page = await pdfProxy.getPage(safePage);
        if (cancelled) return;

        const viewport = page.getViewport({ scale: zoomScale });
        const canvas = canvasRef.current;
        if (!canvas) return;

        const context = canvas.getContext('2d');
        if (!context) {
          throw new Error('Canvas 2D context unavailable.');
        }

        const outputScale = window.devicePixelRatio || 1;
        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        setCanvasSize({
          width: Math.floor(viewport.width),
          height: Math.floor(viewport.height),
        });

        context.setTransform(outputScale, 0, 0, outputScale, 0, 0);
        context.fillStyle = '#FFFFFF';
        context.fillRect(0, 0, viewport.width, viewport.height);

        activeRenderTask = page.render({
          canvasContext: context,
          viewport,
          canvas,
        });

        await activeRenderTask.promise;
        if (!cancelled) {
          setIsRendering(false);
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Failed to render PDF page';
          if (!msg.toLowerCase().includes('cancelled')) {
            setRenderError(msg);
          }
          setIsRendering(false);
        }
      }
    }

    renderPage();

    return () => {
      cancelled = true;
      if (activeRenderTask) {
        try {
          activeRenderTask.cancel();
        } catch {
          // Ignore cancel error
        }
      }
    };
  }, [pdfProxy, currentPage, zoomScale]);

  const getNormalizedCoords = (e: React.MouseEvent<HTMLDivElement>): { x: number; y: number } | null => {
    if (!overlayRef.current) return null;
    const rect = overlayRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return { x, y };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (toolMode !== 'redact') return;
    if ((e.target as HTMLElement).closest('button')) return;
    const pt = getNormalizedCoords(e);
    if (!pt) return;
    setDragStart(pt);
    setDragCurrent(pt);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragStart || toolMode !== 'redact') return;
    const pt = getNormalizedCoords(e);
    if (!pt) return;
    setDragCurrent(pt);
  };

  const handleMouseUp = () => {
    if (!dragStart || !dragCurrent || toolMode !== 'redact') {
      setDragStart(null);
      setDragCurrent(null);
      return;
    }

    const x = Math.min(dragStart.x, dragCurrent.x);
    const y = Math.min(dragStart.y, dragCurrent.y);
    const width = Math.abs(dragCurrent.x - dragStart.x);
    const height = Math.abs(dragCurrent.y - dragStart.y);

    if (width >= 0.015 && height >= 0.01) {
      onAddManualRedactionBox({
        page: currentPage,
        x: Number(x.toFixed(4)),
        y: Number(y.toFixed(4)),
        width: Number(width.toFixed(4)),
        height: Number(height.toFixed(4)),
        label: 'Manual Box Selection',
        matchedText: `Area (${Math.round(x * 100)}%, ${Math.round(y * 100)}%)`,
        category: 'manual',
        enabled: true,
      });
    }

    setDragStart(null);
    setDragCurrent(null);
  };

  const liveBatesStamp = formatBatesLabel(batesConfig, batchStartOffset + (currentPage - 1));
  const currentPageBoxes = redactionBoxes.filter((b) => b.page === currentPage && b.enabled);

  return (
    <div className="flex flex-col bg-white border border-slate-200 rounded-lg overflow-hidden">
      {/* Document Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-[#FBFBF9]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="truncate">
            <p className="text-sm font-semibold text-slate-900 truncate" title={fileName || 'Interactive Bates Preview Sheet'}>
              {fileName || 'Interactive Live Stamp Preview (No PDF Uploaded Yet)'}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              {pdfProxy ? (
                <>
                  <span>{(fileSizeBytes / 1024).toFixed(1)} KB</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{totalPages} {totalPages === 1 ? 'page' : 'pages'}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>Local Worker Ready</span>
                </>
              ) : (
                <span>US Letter (8.5 × 11 in) · On-Demand Browser PDF Engine</span>
              )}
            </p>
          </div>
        </div>

        {/* Page & Zoom Controls + Try Another File */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center border border-slate-200 rounded-md bg-white">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              disabled={!pdfProxy || currentPage <= 1}
              aria-label="Previous PDF Page"
              className="p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 text-xs font-medium text-slate-800 tabular-nums whitespace-nowrap">
              Page {currentPage} of {Math.max(1, totalPages)}
            </span>
            <button
              type="button"
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              disabled={!pdfProxy || currentPage >= totalPages}
              aria-label="Next PDF Page"
              className="p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center border border-slate-200 rounded-md bg-white">
            <button
              type="button"
              onClick={() => setZoomScale((s) => Math.max(0.85, Number((s - 0.15).toFixed(2))))}
              aria-label="Zoom Out PDF"
              className="p-1.5 text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-mono text-slate-700 tabular-nums whitespace-nowrap">
              {Math.round(zoomScale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoomScale((s) => Math.min(1.6, Number((s + 0.15).toFixed(2))))}
              aria-label="Zoom In PDF"
              className="p-1.5 text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          {toolMode === 'redact' && (
            <button
              type="button"
              onClick={() => setPreviewOpaqueRedaction((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-md bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              {previewOpaqueRedaction ? (
                <>
                  <Eye className="w-3.5 h-3.5 text-amber-700" />
                  <span>Inspect Underlying Text</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-slate-700" />
                  <span>Preview Blackout Flatten</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onResetFile}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-md bg-white text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Try Another File</span>
          </button>
        </div>
      </div>

      {/* Interactive Status Sub-bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
        {toolMode === 'bates' && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-slate-800">Live Stamp Preview:</span>
            <span className="font-mono font-semibold text-slate-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded tabular-nums">
              {liveBatesStamp}
            </span>
            <span aria-hidden="true">·</span>
            <span>{batesConfig.fontFamily} {batesConfig.fontSize}pt</span>
            <span aria-hidden="true">·</span>
            <span>Position: {batesConfig.alignment}</span>
          </div>
        )}
        {toolMode === 'redact' && (
          <div className="flex items-center gap-2 flex-wrap">
            <Crosshair className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span className="font-medium text-slate-800">
              Drag across any text or region on the PDF page below to draw a manual redaction box
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums font-medium text-amber-800">
              {currentPageBoxes.length} {currentPageBoxes.length === 1 ? 'box' : 'boxes'} staged on Page {currentPage}
            </span>
          </div>
        )}
        {toolMode === 'metadata' && (
          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-800">Forensic Metadata Sanitization Mode</span>
            <span aria-hidden="true">·</span>
            <span>Document Info Dictionary and XMP streams will be purged on export</span>
          </div>
        )}
      </div>

      {/* Canvas Container */}
      <div className="relative flex justify-center items-start p-6 bg-slate-100/80 min-h-[640px] max-h-[820px] overflow-auto">
        {!pdfProxy ? (
          <div className="relative w-full max-w-[540px] aspect-[612/792] bg-white shadow-sm border border-slate-300 rounded-sm p-8 sm:p-10 flex flex-col justify-between select-none">
            {/* Live Bates Stamp Preview Overlay (Zero-Worker CSS Preview) */}
            <div
              data-testid="live-bates-stamp-overlay"
              className={`absolute px-1.5 py-0.5 rounded border border-amber-500/70 bg-amber-50/90 text-slate-900 shadow-xs transition-all duration-150 ${getOverlayPositionClasses(
                batesConfig.alignment
              )}`}
              style={{
                fontFamily: getCssFontFamily(batesConfig.fontFamily),
                fontSize: `${Math.max(10, Math.round(batesConfig.fontSize))}px`,
                lineHeight: 1.2,
              }}
            >
              {liveBatesStamp}
            </div>

            <div className="space-y-4 pt-6 opacity-75">
              <div className="border-b border-slate-200 pb-3">
                <p className="text-[11px] font-bold tracking-wider uppercase text-slate-800">
                  United States District Court — Sample Exhibit Sheet
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Live Margin &amp; Bates Format Preview · Changes Update Instantly
                </p>
              </div>
              <div className="space-y-2.5">
                <div className="h-2.5 bg-slate-200/80 rounded w-3/4" />
                <div className="h-2 bg-slate-100 rounded w-full" />
                <div className="h-2 bg-slate-100 rounded w-11/12" />
                <div className="h-2 bg-slate-100 rounded w-5/6" />
              </div>
              <div className="space-y-2.5 pt-2">
                <div className="h-2.5 bg-slate-200/80 rounded w-2/3" />
                <div className="h-2 bg-slate-100 rounded w-full" />
                <div className="h-2 bg-slate-100 rounded w-4/5" />
              </div>
            </div>

            <div className="relative z-10 flex flex-col items-center justify-center text-center bg-slate-50/95 border border-slate-200 rounded-xl p-5 my-4">
              <FileUp className="w-7 h-7 text-[#2563EB] mb-2" />
              <h3 className="text-sm font-semibold text-slate-900 mb-1">
                Ready for Your PDF Document
              </h3>
              <p className="text-xs text-slate-600 mb-4 max-w-xs">
                Upload a local PDF up to 50 MB or load our 3-page sample discovery exhibit to test full canvas preview &amp; 300-DPI redaction.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onTriggerFileUpload}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  Upload PDF Document
                </button>
                {onLoadSamplePdf && (
                  <button
                    type="button"
                    onClick={onLoadSamplePdf}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
                  >
                    Load 3-Page Sample PDF
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2 pb-6 opacity-60">
              <div className="h-2 bg-slate-100 rounded w-full" />
              <div className="h-2 bg-slate-100 rounded w-9/12" />
            </div>
          </div>
        ) : (
          <div
            className="relative bg-white shadow-sm border border-slate-300 select-none"
            style={{ width: `${canvasSize.width}px`, height: `${canvasSize.height}px` }}
          >
            <canvas
              ref={canvasRef}
              data-testid="pdf-preview-canvas"
              className="block bg-white"
            />

            {/* Interactive Overlay for Live Bates Stamp & Redaction Bounding Boxes */}
            <div
              ref={overlayRef}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              className={`absolute inset-0 ${
                toolMode === 'redact' ? 'cursor-crosshair' : 'pointer-events-none'
              }`}
            >
              {/* Live Bates Stamp Preview Overlay */}
              {toolMode === 'bates' && (
                <div
                  data-testid="live-bates-stamp-overlay"
                  className={`absolute px-1.5 py-0.5 rounded border border-amber-500/70 bg-amber-50/90 text-slate-900 shadow-xs transition-all duration-150 ${getOverlayPositionClasses(
                    batesConfig.alignment
                  )}`}
                  style={{
                    fontFamily: getCssFontFamily(batesConfig.fontFamily),
                    fontSize: `${Math.round(batesConfig.fontSize * zoomScale)}px`,
                    lineHeight: 1.2,
                  }}
                >
                  {liveBatesStamp}
                </div>
              )}

              {/* Staged Redaction Boxes on Current Page */}
              {currentPageBoxes.map((box) => (
                <div
                  key={box.id}
                  data-testid="redaction-overlay-box"
                  style={{
                    left: `${box.x * 100}%`,
                    top: `${box.y * 100}%`,
                    width: `${box.width * 100}%`,
                    height: `${box.height * 100}%`,
                  }}
                  className={`group absolute transition-colors ${
                    previewOpaqueRedaction
                      ? 'bg-slate-950 border border-slate-950'
                      : 'bg-slate-900/30 border-2 border-amber-600 hover:bg-slate-900/45'
                  }`}
                  title={`${box.label}: ${box.matchedText}`}
                >
                  {!previewOpaqueRedaction && (
                    <div className="hidden group-hover:flex items-center gap-1 absolute -top-6 left-0 bg-slate-900 text-white text-[10px] font-mono px-1.5 py-0.5 rounded whitespace-nowrap z-20 pointer-events-auto">
                      <span>{box.label}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveRedactionBox(box.id);
                        }}
                        aria-label={`Remove redaction ${box.matchedText}`}
                        className="text-amber-300 hover:text-white ml-1"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {/* Active Drag Selection Box */}
              {dragStart && dragCurrent && (
                <div
                  style={{
                    left: `${Math.min(dragStart.x, dragCurrent.x) * 100}%`,
                    top: `${Math.min(dragStart.y, dragCurrent.y) * 100}%`,
                    width: `${Math.abs(dragCurrent.x - dragStart.x) * 100}%`,
                    height: `${Math.abs(dragCurrent.y - dragStart.y) * 100}%`,
                  }}
                  className="absolute border-2 border-dashed border-amber-600 bg-amber-500/20 pointer-events-none"
                />
              )}
            </div>

            {isRendering && (
              <div className="absolute top-3 right-3 bg-white/95 border border-slate-200 px-2.5 py-1 rounded text-xs font-medium text-slate-700">
                Rendering page...
              </div>
            )}

            {renderError && (
              <div className="absolute inset-x-4 top-4 bg-red-50 border border-red-200 text-red-800 px-3 py-2 rounded text-xs">
                Render error: {renderError}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
