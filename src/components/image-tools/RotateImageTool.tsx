/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlipHorizontal2,
  FlipVertical2,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import {
  BatchImageStrip,
  ImageUploadZone,
  OutputDownloadCard,
} from './ImageToolShell';
import {
  canvasToBlob,
  downloadSingleOrZip,
  extensionForMime,
  stripExtension,
  type LoadedImageFile,
} from './imageProcessingUtils';

type FillMode = 'auto-fit' | 'transparent' | 'white';

function renderRotatedCanvas(
  img: HTMLImageElement,
  baseAngleDeg: number,
  fineAngleDeg: number,
  flipH: boolean,
  flipV: boolean,
  fillMode: FillMode
): HTMLCanvasElement {
  const totalDeg = baseAngleDeg + fineAngleDeg;
  const rad = (totalDeg * Math.PI) / 180;
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;

  const isQuarterTurn = Math.abs(baseAngleDeg % 180) === 90;
  const baseW = isQuarterTurn ? srcH : srcW;
  const baseH = isQuarterTurn ? srcW : srcH;

  let outW: number;
  let outH: number;
  let zoomScale = 1;

  if (fillMode === 'auto-fit') {
    outW = baseW;
    outH = baseH;
    const fineRad = Math.abs((fineAngleDeg * Math.PI) / 180);
    if (fineRad > 0.0001) {
      const cosA = Math.cos(fineRad);
      const sinA = Math.sin(fineRad);
      const scaleW = (baseW * cosA + baseH * sinA) / baseW;
      const scaleH = (baseW * sinA + baseH * cosA) / baseH;
      zoomScale = Math.max(scaleW, scaleH);
    }
  } else {
    const absCos = Math.abs(Math.cos(rad));
    const absSin = Math.abs(Math.sin(rad));
    outW = Math.round(srcW * absCos + srcH * absSin);
    outH = Math.round(srcW * absSin + srcH * absCos);
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, outW);
  canvas.height = Math.max(1, outH);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (fillMode === 'white') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(rad);
  ctx.scale((flipH ? -1 : 1) * zoomScale, (flipV ? -1 : 1) * zoomScale);
  ctx.drawImage(img, -srcW / 2, -srcH / 2, srcW, srcH);
  ctx.restore();

  return canvas;
}

export const RotateImageTool: React.FC = () => {
  const [images, setImages] = useState<LoadedImageFile[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [baseAngle, setBaseAngle] = useState(0);
  const [fineAngle, setFineAngle] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [fillMode, setFillMode] = useState<FillMode>('auto-fit');
  const [showGrid, setShowGrid] = useState(true);
  const [outDims, setOutDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [outputBytes, setOutputBytes] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeImage = images[activeIndex] || null;

  useEffect(() => {
    if (!activeImage || !previewCanvasRef.current) return;
    const rendered = renderRotatedCanvas(
      activeImage.imageElement,
      baseAngle,
      fineAngle,
      flipH,
      flipV,
      fillMode
    );
    const target = previewCanvasRef.current;
    target.width = rendered.width;
    target.height = rendered.height;
    const ctx = target.getContext('2d')!;
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(rendered, 0, 0);
    setOutDims({ w: rendered.width, h: rendered.height });
  }, [activeImage, baseAngle, fineAngle, flipH, flipV, fillMode]);

  const handleReset = () => {
    setBaseAngle(0);
    setFineAngle(0);
    setFlipH(false);
    setFlipV(false);
  };

  const handleDownload = useCallback(async () => {
    if (images.length === 0) return;
    setIsExporting(true);
    setStatusNote(null);
    try {
      const mime = fillMode === 'transparent' ? 'image/png' : 'image/jpeg';
      const ext = extensionForMime(mime);
      const outputs: Array<{ blob: Blob; fileName: string }> = [];
      for (const item of images) {
        const c = renderRotatedCanvas(
          item.imageElement,
          baseAngle,
          fineAngle,
          flipH,
          flipV,
          fillMode
        );
        const blob = await canvasToBlob(c, mime, 0.94);
        outputs.push({
          blob,
          fileName: `${stripExtension(item.name)}_rotated.${ext}`,
        });
      }
      if (outputs.length > 0) setOutputBytes(outputs[0].blob.size);
      await downloadSingleOrZip(outputs, 'rotated_images.zip');
      setStatusNote(
        `Exported ${outputs.length} rotated ${outputs.length === 1 ? 'image' : 'images (.ZIP)'}.`
      );
    } finally {
      setIsExporting(false);
    }
  }, [images, baseAngle, fineAngle, flipH, flipV, fillMode]);

  if (images.length === 0) {
    return (
      <ImageUploadZone
        multiple
        sampleVariant="landscape"
        sampleLabel="Load Sample Photo"
        onImagesLoaded={(loaded) => {
          setImages(loaded);
          setActiveIndex(0);
          handleReset();
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <BatchImageStrip
        images={images}
        activeIndex={activeIndex}
        onSelect={setActiveIndex}
        onRemove={(id) => {
          setImages((prev) => {
            const next = prev.filter((item) => item.id !== id);
            setActiveIndex((idx) => Math.min(idx, Math.max(0, next.length - 1)));
            return next;
          });
        }}
        onClearAll={() => {
          setImages([]);
          setActiveIndex(0);
          setStatusNote(null);
        }}
        onAddMore={(more) => setImages((prev) => [...prev, ...more])}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#0F172A]">
              Live Orientation &amp; Straightener Preview ({baseAngle + fineAngle}°)
            </span>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showGrid}
                  onChange={(e) => setShowGrid(e.target.checked)}
                  className="accent-[#2563EB]"
                />
                <span>Alignment Grid</span>
              </label>
              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                Reset
              </button>
            </div>
          </div>

          <div
            className="relative rounded-xl border border-slate-200 min-h-[380px] flex items-center justify-center p-4 overflow-hidden"
            style={
              fillMode === 'transparent'
                ? {
                    backgroundImage:
                      'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
                    backgroundSize: '20px 20px',
                    backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                    backgroundColor: '#ffffff',
                  }
                : { backgroundColor: '#F8FAFC' }
            }
          >
            <div className="relative inline-block max-w-full">
              <canvas
                ref={previewCanvasRef}
                className="block max-w-full max-h-[480px] w-auto h-auto rounded shadow-xs"
              />
              {showGrid && (
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute top-1/3 inset-x-0 h-px bg-[#2563EB]/40" />
                  <div className="absolute top-2/3 inset-x-0 h-px bg-[#2563EB]/40" />
                  <div className="absolute left-1/3 inset-y-0 w-px bg-[#2563EB]/40" />
                  <div className="absolute left-2/3 inset-y-0 w-px bg-[#2563EB]/40" />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#0F172A]">Quick Rotate &amp; Flip</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setBaseAngle((a) => (a - 90 + 360) % 360)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#F8FAFC] border border-slate-200 hover:border-[#2563EB] text-xs font-semibold text-[#0F172A]"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Left 90°</span>
              </button>
              <button
                type="button"
                onClick={() => setBaseAngle((a) => (a + 90) % 360)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#F8FAFC] border border-slate-200 hover:border-[#2563EB] text-xs font-semibold text-[#0F172A]"
              >
                <RotateCw className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Right 90°</span>
              </button>
              <button
                type="button"
                onClick={() => setBaseAngle((a) => (a + 180) % 360)}
                className="col-span-2 py-2 px-3 rounded-lg bg-[#F8FAFC] border border-slate-200 hover:border-[#2563EB] text-xs font-semibold text-[#0F172A]"
              >
                Rotate 180°
              </button>
              <button
                type="button"
                onClick={() => setFlipH((v) => !v)}
                className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border text-xs font-semibold ${
                  flipH
                    ? 'bg-blue-50 text-[#2563EB] border-[#2563EB]'
                    : 'bg-[#F8FAFC] text-[#0F172A] border-slate-200 hover:border-[#2563EB]'
                }`}
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
                <span>Flip H</span>
              </button>
              <button
                type="button"
                onClick={() => setFlipV((v) => !v)}
                className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border text-xs font-semibold ${
                  flipV
                    ? 'bg-blue-50 text-[#2563EB] border-[#2563EB]'
                    : 'bg-[#F8FAFC] text-[#0F172A] border-slate-200 hover:border-[#2563EB]'
                }`}
              >
                <FlipVertical2 className="w-3.5 h-3.5" />
                <span>Flip V</span>
              </button>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1.5">
              <label htmlFor="straighten-slider">Fine-Tune Straightener</label>
              <span className="font-mono text-[#2563EB] tabular-nums">
                {fineAngle > 0 ? `+${fineAngle}°` : `${fineAngle}°`}
              </span>
            </div>
            <input
              id="straighten-slider"
              type="range"
              min={-45}
              max={45}
              step={0.5}
              value={fineAngle}
              onChange={(e) => setFineAngle(Number(e.target.value))}
              className="w-full accent-[#2563EB]"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1 tabular-nums">
              <span>-45°</span>
              <span>0°</span>
              <span>+45°</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#0F172A]">
              Corner Framing / Background Fill
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
              {(
                [
                  { id: 'auto-fit', label: 'Auto-Fit' },
                  { id: 'transparent', label: 'Transparent' },
                  { id: 'white', label: 'White Fill' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setFillMode(mode.id)}
                  className={`py-1.5 px-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
                    fillMode === mode.id
                      ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                      : 'text-slate-600'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {activeImage && (
            <OutputDownloadCard
              originalWidth={activeImage.width}
              originalHeight={activeImage.height}
              originalBytes={activeImage.sizeBytes}
              outputWidth={outDims.w || activeImage.width}
              outputHeight={outDims.h || activeImage.height}
              outputBytes={outputBytes}
              itemCount={images.length}
              isProcessing={isExporting}
              onDownload={handleDownload}
              statusNote={statusNote}
            />
          )}
        </div>
      </div>
    </div>
  );
};
