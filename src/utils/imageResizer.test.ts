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

test('seoRoutesRegistry satisfies all SEO audit findings: unique titles, descriptions, H1s, standalone guide routes, Proof & Trust blocks, and robots.txt single sitemap', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    ALL_PUBLISHED_SITEMAP_ROUTES,
    GUIDE_ARTICLE_ROUTES,
    GUIDE_HUB_ARTICLES,
    buildRouteJsonLdGraph,
    getGuideArticleByRoute,
    getProofAndTrustForRoute,
    getRouteSeoPageDefinition,
    renderStaticRouteHtml,
  } = await import('../data/seoRoutesRegistry');

  // Fix 3: robots.txt declares ONLY the www sitemap host once
  const robotsContent = fs.readFileSync(path.resolve(process.cwd(), 'public/robots.txt'), 'utf-8');
  const sitemapLines = robotsContent
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => /^sitemap:/i.test(l));
  assert.deepEqual(sitemapLines, ['Sitemap: https://www.legalbates.com/sitemap.xml']);

  // Fix 2: Curated sitemap.xml includes standalone guide URLs and high-value priority pages
  const sitemapContent = fs.readFileSync(path.resolve(process.cwd(), 'public/sitemap.xml'), 'utf-8');
  for (const guideRoute of GUIDE_ARTICLE_ROUTES) {
    assert.ok(
      sitemapContent.includes(`<loc>https://www.legalbates.com${guideRoute}</loc>`),
      `Expected ${guideRoute} in sitemap.xml`
    );
  }

  // Homepage SEO title & description (targeting bates number & bate stamp)
  const homeDef = getRouteSeoPageDefinition('/');
  assert.equal(homeDef.title, 'Bates Number & Bate Stamp PDFs Online Free — Zero-Upload Tool | LegalBates');
  assert.equal(
    homeDef.description,
    'Add sequential Bates numbers and bate stamps to PDFs directly in your browser. Custom prefixes, zero-padding, permanent redaction, and zero server uploads.'
  );

  // Exact titles for key service pages
  assert.equal(
    getRouteSeoPageDefinition('/bates-stamp-pdf').title,
    'Free Bates Stamp PDF Online | Zero-Upload Bates Numbering'
  );
  assert.equal(
    getRouteSeoPageDefinition('/redact-pdf').title,
    'Permanent PDF Redaction Online | Remove Hidden Text'
  );
  assert.equal(
    getRouteSeoPageDefinition('/court-exhibits').title,
    'Court Exhibit PDF Preparation | Bates Stamps and Slip Sheets'
  );
  assert.equal(
    getRouteSeoPageDefinition('/discovery-productions').title,
    'Discovery Production Bates Numbering | PDF Batch Workflow'
  );

  // Guides Hub + 5 standalone guide article routes (including the 2 new US keyword guides)
  assert.equal(GUIDE_HUB_ARTICLES.length, 5);
  assert.equal(GUIDE_ARTICLE_ROUTES.length, 5);
  assert.equal(
    getRouteSeoPageDefinition('/guides/how-to-add-bates-numbers-to-pdf').title,
    'How to Add Bates Numbers to a PDF (Step-by-Step Guide & Rules) | LegalBates'
  );
  assert.equal(
    getRouteSeoPageDefinition('/guides/bates-numbering-without-adobe-acrobat').title,
    'Adobe Bates Numbering Alternative: Free Browser PDF Bates Stamper | LegalBates'
  );
  for (const guideRoute of GUIDE_ARTICLE_ROUTES) {
    const matched = getGuideArticleByRoute(guideRoute);
    assert.ok(matched, `Expected standalone guide article for ${guideRoute}`);
    const graph = buildRouteJsonLdGraph(guideRoute)['@graph'] as Array<Record<string, unknown>>;
    assert.ok(
      graph.some((node) => node['@type'] === 'Article'),
      `Expected Article JSON-LD on ${guideRoute}`
    );
    assert.ok(
      graph.some((node) => node['@type'] === 'FAQPage'),
      `Expected FAQPage JSON-LD on ${guideRoute}`
    );
  }

  // /redact-pdf contextual internal links point to standalone guide URL
  const redactLinks = getRouteSeoPageDefinition('/redact-pdf').contextualLinks;
  assert.ok(redactLinks.some((l) => l.route === '/redact-ssn-pii' && l.anchorText === 'Redact SSN and PII'));
  assert.ok(
    redactLinks.some((l) => l.route === '/hipaa-medical-records' && l.anchorText === 'HIPAA Medical Records')
  );
  assert.ok(
    redactLinks.some(
      (l) => l.route === '/guides/how-to-permanently-redact-ssns-and-phi-in-a-pdf'
    )
  );

  // Fix 5: Proof & Trust profile + descriptive comparison image alt text
  const redactProof = getProofAndTrustForRoute('/redact-pdf');
  assert.equal(redactProof.comparisonImage.src, '/assets/seo/redaction-before-after.svg');
  assert.ok(redactProof.comparisonImage.alt.length > 40);
  assert.equal(redactProof.redactionVerificationSteps.length, 3);

  // All prerendered routes have unique titles, descriptions, H1s, and Proof & Trust markup
  const seenTitles = new Set<string>();
  const seenDescriptions = new Set<string>();
  const seenH1s = new Set<string>();

  const mockTemplate = `<!doctype html><html><head><title>Default</title><meta name="description" content="Default" /><link rel="canonical" id="canonical-url-link" href="https://www.legalbates.com/" /><meta property="og:title" content="Default" /><meta property="og:description" content="Default" /><meta property="og:url" id="og-url-meta" content="https://www.legalbates.com/" /><meta name="twitter:title" content="Default" /><meta name="twitter:description" content="Default" /><script type="application/ld+json">{}</script></head><body><div id="root"><header></header><main></main><footer></footer></div></body></html>`;

  for (const route of ALL_PUBLISHED_SITEMAP_ROUTES) {
    const def = getRouteSeoPageDefinition(route);
    assert.ok(!seenTitles.has(def.title), `Duplicate title on route ${route}: ${def.title}`);
    assert.ok(!seenDescriptions.has(def.description), `Duplicate description on route ${route}`);
    assert.ok(!seenH1s.has(def.h1), `Duplicate H1 on route ${route}: ${def.h1}`);
    seenTitles.add(def.title);
    seenDescriptions.add(def.description);
    seenH1s.add(def.h1);

    const rendered = renderStaticRouteHtml(route, mockTemplate);
    assert.ok(rendered.includes(`<title>${def.title.replace(/&/g, '&amp;')}</title>`));
    assert.ok(rendered.includes(`<h1 class="text-3xl sm:text-4xl lg:text-[42px] font-bold text-slate-900 tracking-tight">${def.h1.replace(/&/g, '&amp;')}</h1>`));
    assert.ok(rendered.includes('/assets/seo/'), `Expected before-and-after comparison diagram on ${route}`);

    const jsonLd = buildRouteJsonLdGraph(route);
    assert.ok(Array.isArray(jsonLd['@graph']));
  }
});


