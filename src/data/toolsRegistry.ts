/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getDescriptiveLinkTitle } from './linkTitles';

export interface RelatedToolLink {
  label: string;
  title: string;
  route: string;
  subtext: string;
  category: string;
}

export interface BreadcrumbItem {
  label: string;
  title: string;
  route: string;
}

export interface WorkflowHandoffLink {
  label: string;
  title: string;
  route: string;
}

export interface CategorizedInternalDirectoryGroup {
  category: string;
  hubRoute: string;
  items: RelatedToolLink[];
}

export interface RouteSeoKeywordEntry {
  route: string;
  title: string;
  h1: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
}

/**
 * Authoritative non-cannibalizing SEO keyword-to-route registry for LegalBates legal tools & guides.
 */
export const ROUTE_SEO_KEYWORD_MAP: Record<string, RouteSeoKeywordEntry> = {
  '/': {
    route: '/',
    title: 'Free Online PDF Redactor & Bates Stamping Tool | LegalBates',
    h1: 'Bates Stamp, Redact & Sanitize Legal PDFs in Your Browser.',
    primaryKeyword: 'pdf redactor and bates stamping tool',
    secondaryKeywords: [
      'redact pdf online free',
      'bates numbering pdf',
      'bates stamp pdf online free',
      'batch bates numbering pdf',
      'in browser bates numbering',
      'permanent pdf redaction',
    ],
  },
  '/redact-pdf': {
    route: '/redact-pdf',
    title: 'Permanent PDF Redaction Tool — 300-DPI Burn-In | LegalBates',
    h1: 'Permanent PDF Redaction Tool — 300-DPI Raster Burn-In',
    primaryKeyword: 'redact pdf',
    secondaryKeywords: [
      'redact pdf free',
      'redact pdf online',
      'pdf online redactor',
      'redact pdf document',
      'permanent pdf redaction',
      'client side pdf redaction',
    ],
  },
  '/redact-text-in-pdf': {
    route: '/redact-text-in-pdf',
    title: 'Redact Text in PDF — Search & Black Out SSN/PII | LegalBates',
    h1: 'Redact Text in PDF — Search & Black Out SSNs & Sensitive Info',
    primaryKeyword: 'redact text in pdf',
    secondaryKeywords: [
      'redact text',
      'redact information in pdf',
      'blackout pdf',
      'blurring text in pdf',
    ],
  },
  '/bates-numbering': {
    route: '/bates-numbering',
    title: 'Free Bates Numbering Tool — Sequential PDFs | LegalBates',
    h1: 'Free Bates Numbering Tool — Sequential Discovery & Index Logs',
    primaryKeyword: 'bates numbering',
    secondaryKeywords: [
      'bates stamp',
      'bates numbering pdf',
      'add bates numbers to pdf',
      'free bates stamping',
    ],
  },
  '/strip-pdf-metadata': {
    route: '/strip-pdf-metadata',
    title: 'Strip PDF Author & Properties Locally Free | LegalBates',
    h1: 'Strip PDF Author, Creator & Properties Locally in Seconds',
    primaryKeyword: 'strip pdf metadata',
    secondaryKeywords: [
      'remove pdf metadata online',
      'scrub xmp metadata pdf',
      'clean hidden properties pdf',
      'delete pdf author before filing',
    ],
  },
  '/exhibit-sticker-pdf': {
    route: '/exhibit-sticker-pdf',
    title: 'Free PDF Exhibit Sticker & Court Stamp Tool | LegalBates',
    h1: 'Add Court Exhibit Stickers & Sequential Exhibit Stamps to PDFs',
    primaryKeyword: 'exhibit sticker pdf',
    secondaryKeywords: [
      'digital exhibit sticker pdf',
      'add exhibit label to pdf',
      'court exhibit stamp online free',
      'plaintiff exhibit a stamp pdf',
    ],
  },
  '/sanitize-pdf-metadata': {
    route: '/sanitize-pdf-metadata',
    title: 'PDF Metadata Sanitizer — Clean XMP & Revisions | LegalBates',
    h1: 'PDF Metadata Sanitizer — Clean XMP, Hidden Layers & Revisions',
    primaryKeyword: 'remove pdf metadata',
    secondaryKeywords: [
      'strip pdf metadata online',
      'remove xmp metadata from pdf',
      'scrub hidden data from pdf',
      'remove pdf author and comments',
      'sanitize pdf for legal discovery',
    ],
  },
  '/merge-court-exhibits': {
    route: '/merge-court-exhibits',
    title: 'Court PDF Merger & Exhibit Slip-Sheets Free | LegalBates',
    h1: 'Merge Court Exhibits & Insert PDF Slip-Sheets Locally',
    primaryKeyword: 'insert exhibit slip sheets pdf',
    secondaryKeywords: [
      'merge pdf with separator pages',
      'combine court exhibits pdf',
      'exhibit binder pdf generator',
      'court exhibit index generator',
      'exhibit slip sheet template pdf',
    ],
  },
  '/split-discovery-pdf': {
    route: '/split-discovery-pdf',
    title: 'Split Discovery PDF by Bates Range Locally | LegalBates',
    h1: 'Split Large Discovery Productions by Bates Range or Bookmarks',
    primaryKeyword: 'split pdf by bates number',
    secondaryKeywords: [
      'split discovery pdf by bookmarks',
      'extract pages from discovery production',
      'split pdf by bates range',
      'break large pdf into exhibits',
    ],
  },
  '/privilege-watermark-pdf': {
    route: '/privilege-watermark-pdf',
    title: 'Privilege & Confidentiality PDF Stamps Free | LegalBates',
    h1: 'Stamp Privilege & Confidentiality Banners Across PDFs Locally',
    primaryKeyword: 'attorney client privilege stamp pdf',
    secondaryKeywords: [
      'confidential watermark pdf batch',
      'protective order pdf stamp',
      'attorneys eyes only pdf watermark',
      'legal confidentiality stamp pdf',
    ],
  },
  '/normalize-pdf-margins': {
    route: '/normalize-pdf-margins',
    title: 'Resize PDF to US Letter & Add Bates Margins | LegalBates',
    h1: 'Standardize Mixed PDF Page Sizes & Add Safe Bates Margins',
    primaryKeyword: 'add margins to pdf for bates stamp',
    secondaryKeywords: [
      'resize pdf to us letter 8.5x11',
      'normalize mixed page sizes pdf',
      'standardize pdf page size for court filing',
      'shrink pdf content to fit margins',
    ],
  },
  '/evidence-photo-prep': {
    route: '/evidence-photo-prep',
    title: 'Evidence Photo Prep & EXIF/GPS Stripper | LegalBates',
    h1: 'Strip EXIF Metadata & Format Evidence Photos into Court PDFs',
    primaryKeyword: 'strip exif metadata from evidence photos',
    secondaryKeywords: [
      'convert evidence photos to court pdf',
      'remove gps location from photos for court',
      'resize photos for court efiling',
      'photo exhibit pdf generator',
    ],
  },
  '/guides/how-to-add-bates-numbers-to-pdf': {
    route: '/guides/how-to-add-bates-numbers-to-pdf',
    title: 'How to Add Bates Numbers to a PDF (Rules) | LegalBates',
    h1: 'How to Add Bates Numbers to a PDF (Step-by-Step Guide & Rules)',
    primaryKeyword: 'how to add bates numbers to pdf',
    secondaryKeywords: [
      'how to bates number',
      'what is bates numbering',
      'bates numbering format examples',
      'how many digits for bates numbering',
    ],
  },
  '/guides/bates-numbering-without-adobe-acrobat': {
    route: '/guides/bates-numbering-without-adobe-acrobat',
    title: 'Adobe Bates Numbering Alternative (Free) | LegalBates',
    h1: 'Adobe Bates Numbering Alternative: Free Browser PDF Bates Stamper',
    primaryKeyword: 'adobe bates numbering',
    secondaryKeywords: [
      'bates numbering adobe',
      'bates numbering without adobe acrobat',
      'free alternative to adobe bates numbering',
      'how to bates stamp pdf without acrobat',
    ],
  },
  '/guides/why-black-boxes-fail-pdf-redaction': {
    route: '/guides/why-black-boxes-fail-pdf-redaction',
    title: 'Why Black Boxes Fail PDF Redaction (FRCP 5.2) | LegalBates',
    h1: 'Why Black Boxes Fail in PDF Redaction (FRCP 5.2 & 300 DPI Guide)',
    primaryKeyword: 'why black box redaction fails in pdf',
    secondaryKeywords: [
      'frcp rule 5.2 redaction requirements',
      'how to permanently redact a pdf so text cannot be copied',
      'hipaa safe harbor 18 identifiers pdf',
    ],
  },
};

export function getSeoKeywordClusterForRoute(route: string): RouteSeoKeywordEntry | undefined {
  const cleanRoute = route.replace(/\/+$/, '').toLowerCase() || '/';
  return ROUTE_SEO_KEYWORD_MAP[cleanRoute];
}

export const CORE_LEGAL_TOOL_LINKS: RelatedToolLink[] = [
  {
    label: 'Bates Numbering & Stamping',
    title: 'Bates Stamp PDF Tool',
    route: '/bates-stamp-pdf',
    subtext: 'Sequential Bates prefixes, custom zero-padding & live margin preview',
    category: 'Discovery & Redaction',
  },
  {
    label: 'Permanent PDF Redaction (300 DPI)',
    title: 'Redact PDF Client-Side',
    route: '/redact-pdf',
    subtext: 'High-DPI rasterized flattening for SSN, HIPAA PHI & financial PII',
    category: 'Discovery & Redaction',
  },
  {
    label: 'Strip PDF Metadata & XMP',
    title: 'Strip PDF Metadata',
    route: '/strip-pdf-metadata',
    subtext: 'Remove /Author, /Creator, /Producer, timestamps & Adobe XMP XML locally',
    category: 'Discovery & Redaction',
  },
  {
    label: 'Metadata & XMP Sanitization',
    title: 'Sanitize PDF Metadata',
    route: '/sanitize-pdf-metadata',
    subtext: 'Purge hidden Author, Producer, XMP XML & PieceInfo dictionaries',
    category: 'Discovery & Redaction',
  },
  {
    label: 'Privilege & Confidentiality Stamps',
    title: 'Privilege Watermark PDF',
    route: '/privilege-watermark-pdf',
    subtext: 'Batch protective order, Attorneys’ Eyes Only & privilege banners',
    category: 'Discovery & Redaction',
  },
  {
    label: 'PDF Exhibit Sticker & Stamp',
    title: 'Exhibit Sticker PDF Tool',
    route: '/exhibit-sticker-pdf',
    subtext: 'Stamp EXHIBIT A-0001 court labels in top-right or bottom margin locally',
    category: 'Court Filing & Exhibits',
  },
  {
    label: 'Exhibit Merger & Slip-Sheets',
    title: 'Merge Court Exhibits',
    route: '/merge-court-exhibits',
    subtext: 'Combine court exhibits with US Letter divider pages, TOC & bookmarks',
    category: 'Court Filing & Exhibits',
  },
  {
    label: 'Split Production by Bates & Bookmarks',
    title: 'Split Discovery PDF',
    route: '/split-discovery-pdf',
    subtext: 'Break large eDiscovery productions into individual Bates-named PDFs',
    category: 'Court Filing & Exhibits',
  },
  {
    label: 'Page Size & Margin Normalizer',
    title: 'Normalize PDF Margins',
    route: '/normalize-pdf-margins',
    subtext: 'Standardize mixed scan dimensions to US Letter with safe Bates margins',
    category: 'Court Filing & Exhibits',
  },
  {
    label: 'Evidence Photo Prep & EXIF Stripper',
    title: 'Evidence Photo Prep Tool',
    route: '/evidence-photo-prep',
    subtext: 'Strip GPS/EXIF via HTML5 Canvas & build captioned photo exhibit PDFs',
    category: 'Court Filing & Exhibits',
  },
];

/**
 * Full categorized internal link directory covering LegalBates e-discovery & court-filing tools.
 */
export const FULL_INTERNAL_LINK_DIRECTORY: CategorizedInternalDirectoryGroup[] = [
  {
    category: 'DISCOVERY & REDACTION',
    hubRoute: '/bates-stamp-pdf',
    items: CORE_LEGAL_TOOL_LINKS.filter((t) => t.category === 'Discovery & Redaction'),
  },
  {
    category: 'COURT FILING & EXHIBITS',
    hubRoute: '/merge-court-exhibits',
    items: CORE_LEGAL_TOOL_LINKS.filter((t) => t.category === 'Court Filing & Exhibits'),
  },
];

const ALL_TOOLS_FLAT_MAP: Map<string, RelatedToolLink> = (() => {
  const map = new Map<string, RelatedToolLink>();
  for (const group of FULL_INTERNAL_LINK_DIRECTORY) {
    for (const item of group.items) {
      if (!map.has(item.route)) {
        map.set(item.route, item);
      }
    }
  }
  return map;
})();

/**
 * Curated contextual internal links map so every route links to its most relevant sibling and next-step tools.
 */
const CURATED_RELATED_ROUTES_BY_PATH: Record<string, string[]> = {
  '/': ['/redact-pdf', '/bates-stamp-pdf', '/merge-court-exhibits', '/sanitize-pdf-metadata'],
  '/bates-stamp-pdf': [
    '/merge-court-exhibits',
    '/normalize-pdf-margins',
    '/redact-pdf',
    '/privilege-watermark-pdf',
  ],
  '/redact-pdf': [
    '/strip-pdf-metadata',
    '/redact-text-in-pdf',
    '/bates-numbering',
    '/privilege-watermark-pdf',
  ],
  '/redact-text-in-pdf': [
    '/strip-pdf-metadata',
    '/redact-pdf',
    '/bates-numbering',
    '/privilege-watermark-pdf',
  ],
  '/bates-numbering': [
    '/redact-pdf',
    '/merge-court-exhibits',
    '/exhibit-sticker-pdf',
    '/strip-pdf-metadata',
  ],
  '/strip-pdf-metadata': [
    '/redact-pdf',
    '/bates-numbering',
    '/exhibit-sticker-pdf',
    '/evidence-photo-prep',
  ],
  '/exhibit-sticker-pdf': [
    '/merge-court-exhibits',
    '/bates-numbering',
    '/redact-pdf',
    '/strip-pdf-metadata',
  ],
  '/sanitize-pdf-metadata': [
    '/strip-pdf-metadata',
    '/redact-pdf',
    '/evidence-photo-prep',
    '/bates-numbering',
  ],
  '/privilege-watermark-pdf': [
    '/bates-numbering',
    '/redact-pdf',
    '/strip-pdf-metadata',
    '/merge-court-exhibits',
  ],
  '/merge-court-exhibits': [
    '/bates-numbering',
    '/exhibit-sticker-pdf',
    '/redact-pdf',
    '/normalize-pdf-margins',
  ],
  '/split-discovery-pdf': [
    '/merge-court-exhibits',
    '/bates-stamp-pdf',
    '/normalize-pdf-margins',
    '/sanitize-pdf-metadata',
  ],
  '/normalize-pdf-margins': [
    '/bates-stamp-pdf',
    '/merge-court-exhibits',
    '/exhibit-sticker-pdf',
    '/sanitize-pdf-metadata',
  ],
  '/evidence-photo-prep': [
    '/bates-stamp-pdf',
    '/sanitize-pdf-metadata',
    '/merge-court-exhibits',
    '/exhibit-sticker-pdf',
  ],
  '/bates-stamp-court-exhibits': ['/merge-court-exhibits', '/redact-pdf', '/sanitize-pdf-metadata', '/normalize-pdf-margins'],
  '/redact-ssn-pii-pdf': ['/sanitize-pdf-metadata', '/bates-stamp-pdf', '/privilege-watermark-pdf', '/merge-court-exhibits'],
  '/hipaa-compliant-pdf-redaction': ['/sanitize-pdf-metadata', '/redact-pdf', '/bates-stamp-pdf', '/privilege-watermark-pdf'],
  '/remove-pdf-metadata-before-filing': ['/redact-pdf', '/bates-stamp-pdf', '/evidence-photo-prep', '/merge-court-exhibits'],
};

/**
 * Returns 4 contextual internal tool links for any route in the application (never self-linking).
 */
export function getContextualRelatedToolsForRoute(route: string): RelatedToolLink[] {
  const cleanRoute = route.replace(/\/+$/, '').toLowerCase() || '/';

  const targetPaths = CURATED_RELATED_ROUTES_BY_PATH[cleanRoute] || [
    '/bates-stamp-pdf',
    '/redact-pdf',
    '/merge-court-exhibits',
    '/sanitize-pdf-metadata',
  ];

  const resolved: RelatedToolLink[] = [];
  for (const p of targetPaths) {
    if (p === cleanRoute) continue;
    const entry = ALL_TOOLS_FLAT_MAP.get(p);
    if (entry) {
      resolved.push(entry);
    }
  }

  // Fallback fill if fewer than 4
  if (resolved.length < 4) {
    for (const fallback of CORE_LEGAL_TOOL_LINKS) {
      if (
        fallback.route !== cleanRoute &&
        !resolved.some((r) => r.route === fallback.route)
      ) {
        resolved.push(fallback);
        if (resolved.length >= 4) break;
      }
    }
  }

  return resolved.slice(0, 4);
}

/**
 * Returns a contextual 1-click workflow handoff link for the right-hand Processing Options card.
 */
export function getWorkflowHandoffForRoute(route: string): WorkflowHandoffLink {
  const cleanRoute = route.replace(/\/+$/, '').toLowerCase() || '/';
  const handoffByRoute: Record<string, WorkflowHandoffLink> = {
    '/exhibit-sticker-pdf': {
      label: 'Next Step: Merge Court Exhibits with Slip-Sheets →',
      title: 'Merge Court Exhibits',
      route: '/merge-court-exhibits',
    },
    '/merge-court-exhibits': {
      label: 'Next Step: Apply Sequential Bates Numbering →',
      title: 'Free Bates Numbering Tool',
      route: '/bates-numbering',
    },
    '/bates-numbering': {
      label: 'Next Step: Permanently Redact SSNs & Sensitive Text →',
      title: 'Redact PDF Client-Side',
      route: '/redact-pdf',
    },
    '/bates-stamp-pdf': {
      label: 'Next Step: Permanently Redact Sensitive Text →',
      title: 'Redact PDF Client-Side',
      route: '/redact-pdf',
    },
    '/redact-pdf': {
      label: 'Next Step: Strip Hidden PDF Metadata & XMP Data →',
      title: 'Strip PDF Metadata',
      route: '/strip-pdf-metadata',
    },
    '/redact-text-in-pdf': {
      label: 'Next Step: Strip Hidden PDF Metadata & XMP Data →',
      title: 'Strip PDF Metadata',
      route: '/strip-pdf-metadata',
    },
    '/strip-pdf-metadata': {
      label: 'Next Step: Stamp Privilege & Confidentiality Banners →',
      title: 'Privilege Watermark PDF',
      route: '/privilege-watermark-pdf',
    },
    '/sanitize-pdf-metadata': {
      label: 'Next Step: Apply Sequential Bates Numbering →',
      title: 'Bates Stamp PDF Tool',
      route: '/bates-stamp-pdf',
    },
    '/privilege-watermark-pdf': {
      label: 'Next Step: Strip Hidden PDF Metadata Before Filing →',
      title: 'Strip PDF Metadata',
      route: '/strip-pdf-metadata',
    },
    '/split-discovery-pdf': {
      label: 'Next Step: Apply Sequential Bates Numbering →',
      title: 'Bates Stamp PDF Tool',
      route: '/bates-stamp-pdf',
    },
    '/normalize-pdf-margins': {
      label: 'Next Step: Apply Sequential Bates Numbering →',
      title: 'Bates Stamp PDF Tool',
      route: '/bates-stamp-pdf',
    },
    '/evidence-photo-prep': {
      label: 'Next Step: Merge Court Exhibits with Slip-Sheets →',
      title: 'Merge Court Exhibits',
      route: '/merge-court-exhibits',
    },
  };

  if (handoffByRoute[cleanRoute]) {
    return handoffByRoute[cleanRoute];
  }

  const related = getContextualRelatedToolsForRoute(cleanRoute);
  const first = related[0] || CORE_LEGAL_TOOL_LINKS[0];
  return {
    label: `Next Step: Open ${first.label} →`,
    title: first.title,
    route: first.route,
  };
}

/**
 * Returns semantic breadcrumb items (Home -> Category Hub -> Active Tool) for any route.
 */
export function getBreadcrumbsForRoute(route: string): BreadcrumbItem[] {
  const cleanRoute = route.replace(/\/+$/, '').toLowerCase() || '/';
  const homeCrumb: BreadcrumbItem = {
    label: 'Home',
    title: 'LegalBates Home',
    route: '/',
  };

  if (cleanRoute === '/') {
    return [homeCrumb];
  }

  const entry = ALL_TOOLS_FLAT_MAP.get(cleanRoute);
  if (entry) {
    const group = FULL_INTERNAL_LINK_DIRECTORY.find(
      (g) => g.items.some((i) => i.route === cleanRoute)
    );
    const categoryHubRoute =
      group && group.hubRoute !== cleanRoute ? group.hubRoute : '/bates-stamp-pdf';
    return [
      homeCrumb,
      {
        label: entry.category || 'Legal PDF Tools',
        title: getDescriptiveLinkTitle(categoryHubRoute, entry.category || 'Legal PDF Tools'),
        route: categoryHubRoute,
      },
      {
        label: entry.label,
        title: entry.title,
        route: cleanRoute,
      },
    ];
  }

  const SPECIAL_BREADCRUMB_LABELS: Record<string, { category?: { label: string; route: string }; label: string }> = {
    '/guides': {
      label: 'Guides',
    },
    '/guides/how-to-add-bates-numbers-to-pdf': {
      category: { label: 'Guides', route: '/guides' },
      label: 'How to Add Bates Numbers to a PDF',
    },
    '/guides/bates-numbering-without-adobe-acrobat': {
      category: { label: 'Guides', route: '/guides' },
      label: 'Adobe Bates Numbering Alternative',
    },
    '/guides/why-black-boxes-fail-pdf-redaction': {
      category: { label: 'Guides', route: '/guides' },
      label: 'Why Black Boxes Fail in PDF Redaction',
    },
    '/guides/client-side-bates-stamping-vs-cloud-ediscovery': {
      category: { label: 'Guides', route: '/guides' },
      label: 'Client-Side Bates Stamping vs. Cloud E-Discovery',
    },
    '/guides/how-to-bates-stamp-a-pdf-for-court-exhibits': {
      category: { label: 'Guides', route: '/guides' },
      label: 'How to Bates Stamp a PDF for Court Exhibits',
    },
    '/guides/how-to-permanently-redact-ssns-and-phi-in-a-pdf': {
      category: { label: 'Guides', route: '/guides' },
      label: 'How to Permanently Redact SSNs and PHI in a PDF',
    },
    '/guides/pdf-metadata-removal-before-discovery-production': {
      category: { label: 'Guides', route: '/guides' },
      label: 'PDF Metadata Removal Before Discovery Production',
    },
    '/guides/how-client-side-redaction-works': {
      category: { label: 'Guides', route: '/guides' },
      label: 'How Client-Side PDF Redaction Works',
    },
    '/guides/bates-numbering-best-practices': {
      category: { label: 'Guides', route: '/guides' },
      label: 'Bates numbering best practices',
    },
    '/guides/bates-number-examples': {
      category: { label: 'Guides', route: '/guides' },
      label: 'Bates Numbering Examples & Formatting Guide',
    },
    '/guides/bates-numbering-machine-history': {
      category: { label: 'Guides', route: '/guides' },
      label: 'History of the Bates Numbering Machine (1891 to Digital)',
    },
    '/guides/adobe-acrobat-redaction-bates-alternative': {
      category: { label: 'Guides', route: '/guides' },
      label: 'Free Browser Alternative to Adobe Acrobat Pro',
    },
    '/guides/how-to-check-if-pdf-is-properly-redacted': {
      category: { label: 'Guides', route: '/guides' },
      label: 'How to Verify a PDF Is Permanently Redacted',
    },
    '/guides/malformed-pdf-structure': {
      category: { label: 'Guides', route: '/guides' },
      label: 'Malformed PDF Structure: Causes, Fixes, and Safe Repair Steps',
    },
    '/bates-numbering': {
      category: { label: 'Legal PDF Tools', route: '/bates-stamp-pdf' },
      label: 'Free Bates Numbering & Bates Stamping Tool',
    },
    '/redact-text-in-pdf': {
      category: { label: 'Legal PDF Tools', route: '/redact-pdf' },
      label: 'Redact Text in PDF Permanently (SSNs & PII)',
    },
    '/strip-pdf-metadata': {
      category: { label: 'Legal PDF Tools', route: '/sanitize-pdf-metadata' },
      label: 'Strip PDF Metadata & XMP Data',
    },
    '/exhibit-sticker-pdf': {
      category: { label: 'Legal PDF Tools', route: '/merge-court-exhibits' },
      label: 'PDF Exhibit Sticker & Court Stamp Tool',
    },
    '/tools/redact-medical-records-pdf': {
      category: { label: 'Legal PDF Tools', route: '/redact-pdf' },
      label: 'Redact medical records in PDF',
    },
    '/bates-stamp-court-exhibits': {
      category: { label: 'Legal PDF Tools', route: '/bates-stamp-pdf' },
      label: 'Bates Stamp Court Exhibits (EXH-0001)',
    },
    '/redact-ssn-pii-pdf': {
      category: { label: 'Legal PDF Tools', route: '/redact-pdf' },
      label: 'Permanent SSN & PII Redaction (Offline)',
    },
    '/hipaa-compliant-pdf-redaction': {
      category: { label: 'Legal PDF Tools', route: '/redact-pdf' },
      label: 'HIPAA Safe Harbor PDF Redaction',
    },
    '/remove-pdf-metadata-before-filing': {
      category: { label: 'Legal PDF Tools', route: '/sanitize-pdf-metadata' },
      label: 'Remove PDF Metadata Before Filing',
    },
    '/compare/legalbates-vs-smallpdf-sejda': {
      category: { label: 'Guides', route: '/guides' },
      label: 'LegalBates vs. Smallpdf & Sejda',
    },
    '/compare/adobe-acrobat-bates-stamping-alternative': {
      category: { label: 'Guides', route: '/guides' },
      label: 'Adobe Acrobat Bates Stamping Alternative',
    },
    '/compare/legalbates-vs-xodo-pdf-redaction': {
      category: { label: 'Guides', route: '/guides' },
      label: 'LegalBates vs. Xodo PDF Redaction',
    },
    '/court-exhibits': {
      category: { label: 'Legal PDF Tools', route: '/merge-court-exhibits' },
      label: 'Court Exhibit PDF Preparation',
    },
    '/discovery-productions': {
      category: { label: 'Legal PDF Tools', route: '/bates-stamp-pdf' },
      label: 'Discovery Production Bates Numbering',
    },
    '/redact-ssn-pii': {
      category: { label: 'Legal PDF Tools', route: '/redact-pdf' },
      label: 'Redact SSN and PII',
    },
    '/confidential-stamps': {
      category: { label: 'Legal PDF Tools', route: '/privilege-watermark-pdf' },
      label: 'Confidential Stamps & Protective Orders',
    },
    '/financial-redaction': {
      category: { label: 'Legal PDF Tools', route: '/redact-pdf' },
      label: 'Financial PDF Redaction',
    },
    '/hipaa-medical-records': {
      category: { label: 'Legal PDF Tools', route: '/redact-pdf' },
      label: 'HIPAA Medical Records Redaction',
    },
    '/about': { label: 'About LegalBates' },
    '/privacy': { label: 'Privacy Policy' },
    '/terms': { label: 'Terms of Use' },
    '/contact': { label: 'Contact Support' },
    '/tools': { label: 'All Legal PDF Tools Directory' },
    '/sitemap': { label: 'HTML Sitemap' },
  };

  if (SPECIAL_BREADCRUMB_LABELS[cleanRoute]) {
    const spec = SPECIAL_BREADCRUMB_LABELS[cleanRoute];
    return spec.category
      ? [
          homeCrumb,
          {
            label: spec.category.label,
            title: getDescriptiveLinkTitle(spec.category.route, spec.category.label),
            route: spec.category.route,
          },
          {
            label: spec.label,
            title: getDescriptiveLinkTitle(cleanRoute, spec.label),
            route: cleanRoute,
          },
        ]
      : [
          homeCrumb,
          {
            label: spec.label,
            title: getDescriptiveLinkTitle(cleanRoute, spec.label),
            route: cleanRoute,
          },
        ];
  }

  const fallbackLabel =
    cleanRoute
      .replace(/^\//, '')
      .replace(/\//g, ' ')
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim() || 'Legal PDF Tools';

  return [
    homeCrumb,
    {
      label: fallbackLabel,
      title: getDescriptiveLinkTitle(cleanRoute, fallbackLabel),
      route: cleanRoute,
    },
  ];
}

/**
 * Builds a Schema.org BreadcrumbList JSON-LD object for the given route.
 * Guarantees a meaningful top-level `name`, non-empty `ListItem.name`, and full canonical
 * `https://www.legalbates.com/...` `item` URL matching the page's canonical URL.
 */
export function buildBreadcrumbJsonLdForRoute(route: string): Record<string, unknown> {
  const cleanRoute = route.replace(/\/+$/, '').toLowerCase() || '/';
  const crumbs = getBreadcrumbsForRoute(cleanRoute);
  const canonicalUrl =
    cleanRoute === '/'
      ? 'https://www.legalbates.com/'
      : `https://www.legalbates.com${cleanRoute}`;
  const lastLabel = crumbs[crumbs.length - 1]?.label || 'Home';
  const breadcrumbName =
    cleanRoute === '/' ? 'LegalBates Home' : `LegalBates — ${lastLabel}`;

  return {
    '@type': 'BreadcrumbList',
    '@id': `${canonicalUrl}#breadcrumb`,
    name: breadcrumbName,
    itemListElement: crumbs.map((crumb, idx) => {
      const isLast = idx === crumbs.length - 1;
      const crumbPath = (crumb.route || '/').replace(/\/+$/, '').toLowerCase() || '/';
      const safeName = (crumb.label || (crumbPath === '/' ? 'Home' : 'Legal PDF Tools')).trim();
      return {
        '@type': 'ListItem',
        position: idx + 1,
        name: safeName,
        item: isLast
          ? canonicalUrl
          : crumbPath === '/'
          ? 'https://www.legalbates.com/'
          : `https://www.legalbates.com${crumbPath}`,
      };
    }),
  };
}
