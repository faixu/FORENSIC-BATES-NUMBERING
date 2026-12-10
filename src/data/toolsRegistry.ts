/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  isPdfImageToolRoute,
  MEGA_MENU_CATEGORIES,
  PDF_IMAGE_TOOL_ROUTES,
  PDF_IMAGE_TOOLS_SEO_REGISTRY,
  type MegaMenuCategoryGroup,
  type PdfImageToolRoute,
  type PdfImageToolSeoConfig,
} from '../utils/pdfImageUtilities';
import { getImageToolDefinition } from './imageToolsRegistry';

export interface RelatedToolLink {
  label: string;
  route: string;
  subtext: string;
  category: string;
}

export interface BreadcrumbItem {
  label: string;
  route: string;
}

export interface WorkflowHandoffLink {
  label: string;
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
 * Authoritative 48-route non-cannibalizing SEO keyword-to-route registry.
 */
export const ROUTE_SEO_KEYWORD_MAP: Record<string, RouteSeoKeywordEntry> = {
  '/': {
    route: '/',
    title: 'Free Online PDF Redactor & Bates Stamping Tool | LegalBates',
    h1: 'Free Online PDF Redactor & Bates Stamping Tool',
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
    title: 'Redact PDF Free Online — Permanent Burn-In | LegalBates',
    h1: 'Redact PDF Free Online — Permanent Client-Side PDF Redactor',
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
    title: 'Redact Text in PDF Permanently — Black Out SSNs | LegalBates',
    h1: 'Redact Text in PDF Permanently — Black Out SSNs & Sensitive Info',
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
    title: 'Free Bates Numbering & Stamping Tool for PDFs | LegalBates',
    h1: 'Free Bates Numbering & Bates Stamping Tool for PDFs',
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
    title: 'Strip PDF Metadata & XMP Data Free Locally | LegalBates',
    h1: 'Strip PDF Metadata, Author Info & XMP Streams Locally',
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
    title: 'Remove PDF Metadata & XMP Data Free Online | LegalBates',
    h1: 'Strip Hidden Metadata, XMP & Revision History from PDFs',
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
  ...Object.fromEntries(
    (
      [
        '/image-resizer',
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
      ] as PdfImageToolRoute[]
    ).map((route) => {
      const seo = PDF_IMAGE_TOOLS_SEO_REGISTRY[route];
      return [
        route,
        {
          route,
          title: seo.metaTitle,
          h1: seo.h1,
          primaryKeyword: seo.primaryKeyword,
          secondaryKeywords: seo.secondaryKeywords,
        },
      ];
    })
  ),
};

export function getSeoKeywordClusterForRoute(route: string): RouteSeoKeywordEntry | undefined {
  const cleanRoute = route.replace(/\/+$/, '').toLowerCase() || '/';
  return ROUTE_SEO_KEYWORD_MAP[cleanRoute];
}

export const CORE_LEGAL_TOOL_LINKS: RelatedToolLink[] = [
  {
    label: 'Bates Numbering & Stamping',
    route: '/bates-stamp-pdf',
    subtext: 'Sequential Bates prefixes, custom zero-padding & live margin preview',
    category: 'Discovery & Redaction',
  },
  {
    label: 'Permanent PDF Redaction (300 DPI)',
    route: '/redact-pdf',
    subtext: 'High-DPI rasterized flattening for SSN, HIPAA PHI & financial PII',
    category: 'Discovery & Redaction',
  },
  {
    label: 'Strip PDF Metadata & XMP',
    route: '/strip-pdf-metadata',
    subtext: 'Remove /Author, /Creator, /Producer, timestamps & Adobe XMP XML locally',
    category: 'Discovery & Redaction',
  },
  {
    label: 'Metadata & XMP Sanitization',
    route: '/sanitize-pdf-metadata',
    subtext: 'Purge hidden Author, Producer, XMP XML & PieceInfo dictionaries',
    category: 'Discovery & Redaction',
  },
  {
    label: 'Privilege & Confidentiality Stamps',
    route: '/privilege-watermark-pdf',
    subtext: 'Batch protective order, Attorneys’ Eyes Only & privilege banners',
    category: 'Discovery & Redaction',
  },
  {
    label: 'PDF Exhibit Sticker & Stamp',
    route: '/exhibit-sticker-pdf',
    subtext: 'Stamp EXHIBIT A-0001 court labels in top-right or bottom margin locally',
    category: 'Court Filing & Exhibits',
  },
  {
    label: 'Exhibit Merger & Slip-Sheets',
    route: '/merge-court-exhibits',
    subtext: 'Combine court exhibits with US Letter divider pages, TOC & bookmarks',
    category: 'Court Filing & Exhibits',
  },
  {
    label: 'Split Production by Bates & Bookmarks',
    route: '/split-discovery-pdf',
    subtext: 'Break large eDiscovery productions into individual Bates-named PDFs',
    category: 'Court Filing & Exhibits',
  },
  {
    label: 'Page Size & Margin Normalizer',
    route: '/normalize-pdf-margins',
    subtext: 'Standardize mixed scan dimensions to US Letter with safe Bates margins',
    category: 'Court Filing & Exhibits',
  },
  {
    label: 'Evidence Photo Prep & EXIF Stripper',
    route: '/evidence-photo-prep',
    subtext: 'Strip GPS/EXIF via HTML5 Canvas & build captioned photo exhibit PDFs',
    category: 'Court Filing & Exhibits',
  },
];

export const IMAGE_RESIZER_RELATED_TOOLS: RelatedToolLink[] = [
  {
    label: 'JPG / PNG to PDF',
    route: '/jpg-to-pdf',
    subtext: 'Convert resized JPG, PNG, and WebP images into a formatted US Letter or A4 PDF',
    category: 'Convert to PDF',
  },
  {
    label: 'PNG to JPG / WebP Converter',
    route: '/png-to-jpg',
    subtext: 'Batch convert transparent PNGs to JPG or WebP with custom background fill',
    category: 'Convert from PDF & Images',
  },
  {
    label: 'Evidence Photo Prep & EXIF Stripper',
    route: '/evidence-photo-prep',
    subtext: 'Build court photo exhibit PDFs with captions, Bates margins & stripped GPS tags',
    category: 'Court Filing & Exhibits',
  },
  {
    label: 'Compress PDF',
    route: '/compress-pdf',
    subtext: 'Reduce oversized PDF file sizes at 120, 180, or 250 DPI for court e-filing',
    category: 'Optimize & Repair',
  },
];

/**
 * Full categorized internal link directory covering all Legal, PDF, and Image tools.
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
  ...MEGA_MENU_CATEGORIES.map((group) => ({
    category: group.category,
    hubRoute: group.items[0]?.route || '/',
    items: group.items.map((item) => {
      const seo = (
        PDF_IMAGE_TOOLS_SEO_REGISTRY as Record<string, PdfImageToolSeoConfig | undefined>
      )[item.route];
      return {
        label: item.label,
        route: item.route,
        subtext:
          seo?.dropdownSubtext ||
          seo?.subtitle ||
          '300 DPI flattened PII & HIPAA redaction',
        category: group.category,
      };
    }),
  })),
  {
    category: 'PAGE SIZING & IMAGE-TO-PDF',
    hubRoute: '/resize-pdf',
    items: (['/resize-pdf', '/images-to-pdf'] as PdfImageToolRoute[]).map(
      (route) => {
        const seo = PDF_IMAGE_TOOLS_SEO_REGISTRY[route];
        return {
          label: seo.dropdownTitle,
          route,
          subtext: seo.dropdownSubtext,
          category: 'Page Sizing & Image-to-PDF',
        };
      }
    ),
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
  for (const route of ['/image-resizer', '/png-to-jpg'] as PdfImageToolRoute[]) {
    if (!map.has(route)) {
      const seo = PDF_IMAGE_TOOLS_SEO_REGISTRY[route];
      map.set(route, {
        label: seo.dropdownTitle,
        route,
        subtext: seo.dropdownSubtext,
        category: 'Image Utilities',
      });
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
    '/split-pdf',
    '/extract-pdf-pages',
    '/merge-court-exhibits',
    '/bates-stamp-pdf',
  ],
  '/normalize-pdf-margins': [
    '/resize-pdf',
    '/crop-pdf',
    '/bates-stamp-pdf',
    '/merge-court-exhibits',
  ],
  '/evidence-photo-prep': [
    '/jpg-to-pdf',
    '/bates-stamp-pdf',
    '/sanitize-pdf-metadata',
    '/merge-court-exhibits',
  ],
  '/image-resizer': ['/jpg-to-pdf', '/png-to-jpg', '/evidence-photo-prep', '/compress-pdf'],
  '/merge-pdf': ['/merge-court-exhibits', '/split-pdf', '/organize-pdf', '/compress-pdf'],
  '/split-pdf': ['/split-discovery-pdf', '/extract-pdf-pages', '/remove-pdf-pages', '/merge-pdf'],
  '/remove-pdf-pages': ['/extract-pdf-pages', '/organize-pdf', '/split-pdf', '/crop-pdf'],
  '/extract-pdf-pages': ['/split-pdf', '/remove-pdf-pages', '/organize-pdf', '/merge-pdf'],
  '/organize-pdf': ['/rotate-pdf', '/merge-pdf', '/remove-pdf-pages', '/add-page-numbers-pdf'],
  '/scan-to-pdf': ['/ocr-pdf', '/evidence-photo-prep', '/compress-pdf', '/bates-stamp-pdf'],
  '/compress-pdf': ['/resize-pdf', '/normalize-pdf-margins', '/pdf-to-pdfa', '/bates-stamp-pdf'],
  '/resize-pdf': ['/normalize-pdf-margins', '/compress-pdf', '/crop-pdf', '/bates-stamp-pdf'],
  '/repair-pdf': ['/pdf-to-pdfa', '/unlock-pdf', '/compress-pdf', '/sanitize-pdf-metadata'],
  '/ocr-pdf': ['/redact-pdf', '/scan-to-pdf', '/pdf-to-word', '/bates-numbering'],
  '/jpg-to-pdf': ['/images-to-pdf', '/evidence-photo-prep', '/bates-stamp-pdf', '/merge-court-exhibits'],
  '/images-to-pdf': ['/jpg-to-pdf', '/evidence-photo-prep', '/bates-stamp-pdf', '/merge-court-exhibits'],
  '/png-to-jpg': ['/image-resizer', '/jpg-to-pdf', '/pdf-to-jpg', '/evidence-photo-prep'],
  '/word-to-pdf': ['/pdf-to-word', '/merge-pdf', '/sign-pdf', '/pdf-to-pdfa'],
  '/powerpoint-to-pdf': ['/pdf-to-powerpoint', '/compress-pdf', '/merge-pdf', '/watermark-pdf'],
  '/excel-to-pdf': ['/pdf-to-excel', '/normalize-pdf-margins', '/bates-stamp-pdf', '/protect-pdf'],
  '/html-to-pdf': ['/pdf-to-markdown', '/word-to-pdf', '/crop-pdf', '/pdf-to-pdfa'],
  '/pdf-to-jpg': ['/jpg-to-pdf', '/extract-pdf-pages', '/evidence-photo-prep', '/bates-stamp-pdf'],
  '/pdf-to-word': ['/word-to-pdf', '/ocr-pdf', '/pdf-to-markdown', '/edit-pdf'],
  '/pdf-to-powerpoint': ['/powerpoint-to-pdf', '/pdf-to-jpg', '/extract-pdf-pages', '/compress-pdf'],
  '/pdf-to-excel': ['/excel-to-pdf', '/ocr-pdf', '/pdf-to-markdown', '/extract-pdf-pages'],
  '/pdf-to-pdfa': ['/repair-pdf', '/sanitize-pdf-metadata', '/compress-pdf', '/bates-stamp-pdf'],
  '/pdf-to-markdown': ['/html-to-pdf', '/pdf-to-word', '/ocr-pdf', '/compare-pdf'],
  '/rotate-pdf': ['/organize-pdf', '/normalize-pdf-margins', '/crop-pdf', '/merge-pdf'],
  '/add-page-numbers-pdf': ['/bates-stamp-pdf', '/merge-court-exhibits', '/watermark-pdf', '/organize-pdf'],
  '/watermark-pdf': ['/privilege-watermark-pdf', '/bates-stamp-pdf', '/protect-pdf', '/sign-pdf'],
  '/crop-pdf': ['/normalize-pdf-margins', '/resize-pdf', '/remove-pdf-pages', '/bates-stamp-pdf'],
  '/edit-pdf': ['/pdf-forms', '/sign-pdf', '/redact-pdf', '/watermark-pdf'],
  '/pdf-forms': ['/sign-pdf', '/edit-pdf', '/protect-pdf', '/sanitize-pdf-metadata'],
  '/sign-pdf': ['/pdf-forms', '/protect-pdf', '/bates-stamp-pdf', '/pdf-to-pdfa'],
  '/unlock-pdf': ['/protect-pdf', '/repair-pdf', '/sanitize-pdf-metadata', '/bates-stamp-pdf'],
  '/protect-pdf': ['/redact-pdf', '/sanitize-pdf-metadata', '/privilege-watermark-pdf', '/sign-pdf'],
  '/compare-pdf': ['/pdf-to-word', '/redact-pdf', '/merge-court-exhibits', '/bates-numbering'],
  '/translate-pdf': ['/pdf-to-word', '/ocr-pdf', '/word-to-pdf', '/compare-pdf'],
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
  if (cleanRoute === '/image-resizer') {
    return IMAGE_RESIZER_RELATED_TOOLS;
  }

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
    '/image-resizer': {
      label: 'Need a PDF? Open JPG / PNG to PDF Converter →',
      route: '/jpg-to-pdf',
    },
    '/jpg-to-pdf': {
      label: 'Need Exact Pixel Resize? Open Image Resizer →',
      route: '/image-resizer',
    },
    '/images-to-pdf': {
      label: 'Need Exact Pixel Resize? Open Image Resizer →',
      route: '/image-resizer',
    },
    '/png-to-jpg': {
      label: 'Need Pixel Scaling & KB Cap? Open Image Resizer →',
      route: '/image-resizer',
    },
    '/scan-to-pdf': {
      label: 'Need Searchable Text Layer? Open OCR PDF →',
      route: '/ocr-pdf',
    },
    '/merge-pdf': {
      label: 'Need Divider Slip-Sheets & TOC? Open Court Exhibit Merger →',
      route: '/merge-court-exhibits',
    },
    '/split-pdf': {
      label: 'Splitting eDiscovery Volumes? Open Bates Production Splitter →',
      route: '/split-discovery-pdf',
    },
    '/compress-pdf': {
      label: 'Need US Letter Safe Margins? Open Page Margin Normalizer →',
      route: '/normalize-pdf-margins',
    },
    '/resize-pdf': {
      label: 'Need Court Bates Margins? Open Page Margin Normalizer →',
      route: '/normalize-pdf-margins',
    },
    '/add-page-numbers-pdf': {
      label: 'Need Legal Bates Prefixes? Open Bates Numbering Suite →',
      route: '/bates-stamp-pdf',
    },
    '/watermark-pdf': {
      label: 'Need Protective Order Banners? Open Privilege Stamp Tool →',
      route: '/privilege-watermark-pdf',
    },
    '/ocr-pdf': {
      label: 'Need Permanent PII/HIPAA Redaction? Open 300-DPI Redactor →',
      route: '/redact-pdf',
    },
    '/exhibit-sticker-pdf': {
      label: 'Next Step: Merge Court Exhibits with Slip-Sheets →',
      route: '/merge-court-exhibits',
    },
    '/merge-court-exhibits': {
      label: 'Next Step: Apply Sequential Bates Numbering →',
      route: '/bates-numbering',
    },
    '/bates-numbering': {
      label: 'Next Step: Permanently Redact SSNs & Sensitive Text →',
      route: '/redact-pdf',
    },
    '/bates-stamp-pdf': {
      label: 'Next Step: Permanently Redact Sensitive Text →',
      route: '/redact-pdf',
    },
    '/redact-pdf': {
      label: 'Next Step: Strip Hidden PDF Metadata & XMP Data →',
      route: '/strip-pdf-metadata',
    },
    '/redact-text-in-pdf': {
      label: 'Next Step: Strip Hidden PDF Metadata & XMP Data →',
      route: '/strip-pdf-metadata',
    },
    '/strip-pdf-metadata': {
      label: 'Next Step: Stamp Privilege & Confidentiality Banners →',
      route: '/privilege-watermark-pdf',
    },
    '/privilege-watermark-pdf': {
      label: 'Next Step: Strip Hidden PDF Metadata Before Filing →',
      route: '/strip-pdf-metadata',
    },
    '/protect-pdf': {
      label: 'Need Hidden XMP & Author Scrubbing? Open Metadata Stripper →',
      route: '/strip-pdf-metadata',
    },
  };

  if (handoffByRoute[cleanRoute]) {
    return handoffByRoute[cleanRoute];
  }

  const related = getContextualRelatedToolsForRoute(cleanRoute);
  const first = related[0] || CORE_LEGAL_TOOL_LINKS[0];
  return {
    label: `Next Step: Open ${first.label} →`,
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
        label: entry.category || 'Legal Tools',
        route: categoryHubRoute,
      },
      {
        label: entry.label,
        route: cleanRoute,
      },
    ];
  }

  const imageTool = getImageToolDefinition(cleanRoute);
  if (imageTool) {
    return [
      homeCrumb,
      {
        label: `Image Tools (${imageTool.category})`,
        route: '/compress-image',
      },
      {
        label: imageTool.navLabel,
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
      category: { label: 'Legal Tools', route: '/bates-numbering' },
      label: 'Free Bates Numbering & Bates Stamping Tool',
    },
    '/redact-text-in-pdf': {
      category: { label: 'Legal Tools', route: '/redact-pdf' },
      label: 'Redact Text in PDF Permanently (SSNs & PII)',
    },
    '/strip-pdf-metadata': {
      category: { label: 'Legal Tools', route: '/strip-pdf-metadata' },
      label: 'Strip PDF Metadata & XMP Data',
    },
    '/exhibit-sticker-pdf': {
      category: { label: 'Legal Tools', route: '/merge-court-exhibits' },
      label: 'PDF Exhibit Sticker & Court Stamp Tool',
    },
    '/tools/redact-medical-records-pdf': {
      category: { label: 'Legal Tools', route: '/redact-pdf' },
      label: 'Redact medical records in PDF',
    },
    '/bates-stamp-court-exhibits': {
      category: { label: 'Legal Tools', route: '/bates-stamp-pdf' },
      label: 'Bates Stamp Court Exhibits (EXH-0001)',
    },
    '/redact-ssn-pii-pdf': {
      category: { label: 'Legal Tools', route: '/redact-pdf' },
      label: 'Permanent SSN & PII Redaction (Offline)',
    },
    '/hipaa-compliant-pdf-redaction': {
      category: { label: 'Legal Tools', route: '/redact-pdf' },
      label: 'HIPAA Safe Harbor PDF Redaction',
    },
    '/remove-pdf-metadata-before-filing': {
      category: { label: 'Legal Tools', route: '/sanitize-pdf-metadata' },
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
      category: { label: 'Legal Tools', route: '/merge-court-exhibits' },
      label: 'Court Exhibit PDF Preparation',
    },
    '/discovery-productions': {
      category: { label: 'Legal Tools', route: '/bates-stamp-pdf' },
      label: 'Discovery Production Bates Numbering',
    },
    '/redact-ssn-pii': {
      category: { label: 'Legal Tools', route: '/redact-pdf' },
      label: 'Redact SSN and PII',
    },
    '/confidential-stamps': {
      category: { label: 'Legal Tools', route: '/privilege-watermark-pdf' },
      label: 'Confidential Stamps & Protective Orders',
    },
    '/financial-redaction': {
      category: { label: 'Legal Tools', route: '/redact-pdf' },
      label: 'Financial PDF Redaction',
    },
    '/hipaa-medical-records': {
      category: { label: 'Legal Tools', route: '/redact-pdf' },
      label: 'HIPAA Medical Records Redaction',
    },
    '/about': { label: 'About LegalBates' },
    '/privacy': { label: 'Privacy Policy' },
    '/terms': { label: 'Terms of Use' },
    '/contact': { label: 'Contact Support' },
    '/sitemap': { label: 'HTML Sitemap' },
  };

  if (SPECIAL_BREADCRUMB_LABELS[cleanRoute]) {
    const spec = SPECIAL_BREADCRUMB_LABELS[cleanRoute];
    return spec.category
      ? [homeCrumb, spec.category, { label: spec.label, route: cleanRoute }]
      : [homeCrumb, { label: spec.label, route: cleanRoute }];
  }

  return [
    homeCrumb,
    {
      label:
        cleanRoute
          .replace(/^\//, '')
          .replace(/\//g, ' ')
          .replace(/-/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase())
          .trim() || 'Legal Tools',
      route: cleanRoute,
    },
  ];
}

/**
 * Builds a Schema.org BreadcrumbList JSON-LD object for the given route.
 * Guarantees every ListItem has a non-empty `name` and full canonical `https://www.legalbates.com/...` `item` URL.
 */
export function buildBreadcrumbJsonLdForRoute(route: string): Record<string, unknown> {
  const cleanRoute = route.replace(/\/+$/, '').toLowerCase() || '/';
  const crumbs = getBreadcrumbsForRoute(cleanRoute);
  return {
    '@type': 'BreadcrumbList',
    '@id': `https://www.legalbates.com${cleanRoute === '/' ? '/' : cleanRoute}#breadcrumb`,
    itemListElement: crumbs.map((crumb, idx) => {
      const crumbPath = (crumb.route || '/').replace(/\/+$/, '').toLowerCase() || '/';
      const safeName = (crumb.label || (crumbPath === '/' ? 'Home' : 'Legal Tools')).trim();
      return {
        '@type': 'ListItem',
        position: idx + 1,
        name: safeName,
        item:
          crumbPath === '/'
            ? 'https://www.legalbates.com/'
            : `https://www.legalbates.com${crumbPath}`,
      };
    }),
  };
}

export {
  isPdfImageToolRoute,
  MEGA_MENU_CATEGORIES,
  PDF_IMAGE_TOOL_ROUTES,
  PDF_IMAGE_TOOLS_SEO_REGISTRY,
  type MegaMenuCategoryGroup,
  type PdfImageToolRoute,
  type PdfImageToolSeoConfig,
};
