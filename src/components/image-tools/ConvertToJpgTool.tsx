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
  canvasToBlob,
  downloadSingleOrZip,
  stripExtension,
  type LoadedImageFile,
} from './imageProcessingUtils';

async function convertSingleToJpg(
  item: LoadedImageFile,
  bgColor: string,
  qualityPct: number
): Promise<{ blob: Blob; fileName: string }> {
  const canvas = document.createElement('canvas');
  canvas.width = item.width;
  canvas.height = item.height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(item.imageElement, 0, 0, canvas.width, canvas.height);

  const blob = await canvasToBlob(canvas, 'image/jpeg', Math.max(0.1, Math.min(1, qualityPct / 100)));
  return {
    blob,
    fileName: `${stripExtension(item.name)}.jpg`,
  };
}

export const ConvertToJpgTool: React.FC = () => {
  const [images, setImages] = useState<LoadedImageFile[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [qualityPct, setQualityPct] = useState(90);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewBytes, setPreviewBytes] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const activeImage = images[activeIndex] || null;

  useEffect(() => {
    if (!activeImage) {
      setPreviewUrl(null);
      setPreviewBytes(null);
      return;
    }
    let cancelled = false;
    convertSingleToJpg(activeImage, bgColor, qualityPct)
      .then((res) => {
        if (cancelled) return;
        const url = URL.createObjectURL(res.blob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        setPreviewBytes(res.blob.size);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeImage, bgColor, qualityPct]);

  const handleDownload = useCallback(async () => {
    if (images.length === 0) return;
    setIsExporting(true);
    setStatusNote(null);
    try {
      const outputs: Array<{ blob: Blob; fileName: string }> = [];
      for (const item of images) {
        outputs.push(await convertSingleToJpg(item, bgColor, qualityPct));
      }
      await downloadSingleOrZip(outputs, 'converted_to_jpg.zip');
      setStatusNote(
        `Converted ${outputs.length} ${outputs.length === 1 ? 'file to .JPG' : 'files to .JPG (.ZIP)'}.`
      );
    } finally {
      setIsExporting(false);
    }
  }, [images, bgColor, qualityPct]);

  if (images.length === 0) {
    return (
      <ImageUploadZone
        multiple
        accept="image/png,image/webp,image/gif,image/bmp,image/svg+xml,image/jpeg,.png,.webp,.gif,.bmp,.svg,.jpg,.jpeg"
        sampleVariant="studio"
        sampleLabel="Load Sample PNG"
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
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#0F172A]">Live JPG Output Preview</span>
            <span className="text-slate-500">
              Transparency flattened onto {bgColor.toUpperCase()}
            </span>
          </div>
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl min-h-[380px] flex items-center justify-center p-4 overflow-hidden">
            {activeImage && (
              <img
                src={previewUrl || activeImage.dataUrl}
                alt={activeImage.name}
                className="max-w-full max-h-[480px] object-contain rounded shadow-xs"
              />
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#0F172A]">
              Transparent Background Fill Color
            </label>
            <div className="flex items-center gap-2">
              {['#FFFFFF', '#F8FAFC', '#0F172A', '#EFF6FF'].map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setBgColor(swatch)}
                  aria-label={`Fill color ${swatch}`}
                  className={`w-7 h-7 rounded-md border ${
                    bgColor.toUpperCase() === swatch
                      ? 'ring-2 ring-[#2563EB] ring-offset-1 border-slate-400'
                      : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: swatch }}
                />
              ))}
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="w-8 h-8 rounded border border-slate-300 cursor-pointer"
              />
              <span className="text-xs font-mono text-slate-600">{bgColor.toUpperCase()}</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Applied behind transparent PNG and SVG pixels before JPEG encoding.
            </p>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1.5">
              <label htmlFor="tojpg-quality">JPG Quality</label>
              <span className="font-mono text-[#2563EB] tabular-nums">{qualityPct}%</span>
            </div>
            <input
              id="tojpg-quality"
              type="range"
              min={10}
              max={100}
              value={qualityPct}
              onChange={(e) => setQualityPct(Number(e.target.value))}
              className="w-full accent-[#2563EB]"
            />
          </div>

          {activeImage && (
            <OutputDownloadCard
              originalWidth={activeImage.width}
              originalHeight={activeImage.height}
              originalBytes={activeImage.sizeBytes}
              outputWidth={activeImage.width}
              outputHeight={activeImage.height}
              outputBytes={previewBytes}
              itemCount={images.length}
              isProcessing={isExporting}
              downloadLabel={
                images.length > 1
                  ? `Convert All ${images.length} Files to JPG (.ZIP)`
                  : 'Download .JPG File'
              }
              onDownload={handleDownload}
              statusNote={statusNote}
            />
          )}
        </div>
      </div>
    </div>
  );
};
