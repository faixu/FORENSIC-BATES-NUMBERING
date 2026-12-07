/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ImageUploadZone, OutputDownloadCard } from './ImageToolShell';
import {
  canvasToBlob,
  extensionForMime,
  normalizeOutputMime,
  stripExtension,
  triggerBlobDownload,
  type LoadedImageFile,
} from './imageProcessingUtils';

interface CropBox {
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  w: number; // 0..1 normalized
  h: number; // 0..1 normalized
}

interface AspectPreset {
  id: string;
  label: string;
  ratio: number | null; // width / height
}

const ASPECT_PRESETS: AspectPreset[] = [
  { id: 'free', label: 'Free', ratio: null },
  { id: '1:1', label: '1:1 Square', ratio: 1 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '3:2', label: '3:2', ratio: 3 / 2 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
];

type DragHandle = 'move' | 'nw' | 'ne' | 'sw' | 'se' | null;

export const CropImageTool: React.FC = () => {
  const [image, setImage] = useState<LoadedImageFile | null>(null);
  const [crop, setCrop] = useState<CropBox>({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });
  const [aspectId, setAspectId] = useState<string>('free');
  const [outputMime, setOutputMime] = useState<'original' | 'image/png' | 'image/jpeg' | 'image/webp'>('original');
  const [isExporting, setIsExporting] = useState(false);
  const [outputBytes, setOutputBytes] = useState<number | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    handle: DragHandle;
    startX: number;
    startY: number;
    startCrop: CropBox;
  } | null>(null);

  const activePreset = ASPECT_PRESETS.find((p) => p.id === aspectId) || ASPECT_PRESETS[0];

  const applyAspectRatio = (preset: AspectPreset, img: LoadedImageFile) => {
    setAspectId(preset.id);
    if (!preset.ratio) return;
    const imgRatio = img.width / img.height;
    // Normalized w/h ratio = targetRatio / imgRatio
    const normRatio = preset.ratio / imgRatio;
    let w = 0.8;
    let h = w / normRatio;
    if (h > 0.85) {
      h = 0.85;
      w = h * normRatio;
    }
    if (w > 0.9) {
      w = 0.9;
      h = w / normRatio;
    }
    setCrop({
      x: (1 - w) / 2,
      y: (1 - h) / 2,
      w,
      h,
    });
  };

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragStateRef.current;
      const stage = stageRef.current;
      if (!drag || !stage || !image) return;

      const rect = stage.getBoundingClientRect();
      const dx = (e.clientX - drag.startX) / rect.width;
      const dy = (e.clientY - drag.startY) / rect.height;
      const s = drag.startCrop;
      const minSize = 0.08;
      const normRatio = activePreset.ratio ? activePreset.ratio / (image.width / image.height) : null;

      if (drag.handle === 'move') {
        const nx = Math.max(0, Math.min(1 - s.w, s.x + dx));
        const ny = Math.max(0, Math.min(1 - s.h, s.y + dy));
        setCrop({ ...s, x: nx, y: ny });
        return;
      }

      let x = s.x;
      let y = s.y;
      let w = s.w;
      let h = s.h;

      if (drag.handle === 'se') {
        w = Math.max(minSize, Math.min(1 - s.x, s.w + dx));
        h = normRatio ? w / normRatio : Math.max(minSize, Math.min(1 - s.y, s.h + dy));
        if (s.y + h > 1) {
          h = 1 - s.y;
          if (normRatio) w = h * normRatio;
        }
      } else if (drag.handle === 'sw') {
        const right = s.x + s.w;
        w = Math.max(minSize, Math.min(right, s.w - dx));
        h = normRatio ? w / normRatio : Math.max(minSize, Math.min(1 - s.y, s.h + dy));
        if (s.y + h > 1) {
          h = 1 - s.y;
          if (normRatio) w = h * normRatio;
        }
        x = right - w;
      } else if (drag.handle === 'ne') {
        const bottom = s.y + s.h;
        w = Math.max(minSize, Math.min(1 - s.x, s.w + dx));
        h = normRatio ? w / normRatio : Math.max(minSize, Math.min(bottom, s.h - dy));
        if (bottom - h < 0) {
          h = bottom;
          if (normRatio) w = h * normRatio;
        }
        y = bottom - h;
      } else if (drag.handle === 'nw') {
        const right = s.x + s.w;
        const bottom = s.y + s.h;
        w = Math.max(minSize, Math.min(right, s.w - dx));
        h = normRatio ? w / normRatio : Math.max(minSize, Math.min(bottom, s.h - dy));
        if (bottom - h < 0) {
          h = bottom;
          if (normRatio) w = h * normRatio;
        }
        x = right - w;
        y = bottom - h;
      }

      setCrop({
        x: Math.max(0, x),
        y: Math.max(0, y),
        w: Math.max(minSize, Math.min(1 - x, w)),
        h: Math.max(minSize, Math.min(1 - y, h)),
      });
    };

    const handlePointerUp = () => {
      dragStateRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [activePreset.ratio, image]);

  const startDrag = (handle: DragHandle, e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragStateRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: crop,
    };
  };

  const cropPixelX = image ? Math.round(crop.x * image.width) : 0;
  const cropPixelY = image ? Math.round(crop.y * image.height) : 0;
  const cropPixelW = image ? Math.max(1, Math.round(crop.w * image.width)) : 0;
  const cropPixelH = image ? Math.max(1, Math.round(crop.h * image.height)) : 0;

  const handleDownload = async () => {
    if (!image) return;
    setIsExporting(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = cropPixelW;
      canvas.height = cropPixelH;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const mime = outputMime === 'original' ? normalizeOutputMime(image.mimeType) : outputMime;
      if (mime === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, cropPixelW, cropPixelH);
      }
      ctx.drawImage(
        image.imageElement,
        cropPixelX,
        cropPixelY,
        cropPixelW,
        cropPixelH,
        0,
        0,
        cropPixelW,
        cropPixelH
      );

      const blob = await canvasToBlob(canvas, mime, 0.94);
      setOutputBytes(blob.size);
      const ext = extensionForMime(mime);
      triggerBlobDownload(blob, `${stripExtension(image.name)}_cropped_${cropPixelW}x${cropPixelH}.${ext}`);
      setStatusNote(`Cropped and downloaded ${cropPixelW} × ${cropPixelH} px ${ext.toUpperCase()}.`);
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
          setCrop({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });
          setAspectId('free');
          setOutputBytes(null);
          setStatusNote(null);
        }}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Interactive Crop Stage */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A]">Interactive Crop Frame</h2>
            <p className="text-xs text-slate-500">
              Drag inside the box to reposition, or drag any corner handle to resize
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAspectId('free');
                setCrop({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Box</span>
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

        <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 flex items-center justify-center min-h-[380px] select-none overflow-hidden">
          <div ref={stageRef} className="relative inline-block max-w-full">
            <img
              src={image.dataUrl}
              alt={image.name}
              draggable={false}
              className="block max-w-full max-h-[500px] w-auto h-auto pointer-events-none"
            />

            {/* Dimmed outside overlays */}
            <div
              className="absolute inset-x-0 top-0 bg-slate-950/50 pointer-events-none"
              style={{ height: `${crop.y * 100}%` }}
            />
            <div
              className="absolute inset-x-0 bottom-0 bg-slate-950/50 pointer-events-none"
              style={{ height: `${Math.max(0, (1 - crop.y - crop.h) * 100)}%` }}
            />
            <div
              className="absolute left-0 bg-slate-950/50 pointer-events-none"
              style={{
                top: `${crop.y * 100}%`,
                height: `${crop.h * 100}%`,
                width: `${crop.x * 100}%`,
              }}
            />
            <div
              className="absolute right-0 bg-slate-950/50 pointer-events-none"
              style={{
                top: `${crop.y * 100}%`,
                height: `${crop.h * 100}%`,
                width: `${Math.max(0, (1 - crop.x - crop.w) * 100)}%`,
              }}
            />

            {/* Draggable Crop Box with Rule-of-Thirds Grid & Corner Handles */}
            <div
              onPointerDown={(e) => startDrag('move', e)}
              className="absolute border-2 border-white shadow-[0_0_0_1px_#2563EB] cursor-move touch-none"
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.w * 100}%`,
                height: `${crop.h * 100}%`,
              }}
            >
              {/* Rule of Thirds Grid Lines */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-1/3 inset-x-0 h-px bg-white/55" />
                <div className="absolute top-2/3 inset-x-0 h-px bg-white/55" />
                <div className="absolute left-1/3 inset-y-0 w-px bg-white/55" />
                <div className="absolute left-2/3 inset-y-0 w-px bg-white/55" />
              </div>

              {/* 4 Interactive Corner Handles */}
              {(
                [
                  { id: 'nw', pos: '-top-2 -left-2 cursor-nwse-resize' },
                  { id: 'ne', pos: '-top-2 -right-2 cursor-nesw-resize' },
                  { id: 'sw', pos: '-bottom-2 -left-2 cursor-nesw-resize' },
                  { id: 'se', pos: '-bottom-2 -right-2 cursor-nwse-resize' },
                ] as const
              ).map((corner) => (
                <div
                  key={corner.id}
                  onPointerDown={(e) => startDrag(corner.id, e)}
                  className={`absolute w-4 h-4 rounded-sm bg-white border-2 border-[#2563EB] shadow ${corner.pos}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#0F172A]">Aspect Ratio Presets</label>
          <div className="grid grid-cols-2 gap-2">
            {ASPECT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyAspectRatio(preset, image)}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                  aspectId === preset.id
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-[#F8FAFC] text-[#0F172A] border-slate-200 hover:border-[#2563EB]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs bg-[#F8FAFC] border border-slate-200 rounded-xl p-3">
          <div>
            <span className="text-[11px] text-slate-500 block">Offset X / Y</span>
            <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
              {cropPixelX}px, {cropPixelY}px
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 block">Crop Area</span>
            <span className="font-mono font-semibold text-[#2563EB] tabular-nums">
              {cropPixelW} × {cropPixelH} px
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#0F172A]">Output Format</label>
          <div className="grid grid-cols-4 gap-1 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
            {(
              [
                { value: 'original', label: 'Original' },
                { value: 'image/png', label: 'PNG' },
                { value: 'image/jpeg', label: 'JPG' },
                { value: 'image/webp', label: 'WEBP' },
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
        </div>

        <OutputDownloadCard
          originalWidth={image.width}
          originalHeight={image.height}
          originalBytes={image.sizeBytes}
          outputWidth={cropPixelW}
          outputHeight={cropPixelH}
          outputBytes={outputBytes}
          itemCount={1}
          isProcessing={isExporting}
          downloadLabel="Crop & Download Image"
          onDownload={handleDownload}
          statusNote={statusNote}
        />
      </div>
    </div>
  );
};
