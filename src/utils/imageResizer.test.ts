/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildResizedOutputFileName,
  findQualityForTargetMaxBytes,
  IMAGE_RESIZER_PRESETS,
  resolveOutputMimeAndExtension,
  resolveResizedDimensions,
} from './imageResizer';
import {
  IMAGE_RESIZER_RELATED_TOOLS,
  PDF_IMAGE_TOOLS_SEO_REGISTRY,
} from '../data/toolsRegistry';

test('resolveResizedDimensions handles By Dimensions (with aspect lock), By Percentage, and Quick Presets', () => {
  // 1. By Dimensions with Lock Aspect Ratio = true
  const locked = resolveResizedDimensions(2000, 1500, {
    mode: 'dimensions',
    targetWidthPx: 1000,
    targetHeightPx: 999,
    lockAspectRatio: true,
    percentage: 100,
    presetId: 'court_evidence_1600',
  });
  assert.equal(locked.width, 1000);
  assert.equal(locked.height, 750);

  // 2. By Dimensions with Lock Aspect Ratio = false
  const unlocked = resolveResizedDimensions(2000, 1500, {
    mode: 'dimensions',
    targetWidthPx: 800,
    targetHeightPx: 400,
    lockAspectRatio: false,
    percentage: 100,
    presetId: 'court_evidence_1600',
  });
  assert.equal(unlocked.width, 800);
  assert.equal(unlocked.height, 400);

  // 3. By Percentage (%)
  const pct = resolveResizedDimensions(1600, 1200, {
    mode: 'percentage',
    targetWidthPx: 1600,
    targetHeightPx: 1200,
    lockAspectRatio: true,
    percentage: 50,
    presetId: 'court_evidence_1600',
  });
  assert.equal(pct.width, 800);
  assert.equal(pct.height, 600);

  // 4. Quick Presets: Court / Evidence 1600px, Web HD 1920x1080, ID / Document Scan 1200px, Square 600x600
  assert.equal(IMAGE_RESIZER_PRESETS.length, 4);
  const square = resolveResizedDimensions(1600, 1200, {
    mode: 'preset',
    targetWidthPx: 1600,
    targetHeightPx: 1200,
    lockAspectRatio: true,
    percentage: 100,
    presetId: 'square_600x600',
  });
  assert.equal(square.width, 600);
  assert.equal(square.height, 600);

  const webHd = resolveResizedDimensions(3840, 2160, {
    mode: 'preset',
    targetWidthPx: 1920,
    targetHeightPx: 1080,
    lockAspectRatio: true,
    percentage: 100,
    presetId: 'web_hd_1920x1080',
  });
  assert.equal(webHd.width, 1920);
  assert.equal(webHd.height, 1080);
});

test('resolveOutputMimeAndExtension and buildResizedOutputFileName resolve Keep Original, JPG, PNG, and WebP', () => {
  assert.deepEqual(resolveOutputMimeAndExtension('image/png', 'keep_original'), {
    mimeType: 'image/png',
    ext: 'png',
  });
  assert.deepEqual(resolveOutputMimeAndExtension('image/png', 'jpg'), {
    mimeType: 'image/jpeg',
    ext: 'jpg',
  });
  assert.deepEqual(resolveOutputMimeAndExtension('image/jpeg', 'webp'), {
    mimeType: 'image/webp',
    ext: 'webp',
  });
  assert.equal(
    buildResizedOutputFileName('Exhibit Photo 01.png', 1600, 1200, 'jpg'),
    'Exhibit_Photo_01_1600x1200.jpg'
  );
});

test('findQualityForTargetMaxBytes binary-searches quality to fit under targetMaxBytes', async () => {
  // Simulated encoder where byte size scales linearly with quality: q * 200_000 bytes
  const mockEncoder = (q: number) => ({
    byteLength: Math.round(q * 200_000),
    quality: q,
  });

  // Target 100 KB (102,400 bytes) starting from max quality 0.90 (180,000 bytes)
  const solved = await findQualityForTargetMaxBytes(100 * 1024, 0.9, mockEncoder);
  assert.ok(solved.result.byteLength <= 100 * 1024);
  assert.ok(solved.chosenQuality >= 0.45 && solved.chosenQuality <= 0.52);
});

test('toolsRegistry registers /image-resizer SEO metadata and Related Tools links', () => {
  const seo = PDF_IMAGE_TOOLS_SEO_REGISTRY['/image-resizer'];
  assert.ok(seo);
  assert.equal(seo.route, '/image-resizer');
  assert.ok(IMAGE_RESIZER_RELATED_TOOLS.some((t) => t.route === '/jpg-to-pdf'));
});
