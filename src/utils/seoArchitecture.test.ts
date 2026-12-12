/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildBreadcrumbJsonLdForRoute,
  CORE_LEGAL_TOOL_LINKS,
  FULL_INTERNAL_LINK_DIRECTORY,
  getBreadcrumbsForRoute,
  getContextualRelatedToolsForRoute,
  getWorkflowHandoffForRoute,
} from '../data/toolsRegistry';

const RETIRED_GENERIC_ROUTES = [
  '/merge-pdf',
  '/split-pdf',
  '/remove-pdf-pages',
  '/extract-pdf-pages',
  '/organize-pdf',
  '/scan-to-pdf',
  '/compress-pdf',
  '/repair-pdf',
  '/ocr-pdf',
  '/jpg-to-pdf',
  '/word-to-pdf',
  '/powerpoint-to-pdf',
  '/excel-to-pdf',
  '/html-to-pdf',
  '/pdf-to-jpg',
  '/pdf-to-word',
  '/pdf-to-powerpoint',
  '/pdf-to-excel',
  '/pdf-to-pdfa',
  '/pdf-to-markdown',
  '/rotate-pdf',
  '/add-page-numbers-pdf',
  '/watermark-pdf',
  '/crop-pdf',
  '/edit-pdf',
  '/pdf-forms',
  '/sign-pdf',
  '/unlock-pdf',
  '/protect-pdf',
  '/compare-pdf',
  '/translate-pdf',
  '/resize-pdf',
  '/images-to-pdf',
  '/image-resizer',
  '/png-to-jpg',
  '/compress-image',
  '/upscale-image',
  '/remove-background',
  '/meme-generator',
  '/photo-editor',
  '/resize-image',
  '/crop-image',
  '/rotate-image',
  '/convert-to-jpg',
  '/convert-from-jpg',
  '/html-to-image',
  '/watermark-image',
  '/blur-face',
] as const;

test('toolsRegistry provides comprehensive internal linking, breadcrumbs, and workflow handoffs across all legal routes', () => {
  const allRoutesToVerify = ['/', ...CORE_LEGAL_TOOL_LINKS.map((t) => t.route)];

  for (const route of allRoutesToVerify) {
    const related = getContextualRelatedToolsForRoute(route);
    assert.equal(related.length, 4, `Expected 4 contextual internal links for ${route}`);
    for (const link of related) {
      assert.notEqual(link.route, route, `Route ${route} should never self-link in related tools`);
      assert.ok(link.route.startsWith('/'), `Internal link ${link.route} must start with /`);
      assert.ok(
        !(RETIRED_GENERIC_ROUTES as readonly string[]).includes(link.route),
        `Related link ${link.route} on ${route} must not point to a retired generic tool`
      );
      assert.ok(link.label.length > 2);
      assert.ok(link.subtext.length > 5);
    }

    const handoff = getWorkflowHandoffForRoute(route);
    assert.ok(handoff.route.startsWith('/'));
    assert.notEqual(handoff.route, route);
    assert.ok(
      !(RETIRED_GENERIC_ROUTES as readonly string[]).includes(handoff.route),
      `Workflow handoff ${handoff.route} on ${route} must not point to a retired generic tool`
    );

    const crumbs = getBreadcrumbsForRoute(route);
    assert.ok(crumbs.length >= 1);
    assert.equal(crumbs[0].route, '/');

    const jsonLd = buildBreadcrumbJsonLdForRoute(route);
    assert.equal(jsonLd['@type'], 'BreadcrumbList');
  }

  assert.equal(FULL_INTERNAL_LINK_DIRECTORY.length, 2);
  let totalDirectoryItems = 0;
  for (const group of FULL_INTERNAL_LINK_DIRECTORY) {
    for (const item of group.items) {
      totalDirectoryItems += 1;
      assert.ok(
        !(RETIRED_GENERIC_ROUTES as readonly string[]).includes(item.route),
        `FULL_INTERNAL_LINK_DIRECTORY must not include retired generic tool ${item.route}`
      );
    }
  }
  assert.ok(totalDirectoryItems >= 8);
});

test('seoRoutesRegistry and toolsRegistry enforce legal-only non-cannibalizing routes, retired generic redirects, and single www sitemap', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { ROUTE_SEO_KEYWORD_MAP, getSeoKeywordClusterForRoute } = await import('../data/toolsRegistry');
  const {
    ALL_PUBLISHED_SITEMAP_ROUTES,
    GUIDE_ARTICLE_ROUTES,
    GUIDE_HUB_ARTICLES,
    INDEXABLE_CANONICAL_SITEMAP_ROUTES,
    buildRouteJsonLdGraph,
    getGuideArticleByRoute,
    getProofAndTrustForRoute,
    getRouteIndexability,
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

  // Verify exclusively legal keyword-to-route map in toolsRegistry.ts (15 core legal & guide routes)
  const mappedRoutes = Object.keys(ROUTE_SEO_KEYWORD_MAP);
  assert.equal(mappedRoutes.length, 15, `Expected 15 legal routes in ROUTE_SEO_KEYWORD_MAP, got ${mappedRoutes.length}`);
  assert.ok(!mappedRoutes.includes('/ai-pdf-summarizer'), 'Expected /ai-pdf-summarizer to be removed');
  for (const retiredRoute of RETIRED_GENERIC_ROUTES) {
    assert.ok(!mappedRoutes.includes(retiredRoute), `Retired generic route ${retiredRoute} must not be in ROUTE_SEO_KEYWORD_MAP`);
    assert.ok(
      !ALL_PUBLISHED_SITEMAP_ROUTES.includes(retiredRoute),
      `Retired generic route ${retiredRoute} must not be in ALL_PUBLISHED_SITEMAP_ROUTES`
    );
    assert.ok(
      !INDEXABLE_CANONICAL_SITEMAP_ROUTES.includes(retiredRoute),
      `Retired generic route ${retiredRoute} must not be in INDEXABLE_CANONICAL_SITEMAP_ROUTES`
    );
  }

  // Exact titles & H1s for Core Legal Suite, High-Intent Tool Routes, and Guides
  const exactChecks: Array<{ route: string; title: string; h1: string; primaryKeyword: string }> = [
    {
      route: '/',
      title: 'Free Online PDF Redactor & Bates Stamping Tool | LegalBates',
      h1: 'Bates Stamp, Redact & Sanitize Legal PDFs in Your Browser.',
      primaryKeyword: 'pdf redactor and bates stamping tool',
    },
    {
      route: '/redact-pdf',
      title: 'Permanent PDF Redaction Tool — 300-DPI Burn-In | LegalBates',
      h1: 'Permanent PDF Redaction Tool — 300-DPI Raster Burn-In',
      primaryKeyword: 'redact pdf',
    },
    {
      route: '/redact-text-in-pdf',
      title: 'Redact Text in PDF — Search & Black Out SSN/PII | LegalBates',
      h1: 'Redact Text in PDF — Search & Black Out SSNs & Sensitive Info',
      primaryKeyword: 'redact text in pdf',
    },
    {
      route: '/bates-numbering',
      title: 'Free Bates Numbering Tool — Sequential PDFs | LegalBates',
      h1: 'Free Bates Numbering Tool — Sequential Discovery & Index Logs',
      primaryKeyword: 'bates numbering',
    },
    {
      route: '/strip-pdf-metadata',
      title: 'Strip PDF Author & Properties Locally Free | LegalBates',
      h1: 'Strip PDF Author, Creator & Properties Locally in Seconds',
      primaryKeyword: 'strip pdf metadata',
    },
    {
      route: '/exhibit-sticker-pdf',
      title: 'Free PDF Exhibit Sticker & Court Stamp Tool | LegalBates',
      h1: 'Add Court Exhibit Stickers & Sequential Exhibit Stamps to PDFs',
      primaryKeyword: 'exhibit sticker pdf',
    },
    {
      route: '/sanitize-pdf-metadata',
      title: 'PDF Metadata Sanitizer — Clean XMP & Revisions | LegalBates',
      h1: 'PDF Metadata Sanitizer — Clean XMP, Hidden Layers & Revisions',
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

  // Guides Hub + 13 standalone guide article routes
  assert.equal(GUIDE_HUB_ARTICLES.length, 13);
  assert.equal(GUIDE_ARTICLE_ROUTES.length, 13);
  assert.ok(GUIDE_ARTICLE_ROUTES.includes('/guides/bates-numbering-machine-history'));
  assert.ok(GUIDE_ARTICLE_ROUTES.includes('/guides/malformed-pdf-structure'));
  const cloudCompareDef = getRouteSeoPageDefinition('/guides/client-side-bates-stamping-vs-cloud-ediscovery');
  assert.equal(cloudCompareDef.title, 'Client-Side Bates vs. Cloud E-Discovery | LegalBates');
  assert.equal(
    cloudCompareDef.description,
    'Compare client-side PDF Bates stamping and redaction vs. Logikcull and Everlaw. Cut litigation support costs while keeping client files local.'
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
      graph.some((node) => node['@type'] === 'SoftwareApplication'),
      `Expected SoftwareApplication JSON-LD on ${guideRoute}`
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
      graph.some((node) => node['@type'] === 'FAQPage') && graph.some((node) => node['@type'] === 'HowTo'),
      `Expected FAQPage and HowTo JSON-LD on ${guideRoute}`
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
      !rendered.includes('<meta name="keywords"'),
      `Obsolete <meta name="keywords"> tag must be stripped on ${route}`
    );
    assert.ok(
      !rendered.includes('LegalPDFTools'),
      `Old brand name LegalPDFTools must not appear in rendered HTML on ${route}`
    );
    assert.ok(
      rendered.includes(
        `<h1 class="text-3xl sm:text-4xl lg:text-[42px] font-semibold text-zinc-950 tracking-tight leading-[1.12]">${def.h1.replace(/&/g, '&amp;')}</h1>`
      )
    );
    if (route === '/' || route === '/bates-stamp-pdf' || route === '/redact-pdf') {
      assert.ok(rendered.includes('/assets/seo/'), `Expected before-and-after comparison diagram on ${route}`);
    }

    const jsonLd = buildRouteJsonLdGraph(route);
    assert.ok(Array.isArray(jsonLd['@graph']));
  }

  // Verify curated canonical XML sitemap contains ONLY legal & guide routes (zero retired generic routes)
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
  for (const retiredRoute of RETIRED_GENERIC_ROUTES) {
    assert.ok(
      !sitemapContent.includes(`<loc>https://www.legalbates.com${retiredRoute}</loc>`),
      `Retired generic route ${retiredRoute} must not appear in public/sitemap.xml`
    );
  }

  // Verify legal presets remain self-canonical and indexable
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

  // Verify every mapped route is published
  for (const route of mappedRoutes) {
    assert.ok(
      ALL_PUBLISHED_SITEMAP_ROUTES.includes(route),
      `Expected ${route} in ALL_PUBLISHED_SITEMAP_ROUTES`
    );
  }

  // Verify asymmetric SEO architecture & retired generic tool redirects in server.ts and vercel.json
  const {
    HIGH_INTENT_PRESET_ROUTES,
    HIGH_INTENT_PRESETS,
    COMPARISON_ROUTES,
  } = await import('../data/asymmetricSeoData');
  const vercelJsonContent = fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf-8');
  const serverTsContent = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf-8');

  assert.equal(HIGH_INTENT_PRESET_ROUTES.length, 4);
  assert.equal(COMPARISON_ROUTES.length, 3);

  const courtPreset = HIGH_INTENT_PRESETS['/bates-stamp-court-exhibits'];
  assert.equal(courtPreset.batesOverrides.prefix, 'EXH-');
  assert.equal(courtPreset.batesOverrides.padding, 4);
  assert.equal(courtPreset.batesOverrides.alignment, 'bottom-right');

  for (const retiredRoute of RETIRED_GENERIC_ROUTES) {
    assert.ok(
      serverTsContent.includes(`'${retiredRoute}'`),
      `Expected retired generic route ${retiredRoute} in server.ts 301 redirect set`
    );
    const slug = retiredRoute.slice(1);
    assert.ok(
      vercelJsonContent.includes(slug),
      `Expected retired generic slug ${slug} in vercel.json 308 redirect rule`
    );
  }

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
    assert.ok(
      sitemapContent.includes(`<loc>https://www.legalbates.com${route}</loc>`),
      `Expected canonical ${route} in public/sitemap.xml`
    );
    assert.ok(vercelJsonContent.includes(`"${route}"`), `Expected ${route} rewrite in vercel.json`);
    assert.ok(serverTsContent.includes(`'${route}'`), `Expected ${route} allowlisted in server.ts`);

    const graph = buildRouteJsonLdGraph(route)['@graph'] as Array<Record<string, unknown>>;
    assert.ok(
      graph.some((node) => node['@type'] === 'HowTo') &&
        graph.some((node) => node['@type'] === 'FAQPage') &&
        graph.some((node) => node['@type'] === 'SoftwareApplication'),
      `Expected SoftwareApplication + HowTo + FAQPage JSON-LD on ${route}`
    );
    if (!route.startsWith('/guides/')) {
      assert.ok(
        graph.some(
          (node) =>
            node['@type'] === 'SoftwareApplication' &&
            node['applicationCategory'] === 'BusinessApplication' &&
            node['operatingSystem'] === 'All' &&
            typeof node['offers'] === 'object' &&
            (node['offers'] as Record<string, unknown>)['price'] === '0'
        ),
        `Expected SoftwareApplication JSON-LD with string price "0" on ${route}`
      );
      assert.ok(
        !graph.some((node) => node['@type'] === 'Product'),
        `Expected no e-commerce Product JSON-LD on software utility route ${route}`
      );
      assert.ok(
        graph.some((node) => node['@type'] === 'ImageObject'),
        `Expected ImageObject JSON-LD on ${route}`
      );
    }

    if (route.startsWith('/compare/')) {
      const rendered = renderStaticRouteHtml(route, mockTemplate);
      assert.ok(rendered.includes('<table'), `Expected static HTML comparison table on ${route}`);
    }
  }
});

test('GEO / AEO / LLMO verification: robots.txt AI bots, 100% legal route parity in llms.txt & llms-full.txt, JSON-LD, AdSense, and zero-orphan checks', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    ALL_PUBLISHED_SITEMAP_ROUTES,
    INDEXABLE_CANONICAL_SITEMAP_ROUTES,
    buildRouteJsonLdGraph,
    getRouteSeoPageDefinition,
    renderStaticRouteHtml,
  } = await import('../data/seoRoutesRegistry');

  // 1. Validate robots.txt allows all required search, AdSense, & AI crawlers
  const robotsTxt = fs.readFileSync(path.resolve(process.cwd(), 'public/robots.txt'), 'utf-8');
  for (const bot of ['Mediapartners-Google', 'Googlebot', 'Google-Extended', 'GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot']) {
    assert.ok(
      robotsTxt.includes(`User-agent: ${bot}`),
      `Expected explicit User-agent allow block for ${bot} in public/robots.txt`
    );
  }
  assert.ok(robotsTxt.includes('Allow: /ads.txt'), 'Expected explicit Allow: /ads.txt in public/robots.txt');
  const contentSignalMatches = robotsTxt.match(/Content-Signal: search=yes, ai-input=yes, ai-train=no/g) || [];
  assert.equal(contentSignalMatches.length, 3);

  // 2. Validate 100% legal route parity across ALL_PUBLISHED_SITEMAP_ROUTES, llms.txt, and llms-full.txt
  const llmsTxt = fs.readFileSync(path.resolve(process.cwd(), 'public/llms.txt'), 'utf-8');
  const llmsFullTxt = fs.readFileSync(path.resolve(process.cwd(), 'public/llms-full.txt'), 'utf-8');
  assert.ok(llmsTxt.startsWith('# LegalBates'), 'llms.txt must start with # LegalBates');
  assert.ok(llmsTxt.includes('https://www.legalbates.com/llms-full.txt'), 'llms.txt must link to llms-full.txt');
  assert.ok(!llmsTxt.includes('LegalPDFTools'), 'llms.txt must use unified LegalBates branding');
  assert.ok(!llmsFullTxt.includes('LegalPDFTools'), 'llms-full.txt must use unified LegalBates branding');

  for (const route of ALL_PUBLISHED_SITEMAP_ROUTES) {
    const canonical =
      route === '/'
        ? 'https://www.legalbates.com/'
        : `https://www.legalbates.com${route}`;
    assert.ok(llmsTxt.includes(canonical), `Expected ${canonical} in public/llms.txt`);
    assert.ok(llmsFullTxt.includes(canonical), `Expected ${canonical} in public/llms-full.txt`);
  }
  for (const retiredRoute of RETIRED_GENERIC_ROUTES) {
    const retiredUrl = `https://www.legalbates.com${retiredRoute}`;
    assert.ok(!llmsTxt.includes(retiredUrl), `Retired generic route ${retiredUrl} must not appear in public/llms.txt`);
    assert.ok(!llmsFullTxt.includes(retiredUrl), `Retired generic route ${retiredUrl} must not appear in public/llms-full.txt`);
  }

  // 3. Validate clean JSON-LD graph
  const mockTemplate = `<!doctype html><html><head><title>Default</title><meta name="description" content="Default" /><meta name="keywords" content="Default" /><link rel="canonical" id="canonical-url-link" href="https://www.legalbates.com/" /><link rel="preload" id="hero-lcp-preload" as="image" href="/assets/seo/bates-before-after.svg" fetchpriority="high" /><meta property="og:title" content="Default" /><meta property="og:description" content="Default" /><meta property="og:url" id="og-url-meta" content="https://www.legalbates.com/" /><meta name="twitter:title" content="Default" /><meta name="twitter:description" content="Default" /><script type="application/ld+json">{}</script></head><body><div id="root"><header></header><main></main><footer></footer></div></body></html>`;

  for (const keyRoute of ['/', '/bates-stamp-pdf', '/redact-pdf', '/sanitize-pdf-metadata']) {
    const graph = buildRouteJsonLdGraph(keyRoute)['@graph'] as Array<Record<string, unknown>>;
    const orgNode = graph.find((n) => n['@type'] === 'Organization');
    assert.ok(orgNode && orgNode['name'] === 'LegalBates' && orgNode['email'] === 'contact@legalbates.com');
    assert.equal(orgNode['telephone'], '+91 6006580370');
    const orgAddress = orgNode['address'] as Record<string, unknown> | undefined;
    assert.ok(
      orgAddress &&
        orgAddress['@type'] === 'PostalAddress' &&
        orgAddress['addressLocality'] === 'Srinagar' &&
        orgAddress['addressRegion'] === 'Jammu and Kashmir' &&
        orgAddress['addressCountry'] === 'IN'
    );
    assert.deepEqual(orgNode['sameAs'], [
      'https://github.com/faixu/legal-pdf-tools',
      'https://indiehackers.com/product/legalpdf-tools',
    ]);
    assert.ok(
      graph.some((n) => {
        if (n['@type'] !== 'SoftwareApplication') return false;
        const brand = n['brand'] as Record<string, unknown> | undefined;
        const offers = n['offers'] as Record<string, unknown> | undefined;
        const shipping = offers?.['shippingDetails'] as Record<string, unknown> | undefined;
        const returnPolicy = offers?.['hasMerchantReturnPolicy'] as Record<string, unknown> | undefined;
        return (
          Array.isArray(n['featureList']) &&
          (n['featureList'] as unknown[]).length >= 3 &&
          typeof n['browserRequirements'] === 'string' &&
          n['operatingSystem'] === 'All' &&
          brand?.['@type'] === 'Brand' &&
          brand?.['name'] === 'LegalBates' &&
          offers?.['price'] === '0' &&
          offers?.['priceCurrency'] === 'USD' &&
          offers?.['availability'] === 'https://schema.org/InStock' &&
          shipping?.['@type'] === 'OfferShippingDetails' &&
          returnPolicy?.['@type'] === 'MerchantReturnPolicy' &&
          returnPolicy?.['applicableCountry'] === 'US' &&
          returnPolicy?.['returnPolicyCategory'] === 'https://schema.org/MerchantReturnNotPermitted'
        );
      })
    );
    assert.ok(
      !graph.some((n) => {
        const t = n['@type'];
        const isProduct = t === 'Product' || (Array.isArray(t) && t.includes('Product'));
        return isProduct || 'aggregateRating' in n || 'review' in n;
      })
    );
    assert.ok(
      graph.some(
        (n) =>
          n['@type'] === 'ImageObject' &&
          n['license'] === 'https://www.legalbates.com/terms' &&
          n['acquireLicensePage'] === 'https://www.legalbates.com/terms' &&
          typeof n['creditText'] === 'string' &&
          typeof n['copyrightNotice'] === 'string'
      )
    );
    assert.ok(graph.some((n) => n['@type'] === 'Person'));
    assert.ok(graph.some((n) => n['@type'] === 'HowTo') && graph.some((n) => n['@type'] === 'FAQPage'));
    assert.ok(!graph.some((n) => n['@type'] === 'LocalBusiness'));

    const renderedHtml = renderStaticRouteHtml(keyRoute, mockTemplate);
    if (keyRoute === '/') {
      assert.ok(renderedHtml.includes('Logikcull / Everlaw'));
      assert.ok(renderedHtml.includes('/Author, /Creator, /Producer'));
    } else {
      assert.ok(!renderedHtml.includes('Logikcull / Everlaw'));
    }
    const jsonLdMatch = renderedHtml.match(
      /<script id="dynamic-route-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/
    );
    assert.ok(jsonLdMatch);
    const parsed = JSON.parse(jsonLdMatch[1]);
    assert.equal(parsed['@context'], 'https://schema.org');
  }

  // 4. Verify 50-60 char titles, 140-155 char descriptions, >=4 FAQs, hero eager LCP image, and zero orphan routes
  const homeHtml = renderStaticRouteHtml('/', mockTemplate);
  assert.ok(!homeHtml.includes('loading="lazy"'));
  assert.ok(homeHtml.includes('loading="eager" fetchpriority="high"'));

  for (const route of INDEXABLE_CANONICAL_SITEMAP_ROUTES) {
    const def = getRouteSeoPageDefinition(route);
    assert.ok(
      def.title.length >= 50 && def.title.length <= 60,
      `Legal/guide route ${route} title length (${def.title.length}) must be 50-60 chars: ${def.title}`
    );
    assert.ok(
      def.description.length >= 140 && def.description.length <= 155,
      `Legal/guide route ${route} description length (${def.description.length}) must be 140-155 chars: ${def.description}`
    );
    assert.ok(
      def.faqs.length >= 4,
      `Legal/guide route ${route} must have at least 4 FAQs, got ${def.faqs.length}`
    );
    if (route !== '/') {
      assert.ok(
        homeHtml.includes(`href="${route}"`),
        `Orphan route detected — ${route} is not linked from static homepage HTML`
      );
    }
  }
  for (const retiredRoute of RETIRED_GENERIC_ROUTES) {
    assert.ok(
      !homeHtml.includes(`href="${retiredRoute}"`),
      `Retired generic route ${retiredRoute} must not appear in homepage navigation or footer`
    );
  }

  // Verify 3-column legal footer headings on static homepage HTML
  for (const colHeading of ['Core Legal Tools', 'Court &amp; Discovery Tools', 'Litigation Guides']) {
    assert.ok(homeHtml.includes(colHeading), `Expected footer column heading "${colHeading}" in static homepage HTML`);
  }

  // Verify flagship legal tool & guide routes
  const EXPECTED_HIGH_INTENT_TITLES: Record<string, string> = {
    '/redact-pdf': 'Permanent PDF Redaction Tool — 300-DPI Burn-In | LegalBates',
    '/redact-text-in-pdf': 'Redact Text in PDF — Search & Black Out SSN/PII | LegalBates',
    '/bates-numbering': 'Free Bates Numbering Tool — Sequential PDFs | LegalBates',
    '/strip-pdf-metadata': 'Strip PDF Author & Properties Locally Free | LegalBates',
    '/exhibit-sticker-pdf': 'Free PDF Exhibit Sticker & Court Stamp Tool | LegalBates',
    '/guides/bates-number-examples': 'Bates Number Examples & Legal Format Guide | LegalBates',
    '/guides/bates-numbering-machine-history':
      'Bates Numbering Machine History & Modern Tool | LegalBates',
    '/guides/adobe-acrobat-redaction-bates-alternative':
      'Adobe Acrobat Redaction & Bates Alternative | LegalBates',
    '/guides/how-to-check-if-pdf-is-properly-redacted':
      'How to Verify a PDF Is Properly Redacted | LegalBates',
  };
  const sitemapXmlText = fs.readFileSync(path.resolve(process.cwd(), 'public/sitemap.xml'), 'utf-8');
  assert.ok(sitemapXmlText.includes('<lastmod>2026-12-11</lastmod>'));
  for (const [route, expectedTitle] of Object.entries(EXPECTED_HIGH_INTENT_TITLES)) {
    const def = getRouteSeoPageDefinition(route);
    assert.equal(def.title, expectedTitle, `Exact title mismatch on ${route}`);
    assert.ok(def.faqs.length >= 4);
    assert.ok(sitemapXmlText.includes(`<loc>https://www.legalbates.com${route}</loc>`));
    assert.ok(homeHtml.includes(`href="${route}"`));
    const graph = buildRouteJsonLdGraph(route)['@graph'] as Array<Record<string, unknown>>;
    const expectedRouteSchemaType = route.startsWith('/guides/') ? 'BreadcrumbList' : 'WebApplication';
    assert.ok(
      graph.some((n) => n['@type'] === expectedRouteSchemaType) &&
        graph.some((n) => n['@type'] === 'SoftwareApplication') &&
        graph.some((n) => n['@type'] === 'FAQPage') &&
        graph.some((n) => n['@type'] === 'HowTo')
    );
  }

  // Verify YMYL policy pages (/privacy, /terms, /contact)
  for (const policyRoute of ['/privacy', '/terms', '/contact']) {
    const policyDef = getRouteSeoPageDefinition(policyRoute);
    const wordCount = policyDef.introParagraphs
      .join(' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
    assert.ok(wordCount >= 450, `Expected ${policyRoute} to have >=450 intro words, got ${wordCount}`);
  }
  for (const noBrandDescRoute of ['/guides/how-client-side-redaction-works', '/privacy', '/terms']) {
    const d = getRouteSeoPageDefinition(noBrandDescRoute);
    assert.ok(!/legalbates/i.test(d.description));
  }

  // Verify index.html keeps GTM/Clarity/AdSense deferred until after paint/interaction, includes AdSense ownership meta, unified LegalBates title, and preloads hero SVG
  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
  const headSection = indexHtml.slice(0, indexHtml.indexOf('</head>'));
  assert.ok(!headSection.includes('googletagmanager.com/gtm.js'));
  assert.ok(
    !headSection.includes('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'),
    'AdSense script must be deferred via deferred-init.js rather than loaded in <head>'
  );
  assert.ok(
    headSection.includes('<meta name="google-adsense-account" content="ca-pub-1411723901337472" />'),
    'index.html must include AdSense ownership verification meta tag'
  );
  const adsTxtContent = fs.readFileSync(path.resolve(process.cwd(), 'public/ads.txt'), 'utf-8').trim();
  assert.equal(adsTxtContent, 'google.com, pub-1411723901337472, DIRECT, f08c47fec0942fa0');
  assert.ok(!headSection.includes('clarity.ms/tag/'));
  assert.ok(!headSection.includes('rel="canonical"'));
  assert.ok(headSection.includes('<title>Free Online PDF Redactor &amp; Bates Stamping Tool | LegalBates</title>') || headSection.includes('<title>Free Online PDF Redactor & Bates Stamping Tool | LegalBates</title>'));
  assert.ok(!indexHtml.includes('LegalPDFTools'));
  assert.ok(
    headSection.includes('rel="preload" id="hero-lcp-preload" as="image" href="/assets/seo/bates-before-after.svg" fetchpriority="high"')
  );
  assert.ok(headSection.includes('&display=swap'));
  assert.ok(
    headSection.includes('id="google-fonts-preload"') &&
      headSection.includes('rel="preload"') &&
      headSection.includes('as="style"') &&
      !headSection.includes('onload='),
    'Google Fonts must load non-blockingly via rel="preload" as="style" without inline onload handlers'
  );
  assert.ok(
    indexHtml.includes('<script defer src="/assets/js/deferred-init.js"></script>'),
    'Deferred analytics and font activation must load via external deferred-init.js without inline scripts'
  );
  const deferredInitJs = fs.readFileSync(
    path.resolve(process.cwd(), 'public/assets/js/deferred-init.js'),
    'utf-8'
  );
  assert.ok(
    deferredInitJs.includes("getElementById('google-fonts-preload')") &&
      deferredInitJs.includes("setAttribute('rel', 'stylesheet')") &&
      deferredInitJs.includes('adsbygoogle.js?client=ca-pub-1411723901337472') &&
      deferredInitJs.includes('GTM-WKK282MZ') &&
      deferredInitJs.includes('clarity.ms/tag/') &&
      deferredInitJs.includes('zprbeldhrt'),
    'deferred-init.js must activate Google Fonts and lazy-load GTM, Clarity, and AdSense after paint/interaction'
  );
  const notFoundHtml = fs.readFileSync(path.resolve(process.cwd(), 'public/404.html'), 'utf-8');
  assert.ok(
    !notFoundHtml.includes('<style>') && notFoundHtml.includes('href="/404.css"'),
    '404.html must use external /404.css instead of inline <style>'
  );
  assert.ok(
    indexHtml.includes('Bates Stamp, Redact &amp; Sanitize Legal PDFs in Your Browser.'),
    'index.html initial HTML must serve the marketing H1'
  );
  const executableInlineScriptMatches = indexHtml.match(/<script(?![^>]*type="application\/ld\+json")(?![^>]*\bsrc=)[^>]*>/gi) || [];
  assert.equal(executableInlineScriptMatches.length, 0, 'index.html must not contain inline executable <script> tags');
  assert.ok(
    !headSection.includes('href="/site.webmanifest"'),
    'index.html should not include a duplicate static manifest link when VitePWA injects manifest.webmanifest'
  );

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
        )
    );
  }
  const globalHeaders = vercelConfig.headers[0].headers as Array<{ key: string; value: string }>;
  assert.ok(globalHeaders.some((h) => h.key === 'Strict-Transport-Security' && h.value.includes('max-age=63072000')));
  const cspHeader = globalHeaders.find((h) => h.key === 'Content-Security-Policy')?.value || '';
  assert.ok(cspHeader.includes("worker-src 'self' blob:"));
  assert.ok(cspHeader.includes("object-src 'none'"), "CSP must lock object-src to 'none'");
  const scriptSrcDirective = cspHeader.split(';').find((d) => d.trim().startsWith('script-src')) || '';
  assert.ok(
    !scriptSrcDirective.includes('unsafe-inline') && !scriptSrcDirective.includes('unsafe-eval'),
    'Tightened script-src must not contain unsafe-inline or unsafe-eval'
  );
  assert.ok(!cspHeader.includes('unsafe-eval'), 'Tightened CSP must not contain unsafe-eval');
  assert.ok(
    cspHeader.includes("style-src 'self' 'unsafe-inline' https://fonts.googleapis.com"),
    'CSP style-src must permit AdSense inline styles safely'
  );
  assert.ok(
    globalHeaders.some((h) => h.key === 'Cross-Origin-Opener-Policy' && h.value === 'same-origin-allow-popups'),
    'vercel.json must configure Cross-Origin-Opener-Policy: same-origin-allow-popups'
  );
  const publicHeadersFile = fs.readFileSync(path.resolve(process.cwd(), 'public/_headers'), 'utf-8');
  assert.ok(
    publicHeadersFile.includes('Content-Security-Policy:') &&
      publicHeadersFile.includes("object-src 'none'") &&
      publicHeadersFile.includes('Cross-Origin-Opener-Policy: same-origin-allow-popups') &&
      !publicHeadersFile.includes('unsafe-eval'),
    'public/_headers must define tightened CSP (object-src none, no unsafe-eval) and COOP header'
  );
  assert.ok(globalHeaders.some((h) => h.key === 'X-Frame-Options' && h.value === 'DENY'));
  assert.ok(globalHeaders.some((h) => h.key === 'Cache-Control' && h.value.includes('stale-while-revalidate=86400')));

  const ardManifest = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'public/.well-known/ard.json'), 'utf-8')
  );
  const aiCatalog = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'public/.well-known/ai-catalog.json'), 'utf-8')
  );
  assert.ok(
    headSection.includes('<link rel="ard" href="/.well-known/ard.json" type="application/json" />'),
    'index.html must link the ARD manifest via <link rel="ard" href="/.well-known/ard.json" type="application/json" />'
  );
  assert.ok(
    globalHeaders.some((h) => h.key === 'Link' && h.value.includes('</.well-known/ard.json>; rel="ard"; type="application/json"')),
    'vercel.json global Link header must advertise /.well-known/ard.json'
  );
  assert.ok(
    Array.isArray(vercelConfig.headers) &&
      vercelConfig.headers.some((rule: { source?: string }) => rule.source === '/.well-known/ard.json'),
    'vercel.json must configure explicit JSON and CORS headers for /.well-known/ard.json'
  );
  const serverTsSource = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf-8');
  assert.ok(
    serverTsSource.includes("app.get('/.well-known/ard.json'") &&
      serverTsSource.includes('</.well-known/ard.json>; rel="ard"; type="application/json"'),
    'server.ts must serve /.well-known/ard.json and include rel="ard" in AGENT_LINK_HEADER'
  );

  const ianaMediaTypePattern = /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/;
  const urnIdentifierPattern = /^urn:air:legalbates\.com:[a-z0-9-]+:[a-z0-9-]+$/;

  for (const [label, manifest] of [
    ['ard.json', ardManifest],
    ['ai-catalog.json', aiCatalog],
  ] as const) {
    assert.equal(manifest.specVersion, '1.0', `${label} specVersion`);
    assert.equal(manifest.host?.identifier, 'did:web:www.legalbates.com', `${label} host.identifier`);
    assert.equal(manifest.canonical_url, 'https://www.legalbates.com/', `${label} canonical_url`);
    assert.equal(manifest.resources.ard_manifest, 'https://www.legalbates.com/.well-known/ard.json', `${label} ard_manifest`);
    assert.equal(manifest.resources.llms_txt, 'https://www.legalbates.com/llms.txt', `${label} llms_txt`);
    assert.ok(Array.isArray(manifest.entries) && manifest.entries.length === 5, `${label} must list 5 machine-consumable ARD entries`);
    assert.ok(Array.isArray(manifest.human_pages) && manifest.human_pages.length === 15, `${label} must separate 15 text/html pages into human_pages`);
    assert.ok(!JSON.stringify(manifest).includes('LegalPDFTools'), `${label} must not reference legacy brand`);
    assert.ok(!JSON.stringify(manifest).includes('/ocr-pdf'), `${label} must not reference removed /ocr-pdf route`);

    const seenIdentifiers = new Set<string>();
    const allowedAgentMediaTypes = new Set([
      'application/mcp-server-card+json',
      'text/markdown',
      'text/plain',
      'application/json',
    ]);
    for (const [groupName, items] of [
      ['entries', manifest.entries as Array<Record<string, unknown>>],
      ['human_pages', manifest.human_pages as Array<Record<string, unknown>>],
    ] as const) {
      items.forEach((entry, idx) => {
        assert.equal(typeof entry.identifier, 'string', `${label} ${groupName}[${idx}] missing identifier`);
        assert.match(entry.identifier as string, urnIdentifierPattern, `${label} ${groupName}[${idx}] identifier must be a domain-anchored URN`);
        assert.ok(!seenIdentifiers.has(entry.identifier as string), `${label} ${groupName}[${idx}] duplicate identifier ${entry.identifier}`);
        seenIdentifiers.add(entry.identifier as string);

        assert.ok(
          typeof entry.displayName === 'string' && (entry.displayName as string).trim().length > 0,
          `${label} ${groupName}[${idx}] missing displayName`
        );
        assert.equal(typeof entry.type, 'string', `${label} ${groupName}[${idx}] missing type`);
        assert.match(entry.type as string, ianaMediaTypePattern, `${label} ${groupName}[${idx}] invalid IANA type: ${entry.type}`);
        assert.equal(typeof entry.mediaType, 'string', `${label} ${groupName}[${idx}] missing mediaType`);
        assert.match(entry.mediaType as string, ianaMediaTypePattern, `${label} ${groupName}[${idx}] invalid IANA mediaType: ${entry.mediaType}`);
        assert.equal(entry.type, entry.mediaType, `${label} ${groupName}[${idx}] type and mediaType must match`);

        if (groupName === 'entries') {
          assert.ok(
            allowedAgentMediaTypes.has(entry.mediaType as string) && entry.mediaType !== 'text/html',
            `${label} entries[${idx}] must use a machine-consumable mediaType, got ${entry.mediaType}`
          );
        } else {
          assert.equal(entry.mediaType, 'text/html', `${label} human_pages[${idx}] must use text/html`);
        }

        assert.ok(
          typeof entry.url === 'string' && (entry.url as string).startsWith('https://www.legalbates.com/'),
          `${label} ${groupName}[${idx}] invalid url`
        );
        assert.equal('data' in entry, false, `${label} ${groupName}[${idx}] must not define data alongside url`);

        assert.ok(
          Array.isArray(entry.representativeQueries) &&
            entry.representativeQueries.length >= 3 &&
            entry.representativeQueries.length <= 5 &&
            entry.representativeQueries.every((q) => typeof q === 'string' && q.trim().length > 8),
          `${label} ${groupName}[${idx}] must include 3-5 non-empty representativeQueries`
        );
      });
    }
  }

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

test('URL structure best practices: lowercase hyphenated paths, zero fragments/underscores/parent-relative links, 301/308 canonicalization, true HTTP 404, and December 2026 audit checks', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    ALL_PUBLISHED_SITEMAP_ROUTES,
    buildRouteJsonLdGraph,
    getProofAndTrustForRoute,
    getRouteIndexability,
    getRouteSeoPageDefinition,
    renderStaticRouteHtml,
  } = await import('../data/seoRoutesRegistry');

  // 1. Every published route must be lowercase ASCII, hyphen-separated
  const validPathPattern = /^\/([a-z0-9-]+(\/[a-z0-9-]+)*)?$/;
  for (const route of ALL_PUBLISHED_SITEMAP_ROUTES) {
    assert.ok(validPathPattern.test(route), `Route "${route}" violates lowercase hyphenated URL structure`);
    assert.ok(!route.includes('_'));
    assert.equal(route, route.toLowerCase());
  }

  // 2. Verify rendered static HTML never emits parent-relative (../) or hash-routed (#/) links
  const mockTemplate = `<!doctype html><html><head><title>Default</title><meta name="description" content="Default" /><link rel="canonical" id="canonical-url-link" href="https://www.legalbates.com/" /><meta property="og:title" content="Default" /><meta property="og:description" content="Default" /><meta property="og:url" id="og-url-meta" content="https://www.legalbates.com/" /><meta name="twitter:title" content="Default" /><meta name="twitter:description" content="Default" /><script type="application/ld+json">{}</script></head><body><div id="root"><header></header><main></main><footer></footer></div></body></html>`;
  for (const sampleRoute of ['/', '/bates-stamp-pdf', '/guides', '/guides/bates-numbering-best-practices', '/sitemap']) {
    const html = renderStaticRouteHtml(sampleRoute, mockTemplate);
    const hrefMatches = Array.from(html.matchAll(/href="([^"]+)"/g)).map((m) => m[1]);
    for (const href of hrefMatches) {
      assert.ok(!href.startsWith('../'), `Parent-relative link "${href}" found on ${sampleRoute}`);
      assert.ok(!href.includes('#/'), `Fragment-routed link "${href}" found on ${sampleRoute}`);
    }
  }

  // 3. Verify vercel.json, _redirects, 404.html & server.ts enforce true HTTP 404 for missing pages
  const vercelConfig = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf-8'));
  assert.equal(vercelConfig.trailingSlash, false);
  assert.ok(
    vercelConfig.redirects.some(
      (r: { source?: string; destination?: string; statusCode?: number }) =>
        r.source === '/index.html' && r.destination === '/' && r.statusCode === 308
    )
  );
  // Must NOT have a catch-all /(.*) -> /index.html SPA rewrite, or Vercel serves HTTP 200 for missing URLs
  assert.ok(
    !vercelConfig.rewrites.some(
      (r: { source?: string; destination?: string }) =>
        r.source === '/(.*)' || r.source === '/:path*' || r.destination === '/index.html'
    ),
    'vercel.json must not contain a catch-all rewrite to /index.html (causes soft-404 HTTP 200 on missing pages)'
  );
  for (const route of ALL_PUBLISHED_SITEMAP_ROUTES) {
    if (route === '/') continue;
    assert.ok(
      vercelConfig.rewrites.some(
        (r: { source?: string; destination?: string }) =>
          r.source === route && r.destination === `${route}/index.html`
      ),
      `Expected explicit rewrite for ${route} in vercel.json`
    );
  }
  assert.ok(
    vercelConfig.headers.some(
      (h: { source?: string; headers?: Array<{ key?: string; value?: string }> }) =>
        h.source === '/404.html' &&
        Array.isArray(h.headers) &&
        h.headers.some((hdr) => hdr.key === 'X-Robots-Tag' && hdr.value === 'noindex, nofollow')
    ),
    'Expected /404.html noindex header rule in vercel.json'
  );

  const notFoundHtml = fs.readFileSync(path.resolve(process.cwd(), 'public/404.html'), 'utf-8');
  assert.ok(notFoundHtml.includes('noindex, nofollow'));
  assert.ok(notFoundHtml.includes('404'));

  const redirectsTxt = fs.readFileSync(path.resolve(process.cwd(), 'public/_redirects'), 'utf-8');
  assert.ok(redirectsTxt.includes('/* /404.html 404'), 'Expected explicit 404 fallback in public/_redirects');
  assert.ok(!redirectsTxt.includes('/* /index.html 200'), 'public/_redirects must not rewrite unknown URLs to 200');

  const serverTs = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf-8');
  assert.ok(serverTs.includes('res.redirect(301, normalizedPath)'));
  assert.ok(serverTs.includes('res.status(404)'));
  assert.ok(serverTs.includes("res.setHeader('X-Robots-Tag', 'noindex, nofollow')"));
  assert.ok(
    serverTs.includes('if-none-match') && serverTs.includes('if-modified-since') && serverTs.includes('res.status(304).end()')
  );

  // 4. Verify homepage intent sentence, priority links, /guides/malformed-pdf-structure, cluster differentiation, and breadcrumbs
  const homeDef = getRouteSeoPageDefinition('/');
  assert.equal(homeDef.title, 'Free Online PDF Redactor & Bates Stamping Tool | LegalBates');
  assert.equal(
    homeDef.description,
    'Free online PDF redactor and Bates stamping tool running locally in your browser. Add sequential Bates numbers, permanent redactions, and strip metadata.'
  );
  assert.ok(
    homeDef.introParagraphs[0].includes('Bates stamping adds sequential identifiers to every page of a legal PDF.')
  );

  const priorityAnchors = [
    { route: '/redact-pdf', anchorText: 'Permanent PDF redaction' },
    { route: '/merge-court-exhibits', anchorText: 'Merge court exhibits' },
    { route: '/privilege-watermark-pdf', anchorText: 'Privilege watermark PDF' },
    { route: '/bates-stamp-pdf', anchorText: 'Bates stamp PDF' },
  ];
  for (const hubRoute of ['/', '/guides']) {
    const hubDef = getRouteSeoPageDefinition(hubRoute);
    for (const p of priorityAnchors) {
      assert.ok(
        hubDef.contextualLinks.some((cl) => cl.route === p.route && cl.anchorText === p.anchorText),
        `Expected priority link "${p.anchorText}" -> "${p.route}" on ${hubRoute}`
      );
    }
  }

  assert.ok(ALL_PUBLISHED_SITEMAP_ROUTES.includes('/guides/malformed-pdf-structure'));
  const malformedDef = getRouteSeoPageDefinition('/guides/malformed-pdf-structure');
  assert.equal(malformedDef.h1, 'Malformed PDF Structure: Causes, Fixes, and Safe Repair Steps');
  assert.ok(malformedDef.faqs.length >= 4);
  for (const sourceRoute of ['/sanitize-pdf-metadata', '/guides']) {
    const sourceDef = getRouteSeoPageDefinition(sourceRoute);
    assert.ok(
      sourceDef.contextualLinks.some(
        (cl) => cl.route === '/guides/malformed-pdf-structure' && cl.anchorText === 'fix a malformed PDF structure'
      ),
      `Expected internal link "fix a malformed PDF structure" -> "/guides/malformed-pdf-structure" on ${sourceRoute}`
    );
  }

  // Breadcrumbs & named editorial authorship
  for (const r of ALL_PUBLISHED_SITEMAP_ROUTES) {
    const idxInfo = getRouteIndexability(r);
    assert.ok(idxInfo.canonicalUrl.startsWith('https://www.legalbates.com/'));
    const graphObj = buildRouteJsonLdGraph(r);
    const graphNodes = graphObj['@graph'] as Array<Record<string, unknown>>;
    const breadcrumbNodes = graphNodes.filter((n) => n['@type'] === 'BreadcrumbList');
    assert.ok(breadcrumbNodes.length >= 1);
    for (const bc of breadcrumbNodes) {
      const elements = bc['itemListElement'] as Array<Record<string, unknown>>;
      assert.ok(Array.isArray(elements) && elements.length >= 1);
      for (const item of elements) {
        assert.equal(item['@type'], 'ListItem');
        assert.ok(typeof item['name'] === 'string' && item['name'].trim().length > 0);
        assert.ok(typeof item['item'] === 'string' && (item['item'] as string).startsWith('https://www.legalbates.com/'));
      }
    }
  }

  const proofGuide = getProofAndTrustForRoute('/guides/malformed-pdf-structure');
  assert.equal(
    proofGuide.authorName,
    'Written & Reviewed by Faisal Hassan Dar, Lead Legal PDF Systems Engineer — LegalBates Editorial Team'
  );
  assert.equal(proofGuide.authorReviewedDate, 'Last Reviewed: December 10, 2026');
});

test('SEO Audit Priority Fixes 1-6: sitemap reconciliation, Guides/Home demand capture, /redact-pdf, unique tool supporting sections, named breadcrumbs, and 3-link guide paths', async () => {
  const fs = await import('fs');
  const path = await import('path');
  const {
    ALL_PUBLISHED_SITEMAP_ROUTES,
    GUIDE_HUB_ARTICLES,
    buildRouteJsonLdGraph,
    getGuideThreeLinkPath,
    getProofAndTrustForRoute,
    getRouteIndexability,
    getRouteSeoPageDefinition,
    renderStaticRouteHtml,
  } = await import('../data/seoRoutesRegistry');

  // Fix 1: Reconciled sitemap & topic-matched permanent redirects for retired generic URLs
  const sitemapXml = fs.readFileSync(path.resolve(process.cwd(), 'public/sitemap.xml'), 'utf-8');
  const redactMatches = sitemapXml.match(/<loc>https:\/\/www\.legalbates\.com\/redact-pdf<\/loc>/g) || [];
  assert.equal(redactMatches.length, 1, 'Expected /redact-pdf to appear exactly once in sitemap.xml');

  const vercelConfig = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf-8'));
  const expectedClosestRedirects = [
    { source: '/repair-pdf', destination: '/guides/malformed-pdf-structure' },
    { source: '/merge-pdf', destination: '/merge-court-exhibits' },
    { source: '/add-page-numbers-pdf', destination: '/bates-stamp-pdf' },
    { source: '/watermark-pdf', destination: '/privilege-watermark-pdf' },
  ];
  for (const exp of expectedClosestRedirects) {
    assert.ok(
      vercelConfig.redirects.some(
        (r: { source?: string; destination?: string; statusCode?: number }) =>
          r.source === exp.source && r.destination === exp.destination && r.statusCode === 308
      ),
      `Expected 308 redirect ${exp.source} -> ${exp.destination} in vercel.json`
    );
  }
  for (const removedRoute of ['/redaction-qc', '/efiling-validate', '/ocr-verify', '/privilege-log']) {
    const idx = getRouteIndexability(removedRoute);
    assert.equal(idx.indexable, false, `${removedRoute} must not be indexable after removal`);
    assert.ok(
      !vercelConfig.rewrites.some((r: { source?: string }) => r.source === removedRoute),
      `${removedRoute} must not have a live rewrite in vercel.json`
    );
  }

  // Fix 2: /guides featured best-practices link & "What are Bates-stamped documents?" + Homepage Bates FAQ
  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
  const guidesHtml = renderStaticRouteHtml('/guides', indexHtml);
  assert.ok(guidesHtml.includes('What are Bates-stamped documents?'), 'Expected What are Bates-stamped documents? on /guides');
  assert.ok(
    guidesHtml.includes('href="/guides/bates-numbering-best-practices"') &&
      guidesHtml.includes('Bates numbering best practices'),
    'Expected prominent Bates numbering best practices link on /guides'
  );
  assert.ok(
    guidesHtml.includes('href="/bates-stamp-pdf"') && guidesHtml.includes('stamp Bates numbers on a PDF'),
    'Expected stamp Bates numbers on a PDF link to /bates-stamp-pdf on /guides'
  );

  const homeDef = getRouteSeoPageDefinition('/');
  const batesHomeFaq = homeDef.faqs.find((f) => /bates stamping/i.test(f.question) && /bates stamp a pdf/i.test(f.question));
  assert.ok(batesHomeFaq, 'Expected homepage FAQ covering Bates stamping and Bates stamp PDF');
  assert.ok(/Bate stamp/i.test(batesHomeFaq!.answer), 'Expected Bates FAQ to clarify Bate stamp spelling');

  // Fix 3: /redact-pdf self-canonical, indexable, not redirected, linked with "permanent PDF redaction"
  const redactIdx = getRouteIndexability('/redact-pdf');
  assert.equal(redactIdx.indexable, true);
  assert.equal(redactIdx.canonicalUrl, 'https://www.legalbates.com/redact-pdf');
  assert.ok(
    !vercelConfig.redirects.some((r: { source?: string }) => r.source === '/redact-pdf'),
    '/redact-pdf must never be redirected away'
  );
  const homeHtml = renderStaticRouteHtml('/', indexHtml);
  assert.ok(/href="\/redact-pdf"[^>]*>permanent pdf redaction</i.test(homeHtml));
  assert.ok(/href="\/redact-pdf"[^>]*>permanent pdf redaction</i.test(guidesHtml));

  // Fix 4: Unique page-specific supporting content across Bates, Redaction, Metadata, and Exhibit Merger
  const coreToolRoutes = [
    '/bates-stamp-pdf',
    '/redact-pdf',
    '/sanitize-pdf-metadata',
    '/merge-court-exhibits',
  ];
  const profiles = coreToolRoutes.map((r) => getProofAndTrustForRoute(r));
  assert.equal(new Set(profiles.map((p) => p.firstSupportingHeading)).size, 4);
  assert.equal(new Set(profiles.map((p) => p.checklistTitle)).size, 4);
  assert.equal(new Set(profiles.map((p) => p.specsHeading)).size, 4);
  assert.equal(new Set(profiles.map((p) => p.testingHeading)).size, 4);
  assert.equal(new Set(profiles.map((p) => p.sourcesHeading)).size, 4);
  assert.equal(new Set(profiles.map((p) => p.sizeLimitSummary)).size, 4);
  assert.equal(new Set(profiles.map((p) => p.testingMethodology)).size, 4);
  assert.equal(new Set(profiles.map((p) => p.checklistItems[0])).size, 4);
  for (const p of profiles) {
    assert.ok(
      p.honestLimitations.some((lim) => lim.includes('does not constitute legal advice')),
      'Expected shared legal disclaimer to be preserved across all tool profiles'
    );
  }

  // Fix 5: Meaningful BreadcrumbList names (fix Search Console "Unnamed item") & canonical match on final item
  assert.ok(indexHtml.includes('"name": "LegalBates Home"'), 'Expected named BreadcrumbList in index.html');
  for (const route of ALL_PUBLISHED_SITEMAP_ROUTES) {
    const idxInfo = getRouteIndexability(route);
    const graphObj = buildRouteJsonLdGraph(route);
    const graphNodes = graphObj['@graph'] as Array<Record<string, unknown>>;
    const bc = graphNodes.find((n) => n['@type'] === 'BreadcrumbList');
    assert.ok(bc, `Expected BreadcrumbList on ${route}`);
    assert.ok(
      typeof bc!['name'] === 'string' && (bc!['name'] as string).trim().length > 0,
      `Expected non-empty top-level BreadcrumbList.name on ${route}`
    );
    const items = bc!['itemListElement'] as Array<Record<string, unknown>>;
    assert.equal(
      items[items.length - 1]['item'],
      idxInfo.canonicalUrl,
      `Final breadcrumb item URL must equal canonical URL on ${route}`
    );
  }

  // Fix 6: Structured 3-link internal path from every guide to matching tool, checklist guide, and next workflow
  const allGuideSlugs = [
    'bates-numbering-best-practices',
    ...GUIDE_HUB_ARTICLES.map((a) => a.slug),
  ];
  const publishedSet = new Set(ALL_PUBLISHED_SITEMAP_ROUTES);
  for (const slug of allGuideSlugs) {
    const path3 = getGuideThreeLinkPath(slug);
    const items = [path3.matchingTool, path3.checklistGuide, path3.nextWorkflow];
    const routes = new Set(items.map((i) => i.route));
    assert.equal(routes.size, 3, `Expected 3 distinct target routes in 3-link path for ${slug}`);
    for (const item of items) {
      assert.ok(publishedSet.has(item.route), `Expected valid published route ${item.route} in guide ${slug}`);
      assert.ok(item.anchorText.trim().length >= 10, `Expected descriptive anchor text in guide ${slug}`);
      assert.ok(!/click here|read more/i.test(item.anchorText), `Avoid generic anchor text in guide ${slug}`);
    }
  }

  // Quick Wins: Keyword cannibalization differentiation & explicit "no watermark" copy on core tool pages
  const batesNumberingDef = getRouteSeoPageDefinition('/bates-numbering');
  const batesStampDef = getRouteSeoPageDefinition('/bates-stamp-pdf');
  assert.ok(/bates numbering/i.test(batesNumberingDef.title) && /bates numbering/i.test(batesNumberingDef.h1));
  assert.ok(!/bates numbering/i.test(batesStampDef.title) && !/bates numbering/i.test(batesStampDef.h1));
  assert.ok(/bates stamp/i.test(batesStampDef.title) && /bates stamp/i.test(batesStampDef.h1));

  const redactPdfDef = getRouteSeoPageDefinition('/redact-pdf');
  const redactTextDef = getRouteSeoPageDefinition('/redact-text-in-pdf');
  assert.ok(/permanent pdf redaction/i.test(redactPdfDef.title) && /300-dpi/i.test(redactPdfDef.h1));
  assert.ok(/redact text in pdf/i.test(redactTextDef.title) && !/pdf redaction/i.test(redactTextDef.title));

  const sanitizeMetaDef = getRouteSeoPageDefinition('/sanitize-pdf-metadata');
  const stripMetaDef = getRouteSeoPageDefinition('/strip-pdf-metadata');
  assert.ok(/pdf metadata sanitizer/i.test(sanitizeMetaDef.title) && /xmp/i.test(sanitizeMetaDef.h1));
  assert.ok(/strip pdf author/i.test(stripMetaDef.title) && !/pdf metadata/i.test(stripMetaDef.title));

  const coreWatermarkCheckedRoutes = [
    '/bates-stamp-pdf',
    '/bates-numbering',
    '/redact-pdf',
    '/redact-text-in-pdf',
    '/sanitize-pdf-metadata',
    '/strip-pdf-metadata',
    '/merge-court-exhibits',
    '/exhibit-sticker-pdf',
    '/evidence-photo-prep',
  ];
  for (const r of coreWatermarkCheckedRoutes) {
    const d = getRouteSeoPageDefinition(r);
    assert.ok(
      /no watermark/i.test(d.description) && /no watermark/i.test(d.subtitle),
      `Expected explicit "no watermark" messaging in description & subtitle on ${r}`
    );
    const staticHtml = renderStaticRouteHtml(r, indexHtml);
    assert.ok(
      /no watermark/i.test(staticHtml),
      `Expected explicit "no watermark" guarantee in static SSR HTML on ${r}`
    );
  }
});

test('GSC Image Metadata: every ImageObject across index.html and all published routes includes required licensing fields with zero duplicates', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    ALL_PUBLISHED_SITEMAP_ROUTES,
    buildRouteJsonLdGraph,
    renderStaticRouteHtml,
  } = await import('../data/seoRoutesRegistry');

  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');

  const collectImageObjects = (node: unknown, out: Array<Record<string, unknown>> = []): Array<Record<string, unknown>> => {
    if (!node || typeof node !== 'object') return out;
    if (Array.isArray(node)) {
      for (const item of node) collectImageObjects(item, out);
      return out;
    }
    const record = node as Record<string, unknown>;
    const t = record['@type'];
    if (t === 'ImageObject' || (Array.isArray(t) && t.includes('ImageObject'))) {
      out.push(record);
    }
    for (const val of Object.values(record)) {
      collectImageObjects(val, out);
    }
    return out;
  };

  const assertValidImageObjects = (jsonLdDoc: unknown, label: string): void => {
    const imageObjects = collectImageObjects(jsonLdDoc);
    const seenIds = new Set<string>();
    for (const img of imageObjects) {
      const id = String(img['@id'] || img['contentUrl'] || img['url'] || '');
      assert.ok(!seenIds.has(id), `Duplicate ImageObject detected on ${label}: ${id}`);
      seenIds.add(id);
      assert.ok(typeof img['url'] === 'string' && (img['url'] as string).startsWith('https://'), `Missing url on ${label}`);
      assert.ok(typeof img['contentUrl'] === 'string' && (img['contentUrl'] as string).startsWith('https://'), `Missing contentUrl on ${label}`);
      assert.equal(img['width'], 1200, `Unexpected width on ${label}`);
      assert.equal(img['height'], 630, `Unexpected height on ${label}`);
      assert.ok(typeof img['caption'] === 'string' && (img['caption'] as string).trim().length > 0, `Missing caption on ${label}`);
      assert.equal(img['copyrightNotice'], '© 2026 LegalBates. All rights reserved.', `Invalid copyrightNotice on ${label}`);
      assert.equal(img['license'], 'https://www.legalbates.com/terms', `Invalid license on ${label}`);
      assert.equal(img['acquireLicensePage'], 'https://www.legalbates.com/terms', `Invalid acquireLicensePage on ${label}`);
      assert.equal(img['creditText'], 'LegalBates', `Invalid creditText on ${label}`);
    }
  };

  // 1. Validate static index.html JSON-LD
  const indexLdMatches = [...indexHtml.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.equal(indexLdMatches.length, 1, 'Expected exactly 1 JSON-LD script in index.html');
  assertValidImageObjects(JSON.parse(indexLdMatches[0][1]), 'index.html');

  // 2. Validate every published route's JSON-LD graph and prerendered HTML
  for (const route of ALL_PUBLISHED_SITEMAP_ROUTES) {
    const graphObj = buildRouteJsonLdGraph(route);
    assertValidImageObjects(graphObj, `graph(${route})`);

    const rendered = renderStaticRouteHtml(route, indexHtml);
    const matches = [...rendered.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
    assert.equal(matches.length, 1, `Expected exactly 1 JSON-LD script in rendered HTML for ${route}`);
    assertValidImageObjects(JSON.parse(matches[0][1]), `html(${route})`);
  }

  // 3. Regression check: /tools must be self-canonical (never canonicalized to /sitemap)
  const { getRouteIndexability } = await import('../data/seoRoutesRegistry');
  const toolsIdx = getRouteIndexability('/tools');
  assert.equal(toolsIdx.indexable, true);
  assert.equal(toolsIdx.canonicalUrl, 'https://www.legalbates.com/tools');
  const toolsRendered = renderStaticRouteHtml('/tools', indexHtml);
  assert.ok(
    toolsRendered.includes('<link rel="canonical" id="canonical-url-link" href="https://www.legalbates.com/tools" />'),
    '/tools static HTML must declare itself as canonical'
  );
  assert.ok(
    !toolsRendered.includes('href="https://www.legalbates.com/sitemap"'),
    '/tools static HTML canonical/og:url must not point to /sitemap'
  );
  const vercelCfg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf-8'));
  assert.ok(
    vercelCfg.rewrites.some(
      (r: { source?: string; destination?: string }) =>
        r.source === '/tools' && r.destination === '/tools/index.html'
    ),
    'vercel.json must rewrite /tools to /tools/index.html rather than /sitemap/index.html'
  );
});

test('Link Accessibility & SEO: every <a> across HTML templates, TSX components, data registries, and prerendered routes has a descriptive title', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    ALL_PUBLISHED_SITEMAP_ROUTES,
    renderStaticRouteHtml,
  } = await import('../data/seoRoutesRegistry');
  const {
    LEGAL_MEGA_MENU_COLUMNS,
    HEADER_UTILITY_LINKS,
    WORKSPACE_DEDICATED_TOOL_LINKS,
  } = await import('../data/legalToolsMenu');
  const { CORE_LEGAL_TOOL_LINKS } = await import('../data/toolsRegistry');
  const { COMMON_LEGAL_WORKFLOWS } = await import('./legalWorkflows');
  const { COMPARISON_PAGES } = await import('../data/asymmetricSeoData');

  const assertDescriptiveTitle = (titleVal: string | undefined, context: string): void => {
    assert.ok(
      typeof titleVal === 'string' && titleVal.trim().length > 0,
      `Missing descriptive title on ${context}`
    );
    const trimmed = titleVal.trim();
    assert.notEqual(trimmed, '/', `Generic title="/" forbidden on ${context}`);
    assert.ok(!trimmed.startsWith('/'), `Raw URL slug "${trimmed}" forbidden as title on ${context}`);
  };

  // 1. Validate data-driven link registries include descriptive titles
  for (const col of LEGAL_MEGA_MENU_COLUMNS) {
    for (const item of col.items) {
      assertDescriptiveTitle(item.title, `LEGAL_MEGA_MENU_COLUMNS(${item.route})`);
    }
  }
  for (const item of HEADER_UTILITY_LINKS) {
    assertDescriptiveTitle(item.title, `HEADER_UTILITY_LINKS(${item.route})`);
  }
  for (const item of WORKSPACE_DEDICATED_TOOL_LINKS) {
    assertDescriptiveTitle(item.title, `WORKSPACE_DEDICATED_TOOL_LINKS(${item.route})`);
  }
  for (const item of CORE_LEGAL_TOOL_LINKS) {
    assertDescriptiveTitle(item.title, `CORE_LEGAL_TOOL_LINKS(${item.route})`);
  }
  for (const preset of COMMON_LEGAL_WORKFLOWS) {
    assertDescriptiveTitle(preset.linkTitle, `COMMON_LEGAL_WORKFLOWS(${preset.id})`);
  }
  for (const [route, page] of Object.entries(COMPARISON_PAGES)) {
    assertDescriptiveTitle(page.ctaTitle, `COMPARISON_PAGES.ctaTitle(${route})`);
    assertDescriptiveTitle(page.secondaryCtaTitle, `COMPARISON_PAGES.secondaryCtaTitle(${route})`);
  }

  // 2. Validate static HTML files (index.html and public/404.html)
  const validateHtmlAnchors = (html: string, label: string): void => {
    const anchorMatches = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)];
    assert.ok(anchorMatches.length > 0, `Expected anchors in ${label}`);
    for (const m of anchorMatches) {
      const attrs = m[1];
      const innerHtml = m[2];
      const innerText = innerHtml.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      const hrefMatch = attrs.match(/\bhref="([^"]*)"/i);
      const titleMatch = attrs.match(/\btitle="([^"]*)"/i);
      const ariaMatch = attrs.match(/\baria-label="([^"]*)"/i);
      const href = hrefMatch ? hrefMatch[1] : '';
      assertDescriptiveTitle(titleMatch?.[1], `${label} <a href="${href}">`);

      const isLogoHomeLink =
        href === '/' && (innerText === '' || innerText === 'LegalBates' || /\bbrand\b/i.test(attrs));
      const needsMatchingAria =
        isLogoHomeLink ||
        href.startsWith('mailto:') ||
        href.includes('postyourstartup.com') ||
        href.includes('instagram.com') ||
        href.includes('linkedin.com') ||
        href.includes('facebook.com') ||
        href.includes('youtube.com');

      if (needsMatchingAria) {
        assert.ok(
          ariaMatch && ariaMatch[1].trim().length > 0,
          `Missing aria-label on ${label} <a href="${href}">`
        );
        assert.equal(
          ariaMatch[1].trim(),
          titleMatch?.[1].trim(),
          `Expected matching title and aria-label on ${label} <a href="${href}">`
        );
      }
    }
  };

  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
  const notFoundHtml = fs.readFileSync(path.resolve(process.cwd(), 'public/404.html'), 'utf-8');
  validateHtmlAnchors(indexHtml, 'index.html');
  validateHtmlAnchors(notFoundHtml, 'public/404.html');

  // 3. Validate every prerendered static route HTML generated by renderStaticRouteHtml
  for (const route of ALL_PUBLISHED_SITEMAP_ROUTES) {
    const rendered = renderStaticRouteHtml(route, indexHtml);
    validateHtmlAnchors(rendered, `renderStaticRouteHtml(${route})`);
  }

  // 4. Validate every <a ...> JSX tag across src/App.tsx and src/components/*.tsx includes a title= prop
  const extractJsxAnchorOpenings = (src: string): string[] => {
    const openings: string[] = [];
    const regex = /<a(?=[\s>])/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(src)) !== null) {
      let i = m.index + 2;
      let braceDepth = 0;
      let inQuote: string | null = null;
      while (i < src.length) {
        const ch = src[i];
        if (inQuote) {
          if (ch === '\\') {
            i += 2;
            continue;
          }
          if (ch === inQuote) inQuote = null;
        } else {
          if (ch === '"' || ch === "'" || ch === '`') {
            inQuote = ch;
          } else if (ch === '{') {
            braceDepth++;
          } else if (ch === '}') {
            if (braceDepth > 0) braceDepth--;
          } else if (ch === '>' && braceDepth === 0) {
            openings.push(src.slice(m.index + 2, i));
            break;
          }
        }
        i++;
      }
    }
    return openings;
  };

  const tsxFiles = [
    path.resolve(process.cwd(), 'src/App.tsx'),
    ...fs
      .readdirSync(path.resolve(process.cwd(), 'src/components'))
      .filter((f) => f.endsWith('.tsx'))
      .map((f) => path.resolve(process.cwd(), 'src/components', f)),
  ];

  for (const filePath of tsxFiles) {
    const content = fs.readFileSync(filePath, 'utf-8');
    const jsxAnchors = extractJsxAnchorOpenings(content);
    for (const attrs of jsxAnchors) {
      assert.ok(
        /\btitle=/.test(attrs),
        `Missing title attribute on <a> in ${path.relative(process.cwd(), filePath)}: <a${attrs.slice(0, 140)}>`
      );
      assert.ok(
        !/\btitle=(?:"\/"|'\/'|\{"\/"\})/.test(attrs),
        `Generic title="/" found in ${path.relative(process.cwd(), filePath)}`
      );
    }
  }
});


