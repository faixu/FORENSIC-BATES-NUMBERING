/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import JSZip from 'jszip';

export interface LoadedImageFile {
  id: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
  width: number;
  height: number;
  dataUrl: string;
  imageElement: HTMLImageElement;
}

export interface ProcessedImageOutput {
  blob: Blob;
  fileName: string;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
}

export const SUPPORTED_IMAGE_ACCEPT =
  'image/jpeg,image/png,image/webp,image/gif,image/bmp,image/svg+xml,.jpg,.jpeg,.png,.webp,.gif,.bmp,.svg';

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function stripExtension(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '_') || 'image';
}

export function extensionForMime(mimeType: string): string {
  switch (mimeType.toLowerCase()) {
    case 'image/jpeg':
    case 'image/jpg':
      return 'jpg';
    case 'image/webp':
      return 'webp';
    case 'image/gif':
      return 'gif';
    case 'image/bmp':
      return 'bmp';
    case 'image/svg+xml':
      return 'svg';
    case 'application/pdf':
      return 'pdf';
    default:
      return 'png';
  }
}

export function normalizeOutputMime(inputMime: string): 'image/jpeg' | 'image/png' | 'image/webp' {
  const lower = (inputMime || '').toLowerCase();
  if (lower === 'image/jpeg' || lower === 'image/jpg') return 'image/jpeg';
  if (lower === 'image/webp') return 'image/webp';
  return 'image/png';
}

export function loadImageElementFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to decode image file in browser.'));
    img.src = url;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Unable to read "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

export async function loadImageFiles(fileList: FileList | File[]): Promise<LoadedImageFile[]> {
  const files = Array.from(fileList);
  const loaded: LoadedImageFile[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const isImage =
      file.type.startsWith('image/') ||
      /\.(jpe?g|png|webp|gif|bmp|svg)$/i.test(file.name);
    if (!isImage) continue;

    const dataUrl = await readFileAsDataUrl(file);
    const img = await loadImageElementFromUrl(dataUrl);
    const width = img.naturalWidth || img.width || 1200;
    const height = img.naturalHeight || img.height || 800;

    loaded.push({
      id: `img-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      sizeBytes: file.size,
      mimeType: file.type || (file.name.toLowerCase().endsWith('.svg') ? 'image/svg+xml' : 'image/png'),
      width,
      height,
      dataUrl,
      imageElement: img,
    });
  }

  return loaded;
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string = 'image/png',
  quality: number = 0.92
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Canvas failed to encode image output.'));
        }
      },
      mimeType,
      quality
    );
  });
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export async function downloadSingleOrZip(
  outputs: Array<{ blob: Blob; fileName: string }>,
  zipFileName: string = 'processed_images.zip'
): Promise<void> {
  if (outputs.length === 0) return;
  if (outputs.length === 1) {
    triggerBlobDownload(outputs[0].blob, outputs[0].fileName);
    return;
  }

  const zip = new JSZip();
  const usedNames = new Set<string>();
  for (const item of outputs) {
    let safeName = item.fileName;
    let counter = 2;
    while (usedNames.has(safeName)) {
      const dotIdx = item.fileName.lastIndexOf('.');
      safeName =
        dotIdx > 0
          ? `${item.fileName.slice(0, dotIdx)}_${counter}${item.fileName.slice(dotIdx)}`
          : `${item.fileName}_${counter}`;
      counter++;
    }
    usedNames.add(safeName);
    zip.file(safeName, item.blob);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(zipBlob, zipFileName);
}

/**
 * Unsharp mask convolution sharpening filter for client-side upscaling clarity.
 * amount in [0, 100] controls crispness without harsh halo artifacts.
 */
export function applyUnsharpMask(imageData: ImageData, amount: number): ImageData {
  if (amount <= 0) return imageData;
  const { width, height, data } = imageData;
  const src = new Uint8ClampedArray(data);
  const strength = (amount / 100) * 1.35;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      const top = ((y - 1) * width + x) * 4;
      const bottom = ((y + 1) * width + x) * 4;
      const left = (y * width + (x - 1)) * 4;
      const right = (y * width + (x + 1)) * 4;

      for (let c = 0; c < 3; c++) {
        const blur = (src[top + c] + src[bottom + c] + src[left + c] + src[right + c]) * 0.25;
        const sharpened = src[idx + c] + (src[idx + c] - blur) * strength;
        data[idx + c] = Math.max(0, Math.min(255, Math.round(sharpened)));
      }
    }
  }

  return imageData;
}

/**
 * Smart Color / Magic Wand background removal (contiguous flood fill or global color key)
 * with smooth alpha edge feathering.
 */
export function applySmartColorRemoval(
  imageData: ImageData,
  targetRgb: [number, number, number],
  tolerance: number,
  feather: number,
  contiguous: boolean,
  seedX: number = 0,
  seedY: number = 0
): ImageData {
  const { width, height, data } = imageData;
  const [tr, tg, tb] = targetRgb;
  const maxDist = Math.max(1, tolerance * 2.55);
  const featherSpan = Math.max(0, feather * 2.55);

  const colorDist = (idx: number): number => {
    const dr = data[idx] - tr;
    const dg = data[idx + 1] - tg;
    const db = data[idx + 2] - tb;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  if (!contiguous) {
    for (let i = 0; i < data.length; i += 4) {
      const dist = colorDist(i);
      if (dist <= maxDist) {
        data[i + 3] = 0;
      } else if (featherSpan > 0 && dist <= maxDist + featherSpan) {
        const ratio = (dist - maxDist) / featherSpan;
        data[i + 3] = Math.round(data[i + 3] * ratio);
      }
    }
    return imageData;
  }

  const visited = new Uint8Array(width * height);
  const sx = Math.max(0, Math.min(width - 1, Math.round(seedX)));
  const sy = Math.max(0, Math.min(height - 1, Math.round(seedY)));
  const stack: number[] = [sy * width + sx];
  visited[sy * width + sx] = 1;

  while (stack.length > 0) {
    const pos = stack.pop()!;
    const idx = pos * 4;
    const dist = colorDist(idx);

    if (dist <= maxDist) {
      data[idx + 3] = 0;
    } else if (featherSpan > 0 && dist <= maxDist + featherSpan) {
      const ratio = (dist - maxDist) / featherSpan;
      data[idx + 3] = Math.round(data[idx + 3] * ratio);
      continue;
    } else {
      continue;
    }

    const x = pos % width;
    const y = (pos - x) / width;

    if (x > 0 && !visited[pos - 1]) {
      visited[pos - 1] = 1;
      stack.push(pos - 1);
    }
    if (x < width - 1 && !visited[pos + 1]) {
      visited[pos + 1] = 1;
      stack.push(pos + 1);
    }
    if (y > 0 && !visited[pos - width]) {
      visited[pos - width] = 1;
      stack.push(pos - width);
    }
    if (y < height - 1 && !visited[pos + width]) {
      visited[pos + width] = 1;
      stack.push(pos + width);
    }
  }

  return imageData;
}

export type SampleImageVariant = 'landscape' | 'studio' | 'portrait' | 'meme';

/**
 * Generates crisp, high-resolution client-side sample test images so every tool works
 * immediately with one click — 100% offline with zero external URL dependencies.
 */
export async function createSampleTestImage(
  variant: SampleImageVariant = 'landscape'
): Promise<LoadedImageFile> {
  const canvas = document.createElement('canvas');
  const width = variant === 'studio' ? 1000 : 1200;
  const height = variant === 'studio' ? 800 : 800;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'studio') {
    // Clean solid light studio backdrop ideal for Remove Background Magic Wand
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(0, 0, width, height);

    // Crisp architectural desk lamp / product silhouette with rich contrast
    ctx.save();
    ctx.translate(width / 2, height / 2 + 40);

    // Pedestal base
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(0, 210, 170, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Brushed cobalt ceramic vase / object body
    const bodyGrad = ctx.createLinearGradient(-150, -180, 150, 180);
    bodyGrad.addColorStop(0, '#1D4ED8');
    bodyGrad.addColorStop(0.55, '#2563EB');
    bodyGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-75, -220);
    ctx.bezierCurveTo(-170, -80, -165, 110, -110, 195);
    ctx.lineTo(110, 195);
    ctx.bezierCurveTo(165, 110, 170, -80, 75, -220);
    ctx.closePath();
    ctx.fill();

    // Specular highlight & gold band
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-130, -25, 260, 26);

    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(-55, -75, 22, 95, -0.18, 0, Math.PI * 2);
    ctx.fill();

    // Studio label badge
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STUDIO SAMPLE', 0, 68);
    ctx.restore();
  } else if (variant === 'portrait') {
    // Clean street / ID exhibit scene with clear faces & license plate for Blur Face testing
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#E2E8F0');
    sky.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Subtle courthouse columns background
    ctx.fillStyle = '#F8FAFC';
    for (let x = 60; x < width; x += 180) {
      ctx.fillRect(x, 60, 52, 520);
    }
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(0, 560, width, 240);

    // Subject silhouette + clear portrait face
    const drawPerson = (cx: number, cy: number, scale: number, shirt: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      // Shoulders
      ctx.fillStyle = shirt;
      ctx.beginPath();
      ctx.ellipse(0, 190, 115, 120, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-115, 190, 230, 120);
      // Neck
      ctx.fillStyle = '#E5B293';
      ctx.fillRect(-26, 70, 52, 55);
      // Head
      ctx.fillStyle = '#F2C6A6';
      ctx.beginPath();
      ctx.ellipse(0, 0, 68, 84, 0, 0, Math.PI * 2);
      ctx.fill();
      // Hair
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.ellipse(0, -32, 70, 54, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      // Eyes & Smile
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(-22, -8, 6, 0, Math.PI * 2);
      ctx.arc(22, -8, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7C2D12';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 22, 18, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.restore();
    };

    drawPerson(390, 315, 1.0, '#1D4ED8');
    drawPerson(760, 340, 0.88, '#334155');

    // Sensitive License Plate / ID badge element to practice blurring
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 6;
    ctx.fillRect(435, 625, 330, 105);
    ctx.strokeRect(435, 625, 330, 105);
    ctx.fillStyle = '#2563EB';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CALIFORNIA • EXHIBIT PLATE', 600, 658);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 46px monospace';
    ctx.fillText('7XYZ-842', 600, 708);
  } else {
    // Rich Nordic coastal architecture landscape (sharp lines & gradients for compress/upscale/crop/rotate/editor/meme)
    const sky = ctx.createLinearGradient(0, 0, 0, 480);
    sky.addColorStop(0, '#0F172A');
    sky.addColorStop(0.45, '#1D4ED8');
    sky.addColorStop(1, '#BAE6FD');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Sun glow
    const sun = ctx.createRadialGradient(920, 190, 12, 920, 190, 160);
    sun.addColorStop(0, '#FEF9C3');
    sun.addColorStop(0.4, 'rgba(254, 240, 138, 0.45)');
    sun.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(720, 20, 400, 360);

    // Mountain silhouettes
    ctx.fillStyle = '#1E3A8A';
    ctx.beginPath();
    ctx.moveTo(0, 500);
    ctx.lineTo(220, 270);
    ctx.lineTo(460, 440);
    ctx.lineTo(740, 230);
    ctx.lineTo(1040, 430);
    ctx.lineTo(1200, 310);
    ctx.lineTo(1200, 560);
    ctx.lineTo(0, 560);
    ctx.closePath();
    ctx.fill();

    // Mid-ground architectural glass pavilion
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(140, 430, 420, 190);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(120, 412, 460, 22);
    ctx.fillStyle = '#38BDF8';
    for (let wx = 165; wx <= 485; wx += 80) {
      ctx.fillRect(wx, 462, 58, 125);
    }

    // Water reflection band
    const water = ctx.createLinearGradient(0, 560, 0, height);
    water.addColorStop(0, '#0EA5E9');
    water.addColorStop(1, '#0F172A');
    ctx.fillStyle = water;
    ctx.fillRect(0, 560, width, height - 560);

    // Crisp horizontal reflection lines
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let ry = 590; ry < height - 20; ry += 26) {
      ctx.fillRect(160 + (ry % 40), ry, 360 - (ry % 70), 4);
      ctx.fillRect(760 - (ry % 50), ry + 8, 280, 3);
    }

    if (variant !== 'meme') {
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '600 18px sans-serif';
      ctx.fillText('NORDIC PAVILION — 1200 × 800 SAMPLE PHOTO', 42, height - 30);
    }
  }

  const mimeType = variant === 'studio' ? 'image/png' : 'image/jpeg';
  const blob = await canvasToBlob(canvas, mimeType, 0.94);
  const dataUrl = canvas.toDataURL(mimeType, 0.94);
  const img = await loadImageElementFromUrl(dataUrl);
  const ext = mimeType === 'image/png' ? 'png' : 'jpg';

  return {
    id: `sample-${variant}-${Date.now()}`,
    name: `sample_${variant}_photo.${ext}`,
    sizeBytes: blob.size,
    mimeType,
    width,
    height,
    dataUrl,
    imageElement: img,
  };
}
