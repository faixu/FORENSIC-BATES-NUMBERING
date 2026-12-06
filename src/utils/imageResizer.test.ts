/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildResizedOutputFileName,
  DEFAULT_IMAGE_RESIZER_OPTIONS,
  findQualityForTargetMaxBytes,
  IMAGE_RESIZER_PRESETS,
  resolveOutputMimeAndExtension,
  resolveResizedDimensions,
} from './imageResizer';
import {
  buildBreadcrumbJsonLdForRoute,
  CORE_LEGAL_TOOL_LINKS,
  FULL_INTERNAL_LINK_DIRECTORY,
  getBreadcrumbsForRoute,
  getContextualRelatedToolsForRoute,
  getWorkflowHandoffForRoute,
  IMAGE_RESIZER_RELATED_TOOLS,
  PDF_IMAGE_TOOL_ROUTES,
  PDF_IMAGE_TOOLS_SEO_REGISTRY,
} from '../data/toolsRegistry';

test('resolveResizedDimensions handles By Dimensions (with aspect lock), By Percentage, and Quick Presets', () => {
  const locked = resolveResizedDimensions(1600, 1200, {
    ...DEFAULT_IMAGE_RESIZER_OPTIONS,
    mode: 'dimensions',
    targetWidthPx: 1200,
    targetHeightPx: 500,
    lockAspectRatio: true,
  });
  assert.equal(locked.width, 1200);
  assert.equal(locked.height, 900);

  const unlocked = resolveResizedDimensions(1600, 1200, {
    ...DEFAULT_IMAGE_RESIZER_OPTIONS,
    mode: 'dimensions',
    targetWidthPx: 1200,
    targetHeightPx: 500,
    lockAspectRatio: false,
  });
  assert.equal(unlocked.width, 1200);
  assert.equal(unlocked.height, 500);

  const pct = resolveResizedDimensions(1600, 1200, {
    ...DEFAULT_IMAGE_RESIZER_OPTIONS,
    mode: 'percentage',
    percentage: 50,
  });
  assert.equal(pct.width, 800);
  assert.equal(pct.height, 600);

  for (const preset of IMAGE_RESIZER_PRESETS) {
    const res = resolveResizedDimensions(2400, 1800, {
      ...DEFAULT_IMAGE_RESIZER_OPTIONS,
      mode: 'preset',
      presetId: preset.id,
    });
    assert.ok(res.width <= preset.maxWidth);
    assert.ok(res.height <= preset.maxHeight);
  }
});

test('resolveOutputMimeAndExtension and buildResizedOutputFileName resolve Keep Original, JPG, PNG, and WebP', () => {
  const keepPng = resolveOutputMimeAndExtension('image/png', 'keep_original');
  assert.equal(keepPng.mimeType, 'image/png');
  assert.equal(keepPng.ext, 'png');

  const toJpg = resolveOutputMimeAndExtension('image/png', 'jpg');
  assert.equal(toJpg.mimeType, 'image/jpeg');
  assert.equal(toJpg.ext, 'jpg');

  const toWebp = resolveOutputMimeAndExtension('image/jpeg', 'webp');
  assert.equal(toWebp.mimeType, 'image/webp');
  assert.equal(toWebp.ext, 'webp');

  const fileName = buildResizedOutputFileName('Exhibit Photo 01.png', 1600, 1200, 'jpg');
  assert.equal(fileName, 'Exhibit_Photo_01_1600x1200.jpg');
});

test('findQualityForTargetMaxBytes binary-searches quality to fit under targetMaxBytes', async () => {
  const mockEncode = (q: number) => {
    const size = Math.round(q * 200_000);
    return new Uint8Array(size);
  };

  const targetBytes = 90_000;
  const { result, chosenQuality } = await findQualityForTargetMaxBytes(
    targetBytes,
    0.9,
    mockEncode
  );
  assert.ok(result.byteLength <= targetBytes);
  assert.ok(chosenQuality >= 0.4 && chosenQuality <= 0.46);
});

test('toolsRegistry provides comprehensive internal linking, breadcrumbs, and workflow handoffs across all routes', () => {
  const seo = PDF_IMAGE_TOOLS_SEO_REGISTRY['/image-resizer'];
  assert.ok(seo, 'Expected /image-resizer in SEO registry');
  assert.equal(seo.route, '/image-resizer');
  assert.equal(IMAGE_RESIZER_RELATED_TOOLS.length, 4);

  const allRoutesToVerify = [
    '/',
    ...CORE_LEGAL_TOOL_LINKS.map((t) => t.route),
    ...PDF_IMAGE_TOOL_ROUTES,
  ];

  for (const route of allRoutesToVerify) {
    const related = getContextualRelatedToolsForRoute(route);
    assert.equal(related.length, 4, `Expected 4 contextual internal links for ${route}`);
    for (const link of related) {
      assert.notEqual(link.route, route, `Route ${route} should never self-link in related tools`);
      assert.ok(link.route.startsWith('/'), `Internal link ${link.route} must start with /`);
      assert.ok(link.label.length > 2);
      assert.ok(link.subtext.length > 5);
    }

    const handoff = getWorkflowHandoffForRoute(route);
    assert.ok(handoff.route.startsWith('/'));
    assert.notEqual(handoff.route, route);

    const crumbs = getBreadcrumbsForRoute(route);
    assert.ok(crumbs.length >= 1);
    assert.equal(crumbs[0].route, '/');

    const jsonLd = buildBreadcrumbJsonLdForRoute(route);
    assert.equal(jsonLd['@type'], 'BreadcrumbList');
  }

  assert.ok(FULL_INTERNAL_LINK_DIRECTORY.length >= 8);
});
