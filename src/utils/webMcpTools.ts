/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * WebMCP (navigator.modelContext) tool registration for in-browser AI agents.
 * Exposes structured, client-side LegalBates capabilities on page load:
 * - legalbates_list_tools: discover local legal PDF, redaction, court-filing, and guide routes
 * - legalbates_preview_bates_sequence: calculate sequential zero-padded Bates labels
 * - legalbates_get_bates_best_practices: retrieve FRCP 34 Bates formatting rules
 * - legalbates_navigate_to_tool: navigate the SPA directly to a LegalBates route
 */

import { clampPaddingDigits, formatBatesLabel } from './legalWorkflows';

export interface WebMcpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (args?: Record<string, unknown>) => Promise<Record<string, unknown>> | Record<string, unknown>;
}

export interface NavigatorModelContext {
  registerTool: (tool: WebMcpToolDefinition) => void;
  unregisterTool?: (name: string) => void;
}

declare global {
  interface Navigator {
    modelContext?: NavigatorModelContext;
  }
}

const CORE_TOOL_CATALOG = [
  {
    name: 'Bates Stamp PDF',
    category: 'legal',
    route: '/bates-stamp-pdf',
    url: 'https://www.legalbates.com/bates-stamp-pdf',
    description:
      'Apply sequential Bates numbers with custom prefixes, 3-8 digit zero-padding, safe margins, and Chain-of-Custody certificates 100% locally in the browser.',
  },
  {
    name: 'Permanent 300-DPI PDF Redaction',
    category: 'legal',
    route: '/redact-pdf',
    url: 'https://www.legalbates.com/redact-pdf',
    description:
      'Burn opaque black redactions into 300-DPI flattened pages so underlying SSN, PII, and financial text streams are permanently destroyed.',
  },
  {
    name: 'Redact Medical Records in PDF (HIPAA Offline)',
    category: 'legal',
    route: '/tools/redact-medical-records-pdf',
    url: 'https://www.legalbates.com/tools/redact-medical-records-pdf',
    description:
      'HIPAA-friendly, zero-upload local medical PDF redactor burning in PHI redactions (Patient Names, DOB, SSN, MRN) and stripping hidden metadata.',
  },
  {
    name: 'PDF Metadata & XMP Sanitizer',
    category: 'legal',
    route: '/sanitize-pdf-metadata',
    url: 'https://www.legalbates.com/sanitize-pdf-metadata',
    description:
      'Inspect and wipe Document Info (/Author, /Creator, /Producer, /Title, dates) and embedded XMP XML metadata streams before filing.',
  },
  {
    name: 'Court Exhibit Merger & Slip-Sheet Builder',
    category: 'legal',
    route: '/merge-court-exhibits',
    url: 'https://www.legalbates.com/merge-court-exhibits',
    description:
      'Combine court exhibits with auto-generated US Letter slip-sheets, cover index, PDF bookmarks, and continuous Bates numbering.',
  },
  {
    name: 'Normalize PDF Margins',
    category: 'legal',
    route: '/normalize-pdf-margins',
    url: 'https://www.legalbates.com/normalize-pdf-margins',
    description:
      'Standardize mixed scan page dimensions to US Letter with 32pt-36pt safe margins before applying Bates stamps.',
  },
  {
    name: 'Privilege & Confidentiality Stamps',
    category: 'legal',
    route: '/privilege-watermark-pdf',
    url: 'https://www.legalbates.com/privilege-watermark-pdf',
    description:
      'Apply CONFIDENTIAL, ATTORNEYS EYES ONLY, and court protective order legends across discovery PDFs locally.',
  },
  {
    name: 'Split Discovery PDF by Bates Range',
    category: 'legal',
    route: '/split-discovery-pdf',
    url: 'https://www.legalbates.com/split-discovery-pdf',
    description:
      'Split large multi-document discovery productions into individual exhibit PDFs locally in browser memory.',
  },
  {
    name: 'Evidence Photo Prep & EXIF Stripper',
    category: 'legal',
    route: '/evidence-photo-prep',
    url: 'https://www.legalbates.com/evidence-photo-prep',
    description:
      'Strip GPS/EXIF metadata from evidentiary photographs and compile Bates-ready exhibit sheets locally.',
  },
  {
    name: 'Bates Numbering Best Practices Guide',
    category: 'guides',
    route: '/guides/bates-numbering-best-practices',
    url: 'https://www.legalbates.com/guides/bates-numbering-best-practices',
    description:
      'FRCP 34 guide covering prefix conventions (SMITH-000001), 6-8 digit zero-padding, bottom-right safe margins, and Confidential/AEO legends.',
  },
];

const BATES_MATTER_STANDARDS: Record<
  string,
  {
    matterType: string;
    recommendedPrefix: string;
    paddingDigits: number;
    sampleRange: string;
    placement: string;
    confidentialityPlacement: string;
    fontGuidance: string;
  }
> = {
  civil_discovery: {
    matterType: 'Civil Discovery Production (FRCP 34)',
    recommendedPrefix: 'SMITH-',
    paddingDigits: 6,
    sampleRange: 'SMITH-000001 to SMITH-000500',
    placement: 'Bottom-right corner, 32pt-36pt (0.45"-0.50") safe margin',
    confidentialityPlacement: 'Bottom-left corner (CONFIDENTIAL)',
    fontGuidance: 'Helvetica or Courier 10pt solid black (#0F172A)',
  },
  court_exhibits: {
    matterType: 'Court Motion & Trial Exhibits',
    recommendedPrefix: 'EXH-A-',
    paddingDigits: 4,
    sampleRange: 'EXH-A-0001 to EXH-A-0045',
    placement: 'Bottom-right or top-right corner clear of native headers/footers',
    confidentialityPlacement: 'Top-left header or bottom-left footer',
    fontGuidance: 'Times-Roman or Helvetica 10pt-11pt',
  },
  medical_hipaa: {
    matterType: 'Medical Records & HIPAA Production',
    recommendedPrefix: 'MED-',
    paddingDigits: 6,
    sampleRange: 'MED-000001 to MED-000250',
    placement: 'Bottom-right corner applied AFTER 300-DPI burn-in PHI redaction',
    confidentialityPlacement: 'Bottom-left corner (CONFIDENTIAL - HIPAA PROTECTED)',
    fontGuidance: 'Helvetica 10pt solid black after raster flattening and XMP scrubbing',
  },
  mdl_enterprise: {
    matterType: 'Multi-Custodian Commercial / MDL Litigation',
    recommendedPrefix: 'ACME-LIT-',
    paddingDigits: 8,
    sampleRange: 'ACME-LIT-00000001 to ACME-LIT-00012500',
    placement: 'Bottom-right corner, 36pt safe margin on normalized US Letter pages',
    confidentialityPlacement: "Bottom-left corner (HIGHLY CONFIDENTIAL - ATTORNEYS' EYES ONLY)",
    fontGuidance: 'Courier or Helvetica 9pt-10pt fixed-width legible for OCR ingestion',
  },
};

export function createLegalBatesWebMcpTools(): WebMcpToolDefinition[] {
  return [
    {
      name: 'legalbates_list_tools',
      description:
        'List LegalBates 100% client-side, zero-upload browser legal e-discovery, Bates stamping, redaction, court-filing, and practice guide tools with canonical URLs.',
      inputSchema: {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            enum: ['all', 'legal', 'guides'],
            description: 'Optional category filter (defaults to "all").',
          },
        },
        additionalProperties: false,
      },
      execute: (args = {}) => {
        const category = typeof args.category === 'string' ? args.category.toLowerCase() : 'all';
        const items =
          category === 'all'
            ? CORE_TOOL_CATALOG
            : CORE_TOOL_CATALOG.filter((item) => item.category === category);
        return {
          provider: 'LegalBates (https://www.legalbates.com)',
          privacyArchitecture: '100% client-side browser execution (zero server uploads, 50MB max)',
          count: items.length,
          tools: items,
        };
      },
    },
    {
      name: 'legalbates_preview_bates_sequence',
      description:
        'Preview sequential zero-padded Bates numbers for a PDF discovery production or court exhibit range using LegalBates formatting rules.',
      inputSchema: {
        type: 'object',
        properties: {
          prefix: {
            type: 'string',
            description: 'Bates prefix such as "SMITH-", "EXH-", or "PROD-".',
          },
          suffix: {
            type: 'string',
            description: 'Optional suffix such as "-CONF" or "-REV".',
          },
          startNumber: {
            type: 'integer',
            minimum: 1,
            description: 'Starting sequence integer (default: 1).',
          },
          padding: {
            type: 'integer',
            minimum: 3,
            maximum: 8,
            description: 'Zero-padding digit width between 3 and 8 (default: 6).',
          },
          pageCount: {
            type: 'integer',
            minimum: 1,
            maximum: 100000,
            description: 'Total pages to compute range for (default: 5).',
          },
        },
        required: ['prefix'],
        additionalProperties: false,
      },
      execute: (args = {}) => {
        const prefix = typeof args.prefix === 'string' ? args.prefix : 'EXH-';
        const suffix = typeof args.suffix === 'string' ? args.suffix : '';
        const startNumber = Math.max(1, Math.floor(Number(args.startNumber) || 1));
        const padding = clampPaddingDigits(Number(args.padding) || 6);
        const pageCount = Math.max(1, Math.min(100000, Math.floor(Number(args.pageCount) || 5)));

        const config = { prefix, suffix, startNumber, padding };
        const firstLabel = formatBatesLabel(config, 0);
        const lastLabel = formatBatesLabel(config, pageCount - 1);
        const sampleCount = Math.min(pageCount, 5);
        const sampleLabels = Array.from({ length: sampleCount }, (_, idx) =>
          formatBatesLabel(config, idx)
        );

        return {
          firstBates: firstLabel,
          lastBates: lastLabel,
          range: `${firstLabel}..${lastLabel}`,
          pageCount,
          paddingDigits: padding,
          sampleLabels,
          launchToolUrl: 'https://www.legalbates.com/bates-stamp-pdf',
        };
      },
    },
    {
      name: 'legalbates_get_bates_best_practices',
      description:
        'Return standardized legal Bates numbering conventions (prefix, zero-padding, margin placement, and Confidential/AEO rules) for a litigation matter type.',
      inputSchema: {
        type: 'object',
        properties: {
          matterType: {
            type: 'string',
            enum: ['civil_discovery', 'court_exhibits', 'medical_hipaa', 'mdl_enterprise'],
            description: 'Litigation production type (defaults to "civil_discovery").',
          },
        },
        additionalProperties: false,
      },
      execute: (args = {}) => {
        const key =
          typeof args.matterType === 'string' && args.matterType in BATES_MATTER_STANDARDS
            ? args.matterType
            : 'civil_discovery';
        return {
          ...BATES_MATTER_STANDARDS[key],
          guideUrl: 'https://www.legalbates.com/guides/bates-numbering-best-practices',
        };
      },
    },
    {
      name: 'legalbates_navigate_to_tool',
      description:
        'Navigate the current LegalBates browser page directly to a specific tool or practice guide route.',
      inputSchema: {
        type: 'object',
        properties: {
          route: {
            type: 'string',
            description:
              'Relative LegalBates path such as "/bates-stamp-pdf", "/redact-pdf", "/tools/redact-medical-records-pdf", "/sanitize-pdf-metadata", or "/guides/bates-numbering-best-practices".',
          },
        },
        required: ['route'],
        additionalProperties: false,
      },
      execute: (args = {}) => {
        const rawRoute = typeof args.route === 'string' ? args.route.trim() : '/';
        const normalizedRoute = rawRoute.startsWith('/') ? rawRoute : `/${rawRoute}`;
        if (typeof window !== 'undefined' && window.history?.pushState) {
          window.history.pushState({}, '', normalizedRoute);
          window.dispatchEvent(new PopStateEvent('popstate'));
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return {
          navigated: true,
          route: normalizedRoute,
          canonicalUrl:
            normalizedRoute === '/'
              ? 'https://www.legalbates.com/'
              : `https://www.legalbates.com${normalizedRoute}`,
        };
      },
    },
  ];
}

let webMcpRegistered = false;

/**
 * Registers LegalBates WebMCP tools via navigator.modelContext.registerTool() on page load
 * whenever running in a WebMCP-enabled browser or autonomous agent context.
 */
export function registerLegalBatesWebMcpTools(
  modelContextOverride?: NavigatorModelContext | null
): number {
  const ctx =
    modelContextOverride !== undefined
      ? modelContextOverride
      : typeof navigator !== 'undefined'
      ? navigator.modelContext
      : undefined;

  if (!ctx || typeof ctx.registerTool !== 'function') {
    return 0;
  }

  // Prevent duplicate registration on the global navigator.modelContext while still allowing isolated test overrides
  if (modelContextOverride === undefined && webMcpRegistered) {
    return 0;
  }

  const tools = createLegalBatesWebMcpTools();
  let registeredCount = 0;

  for (const tool of tools) {
    try {
      ctx.registerTool(tool);
      registeredCount += 1;
    } catch {
      // Ignore individual tool registration failure if already registered by host
    }
  }

  if (modelContextOverride === undefined && registeredCount > 0) {
    webMcpRegistered = true;
  }

  return registeredCount;
}
