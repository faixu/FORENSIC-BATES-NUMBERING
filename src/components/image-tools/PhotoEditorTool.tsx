/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Circle,
  Paintbrush,
  Redo2,
  RotateCcw,
  Square,
  Type,
  Undo2,
} from 'lucide-react';
import { ImageUploadZone, OutputDownloadCard } from './ImageToolShell';
import {
  canvasToBlob,
  stripExtension,
  triggerBlobDownload,
  type LoadedImageFile,
} from './imageProcessingUtils';

interface FilterValues {
  brightness: number; // 0..200 (default 100)
  contrast: number; // 0..200 (default 100)
  saturation: number; // 0..200 (default 100)
  exposure: number; // -50..50 (default 0)
  blur: number; // 0..16 px
  grayscale: number; // 0..100
  sepia: number; // 0..100
}

const DEFAULT_FILTERS: FilterValues = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  exposure: 0,
  blur: 0,
  grayscale: 0,
  sepia: 0,
};

const FILTER_PRESETS: Array<{ id: string; label: string; values: FilterValues }> = [
  { id: 'original', label: 'Original', values: DEFAULT_FILTERS },
  {
    id: 'vivid',
    label: 'Vivid',
    values: { ...DEFAULT_FILTERS, contrast: 115, saturation: 135, exposure: 5 },
  },
  {
    id: 'bw',
    label: 'Studio B&W',
    values: { ...DEFAULT_FILTERS, grayscale: 100, contrast: 122, brightness: 104 },
  },
  {
    id: 'vintage',
    label: 'Warm Vintage',
    values: { ...DEFAULT_FILTERS, sepia: 55, contrast: 108, saturation: 92, brightness: 103 },
  },
  {
    id: 'crisp',
    label: 'Crisp High-Key',
    values: { ...DEFAULT_FILTERS, brightness: 108, contrast: 118, exposure: 10 },
  },
  {
    id: 'muted',
    label: 'Editorial Muted',
    values: { ...DEFAULT_FILTERS, saturation: 72, contrast: 96, brightness: 102 },
  },
];

type OverlayTool = 'none' | 'brush' | 'rect' | 'circle' | 'arrow' | 'text';

interface StrokeOverlay {
  type: 'brush';
  color: string;
  size: number;
  points: Array<{ x: number; y: number }>;
}

interface ShapeOverlay {
  type: 'rect' | 'circle' | 'arrow';
  color: string;
  size: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface TextOverlay {
  type: 'text';
  color: string;
  size: number;
  x: number;
  y: number;
  text: string;
}

type EditorOverlay = StrokeOverlay | ShapeOverlay | TextOverlay;

interface EditorSnapshot {
  filters: FilterValues;
  overlays: EditorOverlay[];
}

export const PhotoEditorTool: React.FC = () => {
  const [image, setImage] = useState<LoadedImageFile | null>(null);
  const [filters, setFilters] = useState<FilterValues>(DEFAULT_FILTERS);
  const [overlays, setOverlays] = useState<EditorOverlay[]>([]);
  const [undoStack, setUndoStack] = useState<EditorSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<EditorSnapshot[]>([]);

  const [activeTab, setActiveTab] = useState<'adjust' | 'presets' | 'annotate'>('adjust');
  const [overlayTool, setOverlayTool] = useState<OverlayTool>('brush');
  const [drawColor, setDrawColor] = useState('#2563EB');
  const [drawSize, setDrawSize] = useState(6);
  const [textInput, setTextInput] = useState('Annotation Label');
  const [draftOverlay, setDraftOverlay] = useState<EditorOverlay | null>(null);
  const [outputMime, setOutputMime] = useState<'image/png' | 'image/jpeg'>('image/png');
  const [outputBytes, setOutputBytes] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  const commitSnapshot = useCallback(
    (nextFilters: FilterValues, nextOverlays: EditorOverlay[]) => {
      setUndoStack((prev) => [...prev.slice(-24), { filters, overlays }]);
      setRedoStack([]);
      setFilters(nextFilters);
      setOverlays(nextOverlays);
    },
    [filters, overlays]
  );

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prevSnap = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, { filters, overlays }]);
    setUndoStack((u) => u.slice(0, -1));
    setFilters(prevSnap.filters);
    setOverlays(prevSnap.overlays);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextSnap = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, { filters, overlays }]);
    setRedoStack((r) => r.slice(0, -1));
    setFilters(nextSnap.filters);
    setOverlays(nextSnap.overlays);
  };

  const handleReset = () => {
    commitSnapshot(DEFAULT_FILTERS, []);
    setStatusNote('Reset all adjustments and overlays.');
  };

  const renderCanvas = useCallback(
    (canvas: HTMLCanvasElement, includeDraft: boolean) => {
      if (!image) return;
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const effectiveBrightness = Math.max(10, filters.brightness + filters.exposure);
      ctx.save();
      ctx.filter = [
        `brightness(${effectiveBrightness}%)`,
        `contrast(${filters.contrast}%)`,
        `saturate(${filters.saturation}%)`,
        `blur(${filters.blur}px)`,
        `grayscale(${filters.grayscale}%)`,
        `sepia(${filters.sepia}%)`,
      ].join(' ');
      ctx.drawImage(image.imageElement, 0, 0, image.width, image.height);
      ctx.restore();

      const allItems = includeDraft && draftOverlay ? [...overlays, draftOverlay] : overlays;
      const scaleFactor = Math.max(1, image.width / 900);

      for (const item of allItems) {
        ctx.save();
        ctx.strokeStyle = item.color;
        ctx.fillStyle = item.color;
        ctx.lineWidth = item.size * scaleFactor;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (item.type === 'brush' && item.points.length > 0) {
          ctx.beginPath();
          ctx.moveTo(item.points[0].x, item.points[0].y);
          for (let i = 1; i < item.points.length; i++) {
            ctx.lineTo(item.points[i].x, item.points[i].y);
          }
          ctx.stroke();
        } else if (item.type === 'rect') {
          ctx.strokeRect(item.x1, item.y1, item.x2 - item.x1, item.y2 - item.y1);
        } else if (item.type === 'circle') {
          const rx = Math.abs(item.x2 - item.x1) / 2;
          const ry = Math.abs(item.y2 - item.y1) / 2;
          const cx = (item.x1 + item.x2) / 2;
          const cy = (item.y1 + item.y2) / 2;
          ctx.beginPath();
          ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (item.type === 'arrow') {
          ctx.beginPath();
          ctx.moveTo(item.x1, item.y1);
          ctx.lineTo(item.x2, item.y2);
          ctx.stroke();
          const angle = Math.atan2(item.y2 - item.y1, item.x2 - item.x1);
          const headLen = Math.max(14, item.size * 3.5 * scaleFactor);
          ctx.beginPath();
          ctx.moveTo(item.x2, item.y2);
          ctx.lineTo(
            item.x2 - headLen * Math.cos(angle - Math.PI / 6),
            item.y2 - headLen * Math.sin(angle - Math.PI / 6)
          );
          ctx.moveTo(item.x2, item.y2);
          ctx.lineTo(
            item.x2 - headLen * Math.cos(angle + Math.PI / 6),
            item.y2 - headLen * Math.sin(angle + Math.PI / 6)
          );
          ctx.stroke();
        } else if (item.type === 'text') {
          const fSize = Math.round(item.size * 5 * scaleFactor);
          ctx.font = `700 ${fSize}px "Plus Jakarta Sans", sans-serif`;
          ctx.textBaseline = 'middle';
          ctx.lineWidth = Math.max(2, fSize * 0.12);
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.strokeText(item.text, item.x, item.y);
          ctx.fillText(item.text, item.x, item.y);
        }
        ctx.restore();
      }
    },
    [draftOverlay, filters, image, overlays]
  );

  useEffect(() => {
    if (!image || !canvasRef.current) return;
    renderCanvas(canvasRef.current, true);
  }, [image, renderCanvas]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeTab !== 'annotate' || overlayTool === 'none') return;
    const pt = getCanvasPoint(e);

    if (overlayTool === 'text') {
      if (!textInput.trim()) return;
      const newText: TextOverlay = {
        type: 'text',
        color: drawColor,
        size: drawSize,
        x: pt.x,
        y: pt.y,
        text: textInput.trim(),
      };
      commitSnapshot(filters, [...overlays, newText]);
      return;
    }

    isDrawingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);

    if (overlayTool === 'brush') {
      setDraftOverlay({
        type: 'brush',
        color: drawColor,
        size: drawSize,
        points: [pt],
      });
    } else {
      setDraftOverlay({
        type: overlayTool,
        color: drawColor,
        size: drawSize,
        x1: pt.x,
        y1: pt.y,
        x2: pt.x,
        y2: pt.y,
      });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !draftOverlay) return;
    const pt = getCanvasPoint(e);
    if (draftOverlay.type === 'brush') {
      setDraftOverlay({
        ...draftOverlay,
        points: [...draftOverlay.points, pt],
      });
    } else if (draftOverlay.type !== 'text') {
      setDraftOverlay({
        ...draftOverlay,
        x2: pt.x,
        y2: pt.y,
      });
    }
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (draftOverlay) {
      commitSnapshot(filters, [...overlays, draftOverlay]);
      setDraftOverlay(null);
    }
  };

  const handleDownload = async () => {
    if (!image || !canvasRef.current) return;
    setIsExporting(true);
    try {
      renderCanvas(canvasRef.current, false);
      const blob = await canvasToBlob(canvasRef.current, outputMime, 0.94);
      setOutputBytes(blob.size);
      const ext = outputMime === 'image/jpeg' ? 'jpg' : 'png';
      triggerBlobDownload(blob, `${stripExtension(image.name)}_edited.${ext}`);
      setStatusNote(`Exported edited photo (${ext.toUpperCase()}).`);
    } finally {
      setIsExporting(false);
    }
  };

  if (!image) {
    return (
      <ImageUploadZone
        multiple={false}
        sampleVariant="landscape"
        sampleLabel="Load Sample Photo"
        onImagesLoaded={(loaded) => {
          setImage(loaded[0] || null);
          setFilters(DEFAULT_FILTERS);
          setOverlays([]);
          setUndoStack([]);
          setRedoStack([]);
          setOutputBytes(null);
        }}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Canvas Stage */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A]">Photo Editor Canvas</h2>
            <p className="text-xs text-slate-500">
              {activeTab === 'annotate'
                ? overlayTool === 'text'
                  ? 'Click anywhere on the image to stamp your text label'
                  : 'Click and drag directly on the canvas to draw'
                : 'Adjust lighting, apply filter presets, or switch to Draw & Shapes'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              aria-label="Undo"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              aria-label="Redo"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span>Redo</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={() => setImage(null)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-[#F8FAFC]"
            >
              New
            </button>
          </div>
        </div>

        <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 flex items-center justify-center min-h-[400px] overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className={`max-w-full max-h-[520px] rounded shadow-xs touch-none ${
              activeTab === 'annotate' ? 'cursor-crosshair' : 'cursor-default'
            }`}
          />
        </div>
      </div>

      {/* Right Control Panel */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
          {(
            [
              { id: 'adjust', label: 'Adjust' },
              { id: 'presets', label: 'Presets' },
              { id: 'annotate', label: 'Draw & Text' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`py-1.5 px-2 rounded-md text-xs font-semibold whitespace-nowrap ${
                activeTab === t.id
                  ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                  : 'text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === 'adjust' && (
          <div className="space-y-3.5">
            {(
              [
                { key: 'brightness', label: 'Brightness', min: 20, max: 200, unit: '%' },
                { key: 'contrast', label: 'Contrast', min: 20, max: 200, unit: '%' },
                { key: 'saturation', label: 'Saturation', min: 0, max: 200, unit: '%' },
                { key: 'exposure', label: 'Exposure', min: -50, max: 50, unit: '' },
                { key: 'blur', label: 'Blur', min: 0, max: 16, unit: 'px' },
                { key: 'grayscale', label: 'Grayscale', min: 0, max: 100, unit: '%' },
                { key: 'sepia', label: 'Sepia', min: 0, max: 100, unit: '%' },
              ] as const
            ).map((ctrl) => (
              <div key={ctrl.key}>
                <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1">
                  <span>{ctrl.label}</span>
                  <span className="font-mono text-[#2563EB] tabular-nums">
                    {filters[ctrl.key]}
                    {ctrl.unit}
                  </span>
                </div>
                <input
                  type="range"
                  min={ctrl.min}
                  max={ctrl.max}
                  value={filters[ctrl.key]}
                  onPointerDown={() => {
                    setUndoStack((prev) => [...prev.slice(-24), { filters, overlays }]);
                    setRedoStack([]);
                  }}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, [ctrl.key]: Number(e.target.value) }))
                  }
                  className="w-full accent-[#2563EB]"
                />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'presets' && (
          <div className="grid grid-cols-2 gap-2">
            {FILTER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => commitSnapshot(preset.values, overlays)}
                className="py-2.5 px-3 rounded-xl border border-slate-200 bg-[#F8FAFC] hover:border-[#2563EB] hover:bg-blue-50/40 text-xs font-semibold text-[#0F172A] text-left transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'annotate' && (
          <div className="space-y-4">
            <div className="grid grid-cols-5 gap-1.5">
              {(
                [
                  { id: 'brush', icon: <Paintbrush className="w-4 h-4" />, label: 'Brush' },
                  { id: 'rect', icon: <Square className="w-4 h-4" />, label: 'Box' },
                  { id: 'circle', icon: <Circle className="w-4 h-4" />, label: 'Circle' },
                  { id: 'arrow', icon: <ArrowUpRight className="w-4 h-4" />, label: 'Arrow' },
                  { id: 'text', icon: <Type className="w-4 h-4" />, label: 'Text' },
                ] as const
              ).map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setOverlayTool(tool.id)}
                  title={tool.label}
                  className={`flex flex-col items-center justify-center gap-1 py-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                    overlayTool === tool.id
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-[#F8FAFC] text-[#0F172A] border-slate-200 hover:border-[#2563EB]'
                  }`}
                >
                  {tool.icon}
                  <span>{tool.label}</span>
                </button>
              ))}
            </div>

            {overlayTool === 'text' && (
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Text Label (click canvas to place)
                </label>
                <input
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#0F172A]">Stroke / Fill Color</span>
              <div className="flex items-center gap-1.5">
                {['#2563EB', '#DC2626', '#16A34A', '#0F172A', '#FFFFFF'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Color ${c}`}
                    onClick={() => setDrawColor(c)}
                    className={`w-6 h-6 rounded-full border ${
                      drawColor === c ? 'ring-2 ring-[#2563EB] ring-offset-1 border-slate-400' : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <input
                  type="color"
                  value={drawColor}
                  onChange={(e) => setDrawColor(e.target.value)}
                  className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1">
                <span>Stroke / Text Weight</span>
                <span className="font-mono text-[#2563EB] tabular-nums">{drawSize}px</span>
              </div>
              <input
                type="range"
                min={2}
                max={24}
                value={drawSize}
                onChange={(e) => setDrawSize(Number(e.target.value))}
                className="w-full accent-[#2563EB]"
              />
            </div>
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
          outputWidth={image.width}
          outputHeight={image.height}
          outputBytes={outputBytes}
          itemCount={1}
          isProcessing={isExporting}
          downloadLabel="Export Edited Photo"
          onDownload={handleDownload}
          statusNote={statusNote}
        />
      </div>
    </div>
  );
};
