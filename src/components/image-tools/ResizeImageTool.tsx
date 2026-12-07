/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Lock, Unlock } from 'lucide-react';
import {
  BatchImageStrip,
  ImageUploadZone,
  OutputDownloadCard,
} from './ImageToolShell';
import {
  canvasToBlob,
  downloadSingleOrZip,
  extensionForMime,
  formatFileSize,
  normalizeOutputMime,
  stripExtension,
  type LoadedImageFile,
} from './imageProcessingUtils';

type ResizeTab = 'pixels' | 'percentage' | 'presets';

interface QuickResizePreset {
  id: string;
  label: string;
  width: number;
  height: number;
  detail: string;
}

const RESIZE_PRESETS: QuickResizePreset[] = [
  { id: 'ig-square', label: 'Social Media Post', width: 1080, height: 1080, detail: '1080 × 1080 px (1:1)' },
  { id: 'ig-story', label: 'Social Story / Reel', width: 1080, height: 1920, detail: '1080 × 1920 px (9:16)' },
  { id: 'web-banner', label: 'Web / Blog Banner', width: 1200, height: 628, detail: '1200 × 628 px (1.91:1)' },
  { id: 'passport-id', label: 'Passport / ID Photo', width: 600, height: 600, detail: '600 × 600 px (2×2 in)' },
  { id: 'hd-slide', label: 'Presentation HD', width: 1920, height: 1080, detail: '1920 × 1080 px (16:9)' },
];

async function renderResizedImage(
  item: LoadedImageFile,
  targetW: number,
  targetH: number,
  outputMime: 'original' | 'image/jpeg' | 'image/png' | 'image/webp',
  enableTargetKb: boolean,
  targetKb: number
): Promise<{ blob: Blob; width: number; height: number; fileName: string; qualityUsed: number }> {
  const safeW = Math.max(1, Math.min(8000, Math.round(targetW)));
  const safeH = Math.max(1, Math.min(8000, Math.round(targetH)));

  const canvas = document.createElement('canvas');
  canvas.width = safeW;
  canvas.height = safeH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  let mimeType =
    outputMime === 'original' ? normalizeOutputMime(item.mimeType) : outputMime;
  if (enableTargetKb && mimeType === 'image/png') {
    mimeType = 'image/jpeg';
  }

  if (mimeType === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, safeW, safeH);
  }
  ctx.drawImage(item.imageElement, 0, 0, safeW, safeH);

  let chosenQuality = 0.92;
  let blob = await canvasToBlob(canvas, mimeType, chosenQuality);

  if (enableTargetKb && targetKb >= 10) {
    const maxBytes = targetKb * 1024;
    if (blob.size > maxBytes) {
      let low = 0.1;
      let high = 0.92;
      let bestBlob = blob;
      let bestQ = low;
      for (let i = 0; i < 7; i++) {
        const mid = (low + high) / 2;
        const candidate = await canvasToBlob(canvas, mimeType, mid);
        if (candidate.size <= maxBytes) {
          bestBlob = candidate;
          bestQ = mid;
          low = mid;
        } else {
          high = mid;
        }
      }
      if (bestBlob.size > maxBytes) {
        bestBlob = await canvasToBlob(canvas, mimeType, 0.1);
        bestQ = 0.1;
      }
      blob = bestBlob;
      chosenQuality = bestQ;
    }
  }

  const ext = extensionForMime(mimeType);
  const fileName = `${stripExtension(item.name)}_${safeW}x${safeH}.${ext}`;
  return { blob, width: safeW, height: safeH, fileName, qualityUsed: chosenQuality };
}

export const ResizeImageTool: React.FC = () => {
  const [images, setImages] = useState<LoadedImageFile[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [tab, setTab] = useState<ResizeTab>('pixels');
  const [widthPx, setWidthPx] = useState(1200);
  const [heightPx, setHeightPx] = useState(800);
  const [lockAspect, setLockAspect] = useState(true);
  const [percentage, setPercentage] = useState(50);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('ig-square');
  const [outputMime, setOutputMime] = useState<'original' | 'image/jpeg' | 'image/png' | 'image/webp'>('original');
  const [enableTargetKb, setEnableTargetKb] = useState(false);
  const [targetKb, setTargetKb] = useState(200);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewStats, setPreviewStats] = useState<{
    width: number;
    height: number;
    sizeBytes: number;
  } | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const activeImage = images[activeIndex] || null;

  useEffect(() => {
    if (activeImage) {
      setWidthPx(activeImage.width);
      setHeightPx(activeImage.height);
    }
  }, [activeImage?.id]);

  const computeDimensionsFor = useCallback(
    (img: LoadedImageFile): { w: number; h: number } => {
      if (tab === 'percentage') {
        const factor = Math.max(5, Math.min(400, percentage)) / 100;
        return {
          w: Math.max(1, Math.round(img.width * factor)),
          h: Math.max(1, Math.round(img.height * factor)),
        };
      }
      if (tab === 'presets') {
        const preset = RESIZE_PRESETS.find((p) => p.id === selectedPresetId) || RESIZE_PRESETS[0];
        return { w: preset.width, h: preset.height };
      }
      if (lockAspect && activeImage) {
        const ratio = img.width / Math.max(1, img.height);
        return {
          w: Math.max(1, Math.round(widthPx)),
          h: Math.max(1, Math.round(widthPx / ratio)),
        };
      }
      return {
        w: Math.max(1, Math.round(widthPx)),
        h: Math.max(1, Math.round(heightPx)),
      };
    },
    [tab, percentage, selectedPresetId, lockAspect, activeImage, widthPx, heightPx]
  );

  useEffect(() => {
    if (!activeImage) {
      setPreviewUrl(null);
      setPreviewStats(null);
      return;
    }
    let cancelled = false;
    const { w, h } = computeDimensionsFor(activeImage);
    const timer = window.setTimeout(() => {
      renderResizedImage(activeImage, w, h, outputMime, enableTargetKb, targetKb)
        .then((res) => {
          if (cancelled) return;
          const url = URL.createObjectURL(res.blob);
          setPreviewUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return url;
          });
          setPreviewStats({
            width: res.width,
            height: res.height,
            sizeBytes: res.blob.size,
          });
        })
        .catch(() => {});
    }, 80);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeImage, computeDimensionsFor, outputMime, enableTargetKb, targetKb]);

  const handleWidthChange = (nextW: number) => {
    const safeW = Math.max(1, Math.min(8000, nextW || 1));
    setWidthPx(safeW);
    if (lockAspect && activeImage) {
      setHeightPx(Math.max(1, Math.round((safeW / activeImage.width) * activeImage.height)));
    }
  };

  const handleHeightChange = (nextH: number) => {
    const safeH = Math.max(1, Math.min(8000, nextH || 1));
    setHeightPx(safeH);
    if (lockAspect && activeImage) {
      setWidthPx(Math.max(1, Math.round((safeH / activeImage.height) * activeImage.width)));
    }
  };

  const handleDownload = async () => {
    if (images.length === 0) return;
    setIsExporting(true);
    setStatusNote(null);
    try {
      const outputs: Array<{ blob: Blob; fileName: string }> = [];
      for (const img of images) {
        const { w, h } = computeDimensionsFor(img);
        const res = await renderResizedImage(img, w, h, outputMime, enableTargetKb, targetKb);
        outputs.push({ blob: res.blob, fileName: res.fileName });
      }
      await downloadSingleOrZip(outputs, 'resized_images.zip');
      setStatusNote(
        `Exported ${outputs.length} resized ${outputs.length === 1 ? 'image' : 'images (.ZIP)'}${
          enableTargetKb ? ` optimized under ${targetKb} KB` : ''
        }.`
      );
    } finally {
      setIsExporting(false);
    }
  };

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
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#0F172A]">Live Resized Preview</span>
            {previewStats && (
              <span className="font-mono text-slate-600 tabular-nums">
                {previewStats.width} × {previewStats.height} px · {formatFileSize(previewStats.sizeBytes)}
              </span>
            )}
          </div>
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl min-h-[380px] max-h-[520px] flex items-center justify-center p-4 overflow-hidden">
            {activeImage && (
              <img
                src={previewUrl || activeImage.dataUrl}
                alt={activeImage.name}
                className="max-w-full max-h-[460px] object-contain rounded shadow-xs"
              />
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
          {/* Mode Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
            {(
              [
                { id: 'pixels', label: 'Pixels' },
                { id: 'percentage', label: 'Percentage' },
                { id: 'presets', label: 'Quick Presets' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'pixels' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="resize-w" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Width (px)
                  </label>
                  <input
                    id="resize-w"
                    type="number"
                    min={1}
                    max={8000}
                    value={widthPx}
                    onChange={(e) => handleWidthChange(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="resize-h" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Height (px)
                  </label>
                  <input
                    id="resize-h"
                    type="number"
                    min={1}
                    max={8000}
                    value={heightPx}
                    onChange={(e) => handleHeightChange(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setLockAspect((v) => !v)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  lockAspect
                    ? 'bg-blue-50 text-[#2563EB] border-blue-200'
                    : 'bg-[#F8FAFC] text-slate-600 border-slate-200'
                }`}
              >
                {lockAspect ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                <span>{lockAspect ? 'Aspect Ratio Locked' : 'Aspect Ratio Unlocked'}</span>
              </button>
            </div>
          )}

          {tab === 'percentage' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {[25, 50, 75, 150, 200].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setPercentage(pct)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                      percentage === pct
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-[#F8FAFC] text-[#0F172A] border-slate-200 hover:border-[#2563EB]'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1">
                  <span>Custom Scale</span>
                  <span className="font-mono text-[#2563EB] tabular-nums">{percentage}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={250}
                  value={percentage}
                  onChange={(e) => setPercentage(Number(e.target.value))}
                  className="w-full accent-[#2563EB]"
                />
              </div>
            </div>
          )}

          {tab === 'presets' && (
            <div className="space-y-1.5">
              {RESIZE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setSelectedPresetId(preset.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition-colors ${
                    selectedPresetId === preset.id
                      ? 'bg-blue-50/70 border-[#2563EB] text-[#0F172A]'
                      : 'bg-[#F8FAFC] border-slate-200 hover:border-slate-300 text-[#0F172A]'
                  }`}
                >
                  <span className="text-xs font-semibold">{preset.label}</span>
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    {preset.detail}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Output Format & Optional Target KB Optimizer */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Output Format
              </label>
              <div className="grid grid-cols-4 gap-1 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
                {(
                  [
                    { value: 'original', label: 'Original' },
                    { value: 'image/jpeg', label: 'JPG' },
                    { value: 'image/png', label: 'PNG' },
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
                        : 'text-slate-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0F172A] cursor-pointer">
              <span>Optimize for Target Max File Size (KB)</span>
              <input
                type="checkbox"
                checked={enableTargetKb}
                onChange={(e) => setEnableTargetKb(e.target.checked)}
                className="w-4 h-4 accent-[#2563EB]"
              />
            </label>

            {enableTargetKb && (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={15}
                  max={10000}
                  step={10}
                  value={targetKb}
                  onChange={(e) => setTargetKb(Math.max(15, Number(e.target.value) || 200))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                />
                <span className="text-xs text-slate-500 shrink-0">KB max</span>
              </div>
            )}
          </div>

          {activeImage && (
            <OutputDownloadCard
              originalWidth={activeImage.width}
              originalHeight={activeImage.height}
              originalBytes={activeImage.sizeBytes}
              outputWidth={previewStats?.width}
              outputHeight={previewStats?.height}
              outputBytes={previewStats?.sizeBytes ?? null}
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
