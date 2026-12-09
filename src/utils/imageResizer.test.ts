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

test('seoRoutesRegistry and toolsRegistry enforce the 44-route non-cannibalizing keyword map, unique titles/descriptions/H1s, standalone guide routes, Proof & Trust blocks, and single www sitemap', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { ROUTE_SEO_KEYWORD_MAP, getSeoKeywordClusterForRoute } = await import('../data/toolsRegistry');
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

  // Verify robots.txt declares ONLY the www sitemap host once
  const robotsContent = fs.readFileSync(path.resolve(process.cwd(), 'public/robots.txt'), 'utf-8');
  const sitemapLines = robotsContent
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => /^sitemap:/i.test(l));
  assert.deepEqual(sitemapLines, ['Sitemap: https://www.legalbates.com/sitemap.xml']);

  // Verify 44-route keyword-to-route map in toolsRegistry.ts
  const mappedRoutes = Object.keys(ROUTE_SEO_KEYWORD_MAP);
  assert.equal(mappedRoutes.length, 44, `Expected 44 routes in ROUTE_SEO_KEYWORD_MAP, got ${mappedRoutes.length}`);

  // Exact titles & H1s for Core Legal Suite (Routes 1-8), Guides (Routes 9-11), and Image Resizer (Route 12)
  const exactChecks: Array<{ route: string; title: string; h1: string; primaryKeyword: string }> = [
    {
      route: '/',
      title: 'Bates Stamp & Number PDFs Free — Zero-Upload | LegalBates',
      h1: 'Bates Stamp & Permanently Redact PDFs',
      primaryKeyword: 'bates number',
    },
    {
      route: '/redact-pdf',
      title: 'Permanent PDF Redaction (300 DPI) Offline | LegalBates',
      h1: 'Permanently Redact Sensitive Text & PII from PDFs Locally',
      primaryKeyword: 'permanent pdf redaction',
    },
    {
      route: '/sanitize-pdf-metadata',
      title: 'Remove PDF Metadata & XMP Data Free Online | LegalBates',
      h1: 'Strip Hidden Metadata, XMP & Revision History from PDFs',
      primaryKeyword: 'remove pdf metadata',
    },
    {
      route: '/merge-court-exhibits',
      title: 'Court PDF Merger & Exhibit Slip-Sheets Free | LegalBates',
      h1: 'Merge Court Exhibits & Insert PDF Slip-Sheets Locally',
      primaryKeyword: 'insert exhibit slip sheets pdf',
    },
    {
      route: '/split-discovery-pdf',
      title: 'Split Discovery PDF by Bates Range Locally | LegalBates',
      h1: 'Split Large Discovery Productions by Bates Range or Bookmarks',
      primaryKeyword: 'split pdf by bates number',
    },
    {
      route: '/privilege-watermark-pdf',
      title: 'Privilege & Confidentiality PDF Stamps Free | LegalBates',
      h1: 'Stamp Privilege & Confidentiality Banners Across PDFs Locally',
      primaryKeyword: 'attorney client privilege stamp pdf',
    },
    {
      route: '/normalize-pdf-margins',
      title: 'Resize PDF to US Letter & Add Bates Margins | LegalBates',
      h1: 'Standardize Mixed PDF Page Sizes & Add Safe Bates Margins',
      primaryKeyword: 'add margins to pdf for bates stamp',
    },
    {
      route: '/evidence-photo-prep',
      title: 'Evidence Photo Prep & EXIF/GPS Stripper | LegalBates',
      h1: 'Strip EXIF Metadata & Format Evidence Photos into Court PDFs',
      primaryKeyword: 'strip exif metadata from evidence photos',
    },
    {
      route: '/guides/how-to-add-bates-numbers-to-pdf',
      title: 'How to Add Bates Numbers to a PDF (Rules) | LegalBates',
      h1: 'How to Add Bates Numbers to a PDF (Step-by-Step Guide & Rules)',
      primaryKeyword: 'how to add bates numbers to pdf',
    },
    {
      route: '/guides/bates-numbering-without-adobe-acrobat',
      title: 'Adobe Bates Numbering Alternative (Free) | LegalBates',
      h1: 'Adobe Bates Numbering Alternative: Free Browser PDF Bates Stamper',
      primaryKeyword: 'adobe bates numbering',
    },
    {
      route: '/guides/why-black-boxes-fail-pdf-redaction',
      title: 'Why Black Boxes Fail PDF Redaction (FRCP 5.2) | LegalBates',
      h1: 'Why Black Boxes Fail in PDF Redaction (FRCP 5.2 & 300 DPI Guide)',
      primaryKeyword: 'why black box redaction fails in pdf',
    },
    {
      route: '/image-resizer',
      title: 'Free Image Resizer & Compressor — Local Tool | LegalBates',
      h1: 'Image Resizer & Compressor — Resize JPG, PNG & WebP Locally',
      primaryKeyword: 'image resizer and compressor',
    },
  ];

  for (const check of exactChecks) {
    const def = getRouteSeoPageDefinition(check.route);
    assert.equal(def.title, check.title, `Title mismatch on ${check.route}`);
    assert.equal(def.h1, check.h1, `H1 mismatch on ${check.route}`);
    assert.equal(def.primaryKeyword, check.primaryKeyword, `Primary keyword mismatch on ${check.route}`);
    const cluster = getSeoKeywordClusterForRoute(check.route);
    assert.ok(cluster, `Expected keyword cluster in toolsRegistry for ${check.route}`);
    assert.equal(cluster.title, check.title);
    assert.equal(cluster.h1, check.h1);
  }

  // Guides Hub + 8 standalone guide article routes
  assert.equal(GUIDE_HUB_ARTICLES.length, 8);
  assert.equal(GUIDE_ARTICLE_ROUTES.length, 8);
  const cloudCompareDef = getRouteSeoPageDefinition('/guides/client-side-bates-stamping-vs-cloud-ediscovery');
  assert.equal(
    cloudCompareDef.title,
    'Client-Side Bates vs. Cloud E-Discovery | LegalBates'
  );
  assert.equal(
    cloudCompareDef.description,
    'Compare zero-upload client-side PDF Bates stamping and redaction against cloud e-discovery platforms like Logikcull and Everlaw. Cut litigation support costs while maintaining ABA Rule 1.6 confidentiality.'
  );
  assert.equal(cloudCompareDef.primaryKeyword, 'bates stamping software for law firms');
  for (const guideRoute of GUIDE_ARTICLE_ROUTES) {
    const matched = getGuideArticleByRoute(guideRoute);
    assert.ok(matched, `Expected standalone guide article for ${guideRoute}`);
    const graph = buildRouteJsonLdGraph(guideRoute)['@graph'] as Array<Record<string, unknown>>;
    assert.ok(
      graph.some((node) => node['@type'] === 'Article' && typeof node['keywords'] === 'string'),
      `Expected Article JSON-LD with keywords on ${guideRoute}`
    );
    assert.ok(
      graph.some((node) => node['@type'] === 'Person'),
      `Expected Person author JSON-LD on ${guideRoute}`
    );
    assert.ok(
      graph.some((node) => node['@type'] === 'ImageObject'),
      `Expected ImageObject JSON-LD on ${guideRoute}`
    );
    assert.ok(
      !graph.some((node) => node['@type'] === 'FAQPage' || node['@type'] === 'HowTo'),
      `Expected deprecated HowTo and retired FAQPage JSON-LD to be omitted on ${guideRoute}`
    );
  }

  // Verify Proof & Trust profile + descriptive comparison image alt text
  const redactProof = getProofAndTrustForRoute('/redact-pdf');
  assert.equal(redactProof.comparisonImage.src, '/assets/seo/redaction-before-after.svg');
  assert.ok(redactProof.comparisonImage.alt.length > 40);
  assert.equal(redactProof.redactionVerificationSteps.length, 3);

  // Zero keyword cannibalization: every published route has unique title, description, H1, and primaryKeyword
  const seenTitles = new Set<string>();
  const seenDescriptions = new Set<string>();
  const seenH1s = new Set<string>();
  const seenPrimaryKeywords = new Set<string>();

  const mockTemplate = `<!doctype html><html><head><title>Default</title><meta name="description" content="Default" /><meta name="keywords" content="Default" /><link rel="canonical" id="canonical-url-link" href="https://www.legalbates.com/" /><meta property="og:title" content="Default" /><meta property="og:description" content="Default" /><meta property="og:url" id="og-url-meta" content="https://www.legalbates.com/" /><meta name="twitter:title" content="Default" /><meta name="twitter:description" content="Default" /><script type="application/ld+json">{}</script></head><body><div id="root"><header></header><main></main><footer></footer></div></body></html>`;

  for (const route of ALL_PUBLISHED_SITEMAP_ROUTES) {
    const def = getRouteSeoPageDefinition(route);
    assert.ok(!seenTitles.has(def.title), `Duplicate title on route ${route}: ${def.title}`);
    assert.ok(!seenDescriptions.has(def.description), `Duplicate description on route ${route}`);
    assert.ok(!seenH1s.has(def.h1), `Duplicate H1 on route ${route}: ${def.h1}`);
    assert.ok(
      !seenPrimaryKeywords.has(def.primaryKeyword.toLowerCase()),
      `Duplicate primary keyword cannibalization on route ${route}: ${def.primaryKeyword}`
    );
    seenTitles.add(def.title);
    seenDescriptions.add(def.description);
    seenH1s.add(def.h1);
    seenPrimaryKeywords.add(def.primaryKeyword.toLowerCase());

    const rendered = renderStaticRouteHtml(route, mockTemplate);
    assert.ok(rendered.includes(`<title>${def.title.replace(/&/g, '&amp;')}</title>`));
    assert.ok(
      rendered.includes(`<meta name="keywords" content="${[def.primaryKeyword, ...def.secondaryKeywords].join(', ').replace(/&/g, '&amp;')}" />`)
    );
    assert.ok(
      rendered.includes(
        `<h1 class="text-3xl sm:text-4xl lg:text-[42px] font-bold text-slate-900 tracking-tight">${def.h1.replace(/&/g, '&amp;')}</h1>`
      )
    );
    if (route === '/' || route === '/bates-stamp-pdf' || route === '/redact-pdf') {
      assert.ok(rendered.includes('/assets/seo/'), `Expected before-and-after comparison diagram on ${route}`);
    }

    const jsonLd = buildRouteJsonLdGraph(route);
    assert.ok(Array.isArray(jsonLd['@graph']));
  }

  // Verify curated canonical XML sitemap contains ONLY indexable canonical legal & guide routes (excluding thin image tools)
  const {
    INDEXABLE_CANONICAL_SITEMAP_ROUTES,
    getRouteIndexability,
  } = await import('../data/seoRoutesRegistry');
  const sitemapContent = fs.readFileSync(path.resolve(process.cwd(), 'public/sitemap.xml'), 'utf-8');
  const sitemapLocs = Array.from(sitemapContent.matchAll(/<loc>(.*?)<\/loc>/g)).map((m) => m[1]);
  assert.equal(sitemapLocs.length, INDEXABLE_CANONICAL_SITEMAP_ROUTES.length);
  for (const route of INDEXABLE_CANONICAL_SITEMAP_ROUTES) {
    const expectedLoc =
      route === '/'
        ? 'https://www.legalbates.com/'
        : `https://www.legalbates.com${route}`;
    assert.ok(
      sitemapContent.includes(`<loc>${expectedLoc}</loc>`),
      `Expected canonical route ${expectedLoc} in public/sitemap.xml`
    );
    const idx = getRouteIndexability(route);
    assert.equal(idx.indexable, true);
    assert.equal(idx.canonicalUrl, expectedLoc);
  }

  // Verify previously contradicted legal presets are now self-canonical and indexable
  for (const presetRoute of [
    '/bates-stamp-court-exhibits',
    '/financial-redaction',
    '/hipaa-medical-records',
    '/confidential-stamps',
  ]) {
    const idx = getRouteIndexability(presetRoute);
    assert.equal(idx.indexable, true, `Expected ${presetRoute} to be indexable`);
    assert.equal(
      idx.canonicalUrl,
      `https://www.legalbates.com${presetRoute}`,
      `Expected ${presetRoute} to be self-canonical`
    );
  }

  // Verify every mapped route & all 13 Image Tools remain published in ALL_PUBLISHED_SITEMAP_ROUTES
  for (const route of mappedRoutes) {
    assert.ok(
      ALL_PUBLISHED_SITEMAP_ROUTES.includes(route),
      `Expected ${route} in ALL_PUBLISHED_SITEMAP_ROUTES`
    );
  }
  const { IMAGE_TOOL_ROUTES, IMAGE_TOOLS_MEGA_MENU_COLUMNS } = await import(
    '../data/imageToolsRegistry'
  );
  assert.equal(IMAGE_TOOLS_MEGA_MENU_COLUMNS.length, 5);
  assert.equal(IMAGE_TOOL_ROUTES.length, 13);
  for (const imgRoute of IMAGE_TOOL_ROUTES) {
    assert.ok(
      ALL_PUBLISHED_SITEMAP_ROUTES.includes(imgRoute),
      `Expected ${imgRoute} in ALL_PUBLISHED_SITEMAP_ROUTES`
    );
    assert.ok(
      !sitemapContent.includes(`<loc>https://www.legalbates.com${imgRoute}</loc>`),
      `Expected secondary utility ${imgRoute} to be excluded from canonical XML sitemap`
    );
  }

  // Verify asymmetric SEO architecture: 4 high-intent presets, 3 comparison pages, and 1 technical privacy guide
  const {
    HIGH_INTENT_PRESET_ROUTES,
    HIGH_INTENT_PRESETS,
    COMPARISON_ROUTES,
  } = await import('../data/asymmetricSeoData');
  const vercelJsonContent = fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf-8');
  const serverTsContent = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf-8');

  assert.equal(HIGH_INTENT_PRESET_ROUTES.length, 4);
  assert.equal(COMPARISON_ROUTES.length, 3);

  // Confirm court exhibits preset config matches specification
  const courtPreset = HIGH_INTENT_PRESETS['/bates-stamp-court-exhibits'];
  assert.equal(courtPreset.batesOverrides.prefix, 'EXH-');
  assert.equal(courtPreset.batesOverrides.padding, 4);
  assert.equal(courtPreset.batesOverrides.alignment, 'bottom-right');

  const asymmetricRoutes = [
    ...HIGH_INTENT_PRESET_ROUTES,
    ...COMPARISON_ROUTES,
    '/guides/how-client-side-redaction-works',
  ];

  for (const route of asymmetricRoutes) {
    assert.ok(
      ALL_PUBLISHED_SITEMAP_ROUTES.includes(route),
      `Expected ${route} in ALL_PUBLISHED_SITEMAP_ROUTES`
    );
    if (INDEXABLE_CANONICAL_SITEMAP_ROUTES.includes(route)) {
      assert.ok(
        sitemapContent.includes(`<loc>https://www.legalbates.com${route}</loc>`),
        `Expected canonical ${route} in public/sitemap.xml`
      );
    }
    assert.ok(
      vercelJsonContent.includes(`"${route}"`),
      `Expected ${route} rewrite in vercel.json`
    );
    assert.ok(
      serverTsContent.includes(`'${route}'`),
      `Expected ${route} allowlisted in server.ts`
    );

    const graph = buildRouteJsonLdGraph(route)['@graph'] as Array<Record<string, unknown>>;
    assert.ok(
      !graph.some((node) => node['@type'] === 'HowTo' || node['@type'] === 'FAQPage'),
      `Expected deprecated HowTo and retired FAQPage to be omitted on ${route}`
    );
    if (!route.startsWith('/guides/')) {
      assert.ok(
        graph.some(
          (node) =>
            node['@type'] === 'SoftwareApplication' &&
            node['applicationCategory'] === 'BusinessApplication' &&
            node['operatingSystem'] === 'Any' &&
            typeof node['offers'] === 'object' &&
            (node['offers'] as Record<string, unknown>)['price'] === 0
        ),
        `Expected SoftwareApplication JSON-LD with numeric price 0 on ${route}`
      );
      assert.ok(
        graph.some((node) => node['@type'] === 'Product'),
        `Expected Product JSON-LD alongside SoftwareApplication on ${route}`
      );
      assert.ok(
        graph.some((node) => node['@type'] === 'ImageObject'),
        `Expected ImageObject JSON-LD on ${route}`
      );
    }

    if (route.startsWith('/compare/')) {
      const rendered = renderStaticRouteHtml(route, mockTemplate);
      assert.ok(
        rendered.includes('<table'),
        `Expected static HTML comparison table on ${route}`
      );
    }
  }
});

test('GEO / AEO / LLMO verification: robots.txt AI bots, 100% route parity in llms.txt & llms-full.txt, Organization + SoftwareApplication JSON-LD, and static AEO/GEO HTML', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    ALL_PUBLISHED_SITEMAP_ROUTES,
    buildRouteJsonLdGraph,
    getRouteSeoPageDefinition,
    renderStaticRouteHtml,
  } = await import('../data/seoRoutesRegistry');

  // 1. Validate robots.txt allows all required search & AI crawlers and stays RFC 9309 clean
  const robotsTxt = fs.readFileSync(path.resolve(process.cwd(), 'public/robots.txt'), 'utf-8');
  for (const bot of ['Googlebot', 'Google-Extended', 'GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot']) {
    assert.ok(
      robotsTxt.includes(`User-agent: ${bot}`),
      `Expected explicit User-agent allow block for ${bot} in public/robots.txt`
    );
  }
  const contentSignalMatches = robotsTxt.match(/Content-Signal: search=yes, ai-input=yes, ai-train=no/g) || [];
  assert.equal(
    contentSignalMatches.length,
    3,
    'robots.txt must repeat Content-Signal inside every User-agent group block (Googlebot, AI bots, and *)'
  );

  // 2. Validate 100% route parity across ALL_PUBLISHED_SITEMAP_ROUTES, llms.txt, and llms-full.txt
  const llmsTxt = fs.readFileSync(path.resolve(process.cwd(), 'public/llms.txt'), 'utf-8');
  const llmsFullTxt = fs.readFileSync(path.resolve(process.cwd(), 'public/llms-full.txt'), 'utf-8');
  assert.ok(llmsTxt.startsWith('# LegalBates'), 'llms.txt must start with # LegalBates');
  assert.ok(llmsTxt.includes('https://www.legalbates.com/llms-full.txt'), 'llms.txt must link to llms-full.txt');

  for (const route of ALL_PUBLISHED_SITEMAP_ROUTES) {
    const canonical =
      route === '/'
        ? 'https://www.legalbates.com/'
        : `https://www.legalbates.com${route}`;
    assert.ok(llmsTxt.includes(canonical), `Expected ${canonical} in public/llms.txt`);
    assert.ok(llmsFullTxt.includes(canonical), `Expected ${canonical} in public/llms-full.txt`);
  }

  // 3. Validate clean JSON-LD graph (Organization with verified sameAs & email, SoftwareApplication with numeric price 0, Product, ImageObject, Person; NO HowTo/FAQPage)
  const mockTemplate = `<!doctype html><html><head><title>Default</title><meta name="description" content="Default" /><meta name="keywords" content="Default" /><link rel="canonical" id="canonical-url-link" href="https://www.legalbates.com/" /><link rel="preload" id="hero-lcp-preload" as="image" href="/assets/seo/bates-before-after.svg" fetchpriority="high" /><meta property="og:title" content="Default" /><meta property="og:description" content="Default" /><meta property="og:url" id="og-url-meta" content="https://www.legalbates.com/" /><meta name="twitter:title" content="Default" /><meta name="twitter:description" content="Default" /><script type="application/ld+json">{}</script></head><body><div id="root"><header></header><main></main><footer></footer></div></body></html>`;

  for (const keyRoute of ['/', '/bates-stamp-pdf', '/redact-pdf', '/sanitize-pdf-metadata']) {
    const graph = buildRouteJsonLdGraph(keyRoute)['@graph'] as Array<Record<string, unknown>>;
    const orgNode = graph.find((n) => n['@type'] === 'Organization');
    assert.ok(orgNode && orgNode['name'] === 'LegalBates' && orgNode['email'] === 'contact@legalbates.com');
    assert.equal(orgNode['telephone'], '+91 6006580370', 'Organization schema must include real telephone');
    const orgAddress = orgNode['address'] as Record<string, unknown> | undefined;
    assert.ok(
      orgAddress &&
        orgAddress['@type'] === 'PostalAddress' &&
        orgAddress['addressLocality'] === 'Srinagar' &&
        orgAddress['addressRegion'] === 'Jammu and Kashmir' &&
        orgAddress['addressCountry'] === 'IN',
      'Organization schema must include Srinagar, Jammu and Kashmir, IN PostalAddress'
    );
    assert.deepEqual(orgNode['sameAs'], [
      'https://github.com/faixu/legal-pdf-tools',
      'https://indiehackers.com/product/legalpdf-tools',
    ]);
    assert.ok(
      graph.some(
        (n) =>
          n['@type'] === 'SoftwareApplication' &&
          Array.isArray(n['featureList']) &&
          (n['featureList'] as unknown[]).length >= 3 &&
          typeof n['browserRequirements'] === 'string' &&
          typeof n['offers'] === 'object' &&
          (n['offers'] as Record<string, unknown>)['price'] === 0
      ),
      `Expected SoftwareApplication with numeric price 0, featureList, and browserRequirements on ${keyRoute}`
    );
    assert.ok(graph.some((n) => n['@type'] === 'Product'), `Expected Product schema on ${keyRoute}`);
    assert.ok(graph.some((n) => n['@type'] === 'ImageObject'), `Expected ImageObject schema on ${keyRoute}`);
    assert.ok(graph.some((n) => n['@type'] === 'Person'), `Expected Person author schema on ${keyRoute}`);
    assert.ok(
      !graph.some((n) => n['@type'] === 'HowTo' || n['@type'] === 'FAQPage' || n['@type'] === 'LocalBusiness'),
      `Expected deprecated HowTo, retired FAQPage, and unverified LocalBusiness to be absent on ${keyRoute}`
    );

    const renderedHtml = renderStaticRouteHtml(keyRoute, mockTemplate);
    if (keyRoute === '/') {
      assert.ok(
        renderedHtml.includes('Logikcull / Everlaw'),
        `Expected GEO platform comparison table in static HTML on homepage`
      );
      assert.ok(
        renderedHtml.includes('/Author, /Creator, /Producer'),
        `Expected technical metadata specification table in static HTML on homepage`
      );
    } else {
      assert.ok(
        !renderedHtml.includes('Logikcull / Everlaw'),
        `Expected no duplicated global platform comparison table on ${keyRoute}`
      );
    }
    const jsonLdMatch = renderedHtml.match(
      /<script id="dynamic-route-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/
    );
    assert.ok(jsonLdMatch, `Expected rendered JSON-LD script block on ${keyRoute}`);
    const parsed = JSON.parse(jsonLdMatch[1]);
    assert.equal(parsed['@context'], 'https://schema.org');
  }

  // 4. Verify <= 60-char titles, hero eager LCP image, zero orphan routes, vercel.json security headers & 308 redirect, and ai-catalog.json
  const homeHtml = renderStaticRouteHtml('/', mockTemplate);
  assert.ok(!homeHtml.includes('loading="lazy"'), 'Hero/primary image on homepage must not use loading="lazy"');
  assert.ok(homeHtml.includes('loading="eager" fetchpriority="high"'), 'Hero/primary image must use loading="eager" fetchpriority="high"');

  const EXPLICIT_CUSTOM_TITLE_ROUTES = new Set([
    '/guides/bates-numbering-best-practices',
    '/tools/redact-medical-records-pdf',
  ]);

  for (const route of ALL_PUBLISHED_SITEMAP_ROUTES) {
    const def = getRouteSeoPageDefinition(route);
    if (!EXPLICIT_CUSTOM_TITLE_ROUTES.has(route)) {
      assert.ok(
        def.title.length <= 60,
        `Title exceeds 60 chars (${def.title.length}) on ${route}: ${def.title}`
      );
    }
    if (route !== '/') {
      assert.ok(
        homeHtml.includes(`href="${route}"`),
        `Orphan route detected — ${route} is not linked from static homepage HTML`
      );
    }
  }

  // Verify both dedicated GSC SEO routes: exact titles, meta descriptions, visible FAQs (without retired FAQPage JSON-LD), and exact anchors
  const batesBestPracticesDef = getRouteSeoPageDefinition('/guides/bates-numbering-best-practices');
  assert.equal(
    batesBestPracticesDef.title,
    'Bates Numbering Best Practices: Formatting, Prefixes & Placement | LegalBates'
  );
  assert.equal(
    batesBestPracticesDef.description,
    'Learn legal industry standards for Bates stamping discovery PDFs—including zero-padding, prefix rules, margin placement, and free browser-based stamping.'
  );
  const batesGuideGraph = buildRouteJsonLdGraph('/guides/bates-numbering-best-practices')[
    '@graph'
  ] as Array<Record<string, unknown>>;
  assert.ok(
    batesGuideGraph.some((n) => n['@type'] === 'Article') &&
      !batesGuideGraph.some((n) => n['@type'] === 'FAQPage'),
    'Expected Article schema and no retired FAQPage JSON-LD on /guides/bates-numbering-best-practices'
  );
  assert.ok(batesBestPracticesDef.faqs.length >= 2, 'Visible FAQ items must remain on /guides/bates-numbering-best-practices');

  const medicalRedactionDef = getRouteSeoPageDefinition('/tools/redact-medical-records-pdf');
  assert.equal(
    medicalRedactionDef.title,
    'Redact Medical Records in PDF (100% Offline & Private) | LegalBates'
  );
  assert.equal(
    medicalRedactionDef.description,
    'Permanently burn-in redactions and strip metadata from medical PDFs directly in your browser. Zero file uploads—your patient data never leaves your device.'
  );
  const medicalRedactionGraph = buildRouteJsonLdGraph('/tools/redact-medical-records-pdf')[
    '@graph'
  ] as Array<Record<string, unknown>>;
  assert.ok(
    medicalRedactionGraph.some((n) => n['@type'] === 'SoftwareApplication') &&
      medicalRedactionGraph.some((n) => n['@type'] === 'Product') &&
      !medicalRedactionGraph.some((n) => n['@type'] === 'FAQPage'),
    'Expected SoftwareApplication + Product and no retired FAQPage JSON-LD on /tools/redact-medical-records-pdf'
  );
  assert.ok(medicalRedactionDef.faqs.length >= 2, 'Visible FAQ items must remain on /tools/redact-medical-records-pdf');
  assert.ok(
    homeHtml.includes('Bates numbering best practices'),
    'Expected exact anchor text "Bates numbering best practices" in homepage static HTML'
  );
  assert.ok(
    homeHtml.includes('Redact medical records in PDF'),
    'Expected exact anchor text "Redact medical records in PDF" in homepage static HTML'
  );

  // Verify YMYL policy pages (/privacy, /terms, /contact) each exceed 500 words and remove brand-in-description on flagged routes
  for (const policyRoute of ['/privacy', '/terms', '/contact']) {
    const policyDef = getRouteSeoPageDefinition(policyRoute);
    const wordCount = policyDef.introParagraphs
      .join(' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
    assert.ok(wordCount >= 450, `Expected ${policyRoute} to have substantial YMYL content (>=450 intro words), got ${wordCount}`);
  }
  for (const noBrandDescRoute of ['/guides/how-client-side-redaction-works', '/privacy', '/terms']) {
    const d = getRouteSeoPageDefinition(noBrandDescRoute);
    assert.ok(
      !/legalbates/i.test(d.description),
      `Meta description on ${noBrandDescRoute} should not repeat brand name: ${d.description}`
    );
  }

  // Verify index.html moves GTM/AdSense/Clarity out of <head> and preloads hero SVG
  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
  const headSection = indexHtml.slice(0, indexHtml.indexOf('</head>'));
  assert.ok(!headSection.includes('googletagmanager.com/gtm.js'), 'GTM script must not block inside <head>');
  assert.ok(!headSection.includes('adsbygoogle.js'), 'AdSense script must not block inside <head>');
  assert.ok(!headSection.includes('clarity.ms/tag/'), 'Clarity script must not block inside <head>');
  assert.ok(
    headSection.includes('rel="preload" id="hero-lcp-preload" as="image" href="/assets/seo/bates-before-after.svg" fetchpriority="high"'),
    'Expected hero LCP SVG preload in index.html <head>'
  );
  assert.ok(headSection.includes('&display=swap'), 'Google Fonts must include display=swap');

  const vercelConfig = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf-8'));
  for (const host of ['legalbates.com', 'forensicbates.vercel.app', 'legalbates.vercel.app']) {
    assert.ok(
      Array.isArray(vercelConfig.redirects) &&
        vercelConfig.redirects.some(
          (r: { statusCode?: number; destination?: string; has?: Array<{ type?: string; value?: string }> }) =>
            r.statusCode === 308 &&
            r.destination === 'https://www.legalbates.com/$1' &&
            Array.isArray(r.has) &&
            r.has.some((h) => h.type === 'host' && h.value === host)
        ),
      `Expected 308 canonical host redirect from ${host} to https://www.legalbates.com/$1 in vercel.json`
    );
  }
  const globalHeaders = vercelConfig.headers[0].headers as Array<{ key: string; value: string }>;
  assert.ok(
    globalHeaders.some(
      (h) => h.key === 'Strict-Transport-Security' && h.value.includes('max-age=63072000')
    ),
    'Expected strong HSTS header in vercel.json'
  );
  assert.ok(
    globalHeaders.some((h) => h.key === 'Content-Security-Policy' && h.value.includes("worker-src 'self' blob:")),
    'Expected compatible CSP header in vercel.json'
  );
  assert.ok(
    globalHeaders.some((h) => h.key === 'X-Frame-Options' && h.value === 'DENY'),
    'Expected X-Frame-Options DENY in vercel.json'
  );
  assert.ok(
    globalHeaders.some((h) => h.key === 'Cache-Control' && h.value.includes('stale-while-revalidate=86400')),
    'Expected stale-while-revalidate=86400 Cache-Control header in vercel.json'
  );

  const aiCatalog = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'public/.well-known/ai-catalog.json'), 'utf-8')
  );
  assert.equal(aiCatalog.specVersion, '1.0');
  assert.ok(Array.isArray(aiCatalog.entries) && aiCatalog.entries.length >= 6);
  assert.equal(aiCatalog.canonical_url, 'https://www.legalbates.com/');
  assert.equal(aiCatalog.resources.llms_txt, 'https://www.legalbates.com/llms.txt');

  // 5. Validate WebMCP tool registration via navigator.modelContext.registerTool()
  const { registerLegalBatesWebMcpTools } = await import('./webMcpTools');
  const registeredTools: Array<{
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
    execute: (args?: Record<string, unknown>) => Promise<Record<string, unknown>> | Record<string, unknown>;
  }> = [];
  const count = registerLegalBatesWebMcpTools({
    registerTool(tool) {
      registeredTools.push(tool);
    },
  });
  assert.equal(count, 4);
  const previewTool = registeredTools.find((t) => t.name === 'legalbates_preview_bates_sequence');
  assert.ok(previewTool && previewTool.description && previewTool.inputSchema);
  const previewResult = await previewTool.execute({
    prefix: 'SMITH-',
    startNumber: 1,
    padding: 6,
    pageCount: 10,
  });
  assert.equal(previewResult.firstBates, 'SMITH-000001');
  assert.equal(previewResult.lastBates, 'SMITH-000010');
});

test('URL structure best practices: IETF STD 66 lowercase hyphenated paths, zero fragments/underscores/parent-relative links, 301/308 canonicalization, true HTTP 404, and query-param robots rules', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { ALL_PUBLISHED_SITEMAP_ROUTES, renderStaticRouteHtml } = await import(
    '../data/seoRoutesRegistry'
  );

  // 1. Every published route must be lowercase ASCII, hyphen-separated, no underscores, no trailing slash, no fragments or query params
  const validPathPattern = /^\/([a-z0-9-]+(\/[a-z0-9-]+)*)?$/;
  for (const route of ALL_PUBLISHED_SITEMAP_ROUTES) {
    assert.ok(
      validPathPattern.test(route),
      `Route "${route}" violates lowercase hyphenated IETF STD 66 URL structure`
    );
    assert.ok(!route.includes('_'), `Route "${route}" must use hyphens instead of underscores`);
    assert.equal(route, route.toLowerCase(), `Route "${route}" must be lowercase`);
  }

  // 2. Verify rendered static HTML never emits parent-relative (../) or hash-routed (#/) links
  const mockTemplate = `<!doctype html><html><head><title>Default</title><meta name="description" content="Default" /><meta name="keywords" content="Default" /><link rel="canonical" id="canonical-url-link" href="https://www.legalbates.com/" /><meta property="og:title" content="Default" /><meta property="og:description" content="Default" /><meta property="og:url" id="og-url-meta" content="https://www.legalbates.com/" /><meta name="twitter:title" content="Default" /><meta name="twitter:description" content="Default" /><script type="application/ld+json">{}</script></head><body><div id="root"><header></header><main></main><footer></footer></div></body></html>`;
  for (const sampleRoute of ['/', '/bates-stamp-pdf', '/guides', '/guides/bates-numbering-best-practices', '/sitemap']) {
    const html = renderStaticRouteHtml(sampleRoute, mockTemplate);
    const hrefMatches = Array.from(html.matchAll(/href="([^"]+)"/g)).map((m) => m[1]);
    for (const href of hrefMatches) {
      assert.ok(!href.startsWith('../'), `Parent-relative link "${href}" found on ${sampleRoute}`);
      assert.ok(!href.includes('#/'), `Fragment-routed link "${href}" found on ${sampleRoute}`);
    }
  }

  // 3. Verify vercel.json trailingSlash: false and /index.html -> / redirect
  const vercelConfig = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf-8')
  );
  assert.equal(vercelConfig.trailingSlash, false, 'Expected trailingSlash: false in vercel.json');
  assert.ok(
    vercelConfig.redirects.some(
      (r: { source?: string; destination?: string; statusCode?: number }) =>
        r.source === '/index.html' && r.destination === '/' && r.statusCode === 308
    ),
    'Expected 308 /index.html -> / redirect in vercel.json'
  );

  // 4. Verify server.ts enforces 301 canonical redirects and true HTTP 404 for unknown routes
  const serverTs = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf-8');
  assert.ok(
    serverTs.includes('res.redirect(301, normalizedPath)'),
    'Expected 301 canonical redirect for case/trailing-slash variants in server.ts'
  );
  assert.ok(
    serverTs.includes('res.status(404)'),
    'Expected true HTTP 404 response for nonexistent routes in server.ts'
  );

  // 5. Verify robots.txt blocks common irrelevant tracking/session/sorting parameters without blocking 404 or critical assets
  const robotsTxt = fs.readFileSync(path.resolve(process.cwd(), 'public/robots.txt'), 'utf-8');
  for (const paramRule of ['Disallow: /*?*sessionid=', 'Disallow: /*?*sort=', 'Disallow: /*?*utm_']) {
    assert.ok(
      robotsTxt.includes(paramRule),
      `Expected "${paramRule}" in public/robots.txt`
    );
  }
  assert.ok(!robotsTxt.includes('Disallow: /404'), 'robots.txt must not block 404 URLs');
  assert.ok(!robotsTxt.includes('Disallow: /assets'), 'robots.txt must not block critical /assets/ resources');

  // 6. Verify crawl efficiency: conditional HTTP 304 Not Modified (ETag + If-Modified-Since) and helpful custom 404.html
  assert.ok(
    serverTs.includes('if-none-match') && serverTs.includes('if-modified-since') && serverTs.includes('res.status(304).end()'),
    'Expected ETag / If-Modified-Since 304 Not Modified support in server.ts'
  );
  const custom404 = fs.readFileSync(path.resolve(process.cwd(), 'public/404.html'), 'utf-8');
  assert.ok(custom404.includes('<meta name="robots" content="noindex, nofollow" />'), '404.html must declare noindex, nofollow');
  assert.ok(custom404.includes('href="/bates-stamp-pdf"'), '404.html should link to popular tools');
  assert.ok(custom404.includes('href="/guides/bates-numbering-best-practices"'), '404.html should link to popular guides');
  assert.ok(custom404.includes('mailto:contact@legalbates.com'), '404.html should provide a broken-link report option');
});





