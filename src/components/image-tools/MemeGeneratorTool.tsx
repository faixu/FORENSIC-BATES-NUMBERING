/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Plus, Square, Trash2 } from 'lucide-react';
import { ImageUploadZone, OutputDownloadCard } from './ImageToolShell';
import {
  canvasToBlob,
  loadImageElementFromUrl,
  stripExtension,
  triggerBlobDownload,
  type LoadedImageFile,
} from './imageProcessingUtils';

type MemeFont = 'Impact' | 'Inter' | 'Arial';

interface CustomMemeTextBox {
  id: string;
  text: string;
  xPct: number; // 0..100
  yPct: number; // 0..100
  fontSize: number;
  fillColor: string;
  strokeWidth: number;
}

export const MemeGeneratorTool: React.FC = () => {
  const [image, setImage] = useState<LoadedImageFile | null>(null);
  const [blankBgColor, setBlankBgColor] = useState('#F8FAFC');
  const [topText, setTopText] = useState('WHEN ALL YOUR IMAGE TOOLS');
  const [bottomText, setBottomText] = useState('RUN 100% LOCALLY IN THE BROWSER');
  const [fontFamily, setFontFamily] = useState<MemeFont>('Impact');
  const [fontSize, setFontSize] = useState(52);
  const [fillColor, setFillColor] = useState('#FFFFFF');
  const [strokeWidth, setStrokeWidth] = useState(5);
  const [captionBarMode, setCaptionBarMode] = useState<'none' | 'top' | 'bottom' | 'both'>('none');
  const [customBoxes, setCustomBoxes] = useState<CustomMemeTextBox[]>([]);
  const [selectedBoxId, setSelectedBoxId] = useState<string | null>(null);
  const [outputMime, setOutputMime] = useState<'image/png' | 'image/jpeg'>('image/png');
  const [outputBytes, setOutputBytes] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingBoxIdRef = useRef<string | null>(null);

  const createBlankCanvas = async (bgColor: string) => {
    const c = document.createElement('canvas');
    c.width = 1000;
    c.height = 800;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, c.width, c.height);
    const dataUrl = c.toDataURL('image/png');
    const imgEl = await loadImageElementFromUrl(dataUrl);
    const blob = await canvasToBlob(c, 'image/png');
    setImage({
      id: `blank-${Date.now()}`,
      name: 'blank_meme_canvas.png',
      sizeBytes: blob.size,
      mimeType: 'image/png',
      width: 1000,
      height: 800,
      dataUrl,
      imageElement: imgEl,
    });
  };

  const drawWrappedText = (
    ctx: CanvasRenderingContext2D,
    text: string,
    cx: number,
    startY: number,
    maxWidth: number,
    lineHeight: number,
    fill: string,
    strokeW: number,
    growUpward = false
  ) => {
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length === 0) return;

    const lines: string[] = [];
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = `${current} ${words[i]}`;
      if (ctx.measureText(test).width > maxWidth) {
        lines.push(current);
        current = words[i];
      } else {
        current = test;
      }
    }
    lines.push(current);

    const orderedLines = growUpward ? [...lines].reverse() : lines;
    orderedLines.forEach((line, idx) => {
      const y = growUpward ? startY - idx * lineHeight : startY + idx * lineHeight;
      if (strokeW > 0) {
        ctx.lineWidth = strokeW * 2;
        ctx.strokeStyle = '#000000';
        ctx.lineJoin = 'round';
        ctx.strokeText(line, cx, y);
      }
      ctx.fillStyle = fill;
      ctx.fillText(line, cx, y);
    });
  };

  const renderMemeToCanvas = (canvas: HTMLCanvasElement) => {
    if (!image) return;
    const imgW = image.width;
    const imgH = image.height;
    const barHeight = Math.max(88, Math.round(fontSize * 1.9));
    const hasTopBar = captionBarMode === 'top' || captionBarMode === 'both';
    const hasBottomBar = captionBarMode === 'bottom' || captionBarMode === 'both';

    canvas.width = imgW;
    canvas.height = imgH + (hasTopBar ? barHeight : 0) + (hasBottomBar ? barHeight : 0);
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const imgOffsetY = hasTopBar ? barHeight : 0;
    ctx.drawImage(image.imageElement, 0, imgOffsetY, imgW, imgH);

    const fontStack =
      fontFamily === 'Impact'
        ? 'Impact, "Arial Black", sans-serif'
        : fontFamily === 'Inter'
        ? '"Inter", "Plus Jakarta Sans", sans-serif'
        : 'Arial, Helvetica, sans-serif';
    const scaledSize = Math.round((fontSize / 800) * Math.max(imgW, 600));
    const lineHeight = Math.round(scaledSize * 1.15);

    ctx.font = `900 ${scaledSize}px ${fontStack}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Top Text
    if (topText.trim()) {
      if (hasTopBar) {
        ctx.fillStyle = '#0F172A';
        drawWrappedText(ctx, topText, imgW / 2, barHeight / 2, imgW * 0.9, lineHeight, '#0F172A', 0, false);
      } else {
        drawWrappedText(
          ctx,
          topText,
          imgW / 2,
          imgOffsetY + scaledSize * 0.85,
          imgW * 0.92,
          lineHeight,
          fillColor,
          strokeWidth,
          false
        );
      }
    }

    // Bottom Text
    if (bottomText.trim()) {
      if (hasBottomBar) {
        drawWrappedText(
          ctx,
          bottomText,
          imgW / 2,
          imgOffsetY + imgH + barHeight / 2,
          imgW * 0.9,
          lineHeight,
          '#0F172A',
          0,
          false
        );
      } else {
        drawWrappedText(
          ctx,
          bottomText,
          imgW / 2,
          imgOffsetY + imgH - scaledSize * 0.65,
          imgW * 0.92,
          lineHeight,
          fillColor,
          strokeWidth,
          true
        );
      }
    }

    // Custom Draggable Text Boxes
    for (const box of customBoxes) {
      const bx = (box.xPct / 100) * canvas.width;
      const by = (box.yPct / 100) * canvas.height;
      const bSize = Math.round((box.fontSize / 800) * Math.max(imgW, 600));
      ctx.font = `900 ${bSize}px ${fontStack}`;
      drawWrappedText(
        ctx,
        box.text,
        bx,
        by,
        canvas.width * 0.85,
        Math.round(bSize * 1.15),
        box.fillColor,
        box.strokeWidth,
        false
      );
    }
  };

  useEffect(() => {
    if (!image || !canvasRef.current) return;
    renderMemeToCanvas(canvasRef.current);
  }, [image, topText, bottomText, fontFamily, fontSize, fillColor, strokeWidth, captionBarMode, customBoxes]);

  const handleAddCustomBox = () => {
    const newBox: CustomMemeTextBox = {
      id: `box-${Date.now()}`,
      text: 'DRAG ME ANYWHERE',
      xPct: 50,
      yPct: 50,
      fontSize: 40,
      fillColor: '#FFFFFF',
      strokeWidth: 4,
    };
    setCustomBoxes((prev) => [...prev, newBox]);
    setSelectedBoxId(newBox.id);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || customBoxes.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const clickXPct = ((e.clientX - rect.left) / rect.width) * 100;
    const clickYPct = ((e.clientY - rect.top) / rect.height) * 100;

    let closest: CustomMemeTextBox | null = null;
    let bestDist = 18;
    for (const box of customBoxes) {
      const dist = Math.hypot(box.xPct - clickXPct, box.yPct - clickYPct);
      if (dist < bestDist) {
        bestDist = dist;
        closest = box;
      }
    }
    if (closest) {
      draggingBoxIdRef.current = closest.id;
      setSelectedBoxId(closest.id);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const dragId = draggingBoxIdRef.current;
    const canvas = canvasRef.current;
    if (!dragId || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const xPct = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(5, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100));
    setCustomBoxes((prev) =>
      prev.map((b) => (b.id === dragId ? { ...b, xPct, yPct } : b))
    );
  };

  const handleCanvasPointerUp = () => {
    draggingBoxIdRef.current = null;
  };

  const handleDownload = async () => {
    if (!image || !canvasRef.current) return;
    setIsExporting(true);
    try {
      renderMemeToCanvas(canvasRef.current);
      const blob = await canvasToBlob(canvasRef.current, outputMime, 0.94);
      setOutputBytes(blob.size);
      const ext = outputMime === 'image/jpeg' ? 'jpg' : 'png';
      triggerBlobDownload(blob, `${stripExtension(image.name)}_meme.${ext}`);
      setStatusNote(`Downloaded watermark-free meme (${ext.toUpperCase()}).`);
    } finally {
      setIsExporting(false);
    }
  };

  if (!image) {
    return (
      <ImageUploadZone
        multiple={false}
        sampleVariant="meme"
        sampleLabel="Load Sample Meme Photo"
        onImagesLoaded={(loaded) => setImage(loaded[0] || null)}
        extraAction={
          <button
            type="button"
            onClick={() => createBlankCanvas(blankBgColor)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F8FAFC] text-[#0F172A] border border-slate-300 text-xs font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap"
          >
            <Square className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Start Blank Canvas</span>
          </button>
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Live Meme Canvas */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A]">Live Meme Preview</h2>
            <p className="text-xs text-slate-500">
              {customBoxes.length > 0
                ? 'Drag custom text boxes directly on the canvas to position them'
                : 'Edit captions on the right or add draggable custom text boxes'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => createBlankCanvas(blankBgColor)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              Blank Canvas
            </button>
            <button
              type="button"
              onClick={() => setImage(null)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-[#F8FAFC]"
            >
              Change Image
            </button>
          </div>
        </div>

        <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 flex items-center justify-center min-h-[380px] overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerLeave={handleCanvasPointerUp}
            className={`max-w-full max-h-[540px] rounded shadow-xs touch-none ${
              customBoxes.length > 0 ? 'cursor-move' : 'cursor-default'
            }`}
          />
        </div>
      </div>

      {/* Meme Controls */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="space-y-3">
          <div>
            <label htmlFor="meme-top" className="block text-xs font-semibold text-[#0F172A] mb-1">
              Top Text
            </label>
            <input
              id="meme-top"
              type="text"
              value={topText}
              onChange={(e) => setTopText(e.target.value)}
              placeholder="TOP CAPTION"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-[#0F172A]"
            />
          </div>
          <div>
            <label htmlFor="meme-bottom" className="block text-xs font-semibold text-[#0F172A] mb-1">
              Bottom Text
            </label>
            <input
              id="meme-bottom"
              type="text"
              value={bottomText}
              onChange={(e) => setBottomText(e.target.value)}
              placeholder="BOTTOM CAPTION"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-[#0F172A]"
            />
          </div>
        </div>

        {/* Font, Size, Color, Stroke */}
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label htmlFor="meme-font" className="block text-xs font-semibold text-[#0F172A] mb-1">
              Font Family
            </label>
            <select
              id="meme-font"
              value={fontFamily}
              onChange={(e) => setFontFamily(e.target.value as MemeFont)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white text-[#0F172A]"
            >
              <option value="Impact">Impact (Classic)</option>
              <option value="Inter">Inter (Modern)</option>
              <option value="Arial">Arial (Clean)</option>
            </select>
          </div>
          <div>
            <label htmlFor="meme-color" className="block text-xs font-semibold text-[#0F172A] mb-1">
              Text Fill Color
            </label>
            <div className="flex items-center gap-2">
              <input
                id="meme-color"
                type="color"
                value={fillColor}
                onChange={(e) => setFillColor(e.target.value)}
                className="w-9 h-9 rounded border border-slate-300 cursor-pointer"
              />
              <span className="text-xs font-mono text-slate-600">{fillColor}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1">
              <span>Font Size</span>
              <span className="font-mono text-[#2563EB] tabular-nums">{fontSize}px</span>
            </div>
            <input
              type="range"
              min={20}
              max={96}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="w-full accent-[#2563EB]"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1">
              <span>Black Outline</span>
              <span className="font-mono text-[#2563EB] tabular-nums">{strokeWidth}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={12}
              value={strokeWidth}
              onChange={(e) => setStrokeWidth(Number(e.target.value))}
              className="w-full accent-[#2563EB]"
            />
          </div>
        </div>

        {/* White Caption Bar Toggle */}
        <div className="space-y-1.5 pt-2 border-t border-slate-100">
          <label className="block text-xs font-semibold text-[#0F172A]">
            White Top / Bottom Caption Bar
          </label>
          <div className="grid grid-cols-4 gap-1 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
            {(
              [
                { id: 'none', label: 'Overlay' },
                { id: 'top', label: 'Top Bar' },
                { id: 'bottom', label: 'Bottom Bar' },
                { id: 'both', label: 'Both' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCaptionBarMode(opt.id)}
                className={`py-1.5 rounded-md text-xs font-semibold ${
                  captionBarMode === opt.id
                    ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                    : 'text-slate-600'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Draggable Text Boxes */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#0F172A]">
              Draggable Text Boxes ({customBoxes.length})
            </span>
            <button
              type="button"
              onClick={handleAddCustomBox}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 text-[#2563EB] hover:bg-blue-100 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Text Box</span>
            </button>
          </div>

          {customBoxes.map((box) => (
            <div
              key={box.id}
              className={`p-2.5 rounded-lg border space-y-2 ${
                selectedBoxId === box.id
                  ? 'border-[#2563EB] bg-blue-50/40'
                  : 'border-slate-200 bg-[#F8FAFC]'
              }`}
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={box.text}
                  onFocus={() => setSelectedBoxId(box.id)}
                  onChange={(e) =>
                    setCustomBoxes((prev) =>
                      prev.map((b) => (b.id === box.id ? { ...b, text: e.target.value } : b))
                    )
                  }
                  className="flex-1 px-2.5 py-1 rounded border border-slate-300 bg-white text-xs"
                />
                <input
                  type="color"
                  value={box.fillColor}
                  onChange={(e) =>
                    setCustomBoxes((prev) =>
                      prev.map((b) => (b.id === box.id ? { ...b, fillColor: e.target.value } : b))
                    )
                  }
                  className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
                />
                <button
                  type="button"
                  aria-label="Delete text box"
                  onClick={() =>
                    setCustomBoxes((prev) => prev.filter((b) => b.id !== box.id))
                  }
                  className="p-1 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span>Size</span>
                <input
                  type="range"
                  min={16}
                  max={84}
                  value={box.fontSize}
                  onChange={(e) =>
                    setCustomBoxes((prev) =>
                      prev.map((b) =>
                        b.id === box.id ? { ...b, fontSize: Number(e.target.value) } : b
                      )
                    )
                  }
                  className="flex-1 accent-[#2563EB]"
                />
                <span className="font-mono tabular-nums">{box.fontSize}px</span>
              </div>
            </div>
          ))}
        </div>

        {/* Blank canvas background option if needed */}
        {image.name === 'blank_meme_canvas.png' && (
          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="font-semibold text-[#0F172A]">Blank Canvas Color</span>
            <input
              type="color"
              value={blankBgColor}
              onChange={(e) => {
                setBlankBgColor(e.target.value);
                createBlankCanvas(e.target.value);
              }}
              className="w-8 h-8 rounded border border-slate-300 cursor-pointer"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
          {(
            [
              { value: 'image/png', label: 'Export PNG' },
              { value: 'image/jpeg', label: 'Export JPG' },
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
          outputWidth={canvasRef.current?.width || image.width}
          outputHeight={canvasRef.current?.height || image.height}
          outputBytes={outputBytes}
          itemCount={1}
          isProcessing={isExporting}
          downloadLabel="Download Meme Image"
          onDownload={handleDownload}
          statusNote={statusNote}
        />
      </div>
    </div>
  );
};
