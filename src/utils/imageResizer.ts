/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { buildStoreZipArchive } from './evidencePhotoPrep';

export type ImageResizerMode = 'dimensions' | 'percentage' | 'preset';

export type ImageResizerPresetId =
  | 'court_evidence_1600'
  | 'web_hd_1920x1080'
  | 'id_doc_scan_1200'
  | 'square_600x600';

export type ImageResizerOutputFormat = 'keep_original' | 'jpg' | 'png' | 'webp';

export interface ImageResizerOptions {
  mode: ImageResizerMode;
  targetWidthPx: number;
  targetHeightPx: number;
  lockAspectRatio: boolean;
  percentage: number; // 10 .. 200
  presetId: ImageResizerPresetId;
  outputFormat: ImageResizerOutputFormat;
  qualityPercent: number; // 10 .. 100
  targetMaxSizeKb: number | null; // Optional target max KB for binary-search quality
  backgroundFillHex: string; // Default #FFFFFF
  stripExifAndGps: boolean;
}

export const DEFAULT_IMAGE_RESIZER_OPTIONS: ImageResizerOptions = {
  mode: 'dimensions',
  targetWidthPx: 1600,
  targetHeightPx: 1200,
  lockAspectRatio: true,
  percentage: 75,
  presetId: 'court_evidence_1600',
  outputFormat: 'keep_original',
  qualityPercent: 85,
  targetMaxSizeKb: null,
  backgroundFillHex: '#FFFFFF',
  stripExifAndGps: true,
};

export interface ImageResizerQuickPreset {
  id: ImageResizerPresetId;
  label: string;
  description: string;
  maxWidth: number;
  maxHeight: number;
  exactSquare: boolean;
}

export const IMAGE_RESIZER_PRESETS: ImageResizerQuickPreset[] = [
  {
    id: 'court_evidence_1600',
    label: 'Court / Evidence 1600px',
    description: '1600px max width — crisp exhibit photos for court e-filing portals',
    maxWidth: 1600,
    maxHeight: 1600,
    exactSquare: false,
  },
  {
    id: 'web_hd_1920x1080',
    label: 'Web HD 1920×1080',
    description: 'Fits inside 1920×1080 Full HD bounding box proportionally',
    maxWidth: 1920,
    maxHeight: 1080,
    exactSquare: false,
  },
  {
    id: 'id_doc_scan_1200',
    label: 'ID / Document Scan 1200px',
    description: '1200px max width — compact file size for scanned receipts & IDs',
    maxWidth: 1200,
    maxHeight: 1200,
    exactSquare: false,
  },
  {
    id: 'square_600x600',
    label: 'Square 600×600',
    description: 'Exact 600×600 px square crop/fit for passport, badge & profile photos',
    maxWidth: 600,
    maxHeight: 600,
    exactSquare: true,
  },
];

/**
 * Pure dimension resolver for `By Dimensions (px)`, `By Percentage (%)`, and `Quick Presets`.
 */
export function resolveResizedDimensions(
  originalWidth: number,
  originalHeight: number,
  options: Pick<
    ImageResizerOptions,
    'mode' | 'targetWidthPx' | 'targetHeightPx' | 'lockAspectRatio' | 'percentage' | 'presetId'
  >
): { width: number; height: number } {
  const origW = Math.max(1, Math.round(originalWidth));
  const origH = Math.max(1, Math.round(originalHeight));
  const aspect = origW / origH;

  if (options.mode === 'percentage') {
    const safePct = Math.max(10, Math.min(200, Number(options.percentage) || 100));
    const scale = safePct / 100;
    return {
      width: Math.max(1, Math.round(origW * scale)),
      height: Math.max(1, Math.round(origH * scale)),
    };
  }

  if (options.mode === 'preset') {
    const preset =
      IMAGE_RESIZER_PRESETS.find((p) => p.id === options.presetId) || IMAGE_RESIZER_PRESETS[0];
    if (preset.exactSquare) {
      return { width: preset.maxWidth, height: preset.maxHeight };
    }
    const scaleW = origW > preset.maxWidth ? preset.maxWidth / origW : 1;
    const scaleH = origH > preset.maxHeight ? preset.maxHeight / origH : 1;
    const scale = Math.min(scaleW, scaleH);
    return {
      width: Math.max(1, Math.round(origW * scale)),
      height: Math.max(1, Math.round(origH * scale)),
    };
  }

  // By Dimensions (px)
  const reqW = Math.max(16, Math.min(8000, Math.round(Number(options.targetWidthPx) || origW)));
  if (options.lockAspectRatio) {
    return {
      width: reqW,
      height: Math.max(1, Math.round(reqW / aspect)),
    };
  }
  const reqH = Math.max(16, Math.min(8000, Math.round(Number(options.targetHeightPx) || origH)));
  return {
    width: reqW,
    height: reqH,
  };
}

/**
 * Resolves the target MIME type and file extension given original MIME and outputFormat choice.
 */
export function resolveOutputMimeAndExtension(
  originalMimeType: string,
  outputFormat: ImageResizerOutputFormat
): { mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; ext: 'jpg' | 'png' | 'webp' } {
  if (outputFormat === 'jpg') {
    return { mimeType: 'image/jpeg', ext: 'jpg' };
  }
  if (outputFormat === 'png') {
    return { mimeType: 'image/png', ext: 'png' };
  }
  if (outputFormat === 'webp') {
    return { mimeType: 'image/webp', ext: 'webp' };
  }

  const lower = (originalMimeType || '').toLowerCase();
  if (lower.includes('png')) {
    return { mimeType: 'image/png', ext: 'png' };
  }
  if (lower.includes('webp')) {
    return { mimeType: 'image/webp', ext: 'webp' };
  }
  return { mimeType: 'image/jpeg', ext: 'jpg' };
}

/**
 * Pure binary-search quality solver: finds the highest encoding quality in [0.10 .. maxQuality]
 * whose encoded byte length is <= targetMaxBytes.
 * Accepts an injectable `encodeAtQuality` callback so it is 100% unit-testable in Node.
 */
export async function findQualityForTargetMaxBytes<T extends { byteLength: number }>(
  targetMaxBytes: number,
  maxQualityZeroToOne: number,
  encodeAtQuality: (qualityZeroToOne: number) => Promise<T> | T,
  maxIterations = 6
): Promise<{ result: T; chosenQuality: number }> {
  const clampedMaxQ = Math.max(0.1, Math.min(1.0, maxQualityZeroToOne));
  const initial = await encodeAtQuality(clampedMaxQ);
  if (initial.byteLength <= targetMaxBytes || targetMaxBytes <= 0) {
    return { result: initial, chosenQuality: clampedMaxQ };
  }

  let low = 0.1;
  let high = clampedMaxQ;
  let bestResult: T = initial;
  let bestQuality = low;

  // Test minimum quality first
  const minAttempt = await encodeAtQuality(low);
  bestResult = minAttempt;
  bestQuality = low;
  if (minAttempt.byteLength > targetMaxBytes) {
    return { result: minAttempt, chosenQuality: low };
  }

  for (let iter = 0; iter < maxIterations; iter++) {
    const mid = Math.round(((low + high) / 2) * 100) / 100;
    const candidate = await encodeAtQuality(mid);
    if (candidate.byteLength <= targetMaxBytes) {
      bestResult = candidate;
      bestQuality = mid;
      low = mid;
    } else {
      high = mid;
    }
  }

  return { result: bestResult, chosenQuality: bestQuality };
}

export function buildResizedOutputFileName(
  originalFileName: string,
  width: number,
  height: number,
  ext: 'jpg' | 'png' | 'webp'
): string {
  const base = originalFileName
    .replace(/\.(jpe?g|png|webp)$/i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `${base || 'image'}_${width}x${height}.${ext}`;
}

export function bundleResizedImagesZip(
  items: Array<{ fileName: string; data: Uint8Array }>
): Uint8Array {
  return buildStoreZipArchive(items);
}
