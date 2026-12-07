/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  BatchImageStrip,
  ImageUploadZone,
  OutputDownloadCard,
} from './ImageToolShell';
import {
  applyUnsharpMask,
  canvasToBlob,
  downloadSingleOrZip,
  extensionForMime,
  stripExtension,
  type LoadedImageFile,
} from './imageProcessingUtils';

async function upscaleImageCanvas(
  item: LoadedImageFile,
  scale: 2 | 4,
  sharpenAmount: number,
  outputMime: 'image/png' | 'image/jpeg' | 'image/webp'
): Promise<{ blob: Blob; dataUrl: string; width: number; height: number; fileName: string }> {
  const maxSafeDim = 4800;
  let targetW = Math.round(item.width * scale);
  let targetH = Math.round(item.height * scale);

  if (Math.max(targetW, targetH) > maxSafeDim) {
    const clampRatio = maxSafeDim / Math.max(targetW, targetH);
    targetW = Math.round(targetW * clampRatio);
    targetH = Math.round(targetH * clampRatio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (outputMime === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
  }
  ctx.drawImage(item.imageElement, 0, 0, targetW, targetH);

  if (sharpenAmount > 0) {
    const imgData = ctx.getImageData(0, 0, targetW, targetH);
    applyUnsharpMask(imgData, sharpenAmount);
    ctx.putImageData(imgData, 0, 0);
  }

  const blob = await canvasToBlob(canvas, outputMime, 0.94);
  const dataUrl = canvas.toDataURL(outputMime, 0.94);
  const fileName = `${stripExtension(item.name)}_${scale}x_upscaled.${extensionForMime(outputMime)}`;

  return { blob, dataUrl, width: targetW, height: targetH, fileName };
}

export const UpscaleImageTool: React.FC = () => {
  const [images, setImages] = useState<LoadedImageFile[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [scale, setScale] = useState<2 | 4>(2);
  const [sharpenAmount, setSharpenAmount] = useState(40);
  const [outputMime, setOutputMime] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [splitPercent, setSplitPercent] = useState(50);
  const [upscaledPreview, setUpscaledPreview] = useState<{
    dataUrl: string;
    width: number;
    height: number;
    sizeBytes: number;
  } | null>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const activeImage = images[activeIndex] || null;

  useEffect(() => {
    if (!activeImage) {
      setUpscaledPreview(null);
      return;
    }
    let cancelled = false;
    setIsRendering(true);
    const timer = window.setTimeout(() => {
      upscaleImageCanvas(activeImage, scale, sharpenAmount, outputMime)
        .then((res) => {
          if (cancelled) return;
          setUpscaledPreview({
            dataUrl: res.dataUrl,
            width: res.width,
            height: res.height,
            sizeBytes: res.blob.size,
          });
        })
        .finally(() => {
          if (!cancelled) setIsRendering(false);
        });
    }, 100);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeImage, scale, sharpenAmount, outputMime]);

  const handleDownload = useCallback(async () => {
    if (images.length === 0) return;
    setIsExporting(true);
    setStatusNote(null);
    try {
      const outputs: Array<{ blob: Blob; fileName: string }> = [];
      for (const img of images) {
        const res = await upscaleImageCanvas(img, scale, sharpenAmount, outputMime);
        outputs.push({ blob: res.blob, fileName: res.fileName });
      }
      await downloadSingleOrZip(outputs, `upscaled_${scale}x_images.zip`);
      setStatusNote(
        `Exported ${outputs.length} upscaled (${scale}x) ${
          outputs.length === 1 ? 'image' : 'images as .ZIP'
        }.`
      );
    } finally {
      setIsExporting(false);
    }
  }, [images, scale, sharpenAmount, outputMime]);

  if (images.length === 0) {
    return (
      <ImageUploadZone
        multiple
        sampleVariant="landscape"
        sampleLabel="Load Sample Photo"
        onImagesLoaded={(loaded) => {
          setImages(loaded);
          setActiveIndex(0);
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
        {/* Interactive Split Before/After Preview */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">
                Split Before / After Comparison
              </h2>
              <p className="text-xs text-slate-500">
                Left: Original · Right: {scale}x Upscaled + {sharpenAmount}% Clarity Sharpening
              </p>
            </div>
            {isRendering && (
              <span className="text-xs font-medium text-[#2563EB]">Enhancing pixels...</span>
            )}
          </div>

          {activeImage && (
            <div className="space-y-3">
              <div className="relative bg-[#F8FAFC] border border-slate-200 rounded-xl overflow-hidden flex items-center justify-center min-h-[360px] max-h-[520px] select-none">
                <div className="relative inline-block max-w-full max-h-[480px]">
                  {/* Upscaled After Base */}
                  <img
                    src={upscaledPreview?.dataUrl || activeImage.dataUrl}
                    alt="Upscaled preview"
                    className="block max-w-full max-h-[480px] object-contain"
                  />

                  {/* Original Before Clipped Overlay */}
                  <img
                    src={activeImage.dataUrl}
                    alt="Original preview"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                  />

                  {/* Vertical Divider Line */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(15,23,42,0.35)] pointer-events-none"
                    style={{ left: `${splitPercent}%` }}
                  >
                    <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white border border-slate-300 shadow flex items-center justify-center text-[10px] font-bold text-[#0F172A]">
                      ↔
                    </div>
                  </div>

                  {/* Labels */}
                  <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-white/90 border border-slate-200 text-[11px] font-semibold text-[#0F172A]">
                    Before ({activeImage.width}×{activeImage.height})
                  </div>
                  <div className="absolute top-3 right-3 px-2 py-0.5 rounded bg-[#2563EB] text-[11px] font-semibold text-white">
                    After ({upscaledPreview?.width ?? activeImage.width * scale}×
                    {upscaledPreview?.height ?? activeImage.height * scale})
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-slate-600 shrink-0">Before</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={splitPercent}
                  onChange={(e) => setSplitPercent(Number(e.target.value))}
                  aria-label="Before and after split comparison position"
                  className="w-full accent-[#2563EB]"
                />
                <span className="text-xs font-medium text-slate-600 shrink-0">After</span>
              </div>
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#0F172A]">Upscale Multiplier</label>
            <div className="grid grid-cols-2 gap-2">
              {([2, 4] as const).map((factor) => (
                <button
                  key={factor}
                  type="button"
                  onClick={() => setScale(factor)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors ${
                    scale === factor
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-[#F8FAFC] text-[#0F172A] border-slate-200 hover:border-[#2563EB]'
                  }`}
                >
                  {factor}x Enlarge
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A] mb-2">
              <label htmlFor="upscale-sharpen">Sharpen / Clarity (Unsharp Mask)</label>
              <span className="font-mono text-[#2563EB] tabular-nums">{sharpenAmount}%</span>
            </div>
            <input
              id="upscale-sharpen"
              type="range"
              min={0}
              max={100}
              value={sharpenAmount}
              onChange={(e) => setSharpenAmount(Number(e.target.value))}
              className="w-full accent-[#2563EB]"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Uses high-quality Canvas interpolation + local convolution edge sharpening.
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#0F172A]">Export Format</label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
              {(
                [
                  { value: 'image/png', label: 'PNG' },
                  { value: 'image/jpeg', label: 'JPG' },
                  { value: 'image/webp', label: 'WEBP' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setOutputMime(opt.value)}
                  className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    outputMime === opt.value
                      ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {activeImage && (
            <OutputDownloadCard
              originalWidth={activeImage.width}
              originalHeight={activeImage.height}
              originalBytes={activeImage.sizeBytes}
              outputWidth={upscaledPreview?.width ?? activeImage.width * scale}
              outputHeight={upscaledPreview?.height ?? activeImage.height * scale}
              outputBytes={upscaledPreview?.sizeBytes ?? null}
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
