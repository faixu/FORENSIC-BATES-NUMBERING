/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import type { jsPDF as JsPdfType } from 'jspdf';
import {
  BatchImageStrip,
  ImageUploadZone,
  OutputDownloadCard,
} from './ImageToolShell';
import {
  canvasToBlob,
  downloadSingleOrZip,
  formatFileSize,
  stripExtension,
  triggerBlobDownload,
  type LoadedImageFile,
} from './imageProcessingUtils';

type TargetFormat = 'image/png' | 'image/webp' | 'application/pdf';
type PdfPagePreset = 'letter' | 'a4' | 'fit';

async function convertImageToRaster(
  item: LoadedImageFile,
  mime: 'image/png' | 'image/webp',
  qualityPct: number
): Promise<{ blob: Blob; fileName: string }> {
  const canvas = document.createElement('canvas');
  canvas.width = item.width;
  canvas.height = item.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(item.imageElement, 0, 0, canvas.width, canvas.height);

  const blob = await canvasToBlob(canvas, mime, Math.max(0.1, Math.min(1, qualityPct / 100)));
  const ext = mime === 'image/png' ? 'png' : 'webp';
  return {
    blob,
    fileName: `${stripExtension(item.name)}.${ext}`,
  };
}

async function buildMultiPagePdfFromImages(
  items: LoadedImageFile[],
  pagePreset: PdfPagePreset,
  marginMm: number,
  qualityPct: number
): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const first = items[0];
  const initialOrientation = first.width > first.height ? 'l' : 'p';

  let doc: JsPdfType;
  if (pagePreset === 'fit') {
    const pxToMm = 0.264583;
    const wMm = Math.max(40, first.width * pxToMm + marginMm * 2);
    const hMm = Math.max(40, first.height * pxToMm + marginMm * 2);
    doc = new jsPDF({
      orientation: wMm > hMm ? 'l' : 'p',
      unit: 'mm',
      format: [wMm, hMm],
    });
  } else {
    doc = new jsPDF({
      orientation: initialOrientation,
      unit: 'mm',
      format: pagePreset,
    });
  }

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const orientation = item.width > item.height ? 'l' : 'p';

    if (i > 0) {
      if (pagePreset === 'fit') {
        const pxToMm = 0.264583;
        const wMm = Math.max(40, item.width * pxToMm + marginMm * 2);
        const hMm = Math.max(40, item.height * pxToMm + marginMm * 2);
        doc.addPage([wMm, hMm], wMm > hMm ? 'l' : 'p');
      } else {
        doc.addPage(pagePreset, orientation);
      }
    }

    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const availW = Math.max(10, pageW - marginMm * 2);
    const availH = Math.max(10, pageH - marginMm * 2);
    const imgRatio = item.width / Math.max(1, item.height);
    const boxRatio = availW / availH;

    let drawW = availW;
    let drawH = availH;
    if (imgRatio > boxRatio) {
      drawH = availW / imgRatio;
    } else {
      drawW = availH * imgRatio;
    }
    const offsetX = marginMm + (availW - drawW) / 2;
    const offsetY = marginMm + (availH - drawH) / 2;

    // Encode via canvas at chosen quality to ensure consistent JPEG embedding
    const canvas = document.createElement('canvas');
    canvas.width = item.width;
    canvas.height = item.height;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(item.imageElement, 0, 0);
    const jpegDataUrl = canvas.toDataURL('image/jpeg', Math.max(0.2, Math.min(1, qualityPct / 100)));

    doc.addImage(jpegDataUrl, 'JPEG', offsetX, offsetY, drawW, drawH, undefined, 'FAST');
  }

  return doc.output('blob');
}

export const ConvertFromJpgTool: React.FC = () => {
  const [images, setImages] = useState<LoadedImageFile[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [targetFormat, setTargetFormat] = useState<TargetFormat>('image/png');
  const [qualityPct, setQualityPct] = useState(88);
  const [pdfPagePreset, setPdfPagePreset] = useState<PdfPagePreset>('letter');
  const [pdfMarginMm, setPdfMarginMm] = useState(12);
  const [previewBytes, setPreviewBytes] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const activeImage = images[activeIndex] || null;

  useEffect(() => {
    if (!activeImage) {
      setPreviewBytes(null);
      return;
    }
    if (targetFormat === 'application/pdf') {
      setPreviewBytes(null);
      return;
    }
    let cancelled = false;
    convertImageToRaster(activeImage, targetFormat, qualityPct)
      .then((res) => {
        if (!cancelled) setPreviewBytes(res.blob.size);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeImage, targetFormat, qualityPct]);

  const handleDownload = useCallback(async () => {
    if (images.length === 0) return;
    setIsExporting(true);
    setStatusNote(null);
    try {
      if (targetFormat === 'application/pdf') {
        const pdfBlob = await buildMultiPagePdfFromImages(
          images,
          pdfPagePreset,
          pdfMarginMm,
          qualityPct
        );
        setPreviewBytes(pdfBlob.size);
        const fileName =
          images.length === 1
            ? `${stripExtension(images[0].name)}.pdf`
            : `converted_images_${images.length}_pages.pdf`;
        triggerBlobDownload(pdfBlob, fileName);
        setStatusNote(
          `Built ${images.length}-page PDF (${formatFileSize(pdfBlob.size)}) with ${pdfMarginMm}mm margins.`
        );
      } else {
        const outputs: Array<{ blob: Blob; fileName: string }> = [];
        for (const item of images) {
          outputs.push(await convertImageToRaster(item, targetFormat, qualityPct));
        }
        const label = targetFormat === 'image/png' ? 'PNG' : 'WEBP';
        await downloadSingleOrZip(outputs, `converted_to_${label.toLowerCase()}.zip`);
        setStatusNote(
          `Exported ${outputs.length} ${label} ${outputs.length === 1 ? 'file' : 'files (.ZIP)'}.`
        );
      }
    } finally {
      setIsExporting(false);
    }
  }, [images, targetFormat, pdfPagePreset, pdfMarginMm, qualityPct]);

  if (images.length === 0) {
    return (
      <ImageUploadZone
        multiple
        accept="image/jpeg,.jpg,.jpeg,image/png,image/webp,image/gif,image/bmp,image/svg+xml"
        sampleVariant="landscape"
        sampleLabel="Load Sample JPG"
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
            <span className="font-bold text-[#0F172A]">
              {targetFormat === 'application/pdf'
                ? `PDF Page ${activeIndex + 1} of ${images.length} Preview`
                : 'Source Image Preview'}
            </span>
            <span className="text-slate-500">
              Output:{' '}
              {targetFormat === 'image/png'
                ? 'Lossless PNG'
                : targetFormat === 'image/webp'
                ? 'Modern WEBP'
                : `Multi-Page PDF (${pdfPagePreset.toUpperCase()})`}
            </span>
          </div>

          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl min-h-[380px] flex items-center justify-center p-6 overflow-hidden">
            {activeImage && (
              <div
                className={
                  targetFormat === 'application/pdf'
                    ? 'bg-white border border-slate-300 shadow-sm inline-flex items-center justify-center transition-all'
                    : ''
                }
                style={
                  targetFormat === 'application/pdf'
                    ? { padding: `${Math.min(40, pdfMarginMm * 1.4)}px` }
                    : undefined
                }
              >
                <img
                  src={activeImage.dataUrl}
                  alt={activeImage.name}
                  className="max-w-full max-h-[440px] object-contain rounded"
                />
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#0F172A]">Target Output Format</label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
              {(
                [
                  { value: 'image/png', label: 'PNG' },
                  { value: 'image/webp', label: 'WEBP' },
                  { value: 'application/pdf', label: 'PDF Doc' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTargetFormat(opt.value)}
                  className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    targetFormat === opt.value
                      ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                      : 'text-slate-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {targetFormat !== 'image/png' && (
            <div>
              <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1.5">
                <label htmlFor="fromjpg-quality">
                  {targetFormat === 'application/pdf' ? 'Embedded Image Quality' : 'WEBP Quality'}
                </label>
                <span className="font-mono text-[#2563EB] tabular-nums">{qualityPct}%</span>
              </div>
              <input
                id="fromjpg-quality"
                type="range"
                min={20}
                max={100}
                value={qualityPct}
                onChange={(e) => setQualityPct(Number(e.target.value))}
                className="w-full accent-[#2563EB]"
              />
            </div>
          )}

          {targetFormat === 'application/pdf' && (
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#0F172A]">PDF Page Size</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'letter', label: 'US Letter' },
                      { id: 'a4', label: 'A4' },
                      { id: 'fit', label: 'Fit Image' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPdfPagePreset(p.id)}
                      className={`py-2 rounded-lg border text-xs font-semibold ${
                        pdfPagePreset === p.id
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-[#F8FAFC] text-[#0F172A] border-slate-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1.5">
                  <label htmlFor="pdf-margin">Page Margin</label>
                  <span className="font-mono text-[#2563EB] tabular-nums">{pdfMarginMm} mm</span>
                </div>
                <input
                  id="pdf-margin"
                  type="range"
                  min={0}
                  max={30}
                  step={2}
                  value={pdfMarginMm}
                  onChange={(e) => setPdfMarginMm(Number(e.target.value))}
                  className="w-full accent-[#2563EB]"
                />
              </div>
            </div>
          )}

          {activeImage && (
            <OutputDownloadCard
              originalWidth={activeImage.width}
              originalHeight={activeImage.height}
              originalBytes={activeImage.sizeBytes}
              outputWidth={activeImage.width}
              outputHeight={activeImage.height}
              outputBytes={previewBytes}
              itemCount={targetFormat === 'application/pdf' ? 1 : images.length}
              isProcessing={isExporting}
              downloadLabel={
                targetFormat === 'application/pdf'
                  ? `Export ${images.length}-Page PDF Document`
                  : images.length > 1
                  ? `Download ${images.length} ${targetFormat === 'image/png' ? 'PNG' : 'WEBP'} Files (.ZIP)`
                  : `Download ${targetFormat === 'image/png' ? 'PNG' : 'WEBP'} File`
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
