/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Type } from 'lucide-react';
import {
  BatchImageStrip,
  ImageUploadZone,
  OutputDownloadCard,
} from './ImageToolShell';
import {
  canvasToBlob,
  downloadSingleOrZip,
  extensionForMime,
  loadImageFiles,
  normalizeOutputMime,
  stripExtension,
  type LoadedImageFile,
} from './imageProcessingUtils';

type WatermarkMode = 'text' | 'logo';
type AnchorPoint =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

const ANCHOR_GRID: Array<{ id: AnchorPoint; label: string }> = [
  { id: 'top-left', label: 'TL' },
  { id: 'top-center', label: 'TC' },
  { id: 'top-right', label: 'TR' },
  { id: 'middle-left', label: 'ML' },
  { id: 'center', label: 'C' },
  { id: 'middle-right', label: 'MR' },
  { id: 'bottom-left', label: 'BL' },
  { id: 'bottom-center', label: 'BC' },
  { id: 'bottom-right', label: 'BR' },
];

interface WatermarkSettings {
  mode: WatermarkMode;
  text: string;
  logoImage: LoadedImageFile | null;
  opacityPct: number;
  sizePct: number;
  rotationDeg: number;
  color: string;
  anchor: AnchorPoint;
  tiledRepeat: boolean;
  tileSpacing: number;
}

function drawWatermarkOnCanvas(
  baseImg: HTMLImageElement,
  settings: WatermarkSettings
): HTMLCanvasElement {
  const w = baseImg.naturalWidth || baseImg.width;
  const h = baseImg.naturalHeight || baseImg.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(baseImg, 0, 0, w, h);

  const drawSingleMark = (cx: number, cy: number) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0.05, Math.min(1, settings.opacityPct / 100));
    ctx.translate(cx, cy);
    ctx.rotate((settings.rotationDeg * Math.PI) / 180);

    if (settings.mode === 'text' && settings.text.trim()) {
      const fontSize = Math.max(14, Math.round((settings.sizePct / 100) * Math.min(w, h) * 0.28));
      ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
      ctx.fillStyle = settings.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(settings.text, 0, 0);
    } else if (settings.mode === 'logo' && settings.logoImage) {
      const targetW = Math.max(24, (settings.sizePct / 100) * w * 0.5);
      const ratio = settings.logoImage.height / Math.max(1, settings.logoImage.width);
      const targetH = targetW * ratio;
      ctx.drawImage(
        settings.logoImage.imageElement,
        -targetW / 2,
        -targetH / 2,
        targetW,
        targetH
      );
    }
    ctx.restore();
  };

  if (settings.tiledRepeat) {
    const stepX = Math.max(120, Math.round((settings.tileSpacing / 100) * w * 0.45));
    const stepY = Math.max(100, Math.round(stepX * 0.72));
    for (let y = -h * 0.25; y <= h * 1.25; y += stepY) {
      const rowOffset = Math.round(y / stepY) % 2 === 0 ? 0 : stepX / 2;
      for (let x = -w * 0.25; x <= w * 1.25; x += stepX) {
        drawSingleMark(x + rowOffset, y);
      }
    }
    return canvas;
  }

  const padX = w * 0.14;
  const padY = h * 0.12;
  const xMap = {
    left: padX,
    center: w / 2,
    right: w - padX,
  };
  const yMap = {
    top: padY,
    middle: h / 2,
    bottom: h - padY,
  };

  const parts = settings.anchor === 'center' ? ['middle', 'center'] : settings.anchor.split('-');
  const cy = yMap[parts[0] as keyof typeof yMap] ?? h / 2;
  const cx = xMap[parts[1] as keyof typeof xMap] ?? w / 2;
  drawSingleMark(cx, cy);

  return canvas;
}

export const WatermarkImageTool: React.FC = () => {
  const [images, setImages] = useState<LoadedImageFile[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [mode, setMode] = useState<WatermarkMode>('text');
  const [text, setText] = useState('CONFIDENTIAL — DO NOT DISTRIBUTE');
  const [logoImage, setLogoImage] = useState<LoadedImageFile | null>(null);
  const [opacityPct, setOpacityPct] = useState(35);
  const [sizePct, setSizePct] = useState(38);
  const [rotationDeg, setRotationDeg] = useState(-30);
  const [color, setColor] = useState('#0F172A');
  const [anchor, setAnchor] = useState<AnchorPoint>('bottom-right');
  const [tiledRepeat, setTiledRepeat] = useState(true);
  const [tileSpacing, setTileSpacing] = useState(75);
  const [outputBytes, setOutputBytes] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const activeImage = images[activeIndex] || null;

  const settings: WatermarkSettings = {
    mode,
    text,
    logoImage,
    opacityPct,
    sizePct,
    rotationDeg,
    color,
    anchor,
    tiledRepeat,
    tileSpacing,
  };

  useEffect(() => {
    if (!activeImage || !previewCanvasRef.current) return;
    const rendered = drawWatermarkOnCanvas(activeImage.imageElement, settings);
    const target = previewCanvasRef.current;
    target.width = rendered.width;
    target.height = rendered.height;
    const ctx = target.getContext('2d')!;
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(rendered, 0, 0);
  }, [
    activeImage,
    mode,
    text,
    logoImage,
    opacityPct,
    sizePct,
    rotationDeg,
    color,
    anchor,
    tiledRepeat,
    tileSpacing,
  ]);

  const handleLogoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const loaded = await loadImageFiles(files);
    if (loaded[0]) {
      setLogoImage(loaded[0]);
      setMode('logo');
    }
    if (logoInputRef.current) logoInputRef.current.value = '';
  };

  const handleDownload = useCallback(async () => {
    if (images.length === 0) return;
    setIsExporting(true);
    setStatusNote(null);
    try {
      const outputs: Array<{ blob: Blob; fileName: string }> = [];
      for (const img of images) {
        const c = drawWatermarkOnCanvas(img.imageElement, settings);
        const mime = normalizeOutputMime(img.mimeType);
        const blob = await canvasToBlob(c, mime, 0.94);
        outputs.push({
          blob,
          fileName: `${stripExtension(img.name)}_watermarked.${extensionForMime(mime)}`,
        });
      }
      if (outputs[0]) setOutputBytes(outputs[0].blob.size);
      await downloadSingleOrZip(outputs, 'watermarked_images.zip');
      setStatusNote(
        `Applied watermark to ${outputs.length} ${
          outputs.length === 1 ? 'image' : 'images (.ZIP)'
        }.`
      );
    } finally {
      setIsExporting(false);
    }
  }, [
    images,
    mode,
    text,
    logoImage,
    opacityPct,
    sizePct,
    rotationDeg,
    color,
    anchor,
    tiledRepeat,
    tileSpacing,
  ]);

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
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#0F172A]">Live Watermark Preview</span>
            <span className="text-slate-500">
              {tiledRepeat ? 'Tiled Diagonal Repeat Active' : `Anchor: ${anchor}`}
            </span>
          </div>
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 min-h-[380px] flex items-center justify-center overflow-hidden">
            <canvas
              ref={previewCanvasRef}
              className="max-w-full max-h-[500px] w-auto h-auto rounded shadow-xs"
            />
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <input
            ref={logoInputRef}
            type="file"
            accept="image/png,image/svg+xml,image/webp,image/jpeg"
            onChange={(e) => handleLogoUpload(e.target.files)}
            className="sr-only"
          />

          {/* Text vs Logo Mode */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('text')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold ${
                mode === 'text'
                  ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                  : 'text-slate-600'
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              <span>Text Watermark</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('logo')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold ${
                mode === 'logo'
                  ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                  : 'text-slate-600'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Logo Overlay</span>
            </button>
          </div>

          {mode === 'text' ? (
            <div className="space-y-3">
              <div>
                <label htmlFor="wm-text" className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Watermark Text
                </label>
                <input
                  id="wm-text"
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#0F172A]">Text Color</span>
                <div className="flex items-center gap-1.5">
                  {['#0F172A', '#FFFFFF', '#2563EB', '#DC2626'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-6 h-6 rounded border ${
                        color.toUpperCase() === c ? 'ring-2 ring-[#2563EB]' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="w-full py-2.5 px-3 rounded-xl border border-dashed border-slate-300 hover:border-[#2563EB] bg-[#F8FAFC] text-xs font-semibold text-[#0F172A]"
              >
                {logoImage ? `Change Logo (${logoImage.name})` : 'Upload Logo PNG / SVG'}
              </button>
            </div>
          )}

          {/* Sliders */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div>
              <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1">
                <span>Opacity</span>
                <span className="font-mono text-[#2563EB] tabular-nums">{opacityPct}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                value={opacityPct}
                onChange={(e) => setOpacityPct(Number(e.target.value))}
                className="w-full accent-[#2563EB]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1">
                <span>Size</span>
                <span className="font-mono text-[#2563EB] tabular-nums">{sizePct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={sizePct}
                onChange={(e) => setSizePct(Number(e.target.value))}
                className="w-full accent-[#2563EB]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1">
                <span>Rotation Angle</span>
                <span className="font-mono text-[#2563EB] tabular-nums">{rotationDeg}°</span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                value={rotationDeg}
                onChange={(e) => setRotationDeg(Number(e.target.value))}
                className="w-full accent-[#2563EB]"
              />
            </div>
          </div>

          {/* Tiled Diagonal Repeat Toggle */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0F172A] cursor-pointer">
              <span>Tiled Diagonal Repeat</span>
              <input
                type="checkbox"
                checked={tiledRepeat}
                onChange={(e) => setTiledRepeat(e.target.checked)}
                className="w-4 h-4 accent-[#2563EB]"
              />
            </label>

            {tiledRepeat ? (
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                  <span>Tile Spacing</span>
                  <span className="font-mono tabular-nums">{tileSpacing}%</span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={140}
                  value={tileSpacing}
                  onChange={(e) => setTileSpacing(Number(e.target.value))}
                  className="w-full accent-[#2563EB]"
                />
              </div>
            ) : (
              <div>
                <span className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  9-Point Position Anchor
                </span>
                <div className="grid grid-cols-3 gap-1.5 w-36">
                  {ANCHOR_GRID.map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => setAnchor(pt.id)}
                      className={`py-1.5 rounded-md border text-[11px] font-semibold transition-colors ${
                        anchor === pt.id
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-[#F8FAFC] text-slate-600 border-slate-200 hover:border-[#2563EB]'
                      }`}
                    >
                      {pt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {activeImage && (
            <OutputDownloadCard
              originalWidth={activeImage.width}
              originalHeight={activeImage.height}
              originalBytes={activeImage.sizeBytes}
              outputWidth={activeImage.width}
              outputHeight={activeImage.height}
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
