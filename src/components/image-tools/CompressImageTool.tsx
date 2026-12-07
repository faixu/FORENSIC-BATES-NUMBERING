/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { SplitSquareHorizontal } from 'lucide-react';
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

type CompressFormat = 'original' | 'image/jpeg' | 'image/webp';

async function compressSingleImage(
  item: LoadedImageFile,
  qualityPct: number,
  enableMaxDim: boolean,
  maxDimPx: number,
  format: CompressFormat
): Promise<{ blob: Blob; width: number; height: number; mimeType: string; fileName: string }> {
  let targetW = item.width;
  let targetH = item.height;

  if (enableMaxDim && maxDimPx >= 64) {
    const longest = Math.max(targetW, targetH);
    if (longest > maxDimPx) {
      const ratio = maxDimPx / longest;
      targetW = Math.max(1, Math.round(targetW * ratio));
      targetH = Math.max(1, Math.round(targetH * ratio));
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const mimeType =
    format === 'original' ? normalizeOutputMime(item.mimeType) : format;

  if (mimeType === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
  }
  ctx.drawImage(item.imageElement, 0, 0, targetW, targetH);

  const quality = Math.max(0.1, Math.min(1, qualityPct / 100));
  const blob = await canvasToBlob(canvas, mimeType, quality);
  const ext = extensionForMime(mimeType);
  const fileName = `${stripExtension(item.name)}_compressed.${ext}`;

  return { blob, width: targetW, height: targetH, mimeType, fileName };
}

export const CompressImageTool: React.FC = () => {
  const [images, setImages] = useState<LoadedImageFile[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [qualityPct, setQualityPct] = useState(75);
  const [enableMaxDim, setEnableMaxDim] = useState(false);
  const [maxDimPx, setMaxDimPx] = useState(1920);
  const [format, setFormat] = useState<CompressFormat>('image/jpeg');
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMeta, setPreviewMeta] = useState<{
    width: number;
    height: number;
    sizeBytes: number;
  } | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const activeImage = images[activeIndex] || null;

  useEffect(() => {
    if (!activeImage) {
      setPreviewUrl(null);
      setPreviewMeta(null);
      return;
    }

    let cancelled = false;
    let objectUrl: string | null = null;

    compressSingleImage(activeImage, qualityPct, enableMaxDim, maxDimPx, format)
      .then((res) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(res.blob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return objectUrl;
        });
        setPreviewMeta({
          width: res.width,
          height: res.height,
          sizeBytes: res.blob.size,
        });
      })
      .catch(() => {
        // Ignore transient render failure
      });

    return () => {
      cancelled = true;
      if (objectUrl) {
        // Released on next update or unmount
      }
    };
  }, [activeImage, qualityPct, enableMaxDim, maxDimPx, format]);

  const handleDownload = useCallback(async () => {
    if (images.length === 0) return;
    setIsExporting(true);
    setStatusNote(null);
    try {
      const outputs: Array<{ blob: Blob; fileName: string }> = [];
      let totalOrig = 0;
      let totalOut = 0;
      for (const img of images) {
        const res = await compressSingleImage(img, qualityPct, enableMaxDim, maxDimPx, format);
        outputs.push({ blob: res.blob, fileName: res.fileName });
        totalOrig += img.sizeBytes;
        totalOut += res.blob.size;
      }
      await downloadSingleOrZip(outputs, 'compressed_images.zip');
      const savedPct =
        totalOrig > 0 ? Math.max(0, Math.round(((totalOrig - totalOut) / totalOrig) * 100)) : 0;
      setStatusNote(
        `Exported ${outputs.length} compressed ${
          outputs.length === 1 ? 'image' : 'images (.ZIP)'
        } · ${formatFileSize(totalOrig)} → ${formatFileSize(totalOut)} (${savedPct}% smaller).`
      );
    } finally {
      setIsExporting(false);
    }
  }, [images, qualityPct, enableMaxDim, maxDimPx, format]);

  if (images.length === 0) {
    return (
      <ImageUploadZone
        multiple
        sampleVariant="landscape"
        sampleLabel="Load Sample Photo"
        onImagesLoaded={(loaded) => {
          setImages(loaded);
          setActiveIndex(0);
          setStatusNote(null);
        }}
      />
    );
  }

  const reductionPct =
    activeImage && previewMeta && activeImage.sizeBytes > 0
      ? Math.round(((activeImage.sizeBytes - previewMeta.sizeBytes) / activeImage.sizeBytes) * 100)
      : null;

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
        {/* Preview Stage */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-[#0F172A]">Live Compression Preview</span>
              {reductionPct !== null && (
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-md border tabular-nums ${
                    reductionPct > 0
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  {reductionPct > 0
                    ? `${reductionPct}% smaller`
                    : `${Math.abs(reductionPct)}% larger`}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setCompareOriginal((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                compareOriginal
                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                  : 'bg-[#F8FAFC] text-[#0F172A] border-slate-200 hover:bg-slate-100'
              }`}
            >
              <SplitSquareHorizontal className="w-3.5 h-3.5" />
              <span>{compareOriginal ? 'Showing Original' : 'Compare Original'}</span>
            </button>
          </div>

          <div className="relative bg-[#F8FAFC] border border-slate-200 rounded-xl overflow-hidden flex items-center justify-center min-h-[380px] max-h-[540px] p-4">
            {activeImage && (
              <img
                src={compareOriginal ? activeImage.dataUrl : previewUrl || activeImage.dataUrl}
                alt={activeImage.name}
                className="max-w-full max-h-[480px] object-contain rounded shadow-xs"
              />
            )}
          </div>
        </div>

        {/* Controls Panel */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A] mb-2">
              <label htmlFor="compress-quality">Compression Quality</label>
              <span className="font-mono text-[#2563EB] tabular-nums">{qualityPct}%</span>
            </div>
            <input
              id="compress-quality"
              type="range"
              min={10}
              max={100}
              value={qualityPct}
              onChange={(e) => setQualityPct(Number(e.target.value))}
              className="w-full accent-[#2563EB]"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1">
              <span>10% (Smallest)</span>
              <span>100% (Highest)</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#0F172A]">Output Format</label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
              {(
                [
                  { value: 'original', label: 'Keep Original' },
                  { value: 'image/jpeg', label: 'JPG' },
                  { value: 'image/webp', label: 'WEBP' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFormat(opt.value)}
                  className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    format === opt.value
                      ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {format === 'original' && activeImage?.mimeType === 'image/png' && (
              <p className="text-[11px] text-slate-500">
                Tip: Switch to JPG or WEBP for maximum lossless-looking byte reduction on PNGs.
              </p>
            )}
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-semibold text-[#0F172A]">
                Limit Max Dimension (px)
              </span>
              <input
                type="checkbox"
                checked={enableMaxDim}
                onChange={(e) => setEnableMaxDim(e.target.checked)}
                className="w-4 h-4 accent-[#2563EB] rounded"
              />
            </label>

            {enableMaxDim && (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={64}
                  max={8000}
                  step={10}
                  value={maxDimPx}
                  onChange={(e) => setMaxDimPx(Math.max(64, Number(e.target.value) || 1920))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono text-[#0F172A] tabular-nums"
                />
                <span className="text-xs text-slate-500 shrink-0">px max side</span>
              </div>
            )}
          </div>

          {activeImage && (
            <OutputDownloadCard
              originalWidth={activeImage.width}
              originalHeight={activeImage.height}
              originalBytes={activeImage.sizeBytes}
              outputWidth={previewMeta?.width}
              outputHeight={previewMeta?.height}
              outputBytes={previewMeta?.sizeBytes ?? null}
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
