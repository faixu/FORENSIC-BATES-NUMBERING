/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Reusable Schema.org JSON-LD builder generating valid rich-snippet & GEO/AEO graphs:
 * - Organization (LegalBates / LegalPDFTools canonical publisher entity)
 * - SoftwareApplication (BusinessApplication, operatingSystem: "Any", featureList, browserRequirements, free USD Offer)
 * - HowTo (4-step client-side workflow: Upload locally -> Configure -> Preview -> Download)
 * - FAQPage (1:1 synchronized word-for-word with visible route Q&A blocks)
 * - BreadcrumbList (and Article for /guides/* routes)
 */

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface SeoHowToStep {
  name: string;
  text: string;
}

export interface BuildAsymmetricJsonLdOptions {
  route: string;
  title: string;
  description: string;
  h1: string;
  keywords: string[];
  faqs: SeoFaqItem[];
  isGuideArticle?: boolean;
  articleHeadline?: string;
  articleImageSrc?: string;
  authorName?: string;
  schemaSubCategory?: string;
  breadcrumbItems?: Array<{ name: string; item: string }>;
  howToName?: string;
  howToSteps?: SeoHowToStep[];
  featureList?: string[];
  canonicalOverrideUrl?: string;
}

export const LEGALBATES_WEBSITE_SCHEMA: Record<string, unknown> = {
  '@type': 'WebSite',
  '@id': 'https://www.legalbates.com/#website',
  url: 'https://www.legalbates.com/',
  name: 'LegalBates',
  alternateName: 'LegalPDFTools',
  inLanguage: 'en-US',
  description:
    'Client-side browser PDF tools for sequential Bates numbering, 300-DPI raster redaction, and metadata sanitization without remote server uploads.',
  publisher: {
    '@id': 'https://www.legalbates.com/#organization',
  },
};

export const LEGALBATES_ORGANIZATION_SCHEMA: Record<string, unknown> = {
  '@type': 'Organization',
  '@id': 'https://www.legalbates.com/#organization',
  name: 'LegalBates',
  alternateName: 'LegalPDFTools',
  url: 'https://www.legalbates.com/',
  logo: 'https://www.legalbates.com/favicon.svg',
  image: 'https://www.legalbates.com/assets/aistudio/bates_494dd382.png',
  email: 'contact@legalbates.com',
  telephone: '+1-800-555-0199',
  description:
    'Free, zero-upload browser-native legal PDF software for sequential Bates stamping, permanent 300-DPI PII/HIPAA redaction, and forensic metadata sanitization.',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '548 Market St, Suite 38410',
    addressLocality: 'San Francisco',
    addressRegion: 'CA',
    postalCode: '94104',
    addressCountry: 'US',
  },
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+1-800-555-0199',
    email: 'contact@legalbates.com',
    contactType: 'customer support',
    areaServed: 'US',
    availableLanguage: ['English'],
  },
  sameAs: [
    'https://github.com/legalbates',
    'https://www.linkedin.com/company/legalbates',
    'https://x.com/legalbates',
  ],
};

export const DEFAULT_SOFTWARE_FEATURE_LIST: string[] = [
  '100% client-side in-browser execution using pdf-lib, pdfjs-dist, and HTML5 Canvas with zero server uploads and zero file retention',
  'Sequential PDF Bates numbering with custom prefix (e.g., EXH-, PROD-), optional suffix, custom start number, 3-8 digit zero-padding, and 6 safe margin placements',
  'Destructive 200-300 DPI HTML5 Canvas raster-flattened permanent PDF redaction that removes underlying text streams for SSN, PII, financial, and HIPAA Safe Harbor 18 PHI compliance',
  'Forensic PDF metadata sanitizer stripping /Author, /Creator, /Producer, /Title, /Subject, /Keywords, /CreationDate, /ModDate, XMP /Metadata XML, and /PieceInfo',
  'Free forever with no signup, no daily limits, offline PWA capability, and local processing for PDF files up to 50MB',
];

export const DEFAULT_CLIENT_SIDE_HOWTO_STEPS: SeoHowToStep[] = [
  {
    name: 'Select PDF Locally in Your Browser',
    text: 'Drag and drop your legal or medical PDF (up to 50MB) into the browser workspace. Files remain strictly in local browser memory with zero server uploads.',
  },
  {
    name: 'Configure Bates Prefix, Padding, Redactions, or Metadata Scrubbing',
    text: 'Set your Bates prefix (such as EXH- or PROD-), starting number, 3-8 digit zero-padding, and margin placement, run automated SSN/PII or HIPAA Safe Harbor detection, or enable Document Info and XMP metadata sanitization.',
  },
  {
    name: 'Preview Live Canvas Output',
    text: 'Inspect the live rendered PDF page preview to verify Bates stamp coordinates, safe 32pt margins, and every staged redaction box before exporting.',
  },
  {
    name: 'Download Flattened & Sanitized PDF',
    text: 'Export your court-ready Bates-stamped or permanently raster-flattened PDF instantly from browser memory with zero watermarks, zero daily limits, and zero server retention.',
  },
];

export function buildCanonicalUrl(rawRoute: string): string {
  const clean = rawRoute.replace(/\/+$/, '').toLowerCase() || '/';
  return clean === '/' ? 'https://www.legalbates.com/' : `https://www.legalbates.com${clean}`;
}

export function buildAsymmetricJsonLdGraph(
  options: BuildAsymmetricJsonLdOptions
): Record<string, unknown> {
  const canonicalUrl = options.canonicalOverrideUrl || buildCanonicalUrl(options.route);
  const keywordsStr = options.keywords.filter(Boolean).join(', ');
  const graph: Array<Record<string, unknown>> = [
    LEGALBATES_ORGANIZATION_SCHEMA,
    LEGALBATES_WEBSITE_SCHEMA,
  ];

  if (options.breadcrumbItems && options.breadcrumbItems.length > 0) {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${canonicalUrl}#breadcrumb`,
      itemListElement: options.breadcrumbItems.map((b, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: b.name,
        item: b.item,
      })),
    });
  }

  const cleanRoute = (options.route || '/').replace(/\/+$/, '').toLowerCase() || '/';
  const isInformationalRoute =
    cleanRoute === '/about' ||
    cleanRoute === '/privacy' ||
    cleanRoute === '/terms' ||
    cleanRoute === '/contact' ||
    cleanRoute === '/sitemap';

  if (options.isGuideArticle) {
    graph.push({
      '@type': 'Article',
      '@id': `${canonicalUrl}#article`,
      headline: options.articleHeadline || options.h1,
      name: options.title,
      description: options.description,
      keywords: keywordsStr,
      inLanguage: 'en-US',
      url: canonicalUrl,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
      image: options.articleImageSrc
        ? `https://www.legalbates.com${options.articleImageSrc}`
        : 'https://www.legalbates.com/assets/seo/redaction-before-after.svg',
      datePublished: '2026-12-07',
      dateModified: '2026-12-09',
      author: {
        '@type': 'Organization',
        name: options.authorName || 'LegalBates Legal Engineering Team',
        url: 'https://www.legalbates.com/about',
      },
      publisher: {
        '@id': 'https://www.legalbates.com/#organization',
      },
    });
  } else if (isInformationalRoute) {
    const pageType =
      cleanRoute === '/about'
        ? 'AboutPage'
        : cleanRoute === '/contact'
        ? 'ContactPage'
        : 'WebPage';
    graph.push({
      '@type': pageType,
      '@id': `${canonicalUrl}#webpage`,
      name: options.title,
      headline: options.h1,
      description: options.description,
      inLanguage: 'en-US',
      url: canonicalUrl,
      dateModified: '2026-12-09',
      isPartOf: {
        '@id': 'https://www.legalbates.com/#website',
      },
      publisher: {
        '@id': 'https://www.legalbates.com/#organization',
      },
    });
  } else {
    graph.push({
      '@type': 'SoftwareApplication',
      '@id': `${canonicalUrl}#software`,
      name: options.title,
      alternateName: 'LegalBates (LegalPDFTools)',
      headline: options.h1,
      url: canonicalUrl,
      inLanguage: 'en-US',
      dateModified: '2026-12-09',
      keywords: keywordsStr,
      applicationCategory: 'BusinessApplication',
      applicationSubCategory:
        options.schemaSubCategory || 'Legal Document Processing, Bates Numbering & PDF Redaction',
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript, HTML5 Canvas, and WebAssembly-capable browser',
      softwareVersion: '2.6',
      isAccessibleForFree: true,
      description: options.description,
      featureList:
        options.featureList && options.featureList.length > 0
          ? options.featureList
          : DEFAULT_SOFTWARE_FEATURE_LIST,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
      },
      publisher: {
        '@id': 'https://www.legalbates.com/#organization',
      },
    });
  }

  // 4-Step Client-Side HowTo Schema (only for actionable tools, presets, comparisons, and practice guides)
  if (!isInformationalRoute) {
    const steps =
      options.howToSteps && options.howToSteps.length > 0
        ? options.howToSteps
        : DEFAULT_CLIENT_SIDE_HOWTO_STEPS;

    graph.push({
      '@type': 'HowTo',
      '@id': `${canonicalUrl}#howto`,
      name: options.howToName || `How to Use ${options.h1}`,
      description: options.description,
      totalTime: 'PT1M',
      step: steps.map((step, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        name: step.name,
        text: step.text,
      })),
    });
  }

  // FAQPage Schema synchronized 1:1 with visible Q&A section
  if (options.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${canonicalUrl}#faq`,
      mainEntity: options.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
