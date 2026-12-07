/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileArchive,
  Image as ImageIcon,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  IMAGE_TOOLS_DEFINITIONS,
  type ImageToolDefinition,
  type ImageToolRoute,
} from '../../data/imageToolsRegistry';
import { ToolBreadcrumbs } from '../InternalLinkingSection';
import {
  createSampleTestImage,
  formatFileSize,
  loadImageFiles,
  SUPPORTED_IMAGE_ACCEPT,
  type LoadedImageFile,
  type SampleImageVariant,
} from './imageProcessingUtils';

interface ImageToolShellProps {
  tool: ImageToolDefinition;
  onNavigateToRoute: (route: string) => void;
  children: React.ReactNode;
}

export const ImageToolShell: React.FC<ImageToolShellProps> = ({
  tool,
  onNavigateToRoute,
  children,
}) => {
  const relatedTools = IMAGE_TOOLS_DEFINITIONS.filter((t) => t.route !== tool.route).slice(0, 6);

  return (
    <div className="space-y-8">
      <ToolBreadcrumbs route={tool.route} onNavigate={onNavigateToRoute} />

      {/* Clean Minimalist Nordic Editorial Header */}
      <section className="max-w-4xl mx-auto text-center space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
          <span className="font-semibold text-[#2563EB]">{tool.category}</span>
          <span aria-hidden="true">·</span>
          <span>Image Tools</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-bold text-[#0F172A] tracking-tight text-balance">
          {tool.h1}
        </h1>
        <p className="text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
          {tool.subtitle}
        </p>

        {/* Required Subtle Local-Processing Privacy Badge */}
        <div className="pt-1 flex justify-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs font-medium text-slate-700">
            <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0" />
            <span>100% Local Processing — Your images never leave your device.</span>
          </div>
        </div>
      </section>

      {/* Main Tool Workspace */}
      <section aria-label={`${tool.navLabel} Workspace`}>{children}</section>

      {/* Clean Sibling Image Tools Quick Switcher */}
      <section
        aria-label="More Browser Image Tools"
        className="pt-8 border-t border-slate-200"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-bold text-[#0F172A]">Explore More Client-Side Image Tools</h2>
          <span className="text-xs text-slate-500">13 zero-upload browser utilities</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {relatedTools.map((item) => (
            <a
              key={item.route}
              href={item.route}
              onClick={(e) => {
                e.preventDefault();
                onNavigateToRoute(item.route as ImageToolRoute);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="group flex flex-col justify-between p-4 bg-white rounded-xl border border-slate-200 hover:border-[#2563EB] hover:bg-[#F8FAFC] transition-colors"
            >
              <div>
                <span className="text-[11px] font-semibold tracking-wide text-slate-400">
                  {item.category}
                </span>
                <div className="text-sm font-semibold text-[#0F172A] group-hover:text-[#2563EB] mt-0.5">
                  {item.navLabel}
                </div>
                <p className="text-xs text-slate-600 mt-1">{item.shortDesc}</p>
              </div>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
};

interface ImageUploadZoneProps {
  multiple?: boolean;
  accept?: string;
  sampleVariant?: SampleImageVariant;
  sampleLabel?: string;
  onImagesLoaded: (images: LoadedImageFile[]) => void;
  compact?: boolean;
  extraAction?: React.ReactNode;
}

export const ImageUploadZone: React.FC<ImageUploadZoneProps> = ({
  multiple = true,
  accept = SUPPORTED_IMAGE_ACCEPT,
  sampleVariant = 'landscape',
  sampleLabel = 'Load Sample Image',
  onImagesLoaded,
  compact = false,
  extraAction,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsLoading(true);
    setError(null);
    try {
      const loaded = await loadImageFiles(files);
      if (loaded.length === 0) {
        setError('Please select a valid image file (JPG, PNG, WEBP, GIF, BMP, or SVG).');
      } else {
        onImagesLoaded(multiple ? loaded : [loaded[0]]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load image file.');
    } finally {
      setIsLoading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleLoadSample = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const sample = await createSampleTestImage(sampleVariant);
      onImagesLoaded([sample]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create sample test image.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => handleFiles(e.target.files)}
        className="sr-only"
        aria-label="Upload image files"
      />
      <div
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center text-center bg-white border-2 border-dashed rounded-2xl transition-colors ${
          compact ? 'px-5 py-6' : 'px-8 py-14'
        } ${isDragging ? 'border-[#2563EB] bg-blue-50/40' : 'border-slate-300 hover:border-[#2563EB]'}`}
      >
        <div className="w-11 h-11 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-center text-[#2563EB] mb-3">
          <Upload className="w-5 h-5" />
        </div>
        <p className={`${compact ? 'text-sm' : 'text-lg'} font-semibold text-[#0F172A]`}>
          {isLoading
            ? 'Decoding image locally...'
            : multiple
            ? 'Drag & drop one or more images here'
            : 'Drag & drop an image here'}
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Supports JPG, PNG, WEBP, GIF, BMP, SVG · Processed locally in browser
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{multiple ? 'Select Images' : 'Select Image'}</span>
          </button>

          <button
            type="button"
            onClick={handleLoadSample}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-[#0F172A] border border-slate-300 text-xs font-semibold hover:bg-[#F8FAFC] transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{sampleLabel}</span>
          </button>

          {extraAction}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}
    </div>
  );
};

interface BatchImageStripProps {
  images: LoadedImageFile[];
  activeIndex: number;
  onSelect: (index: number) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
  onAddMore?: (images: LoadedImageFile[]) => void;
}

export const BatchImageStrip: React.FC<BatchImageStripProps> = ({
  images,
  activeIndex,
  onSelect,
  onRemove,
  onClearAll,
  onAddMore,
}) => {
  const addRef = useRef<HTMLInputElement | null>(null);

  const handleAdd = async (files: FileList | null) => {
    if (!files || !onAddMore) return;
    const loaded = await loadImageFiles(files);
    if (loaded.length > 0) onAddMore(loaded);
    if (addRef.current) addRef.current.value = '';
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold text-[#0F172A] tabular-nums">
          Loaded Queue ({images.length} {images.length === 1 ? 'image' : 'images'})
        </div>
        <div className="flex items-center gap-2">
          {onAddMore && (
            <>
              <input
                ref={addRef}
                type="file"
                accept={SUPPORTED_IMAGE_ACCEPT}
                multiple
                onChange={(e) => handleAdd(e.target.files)}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => addRef.current?.click()}
                className="px-2.5 py-1 rounded-md text-xs font-semibold text-[#2563EB] bg-blue-50 hover:bg-blue-100 transition-colors whitespace-nowrap"
              >
                + Add Images
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {images.map((img, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={img.id}
              onClick={() => onSelect(idx)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(idx);
                }
              }}
              className={`group flex items-center gap-2.5 pl-1.5 pr-2 py-1.5 rounded-lg border cursor-pointer shrink-0 transition-colors ${
                isActive
                  ? 'border-[#2563EB] bg-blue-50/50'
                  : 'border-slate-200 bg-[#F8FAFC] hover:border-slate-300'
              }`}
            >
              <img
                src={img.dataUrl}
                alt={img.name}
                className="w-9 h-9 rounded object-cover border border-slate-200 bg-white shrink-0"
              />
              <div className="min-w-0 max-w-[140px]">
                <div className="text-xs font-semibold text-[#0F172A] truncate">{img.name}</div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  {img.width}×{img.height} · {formatFileSize(img.sizeBytes)}
                </div>
              </div>
              <button
                type="button"
                aria-label={`Remove ${img.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(img.id);
                }}
                className="p-1 text-slate-400 hover:text-red-600 rounded"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface OutputDownloadCardProps {
  originalWidth: number;
  originalHeight: number;
  originalBytes: number;
  outputWidth?: number;
  outputHeight?: number;
  outputBytes?: number | null;
  itemCount: number;
  isProcessing?: boolean;
  downloadLabel?: string;
  onDownload: () => void;
  statusNote?: string | null;
}

export const OutputDownloadCard: React.FC<OutputDownloadCardProps> = ({
  originalWidth,
  originalHeight,
  originalBytes,
  outputWidth,
  outputHeight,
  outputBytes,
  itemCount,
  isProcessing = false,
  downloadLabel,
  onDownload,
  statusNote,
}) => {
  const hasSavings =
    typeof outputBytes === 'number' && originalBytes > 0 && outputBytes < originalBytes;
  const pctDiff =
    typeof outputBytes === 'number' && originalBytes > 0
      ? Math.round(((originalBytes - outputBytes) / originalBytes) * 100)
      : null;

  const buttonText =
    downloadLabel ||
    (itemCount > 1 ? `Download All (${itemCount} files as .ZIP)` : 'Download Processed Image');

  return (
    <div className="pt-4 border-t border-slate-200 space-y-3">
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200">
          <div className="text-[11px] font-medium text-slate-500">Original</div>
          <div className="font-semibold text-[#0F172A] mt-0.5 tabular-nums">
            {originalWidth} × {originalHeight} px
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
            {formatFileSize(originalBytes)}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-medium text-slate-500">Output</span>
            {pctDiff !== null && (
              <span
                className={`text-[11px] font-semibold tabular-nums ${
                  hasSavings ? 'text-emerald-700' : 'text-slate-600'
                }`}
              >
                {hasSavings ? `-${pctDiff}%` : `+${Math.abs(pctDiff)}%`}
              </span>
            )}
          </div>
          <div className="font-semibold text-[#0F172A] mt-0.5 tabular-nums">
            {outputWidth ?? originalWidth} × {outputHeight ?? originalHeight} px
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
            {typeof outputBytes === 'number' ? formatFileSize(outputBytes) : 'Calculated on export'}
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={isProcessing}
        onClick={onDownload}
        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
      >
        {itemCount > 1 ? <FileArchive className="w-4 h-4" /> : <Download className="w-4 h-4" />}
        <span>{isProcessing ? 'Processing Locally...' : buttonText}</span>
      </button>

      {statusNote && (
        <div className="flex items-center gap-2 text-xs text-slate-700 bg-[#F8FAFC] border border-slate-200 rounded-lg px-3 py-2">
          <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0" />
          <span>{statusNote}</span>
        </div>
      )}
    </div>
  );
};
