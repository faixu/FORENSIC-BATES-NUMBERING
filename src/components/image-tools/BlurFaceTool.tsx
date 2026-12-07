/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Paintbrush,
  RotateCcw,
  ScanFace,
  SquareDashed,
  Trash2,
  Undo2,
} from 'lucide-react';
import { ImageUploadZone, OutputDownloadCard } from './ImageToolShell';
import {
  canvasToBlob,
  stripExtension,
  triggerBlobDownload,
  type LoadedImageFile,
} from './imageProcessingUtils';

type RedactStyle = 'blur' | 'pixelate';
type RedactInputTool = 'box' | 'brush';

interface RedactBoxRegion {
  id: string;
  kind: 'box';
  x: number;
  y: number;
  w: number;
  h: number;
  style: RedactStyle;
  intensity: number;
  source?: 'auto' | 'manual';
}

interface RedactBrushRegion {
  id: string;
  kind: 'brush';
  points: Array<{ x: number; y: number }>;
  brushSize: number;
  style: RedactStyle;
  intensity: number;
}

type RedactRegion = RedactBoxRegion | RedactBrushRegion;

interface BrowserFaceDetectorResult {
  boundingBox: { x: number; y: number; width: number; height: number };
}

interface BrowserFaceDetector {
  detect: (source: CanvasImageSource) => Promise<BrowserFaceDetectorResult[]>;
}

declare global {
  interface Window {
    FaceDetector?: new (options?: { fastMode?: boolean; maxDetectedFaces?: number }) => BrowserFaceDetector;
  }
}

function buildFilteredLayerCanvas(
  sourceImg: HTMLImageElement,
  style: RedactStyle,
  intensity: number
): HTMLCanvasElement {
  const w = sourceImg.naturalWidth || sourceImg.width;
  const h = sourceImg.naturalHeight || sourceImg.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d')!;

  if (style === 'blur') {
    const px = Math.max(4, Math.round(intensity * (w / 700)));
    ctx.filter = `blur(${px}px)`;
    ctx.drawImage(sourceImg, 0, 0, w, h);
    ctx.filter = 'none';
  } else {
    // Crisp mosaic pixelation
    const blockSize = Math.max(6, Math.round((intensity / 1.6) * (w / 700)));
    const smallW = Math.max(2, Math.floor(w / blockSize));
    const smallH = Math.max(2, Math.floor(h / blockSize));
    const tiny = document.createElement('canvas');
    tiny.width = smallW;
    tiny.height = smallH;
    const tCtx = tiny.getContext('2d')!;
    tCtx.imageSmoothingEnabled = true;
    tCtx.drawImage(sourceImg, 0, 0, smallW, smallH);

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tiny, 0, 0, smallW, smallH, 0, 0, w, h);
  }

  return out;
}

export const BlurFaceTool: React.FC = () => {
  const [image, setImage] = useState<LoadedImageFile | null>(null);
  const [inputTool, setInputTool] = useState<RedactInputTool>('box');
  const [redactStyle, setRedactStyle] = useState<RedactStyle>('blur');
  const [intensity, setIntensity] = useState(18);
  const [brushSize, setBrushSize] = useState(44);
  const [regions, setRegions] = useState<RedactRegion[]>([]);
  const [draftRegion, setDraftRegion] = useState<RedactRegion | null>(null);
  const [showRegionOutlines, setShowRegionOutlines] = useState(true);
  const [detectNotice, setDetectNotice] = useState<string | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [outputMime, setOutputMime] = useState<'image/png' | 'image/jpeg'>('image/jpeg');
  const [outputBytes, setOutputBytes] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);

  const renderRedactedCanvas = useCallback(
    (canvas: HTMLCanvasElement, includeOutlines: boolean, includeDraft: boolean) => {
      if (!image) return;
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image.imageElement, 0, 0, image.width, image.height);

      const allRegions = includeDraft && draftRegion ? [...regions, draftRegion] : regions;
      const layerCache = new Map<string, HTMLCanvasElement>();

      const getFiltered = (style: RedactStyle, level: number) => {
        const key = `${style}-${level}`;
        let cached = layerCache.get(key);
        if (!cached) {
          cached = buildFilteredLayerCanvas(image.imageElement, style, level);
          layerCache.set(key, cached);
        }
        return cached;
      };

      for (const region of allRegions) {
        const filteredLayer = getFiltered(region.style, region.intensity);
        ctx.save();
        if (region.kind === 'box') {
          const rx = Math.min(region.x, region.x + region.w);
          const ry = Math.min(region.y, region.y + region.h);
          const rw = Math.abs(region.w);
          const rh = Math.abs(region.h);
          if (rw > 2 && rh > 2) {
            ctx.beginPath();
            ctx.rect(rx, ry, rw, rh);
            ctx.clip();
            ctx.drawImage(filteredLayer, 0, 0);
            ctx.restore();
            if (includeOutlines) {
              ctx.save();
              ctx.strokeStyle = '#2563EB';
              ctx.lineWidth = Math.max(2, image.width / 450);
              ctx.setLineDash([8, 5]);
              ctx.strokeRect(rx, ry, rw, rh);
              ctx.restore();
            }
          } else {
            ctx.restore();
          }
        } else if (region.kind === 'brush' && region.points.length > 0) {
          const radius = Math.max(6, (region.brushSize / 2) * (image.width / 800));
          ctx.beginPath();
          for (const pt of region.points) {
            ctx.moveTo(pt.x + radius, pt.y);
            ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          }
          ctx.clip();
          ctx.drawImage(filteredLayer, 0, 0);
          ctx.restore();
        }
      }
    },
    [draftRegion, image, regions]
  );

  useEffect(() => {
    if (!image || !canvasRef.current) return;
    renderRedactedCanvas(canvasRef.current, showRegionOutlines, true);
  }, [image, renderRedactedCanvas, showRegionOutlines]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!image) return;
    const pt = getCanvasPoint(e);
    isDrawingRef.current = true;
    dragOriginRef.current = pt;
    e.currentTarget.setPointerCapture(e.pointerId);

    if (inputTool === 'box') {
      setDraftRegion({
        id: `box-${Date.now()}`,
        kind: 'box',
        x: pt.x,
        y: pt.y,
        w: 0,
        h: 0,
        style: redactStyle,
        intensity,
        source: 'manual',
      });
    } else {
      setDraftRegion({
        id: `brush-${Date.now()}`,
        kind: 'brush',
        points: [pt],
        brushSize,
        style: redactStyle,
        intensity,
      });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !draftRegion) return;
    const pt = getCanvasPoint(e);
    if (draftRegion.kind === 'box' && dragOriginRef.current) {
      setDraftRegion({
        ...draftRegion,
        w: pt.x - dragOriginRef.current.x,
        h: pt.y - dragOriginRef.current.y,
      });
    } else if (draftRegion.kind === 'brush') {
      setDraftRegion({
        ...draftRegion,
        points: [...draftRegion.points, pt],
      });
    }
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (draftRegion) {
      if (
        draftRegion.kind === 'brush' ||
        (Math.abs(draftRegion.w) > 8 && Math.abs(draftRegion.h) > 8)
      ) {
        setRegions((prev) => [...prev, draftRegion]);
      }
      setDraftRegion(null);
    }
  };

  const handleAutoDetectFaces = async () => {
    if (!image) return;
    setIsDetecting(true);
    setDetectNotice(null);

    try {
      if (typeof window !== 'undefined' && typeof window.FaceDetector === 'function') {
        const detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 20 });
        const faces = await detector.detect(image.imageElement);
        if (faces.length > 0) {
          const detectedBoxes: RedactBoxRegion[] = faces.map((f, idx) => ({
            id: `auto-face-${Date.now()}-${idx}`,
            kind: 'box',
            x: Math.max(0, f.boundingBox.x - f.boundingBox.width * 0.08),
            y: Math.max(0, f.boundingBox.y - f.boundingBox.height * 0.08),
            w: f.boundingBox.width * 1.16,
            h: f.boundingBox.height * 1.16,
            style: redactStyle,
            intensity,
            source: 'auto',
          }));
          setRegions((prev) => [...prev, ...detectedBoxes]);
          setDetectNotice(
            `Detected and blurred ${detectedBoxes.length} face${
              detectedBoxes.length === 1 ? '' : 's'
            } locally using the browser FaceDetector API.`
          );
        } else {
          setDetectNotice(
            'Browser FaceDetector ran locally and found 0 photographic faces. Drag a box or paint with the Freehand Blur/Pixelate Brush over any face, plate, or sensitive region.'
          );
        }
      } else {
        setDetectNotice(
          'Your browser does not enable the experimental FaceDetector API. Draw Click-and-Drag Rectangle boxes or use the Freehand Blur/Pixelate Brush directly on the canvas — 100% locally.'
        );
      }
    } catch {
      setDetectNotice(
        'FaceDetector is unavailable in this browser profile. Use Click-and-Drag Boxes or the Freehand Brush to blur/pixelate any region instantly.'
      );
    } finally {
      setIsDetecting(false);
    }
  };

  const handleDownload = async () => {
    if (!image) return;
    setIsExporting(true);
    try {
      const exportCanvas = document.createElement('canvas');
      renderRedactedCanvas(exportCanvas, false, false);
      const blob = await canvasToBlob(exportCanvas, outputMime, 0.94);
      setOutputBytes(blob.size);
      const ext = outputMime === 'image/png' ? 'png' : 'jpg';
      triggerBlobDownload(blob, `${stripExtension(image.name)}_redacted.${ext}`);
      setStatusNote(
        `Exported privacy-redacted ${ext.toUpperCase()} (${regions.length} blurred/pixelated region${
          regions.length === 1 ? '' : 's'
        } permanently flattened).`
      );
    } finally {
      setIsExporting(false);
    }
  };

  if (!image) {
    return (
      <ImageUploadZone
        multiple={false}
        sampleVariant="portrait"
        sampleLabel="Load Sample Faces & Plate Photo"
        onImagesLoaded={(loaded) => {
          setImage(loaded[0] || null);
          setRegions([]);
          setDetectNotice(null);
          setOutputBytes(null);
        }}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Interactive Redaction Canvas */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A]">
              {inputTool === 'box'
                ? 'Click & drag rectangles over faces, license plates, or IDs'
                : 'Paint freehand over sensitive details to blur or pixelate'}
            </h2>
            <p className="text-xs text-slate-500">
              {regions.length} active redaction {regions.length === 1 ? 'region' : 'regions'} staged
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRegions((prev) => prev.slice(0, -1))}
              disabled={regions.length === 0}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={() => setRegions([])}
              disabled={regions.length === 0}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear All</span>
            </button>
            <button
              type="button"
              onClick={() => setImage(null)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-[#F8FAFC]"
            >
              New Image
            </button>
          </div>
        </div>

        <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 min-h-[380px] flex items-center justify-center overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="max-w-full max-h-[520px] rounded shadow-xs cursor-crosshair touch-none"
          />
        </div>
      </div>

      {/* Controls */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <button
          type="button"
          onClick={handleAutoDetectFaces}
          disabled={isDetecting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0F172A] hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
        >
          <ScanFace className="w-4 h-4" />
          <span>{isDetecting ? 'Scanning Faces Locally...' : 'Auto-Detect Faces'}</span>
        </button>

        {detectNotice && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs text-slate-700 leading-relaxed">
            <AlertCircle className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
            <span>{detectNotice}</span>
          </div>
        )}

        {/* Tool Selector: Rectangle Box vs Freehand Brush */}
        <div className="space-y-1.5 pt-2 border-t border-slate-100">
          <label className="block text-xs font-semibold text-[#0F172A]">Selection Mode</label>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => setInputTool('box')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold ${
                inputTool === 'box'
                  ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                  : 'text-slate-600'
              }`}
            >
              <SquareDashed className="w-3.5 h-3.5" />
              <span>Drag Box</span>
            </button>
            <button
              type="button"
              onClick={() => setInputTool('brush')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold ${
                inputTool === 'brush'
                  ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                  : 'text-slate-600'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              <span>Freehand Brush</span>
            </button>
          </div>
        </div>

        {/* Blur vs Pixelate Style */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[#0F172A]">Redaction Effect</label>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => setRedactStyle('blur')}
              className={`py-1.5 rounded-md text-xs font-semibold ${
                redactStyle === 'blur'
                  ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                  : 'text-slate-600'
              }`}
            >
              Gaussian Blur
            </button>
            <button
              type="button"
              onClick={() => setRedactStyle('pixelate')}
              className={`py-1.5 rounded-md text-xs font-semibold ${
                redactStyle === 'pixelate'
                  ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                  : 'text-slate-600'
              }`}
            >
              Mosaic Pixelate
            </button>
          </div>
        </div>

        {/* Intensity & Brush Size */}
        <div>
          <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1">
            <span>Blur / Pixelate Intensity</span>
            <span className="font-mono text-[#2563EB] tabular-nums">{intensity}px</span>
          </div>
          <input
            type="range"
            min={6}
            max={44}
            value={intensity}
            onChange={(e) => setIntensity(Number(e.target.value))}
            className="w-full accent-[#2563EB]"
          />
        </div>

        {inputTool === 'brush' && (
          <div>
            <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1">
              <span>Freehand Brush Size</span>
              <span className="font-mono text-[#2563EB] tabular-nums">{brushSize}px</span>
            </div>
            <input
              type="range"
              min={12}
              max={120}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="w-full accent-[#2563EB]"
            />
          </div>
        )}

        <label className="flex items-center justify-between text-xs font-medium text-slate-700 cursor-pointer">
          <span>Show dashed guides on preview</span>
          <input
            type="checkbox"
            checked={showRegionOutlines}
            onChange={(e) => setShowRegionOutlines(e.target.checked)}
            className="w-4 h-4 accent-[#2563EB]"
          />
        </label>

        {/* Active regions list */}
        {regions.length > 0 && (
          <div className="max-h-32 overflow-y-auto space-y-1 pt-2 border-t border-slate-100">
            {regions.map((reg, idx) => (
              <div
                key={reg.id}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs"
              >
                <span className="font-medium text-slate-700">
                  #{idx + 1} · {reg.kind === 'box' ? 'Box' : 'Brush'} ({reg.style})
                </span>
                <button
                  type="button"
                  aria-label={`Remove redaction region ${idx + 1}`}
                  onClick={() => setRegions((prev) => prev.filter((r) => r.id !== reg.id))}
                  className="text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
          {(
            [
              { value: 'image/jpeg', label: 'Export JPG' },
              { value: 'image/png', label: 'Export PNG' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setOutputMime(opt.value)}
              className={`py-1.5 rounded-md text-xs font-semibold ${
                outputMime === opt.value
                  ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                  : 'text-slate-600'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <OutputDownloadCard
          originalWidth={image.width}
          originalHeight={image.height}
          originalBytes={image.sizeBytes}
          outputWidth={image.width}
          outputHeight={image.height}
          outputBytes={outputBytes}
          itemCount={1}
          isProcessing={isExporting}
          downloadLabel="Export Redacted Image"
          onDownload={handleDownload}
          statusNote={statusNote}
        />
      </div>
    </div>
  );
};
