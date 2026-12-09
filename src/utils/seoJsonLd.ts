/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Reusable Schema.org JSON-LD builder generating valid rich-snippet & GEO/AEO graphs:
 * - Organization (LegalBates / LegalPDFTools canonical publisher entity with verified sameAs & email)
 * - WebSite (canonical site entity)
 * - SoftwareApplication & Product (BusinessApplication, numeric price: 0, InStock Offer, featureList)
 * - ImageObject (for route-specific before/after comparison SVG visuals)
 * - Person author attribution (on core legal tools and practice guides)
 * - BreadcrumbList & Article (for /guides/* routes)
 * Note: Deprecated HowTo (Sept 2023) and retired FAQPage (May 2026) JSON-LD nodes are intentionally omitted;
 * visible Q&A sections remain rendered in semantic HTML for users and AI citation systems.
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
  articleImageAlt?: string;
  authorName?: string;
  schemaSubCategory?: string;
  breadcrumbItems?: Array<{ name: string; item: string }>;
  howToName?: string;
  howToSteps?: SeoHowToStep[];
  featureList?: string[];
  canonicalOverrideUrl?: string;
}

export const LEGALBATES_AUTHOR_PERSON_SCHEMA: Record<string, unknown> = {
  '@type': 'Person',
  '@id': 'https://www.legalbates.com/#lead-engineer',
  name: 'Faizan',
  jobTitle: 'Founder & Lead Legal PDF Engineer',
  url: 'https://www.legalbates.com/about',
  sameAs: [
    'https://github.com/faixu',
    'https://github.com/faixu/legal-pdf-tools',
  ],
  worksFor: {
    '@id': 'https://www.legalbates.com/#organization',
  },
};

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
  telephone: '+91 6006580370',
  description:
    'Free, zero-upload browser-native legal PDF software for sequential Bates stamping, permanent 300-DPI PII/HIPAA redaction, and forensic metadata sanitization.',
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Srinagar',
    addressRegion: 'Jammu and Kashmir',
    addressCountry: 'IN',
  },
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+91 6006580370',
    email: 'contact@legalbates.com',
    contactType: 'customer support',
    areaServed: ['IN', 'US'],
    availableLanguage: ['English'],
  },
  sameAs: [
    'https://github.com/faixu/legal-pdf-tools',
    'https://indiehackers.com/product/legalpdf-tools',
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

  const imageSrc = options.articleImageSrc || '/assets/seo/bates-before-after.svg';
  const absoluteImageUrl = imageSrc.startsWith('http')
    ? imageSrc
    : `https://www.legalbates.com${imageSrc}`;

  if (options.isGuideArticle) {
    graph.push(LEGALBATES_AUTHOR_PERSON_SCHEMA);
    graph.push({
      '@type': 'ImageObject',
      '@id': `${canonicalUrl}#primaryimage`,
      url: absoluteImageUrl,
      contentUrl: absoluteImageUrl,
      width: 1200,
      height: 630,
      caption: options.articleImageAlt || `${options.h1} — technical workflow diagram`,
      creator: {
        '@id': 'https://www.legalbates.com/#organization',
      },
    });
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
      image: {
        '@id': `${canonicalUrl}#primaryimage`,
      },
      datePublished: '2026-12-07',
      dateModified: '2026-12-09',
      author: {
        '@id': 'https://www.legalbates.com/#lead-engineer',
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
    const freeOffer = {
      '@type': 'Offer',
      price: 0,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      seller: {
        '@id': 'https://www.legalbates.com/#organization',
      },
    };

    graph.push(LEGALBATES_AUTHOR_PERSON_SCHEMA);
    graph.push({
      '@type': 'ImageObject',
      '@id': `${canonicalUrl}#primaryimage`,
      url: absoluteImageUrl,
      contentUrl: absoluteImageUrl,
      width: 1200,
      height: 630,
      caption: options.articleImageAlt || `${options.h1} — before and after comparison`,
      creator: {
        '@id': 'https://www.legalbates.com/#organization',
      },
    });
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
      image: {
        '@id': `${canonicalUrl}#primaryimage`,
      },
      featureList:
        options.featureList && options.featureList.length > 0
          ? options.featureList
          : DEFAULT_SOFTWARE_FEATURE_LIST,
      offers: freeOffer,
      author: {
        '@id': 'https://www.legalbates.com/#lead-engineer',
      },
      publisher: {
        '@id': 'https://www.legalbates.com/#organization',
      },
    });
    graph.push({
      '@type': 'Product',
      '@id': `${canonicalUrl}#product`,
      name: options.h1,
      description: options.description,
      category: options.schemaSubCategory || 'Legal Document Processing Software',
      image: absoluteImageUrl,
      brand: {
        '@id': 'https://www.legalbates.com/#organization',
      },
      offers: freeOffer,
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
