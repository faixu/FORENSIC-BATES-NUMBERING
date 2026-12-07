/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, Paintbrush, RotateCcw, Undo2, Wand2 } from 'lucide-react';
import { ImageUploadZone, OutputDownloadCard } from './ImageToolShell';
import {
  applySmartColorRemoval,
  canvasToBlob,
  stripExtension,
  triggerBlobDownload,
  type LoadedImageFile,
} from './imageProcessingUtils';

type CutoutToolMode = 'wand' | 'erase' | 'restore';

export const RemoveBackgroundTool: React.FC = () => {
  const [image, setImage] = useState<LoadedImageFile | null>(null);
  const [toolMode, setToolMode] = useState<CutoutToolMode>('wand');
  const [tolerance, setTolerance] = useState(32);
  const [feather, setFeather] = useState(6);
  const [contiguous, setContiguous] = useState(true);
  const [brushSize, setBrushSize] = useState(28);
  const [sampledRgb, setSampledRgb] = useState<[number, number, number]>([241, 245, 249]);
  const [historyDepth, setHistoryDepth] = useState(0);
  const [outputBytes, setOutputBytes] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const isDrawingRef = useRef(false);

  const refreshOutputEstimate = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await canvasToBlob(canvas, 'image/png');
      setOutputBytes(blob.size);
    } catch {
      // Ignore
    }
  }, []);

  const pushHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    historyRef.current = [...historyRef.current.slice(-14), snap];
    setHistoryDepth(historyRef.current.length);
  }, []);

  // Initialize working and original canvases when an image is loaded
  useEffect(() => {
    if (!image) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.clearRect(0, 0, image.width, image.height);
    ctx.drawImage(image.imageElement, 0, 0, image.width, image.height);

    const origCanvas = document.createElement('canvas');
    origCanvas.width = image.width;
    origCanvas.height = image.height;
    const origCtx = origCanvas.getContext('2d', { willReadFrequently: true })!;
    origCtx.drawImage(image.imageElement, 0, 0, image.width, image.height);
    originalCanvasRef.current = origCanvas;

    const cornerPixel = origCtx.getImageData(2, 2, 1, 1).data;
    setSampledRgb([cornerPixel[0], cornerPixel[1], cornerPixel[2]]);
    historyRef.current = [];
    setHistoryDepth(0);
    setStatusNote(null);
    refreshOutputEstimate();
  }, [image, refreshOutputEstimate]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const runMagicWandAt = useCallback(
    (x: number, y: number, customRgb?: [number, number, number]) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      pushHistory();
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);

      let targetRgb = customRgb;
      if (!targetRgb) {
        const sx = Math.max(0, Math.min(canvas.width - 1, Math.round(x)));
        const sy = Math.max(0, Math.min(canvas.height - 1, Math.round(y)));
        const idx = (sy * canvas.width + sx) * 4;
        targetRgb = [imgData.data[idx], imgData.data[idx + 1], imgData.data[idx + 2]];
        setSampledRgb(targetRgb);
      }

      applySmartColorRemoval(imgData, targetRgb, tolerance, feather, contiguous, x, y);
      ctx.putImageData(imgData, 0, 0);
      setStatusNote(
        `Removed background color rgb(${targetRgb.join(', ')}) with tolerance ${tolerance} & edge feather ${feather}px.`
      );
      refreshOutputEstimate();
    },
    [contiguous, feather, pushHistory, refreshOutputEstimate, tolerance]
  );

  const paintBrushAt = useCallback(
    (x: number, y: number) => {
      const canvas = canvasRef.current;
      const origCanvas = originalCanvasRef.current;
      if (!canvas || !origCanvas) return;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      const radius = Math.max(2, (brushSize / 2) * (canvas.width / 800));

      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.closePath();

      if (toolMode === 'erase') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = 'rgba(0,0,0,1)';
        ctx.fill();
      } else if (toolMode === 'restore') {
        ctx.clip();
        ctx.drawImage(origCanvas, 0, 0);
      }
      ctx.restore();
    },
    [brushSize, toolMode]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    if (toolMode === 'wand') {
      runMagicWandAt(pt.x, pt.y);
      return;
    }
    pushHistory();
    isDrawingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    paintBrushAt(pt.x, pt.y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || toolMode === 'wand') return;
    const pt = getCanvasPoint(e);
    paintBrushAt(pt.x, pt.y);
  };

  const handlePointerUp = () => {
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      refreshOutputEstimate();
    }
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || historyRef.current.length === 0) return;
    const ctx = canvas.getContext('2d')!;
    const prev = historyRef.current[historyRef.current.length - 1];
    historyRef.current = historyRef.current.slice(0, -1);
    setHistoryDepth(historyRef.current.length);
    ctx.putImageData(prev, 0, 0);
    refreshOutputEstimate();
  };

  const handleReset = () => {
    const canvas = canvasRef.current;
    const orig = originalCanvasRef.current;
    if (!canvas || !orig) return;
    pushHistory();
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(orig, 0, 0);
    setStatusNote('Restored original image pixels.');
    refreshOutputEstimate();
  };

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    setIsExporting(true);
    try {
      const blob = await canvasToBlob(canvas, 'image/png');
      triggerBlobDownload(blob, `${stripExtension(image.name)}_transparent.png`);
      setOutputBytes(blob.size);
      setStatusNote('Exported transparent 32-bit PNG locally.');
    } finally {
      setIsExporting(false);
    }
  };

  if (!image) {
    return (
      <ImageUploadZone
        multiple={false}
        sampleVariant="studio"
        sampleLabel="Load Studio Sample"
        onImagesLoaded={(loaded) => setImage(loaded[0] || null)}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Interactive Checkerboard Cutout Canvas */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A]">
              {toolMode === 'wand'
                ? 'Click any background area to remove it'
                : toolMode === 'erase'
                ? 'Drag across pixels to erase to transparency'
                : 'Drag across erased areas to restore original pixels'}
            </h2>
            <p className="text-xs text-slate-500">
              Checkerboard indicates 100% transparent PNG alpha channel
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyDepth === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={() => setImage(null)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-[#F8FAFC]"
            >
              New Image
            </button>
          </div>
        </div>

        <div
          className="rounded-xl border border-slate-200 overflow-hidden flex items-center justify-center min-h-[380px] p-4"
          style={{
            backgroundImage:
              'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
            backgroundSize: '20px 20px',
            backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
            backgroundColor: '#ffffff',
          }}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className={`max-w-full max-h-[500px] object-contain touch-none ${
              toolMode === 'wand' ? 'cursor-crosshair' : 'cursor-cell'
            }`}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#0F172A]">Cutout Tool Mode</label>
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => setToolMode('wand')}
              className={`inline-flex items-center justify-center gap-1 py-2 px-2 rounded-md text-xs font-semibold transition-colors ${
                toolMode === 'wand'
                  ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Wand</span>
            </button>
            <button
              type="button"
              onClick={() => setToolMode('erase')}
              className={`inline-flex items-center justify-center gap-1 py-2 px-2 rounded-md text-xs font-semibold transition-colors ${
                toolMode === 'erase'
                  ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Erase</span>
            </button>
            <button
              type="button"
              onClick={() => setToolMode('restore')}
              className={`inline-flex items-center justify-center gap-1 py-2 px-2 rounded-md text-xs font-semibold transition-colors ${
                toolMode === 'restore'
                  ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              <span>Restore</span>
            </button>
          </div>
        </div>

        {toolMode === 'wand' ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => runMagicWandAt(2, 2)}
              className="w-full py-2.5 px-4 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
            >
              Auto-Remove Backdrop (Sample Corner)
            </button>

            <div className="flex items-center justify-between text-xs bg-[#F8FAFC] border border-slate-200 rounded-lg px-3 py-2">
              <span className="text-slate-600 font-medium">Sampled Color</span>
              <span className="inline-flex items-center gap-2 font-mono text-[11px] text-[#0F172A]">
                <span
                  className="w-4 h-4 rounded border border-slate-300"
                  style={{ backgroundColor: `rgb(${sampledRgb.join(',')})` }}
                />
                rgb({sampledRgb.join(', ')})
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1.5">
                <label htmlFor="bg-tolerance">Color Tolerance</label>
                <span className="font-mono text-[#2563EB] tabular-nums">{tolerance}</span>
              </div>
              <input
                id="bg-tolerance"
                type="range"
                min={2}
                max={120}
                value={tolerance}
                onChange={(e) => setTolerance(Number(e.target.value))}
                className="w-full accent-[#2563EB]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1.5">
                <label htmlFor="bg-feather">Edge Feathering</label>
                <span className="font-mono text-[#2563EB] tabular-nums">{feather}px</span>
              </div>
              <input
                id="bg-feather"
                type="range"
                min={0}
                max={30}
                value={feather}
                onChange={(e) => setFeather(Number(e.target.value))}
                className="w-full accent-[#2563EB]"
              />
            </div>

            <label className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <span>Contiguous Flood-Fill Only</span>
              <input
                type="checkbox"
                checked={contiguous}
                onChange={(e) => setContiguous(e.target.checked)}
                className="w-4 h-4 accent-[#2563EB]"
              />
            </label>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1.5">
                <label htmlFor="bg-brush-size">Precision Brush Size</label>
                <span className="font-mono text-[#2563EB] tabular-nums">{brushSize}px</span>
              </div>
              <input
                id="bg-brush-size"
                type="range"
                min={4}
                max={120}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-full accent-[#2563EB]"
              />
            </div>
            <p className="text-xs text-slate-500">
              {toolMode === 'erase'
                ? 'Paint smoothly around edges to erase leftover background pixels.'
                : 'Paint over erased regions to bring back original foreground detail.'}
            </p>
          </div>
        )}

        <OutputDownloadCard
          originalWidth={image.width}
          originalHeight={image.height}
          originalBytes={image.sizeBytes}
          outputWidth={image.width}
          outputHeight={image.height}
          outputBytes={outputBytes}
          itemCount={1}
          isProcessing={isExporting}
          downloadLabel="Download Transparent PNG"
          onDownload={handleDownload}
          statusNote={statusNote}
        />
      </div>
    </div>
  );
};
