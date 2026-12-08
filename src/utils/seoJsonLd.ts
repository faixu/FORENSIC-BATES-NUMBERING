/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Reusable Schema.org JSON-LD builder generating valid rich-snippet graphs:
 * - SoftwareApplication (with BusinessApplication, operatingSystem: "Any", free USD Offer)
 * - FAQPage (1:1 synced with visible route Q&A)
 * - HowTo (3-step client-side workflow: Select PDF -> Configure Bates/Redaction -> Download Flattened PDF)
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
}

export const DEFAULT_CLIENT_SIDE_HOWTO_STEPS: SeoHowToStep[] = [
  {
    name: 'Select PDF Locally',
    text: 'Drag and drop your legal or medical PDF (up to 50 MB) into the browser workspace. Files stay strictly in local browser memory with zero server uploads.',
  },
  {
    name: 'Configure Bates Numbering, Redaction, or Metadata Scrubbing',
    text: 'Choose your Bates prefix, zero-padding, and margin placement, run automated SSN/PII or HIPAA Safe Harbor redaction detection, or enable forensic Document Info and XMP metadata stripping.',
  },
  {
    name: 'Download Flattened & Sanitized PDF',
    text: 'Export your court-ready Bates-stamped or permanently raster-flattened PDF instantly from your browser with zero watermarks, zero daily limits, and zero server retention.',
  },
];

export function buildCanonicalUrl(rawRoute: string): string {
  const clean = rawRoute.replace(/\/+$/, '').toLowerCase() || '/';
  return clean === '/' ? 'https://www.legalbates.com/' : `https://www.legalbates.com${clean}`;
}

export function buildAsymmetricJsonLdGraph(
  options: BuildAsymmetricJsonLdOptions
): Record<string, unknown> {
  const canonicalUrl = buildCanonicalUrl(options.route);
  const keywordsStr = options.keywords.filter(Boolean).join(', ');
  const graph: Array<Record<string, unknown>> = [];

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

  if (options.isGuideArticle) {
    graph.push({
      '@type': 'Article',
      '@id': `${canonicalUrl}#article`,
      headline: options.articleHeadline || options.h1,
      name: options.title,
      description: options.description,
      keywords: keywordsStr,
      url: canonicalUrl,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
      image: options.articleImageSrc
        ? `https://www.legalbates.com${options.articleImageSrc}`
        : 'https://www.legalbates.com/assets/seo/redaction-before-after.svg',
      datePublished: '2026-12-07',
      dateModified: '2026-12-07',
      author: {
        '@type': 'Organization',
        name: options.authorName || 'LegalBates Legal Engineering Team',
        url: 'https://www.legalbates.com/about',
      },
      publisher: {
        '@type': 'Organization',
        name: 'LegalBates (LegalPDFTools)',
        url: 'https://www.legalbates.com/',
      },
    });
  } else {
    graph.push({
      '@type': 'SoftwareApplication',
      '@id': `${canonicalUrl}#software`,
      name: options.title,
      alternateName: 'LegalBates',
      headline: options.h1,
      url: canonicalUrl,
      keywords: keywordsStr,
      applicationCategory: 'BusinessApplication',
      applicationSubCategory: options.schemaSubCategory || 'Legal Document Processing & PDF Redaction',
      operatingSystem: 'Any',
      browserRequirements: 'Requires HTML5 Canvas and WebAssembly-capable browser',
      isAccessibleForFree: true,
      description: options.description,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
      },
      publisher: {
        '@type': 'Organization',
        name: 'LegalBates (LegalPDFTools)',
        url: 'https://www.legalbates.com/',
      },
    });
  }

  // 3-Step Client-Side HowTo Schema
  const steps = options.howToSteps && options.howToSteps.length > 0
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

  // FAQPage Schema matching visible Q&A section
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
