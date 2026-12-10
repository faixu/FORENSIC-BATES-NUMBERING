/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dedicated 600–900 word editorial landing documentation & contextual "Next Step in Workflow"
 * cross-linking for the flagship high-intent LegalBates tool routes:
 * - /redact-pdf
 * - /redact-text-in-pdf
 * - /bates-numbering
 * - /strip-pdf-metadata
 * - /exhibit-sticker-pdf
 * - /merge-court-exhibits
 * - /privilege-watermark-pdf
 *
 * Strictly follows Swiss / Nordic Editorial guardrails:
 * warm off-white page ground (#F9F9F8), pure white cards (#FFFFFF), 1px solid #E2E8F0 borders,
 * crisp #0F172A typography, IBM Plex Mono tabular-nums specs, zero static pills, zero dark gradients.
 */

import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  HelpCircle,
  Layers,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { getProofAndTrustForRoute, getRouteSeoPageDefinition } from '../data/seoRoutesRegistry';

export type HighIntentToolRoute =
  | '/redact-pdf'
  | '/redact-text-in-pdf'
  | '/bates-numbering'
  | '/strip-pdf-metadata'
  | '/exhibit-sticker-pdf'
  | '/merge-court-exhibits'
  | '/privilege-watermark-pdf';

export const HIGH_INTENT_TOOL_ROUTES: readonly HighIntentToolRoute[] = [
  '/redact-pdf',
  '/redact-text-in-pdf',
  '/bates-numbering',
  '/strip-pdf-metadata',
  '/exhibit-sticker-pdf',
  '/merge-court-exhibits',
  '/privilege-watermark-pdf',
];

export function isHighIntentToolRoute(route: string): route is HighIntentToolRoute {
  return (HIGH_INTENT_TOOL_ROUTES as readonly string[]).includes(route);
}

interface WorkflowPipelineStep {
  stepNumber: string;
  label: string;
  route: string;
  shortNote: string;
}

const LITIGATION_WORKFLOW_PIPELINE: readonly WorkflowPipelineStep[] = [
  {
    stepNumber: '01',
    label: 'Exhibit Sticker',
    route: '/exhibit-sticker-pdf',
    shortNote: 'Label EXHIBIT A-0001 tabs',
  },
  {
    stepNumber: '02',
    label: 'Merge Exhibits',
    route: '/merge-court-exhibits',
    shortNote: 'Combine binder & slip-sheets',
  },
  {
    stepNumber: '03',
    label: 'Bates Numbering',
    route: '/bates-numbering',
    shortNote: 'Stamp sequential PLTF-000001',
  },
  {
    stepNumber: '04',
    label: 'Permanent Redaction',
    route: '/redact-pdf',
    shortNote: 'Burn-in raster PII blackout',
  },
  {
    stepNumber: '05',
    label: 'Strip Metadata',
    route: '/strip-pdf-metadata',
    shortNote: 'Purge /Author & XMP XML',
  },
];

interface NextStepRecommendation {
  nextRoute: string;
  nextLabel: string;
  rationale: string;
}

function getContextualNextStep(route: string): NextStepRecommendation {
  const clean = route.replace(/\/+$/, '').toLowerCase() || '/';
  const map: Record<string, NextStepRecommendation> = {
    '/exhibit-sticker-pdf': {
      nextRoute: '/merge-court-exhibits',
      nextLabel: 'Merge Court Exhibits & Slip-Sheets',
      rationale:
        'Once individual PDFs carry Exhibit A/B labels, combine them into a single filing binder with US Letter divider pages and bookmarks.',
    },
    '/merge-court-exhibits': {
      nextRoute: '/bates-numbering',
      nextLabel: 'Apply Sequential Bates Numbering',
      rationale:
        'Stamp continuous PLTF-000001 or EXH-0001 Bates identifiers across every page of your merged court exhibit binder.',
    },
    '/bates-numbering': {
      nextRoute: '/redact-pdf',
      nextLabel: 'Permanently Redact SSNs & Sensitive PII',
      rationale:
        'Before serving discovery or e-filing on PACER/CM-ECF, burn in permanent raster redactions over Social Security numbers and confidential terms.',
    },
    '/bates-stamp-pdf': {
      nextRoute: '/redact-pdf',
      nextLabel: 'Permanently Redact Sensitive Text',
      rationale:
        'Verify whether any stamped pages expose FRCP Rule 5.2 identifiers and flatten sensitive regions permanently in your browser.',
    },
    '/redact-pdf': {
      nextRoute: '/strip-pdf-metadata',
      nextLabel: 'Strip Hidden PDF Metadata & XMP Data',
      rationale:
        'Run a final metadata scrub to confirm zero /Author, /Creator, /Producer, timestamps, or Adobe XMP packets remain in your exported PDF.',
    },
    '/redact-text-in-pdf': {
      nextRoute: '/strip-pdf-metadata',
      nextLabel: 'Strip Hidden PDF Metadata & XMP Data',
      rationale:
        'After blacking out SSNs and account numbers, verify all hidden Document Info and XMP metadata fields are completely empty.',
    },
    '/strip-pdf-metadata': {
      nextRoute: '/privilege-watermark-pdf',
      nextLabel: 'Add Privilege & Confidentiality Banners',
      rationale:
        'Need Protective Order legends before serving opposing counsel? Stamp CONFIDENTIAL or ATTORNEYS’ EYES ONLY headers across every page.',
    },
    '/sanitize-pdf-metadata': {
      nextRoute: '/privilege-watermark-pdf',
      nextLabel: 'Add Privilege & Confidentiality Banners',
      rationale:
        'Apply non-obstructive Protective Order confidentiality legends locally before delivering your sanitized discovery PDF.',
    },
    '/privilege-watermark-pdf': {
      nextRoute: '/strip-pdf-metadata',
      nextLabel: 'Strip Hidden PDF Metadata Before Filing',
      rationale:
        'Finish your production by purging drafting history, /Author names, and embedded XMP XML packets from your stamped documents.',
    },
    '/split-discovery-pdf': {
      nextRoute: '/bates-numbering',
      nextLabel: 'Apply Sequential Bates Numbering',
      rationale:
        'Re-number extracted discovery exhibits sequentially with custom party prefixes and 6-digit zero-padding.',
    },
    '/normalize-pdf-margins': {
      nextRoute: '/bates-numbering',
      nextLabel: 'Apply Sequential Bates Numbering',
      rationale:
        'With uniform US Letter dimensions and 32pt safe margins established, stamp crisp Bates numbers without text overlap.',
    },
    '/evidence-photo-prep': {
      nextRoute: '/exhibit-sticker-pdf',
      nextLabel: 'Add Digital Court Exhibit Stickers',
      rationale:
        'Stamp EXHIBIT A-0001 labels onto your EXIF-scrubbed photo exhibit PDF before merging into your motion packet.',
    },
  };

  return (
    map[clean] || {
      nextRoute: '/redact-pdf',
      nextLabel: 'Permanently Redact Sensitive Text',
      rationale:
        'Move seamlessly from Bates stamping to permanent burn-in raster redaction and metadata scrubbing—all locally in your browser.',
    }
  );
}

interface WorkflowNextStepBannerProps {
  currentRoute: string;
  onNavigateToRoute: (route: string) => void;
}

export const WorkflowNextStepBanner: React.FC<WorkflowNextStepBannerProps> = ({
  currentRoute,
  onNavigateToRoute,
}) => {
  const clean = currentRoute.replace(/\/+$/, '').toLowerCase() || '/';
  const nextStep = getContextualNextStep(clean);

  const navigate = (e: React.MouseEvent<HTMLAnchorElement>, target: string) => {
    e.preventDefault();
    onNavigateToRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section
      aria-label="Next Step in Litigation Document Workflow"
      data-testid="workflow-next-step-banner"
      className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-7 shadow-2xs space-y-5"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
            Next Step in Workflow
          </p>
          <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] tracking-tight">
            {nextStep.nextLabel}
          </h2>
          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed max-w-2xl">
            {nextStep.rationale}
          </p>
        </div>
        <a
          href={nextStep.nextRoute}
          onClick={(e) => navigate(e, nextStep.nextRoute)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 transition-colors shrink-0 whitespace-nowrap"
        >
          <span>Continue to Next Step</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </a>
      </div>

      {/* 5-Stage Litigation Pipeline Strip */}
      <nav aria-label="Litigation Document Preparation Pipeline">
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {LITIGATION_WORKFLOW_PIPELINE.map((stage) => {
            const isActive =
              stage.route === clean ||
              (stage.route === '/bates-numbering' && clean === '/bates-stamp-pdf') ||
              (stage.route === '/redact-pdf' && clean === '/redact-text-in-pdf') ||
              (stage.route === '/strip-pdf-metadata' && clean === '/sanitize-pdf-metadata');
            const isRecommendedNext = stage.route === nextStep.nextRoute;

            return (
              <li key={stage.route}>
                <a
                  href={stage.route}
                  onClick={(e) => navigate(e, stage.route)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`block h-full p-3.5 rounded-xl border transition-colors ${
                    isActive
                      ? 'bg-[#F9F9F8] border-[#0F172A]'
                      : isRecommendedNext
                      ? 'bg-blue-50/50 border-[#2563EB] hover:bg-blue-50'
                      : 'bg-[#F9F9F8] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono font-semibold">
                    <span className={isRecommendedNext ? 'text-[#2563EB]' : 'text-[#64748B]'}>
                      STEP {stage.stepNumber}
                    </span>
                    {isActive && <span className="text-[#0F172A]">CURRENT</span>}
                    {!isActive && isRecommendedNext && (
                      <span className="text-[#2563EB]">NEXT →</span>
                    )}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-[#0F172A] mt-1">
                    {stage.label}
                  </div>
                  <div className="text-[11px] text-[#475569] mt-0.5 leading-snug">
                    {stage.shortNote}
                  </div>
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
    </section>
  );
};

interface HighIntentSectionBlock {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

interface ComparisonRow {
  criterion: string;
  unsafeOrDesktop: string;
  legalBates: string;
}

interface SpecCardItem {
  title: string;
  metric: string;
  detail: string;
}

interface HighIntentLandingContent {
  eyebrow: string;
  howToHeading: string;
  howToIntro: string;
  howToSteps: Array<{ stepTitle: string; detail: string }>;
  visualMode: 'redaction-comparison' | 'blur-vs-burn' | 'spec-grid';
  specEyebrow?: string;
  specHeading?: string;
  specCards?: SpecCardItem[];
  comparisonHeading: string;
  comparisonColA: string;
  comparisonColB: string;
  comparisonRows: ComparisonRow[];
  editorialSections: HighIntentSectionBlock[];
  relatedGuides: Array<{ route: string; anchorText: string; summary: string }>;
}

const HIGH_INTENT_CONTENT_BY_ROUTE: Record<HighIntentToolRoute, HighIntentLandingContent> = {
  '/redact-pdf': {
    eyebrow: 'Redact PDF Free Online · Permanent Burn-In Raster Engine (pdfjs-dist + pdf-lib)',
    howToHeading: 'How to Redact a PDF Online Free Without Uploading Files',
    howToIntro:
      'Redact PDF files online free directly inside your local browser memory using pdfjs-dist for high-DPI canvas rendering and pdf-lib for clean document reconstruction—files never leave your device.',
    howToSteps: [
      {
        stepTitle: '1. Drop Your PDF Locally into Browser Memory',
        detail:
          'Load any court filing, medical record, contract, or discovery exhibit up to 50MB to redact PDF pages locally. Confirm in Chrome DevTools (Network tab) that 0 bytes of document payload are sent to any server.',
      },
      {
        stepTitle: '2. Stage Manual Boxes or Run Automated PII Pattern Scans',
        detail:
          'Click and drag directly on the live PDF canvas to cover sensitive paragraphs, signatures, or tables, or trigger one-click detection for US SSNs, emails, phone numbers, financial accounts, and HIPAA Safe Harbor identifiers.',
      },
      {
        stepTitle: '3. Flatten Pages into Permanent Burn-In Raster Output',
        detail:
          'On export, LegalBates renders each redacted page onto an offscreen HTML5 Canvas at high print DPI, burns solid #000000 black pixels over every staged rectangle, and rebuilds a fresh PDF with zero underlying text layer.',
      },
      {
        stepTitle: '4. Strip Metadata & Re-Run OCR If You Need Searchable Text',
        detail:
          'Keep metadata sanitization enabled to purge /Author, /Creator, /Producer, timestamps, and XMP XML packets. Always verify redacted files before filing, and re-run OCR via our OCR PDF tool if selectable text is needed afterward.',
      },
    ],
    visualMode: 'redaction-comparison',
    comparisonHeading: 'Black Box Overlay (Unsafe) vs. Redact PDF Free with Permanent Burn-In Raster',
    comparisonColA: 'Black Box Overlay / Drawing Tool (Unsafe)',
    comparisonColB: 'LegalBates Permanent Burn-In Raster (Safe)',
    comparisonRows: [
      {
        criterion: 'Underlying PDF Text Stream',
        unsafeOrDesktop: 'Intact — hidden text remains selectable via Ctrl+A / Ctrl+C and searchable via Ctrl+F.',
        legalBates: 'Destroyed — page is rasterized via pdfjs-dist onto HTML5 Canvas and rebuilt cleanly with pdf-lib.',
      },
      {
        criterion: 'Annotation & Layer Removal',
        unsafeOrDesktop: 'Black rectangle lives as a removable /Annots object that opposing counsel can delete in seconds.',
        legalBates: 'Zero annotation objects remain; solid #000000 pixels are fused permanently into the page bitmap.',
      },
      {
        criterion: 'Document Info & XMP Metadata',
        unsafeOrDesktop: 'Retains original /Author, firm software history, /CreationDate, and embedded XMP XML.',
        legalBates: 'Purges Document Info keys, XMP /Metadata stream, and /PieceInfo automatically on export.',
      },
      {
        criterion: 'Searchability Trade-Off',
        unsafeOrDesktop: 'Remains searchable because underlying sensitive text was never actually deleted.',
        legalBates: 'Becomes non-searchable due to raster flattening—re-run OCR via our OCR PDF tool if selectable text is needed.',
      },
      {
        criterion: 'Cloud Server Exposure',
        unsafeOrDesktop: 'Many free online PDF editors upload raw confidential documents to remote cloud servers.',
        legalBates: 'Core PDF tools run locally in browser memory—files never leave your device.',
      },
    ],
    editorialSections: [
      {
        heading: 'Why Redact PDF Online with Burn-In Flattening Instead of Black Box Overlays?',
        paragraphs: [
          'Every year, court filings, regulatory disclosures, and FOIA releases leak confidential client data because someone attempted to redact a PDF by drawing an opaque black shape over sensitive text in a standard PDF viewer or word processor. In the PDF specification (ISO 32000), a shape annotation or filled path sits in a separate drawing instruction above the character glyphs in the page /Contents stream. Even when the screen displays solid black, anyone who presses Ctrl+A, copies to Notepad, or runs pdftotext recovers every concealed word verbatim.',
          'LegalBates helps teams comply with redaction requirements under FRCP Rule 5.2, GDPR, and HIPAA by flattening pages and stripping metadata—always verify redacted files before filing. Rather than appending a removable black rectangle on top of intact text, our local engine uses pdfjs-dist to rasterize redacted pages onto an HTML5 Canvas at print-grade resolution, paints solid opaque black pixels directly over every redaction coordinate, and uses pdf-lib to construct a fresh PDF document containing only the flattened page images.',
        ],
      },
      {
        heading: 'Raster Redaction Trade-Off: Non-Searchable Output & Post-Redaction OCR',
        paragraphs: [
          'Because pages are flattened into high-DPI images to permanently destroy underlying text streams, redacted PDFs become non-searchable. That architectural trade-off is intentional: removing the original character stream and font tables ensures zero concealed text remains hidden beneath a redaction box.',
          'Need selectable text after redaction? Re-run OCR on your redacted file using our OCR PDF tool (/ocr-pdf). Running local browser OCR after flattening generates a clean text layer only for the remaining visible words—never for the burned-in black redaction zones.',
        ],
      },
      {
        heading: 'Redact PDF Free in Your Browser: Verify Local Execution Yourself',
        paragraphs: [
          'Uploading unredacted Social Security numbers, privileged attorney-client correspondence, or patient medical charts to an unknown web server creates an immediate confidentiality risk before redaction even begins. LegalBates moves the entire redaction pipeline directly into your workstation browser using JavaScript, WebAssembly, pdfjs-dist, and pdf-lib.',
          'You do not have to take our privacy architecture on faith: load /redact-pdf, open your browser Developer Tools Network tab (or disconnect Wi-Fi completely), drop a PDF, apply redactions, and download the flattened file. You will observe zero outbound file uploads and zero remote storage.',
        ],
        bullets: [
          'Redact PDF free up to 50MB locally with zero accounts, zero watermarks, and zero daily document limits.',
          'Combines automated regex detection (US SSNs, EINs, phone numbers, email addresses, financial accounts, HIPAA Safe Harbor patterns) with freehand manual blackout rectangles.',
          'Always verify your exported PDF using Ctrl+A / Ctrl+C and Ctrl+F before filing on PACER/CM-ECF or producing in discovery.',
        ],
      },
    ],
    relatedGuides: [
      {
        route: '/ocr-pdf',
        anchorText: 'OCR PDF — Restore Searchable Text After Redaction',
        summary: 'Re-run local browser OCR on your flattened redacted PDF if you need selectable, searchable text.',
      },
      {
        route: '/guides/how-to-check-if-pdf-is-properly-redacted',
        anchorText: 'How to Verify a PDF Is Permanently Redacted (4-Step Checklist)',
        summary: 'Run the 4-step verification protocol before e-filing or serving discovery.',
      },
      {
        route: '/strip-pdf-metadata',
        anchorText: 'Strip PDF Metadata & XMP Data Locally',
        summary: 'Purge hidden /Author, /Creator, timestamps, and Adobe XMP packets from legal PDFs.',
      },
    ],
  },

  '/redact-text-in-pdf': {
    eyebrow: 'SSN, EIN & Sensitive Text Blackout · Permanent Raster Burn-In',
    howToHeading: 'How to Permanently Black Out SSNs, Addresses & Sensitive Text in a PDF',
    howToIntro:
      'Designed specifically for FRCP Rule 5.2 privacy redactions, tax returns, bank statements, and HR records—running 100% locally in your browser with pdfjs-dist and pdf-lib.',
    howToSteps: [
      {
        stepTitle: '1. Open Your PDF with SSN & PII Detection Pre-Enabled',
        detail:
          'Drop your PDF into the workspace above. Redaction mode opens pre-focused on Social Security numbers, Taxpayer IDs, phone numbers, email addresses, and street/account identifiers.',
      },
      {
        stepTitle: '2. Run Pattern Scan or Draw Custom Blackout Boxes Over Text',
        detail:
          'Click the automated PII scan to locate formatted SSNs (XXX-XX-XXXX), account numbers, and emails across every page, then click-and-drag manual blackout boxes over names, dates of birth, or home addresses.',
      },
      {
        stepTitle: '3. Burn Solid Black Pixels Permanently into Flattened Pages',
        detail:
          'Export triggers high-DPI canvas rasterization via pdfjs-dist, overwriting every pixel inside each blackout rectangle with solid #000000 black and discarding the original PDF text stream inside pdf-lib.',
      },
      {
        stepTitle: '4. Confirm Zero Recoverable Text with Ctrl+F & Copy-Paste',
        detail:
          'Open the downloaded PDF and try searching for the redacted SSN or highlighting the blacked-out region—zero characters remain in the document stream or XMP metadata.',
      },
    ],
    visualMode: 'blur-vs-burn',
    comparisonHeading: 'Why Blurring or Pixelating Text in a PDF Fails vs. Solid Permanent Burn-In',
    comparisonColA: 'Blurring / Pixelating / Marker Tool (Reversible)',
    comparisonColB: 'Solid Permanent Burn-In Redaction (Irreversible)',
    comparisonRows: [
      {
        criterion: 'Mathematical Reversibility',
        unsafeOrDesktop: 'Gaussian blur and mosaic pixelation preserve luminance averages; tools like Depix reconstruct digits and SSNs.',
        legalBates: 'Solid #000000 pixel replacement destroys 100% of pixel entropy—mathematically impossible to reverse.',
      },
      {
        criterion: 'Copy-Paste & Searchable Text',
        unsafeOrDesktop: 'Highlighter/marker blackouts and image-blur overlays often leave the underlying PDF text layer intact.',
        legalBates: 'Original vector text layer is completely stripped during pdfjs-dist + pdf-lib raster reconstruction.',
      },
      {
        criterion: 'Character Width & Kerning Leakage',
        unsafeOrDesktop: 'Blurred text reveals exact word length, ascenders, and digit count—aiding brute-force guessing.',
        legalBates: 'Solid blackout rectangles mask exact character geometry and spacing completely.',
      },
      {
        criterion: 'FRCP Rule 5.2 & Court Standards',
        unsafeOrDesktop: 'Courts reject blurred or translucent redactions as non-compliant privacy failures.',
        legalBates: 'Produces opaque, court-accepted solid black redactions with sanitized Document Info & XMP metadata.',
      },
    ],
    editorialSections: [
      {
        heading: 'Why You Must Never Blur or Pixelate SSNs, EINs, or Account Numbers',
        paragraphs: [
          'When people search how to blur text in a PDF or hide sensitive numbers on a tax form, bank statement, or court exhibit, many reach for an image blur filter, mosaic pixelation brush, or black marker annotation. Security researchers have repeatedly demonstrated that both Gaussian blur and blocky pixelation are reversible—especially on fixed-format numeric strings like 9-digit Social Security numbers, 9-digit EINs, credit card digits, and standard monospace or sans-serif PDF fonts.',
          'Because blurring computes a deterministic mathematical average of neighboring pixels, deconvolution algorithms and dictionary-matching tools can test candidate digits against the blurred output until the pixel block matches. Even worse, applying a semi-transparent black highlighter or drawing tool in macOS Preview or a basic PDF editor frequently leaves the underlying text searchable and selectable underneath the dark stroke.',
        ],
      },
      {
        heading: 'How Permanent Client-Side Burn-In Helps Prevent Un-Redaction Leaks',
        paragraphs: [
          'LegalBates helps teams comply with redaction requirements under FRCP Rule 5.2, GDPR, and HIPAA by flattening pages and stripping metadata—always verify redacted files before filing. When you export a redacted PDF, LegalBates renders each affected page to pixels on an offscreen HTML5 Canvas, replaces every pixel inside your blackout zones with solid #000000 RGB(0,0,0), and writes a clean new PDF document with zero leftover text operators, zero hidden form fields, and zero XMP metadata.',
          'Because pages are flattened into high-DPI images to permanently destroy underlying text streams, redacted PDFs become non-searchable. Need selectable text after redaction? Re-run OCR on your redacted file using our OCR PDF tool (/ocr-pdf). Under Federal Rule of Civil Procedure 5.2, court filings generally require redacting Social Security numbers and taxpayer IDs (leaving at most the last four digits), birth dates (year only), minor names (initials only), and financial account numbers (last four digits). Always perform a manual human review of every page after automated pattern matching.',
        ],
        bullets: [
          'Zero server uploads: sensitive SSNs, tax forms, and bank statements stay strictly inside your local browser RAM.',
          'Automated PII pattern detection accelerates review, while manual click-and-drag blackout boxes cover freeform paragraphs, addresses, and signatures.',
          'Automatically strips /Author, /Creator, /Producer, timestamps, and Adobe XMP /Metadata XML streams on export.',
        ],
      },
    ],
    relatedGuides: [
      {
        route: '/guides/how-to-check-if-pdf-is-properly-redacted',
        anchorText: 'How to Check If a PDF Is Properly Redacted (Prevent Leaks)',
        summary: '4-step paralegal verification test for text layers, XMP metadata, and hidden annotations.',
      },
      {
        route: '/strip-pdf-metadata',
        anchorText: 'Strip PDF Metadata & XMP Data Free Locally',
        summary: 'Confirm zero hidden author names or XMP XML streams remain after redacting text.',
      },
      {
        route: '/bates-numbering',
        anchorText: 'Free Bates Numbering & Bates Stamping Tool for PDFs',
        summary: 'Apply sequential PLTF-000001 discovery stamps after redacting sensitive records.',
      },
    ],
  },

  '/bates-numbering': {
    eyebrow: 'Sequential Discovery Numbering · pdf-lib Client-Side Engine',
    howToHeading: 'How to Add Sequential Bates Numbers to Single or Multi-PDF Discovery Batches',
    howToIntro:
      'Pre-configured with litigation-standard PLTF-000001 sequential formatting, 32pt safe margin placement, and automatic metadata sanitization—100% locally in your browser via pdf-lib.',
    howToSteps: [
      {
        stepTitle: '1. Load One PDF or Queue a Multi-File Discovery Batch',
        detail:
          'Drop a single court exhibit or enable Multi-File Discovery Batch Mode to select multiple PDFs in exact production order. Every file stays strictly in local browser memory with zero server uploads.',
      },
      {
        stepTitle: '2. Set Prefix, Suffix, Starting Integer & Zero-Padding',
        detail:
          'Start with the pre-loaded PLTF-000001 convention or customize your party prefix (DEF-, EXH-A-, SUBP-), optional confidentiality suffix (-CONFIDENTIAL), starting number, and 3 to 8 digits of zero-padding.',
      },
      {
        stepTitle: '3. Choose 32pt Safe Margin Placement & White-Backing Contrast',
        detail:
          'Position stamps in any of 6 margin zones (bottom-right is the standard civil discovery default) using Times-Roman, Helvetica, or Courier fonts, and verify alignment on the live rendered page preview.',
      },
      {
        stepTitle: '4. Export Bates-Stamped PDFs & Chain-of-Custody Log',
        detail:
          'Download crisp, vector-stamped PDFs with continuous cross-file page numbering, scrubbed Document Info & XMP metadata, and an instant Chain-of-Custody Production Certificate PDF.',
      },
    ],
    visualMode: 'spec-grid',
    specEyebrow: 'Courtroom Typography · 32pt Safe Margin & Scanned Exhibit Contrast',
    specHeading: 'Built for Multi-Volume Discovery Continuity & Scanned Exhibit Legibility',
    specCards: [
      {
        title: 'Default Discovery Format',
        metric: 'PLTF-000001 .. PLTF-000450',
        detail:
          '6-digit zero-padding keeps files sorted in strict numerical order across desktop folders and eDiscovery review suites.',
      },
      {
        title: '32pt Margin Safe Zone',
        metric: '0.44" Inset · 6 Anchors',
        detail:
          'Prevents stamps from clipping during duplex court printing or colliding with existing pleading line numbers and footers.',
      },
      {
        title: 'White-Backing Legibility',
        metric: '#FFFFFF Pill + #0F172A Type',
        detail:
          'Ensures crisp contrast even when stamping dark scanned contracts, architectural drawings, or dense fax footers.',
      },
    ],
    comparisonHeading: 'Litigation Bates Numbering Standards & LegalBates Configuration',
    comparisonColA: 'Common Litigation Discovery Requirement',
    comparisonColB: 'LegalBates Client-Side Capability (pdf-lib)',
    comparisonRows: [
      {
        criterion: 'Party Prefix & Confidentiality Suffix',
        unsafeOrDesktop: 'Distinguish Plaintiff (PLTF-), Defendant (DEF-), and Protective Order tiers (-CONFIDENTIAL / -AEO).',
        legalBates: 'Custom prefix and trailing suffix fields with live WYSIWYG preview on every page.',
      },
      {
        criterion: 'Zero-Padding for Alphanumeric Sorting',
        unsafeOrDesktop: 'Fixed-width 6–7 digit padding ensures PLTF-000002 sorts before PLTF-000010 in eDiscovery platforms.',
        legalBates: 'Configurable 3 to 8 digit zero-padding (001 through 00000001) with arbitrary starting integer.',
      },
      {
        criterion: 'Continuous Multi-File Batch Sequencing',
        unsafeOrDesktop: 'File 2 must begin immediately after File 1’s final Bates number with zero gaps or duplicates.',
        legalBates: 'Automatic continuous counter across multi-PDF batches plus downloadable Chain-of-Custody Certificate.',
      },
      {
        criterion: 'Safe Margin & Scanned Exhibit Legibility',
        unsafeOrDesktop: 'Stamps must not collide with court footers, page numbers, or dark scanned borders.',
        legalBates: '6 margin anchor zones using a 32pt safe margin inset, optional white-backing pill, and font sizing (7–24pt).',
      },
    ],
    editorialSections: [
      {
        heading: 'Standard Bates Prefix, Zero-Padding & Placement Conventions',
        paragraphs: [
          'While FRCP Rule 34 governs document production requests without mandating a specific Bates format, LegalBates is designed to support standard litigation production workflows under FRCP Rule 34 by assigning a unique, sequential alphanumeric identifier to every individual page produced in a case. Consistent formatting allows opposing counsel, expert witnesses, and judges to cite an exact page unambiguously in deposition transcripts, privilege logs, and summary judgment briefs (for example, "See PLTF-000142").',
          'To keep files sorting cleanly inside Windows Explorer, macOS Finder, Relativity, and Everlaw, always apply fixed-width zero-padding matching your projected production volume: 4 digits (EXH-A-0001) for concise motion exhibits under 1,000 pages, 6 digits (PLTF-000001 or DEF-000001) for standard civil litigation, and 7 digits (PROD-0000001) for large multi-volume corporate productions. Avoid spaces or special filesystem characters (/ \\ : * ?), sticking strictly to uppercase letters, hyphens, and digits.',
        ],
      },
      {
        heading: 'Protecting Margin Space, Scanned Exhibits & Multi-Volume Continuity',
        paragraphs: [
          'One of the most frequent Bates stamping errors happens on scanned legacy exhibits, faxed invoices, or spreadsheets that run close to the bottom edge of the page. LegalBates anchors stamps within a clean 32pt safe margin across 6 corner and center positions—with bottom-right reserved by convention for Bates numbers and bottom-left or bottom-center reserved for Protective Order designations such as CONFIDENTIAL or ATTORNEYS’ EYES ONLY.',
          'Because LegalBates embeds standard PDF Type 1 fonts locally through pdf-lib and renders previews with pdfjs-dist directly in your browser, you can inspect page coordinates before exporting, preserve sharp vector text on unredacted documents, strip hidden drafting metadata on export, and maintain strict local confidentiality without installing Adobe Acrobat Pro or uploading client files to a cloud server.',
        ],
        bullets: [
          'Pre-configured with PLTF-000001 bottom-right Helvetica 10pt formatting so you can stamp standard civil discovery in seconds.',
          'Multi-file batch queue calculates continuous start/end Bates ranges across every PDF and exports a Chain-of-Custody summary.',
          'Optional margin normalization and white-backing contrast keep stamps legible on uneven or dense scanned exhibits.',
        ],
      },
    ],
    relatedGuides: [
      {
        route: '/guides/bates-number-examples',
        anchorText: 'Bates Numbering Examples & Interactive Format Previewer',
        summary: 'Test PLTF-000001, DEF-000001-CONFIDENTIAL, and multi-volume formats interactively.',
      },
      {
        route: '/guides/bates-numbering-machine-history',
        anchorText: 'History of the Bates Numbering Machine (1891 to Digital)',
        summary: 'How Edwin G. Bates’s 1891 self-advancing stamp evolved into browser-native eDiscovery Bates numbering.',
      },
      {
        route: '/redact-pdf',
        anchorText: 'Redact PDF Free Online — Permanent Client-Side Redactor',
        summary: 'Permanently burn in redactions before applying final sequential Bates stamps.',
      },
    ],
  },

  '/strip-pdf-metadata': {
    eyebrow: 'PDF Document Info & XMP XML Scrubber · 100% Local pdf-lib Execution',
    howToHeading: 'How to Strip Hidden Metadata, Author Info & XMP XML from a PDF Locally',
    howToIntro:
      'Inspect and purge hidden /Author, /Creator, /Producer, timestamps, /Keywords, Adobe XMP /Metadata packets, and /PieceInfo dictionaries inside your browser—preserving crisp vector text and hyperlinks with zero server uploads.',
    howToSteps: [
      {
        stepTitle: '1. Load Your PDF Locally into Browser Memory',
        detail:
          'Drop any brief, motion, settlement draft, or discovery production PDF up to 50MB. LegalBates reads its Info dictionary and catalog entries locally via pdf-lib without transmitting a single byte.',
      },
      {
        stepTitle: '2. Inspect Exposed Author, Software & XMP Fields',
        detail:
          'Review the live metadata audit table displaying hidden /Author names, word processor versions (/Creator), PDF converter strings (/Producer), /Title, /Subject, /Keywords, and creation/modification timestamps.',
      },
      {
        stepTitle: '3. Purge Document Info, XMP /Metadata & /PieceInfo',
        detail:
          'Click Sanitize & Export to overwrite all Info dictionary keys with empty strings, delete the catalog /Metadata XMP XML stream, and strip proprietary /PieceInfo application dictionaries cleanly.',
      },
      {
        stepTitle: '4. Verify Clean Output Before Court Filing or Production',
        detail:
          'Re-open the downloaded PDF in Adobe Reader (Ctrl+D / File → Properties) or run pdfinfo to confirm every metadata field reports blank while original fonts, bookmarks, and text remain intact.',
      },
    ],
    visualMode: 'spec-grid',
    specEyebrow: 'ISO 32000 PDF Catalog Sanitization · Lossless Vector Preservation',
    specHeading: 'What Hidden Data LegalBates Removes vs. Preserves on Export',
    specCards: [
      {
        title: 'Document Info Purged',
        metric: '/Author · /Creator · /Producer',
        detail:
          'Clears associate names, law firm usernames, Word/Acrobat build strings, /Title, /Subject, /Keywords, and exact timestamps.',
      },
      {
        title: 'XML Streams Deleted',
        metric: '/Metadata (XMP) · /PieceInfo',
        detail:
          'Deletes embedded Adobe XMP RDF packets (xmp:CreatorTool, dc:creator, DocumentID) and proprietary private editing payloads.',
      },
      {
        title: 'Vector Fidelity Preserved',
        metric: '100% Selectable Text & Fonts',
        detail:
          'Unlike print-to-PDF workarounds, metadata-only stripping keeps native vector typography, bookmarks, and crisp print quality.',
      },
    ],
    comparisonHeading: 'Manual "Print to PDF" vs. Targeted Client-Side PDF Metadata Stripping',
    comparisonColA: 'OS "Print to PDF" or Basic File Rename (Flawed)',
    comparisonColB: 'LegalBates Client-Side Metadata Stripper (pdf-lib)',
    comparisonRows: [
      {
        criterion: 'Document Info Dictionary (/Author, /Producer)',
        unsafeOrDesktop: 'Renaming a file leaves all internal tags intact; OS Print-to-PDF stamps your OS username or printer driver as /Producer.',
        legalBates: 'Explicitly wipes /Author, /Creator, /Producer, /Title, /Subject, /Keywords, and timestamps to empty values.',
      },
      {
        criterion: 'Embedded Adobe XMP /Metadata XML Stream',
        unsafeOrDesktop: 'Basic Info editors clear the legacy Info dictionary while leaving a duplicate XMP RDF XML packet inside the PDF catalog.',
        legalBates: 'Deletes the catalog-level /Metadata stream and /PieceInfo dictionaries directly from the PDF object tree.',
      },
      {
        criterion: 'Vector Quality & File Size',
        unsafeOrDesktop: 'Re-printing or flattening bloats file size, breaks clickable bookmarks, and degrades searchable text.',
        legalBates: 'Re-serializes pages cleanly via pdf-lib so vector fonts, crisp resolution, and compact file size stay intact.',
      },
      {
        criterion: 'Confidentiality & Server Risk',
        unsafeOrDesktop: 'Cloud metadata scrubbers require uploading sensitive briefs and discovery files to third-party servers.',
        legalBates: 'Runs 100% inside browser ArrayBuffer memory—zero uploads, zero accounts, works offline after page load.',
      },
    ],
    editorialSections: [
      {
        heading: 'Why Hidden PDF Metadata Exposes Drafting History in Legal Filings',
        paragraphs: [
          'Most lawyers and paralegals check the visible pages of a motion, contract, or exhibit before e-filing, yet overlook the structured metadata embedded inside every PDF exported from Microsoft Word, Google Docs, or Adobe Acrobat. By default, PDF generators write the author’s full workstation login name, original internal draft title (for example, "DRAFT_Motion_Weak_Points_v4.docx"), software version, exact creation/modification timestamps, and an embedded XMP XML stream directly into the PDF catalog.',
          'Under ABA Formal Opinion 06-442 and comparable state bar ethics guidance, attorneys have a practical duty to use reasonable care to prevent inadvertent disclosure of confidential client information embedded in electronic documents. Scrubbing Document Info and XMP metadata before filing on PACER/CM-ECF or serving opposing counsel prevents embarrassing or strategic leaks without altering a single visible character on the page.',
        ],
      },
      {
        heading: 'How pdf-lib Performs Clean Local Metadata Removal in Your Browser',
        paragraphs: [
          'When you drop a PDF onto /strip-pdf-metadata, LegalBates parses the PDF structure directly inside local browser RAM using pdf-lib. Our scrubber clears every standard Document Information dictionary field (/Title, /Author, /Subject, /Keywords, /Creator, /Producer, /CreationDate, /ModDate) and removes catalog-level /Metadata XMP streams and /PieceInfo application dictionaries before serializing a clean output file.',
          'If your document also contains visible sensitive information such as Social Security numbers, bank account numbers, or patient medical details, remember that metadata stripping only removes hidden document properties—it does not erase visible page text. Pair metadata scrubbing with permanent burn-in redaction on /redact-pdf whenever sensitive content appears on the page itself.',
        ],
        bullets: [
          'Processes PDFs up to 50MB locally in browser memory with zero remote storage or cloud uploads.',
          'Preserves vector typography and small file sizes for strict court CM-ECF megabyte limits.',
          'Note on embedded images: if your PDF contains raw camera JPEGs, run photos through /evidence-photo-prep to strip EXIF/GPS tags before building the PDF.',
        ],
      },
    ],
    relatedGuides: [
      {
        route: '/guides/pdf-metadata-removal-before-discovery-production',
        anchorText: 'PDF Metadata Removal Before Discovery Production (Checklist)',
        summary: 'Complete paralegal audit guide covering /Author, XMP XML, /PieceInfo, and EXIF tags.',
      },
      {
        route: '/redact-pdf',
        anchorText: 'Free Online PDF Redactor — Permanent Burn-In Redaction',
        summary: 'Permanently flatten sensitive page text before running your final metadata scrub.',
      },
      {
        route: '/evidence-photo-prep',
        anchorText: 'Evidence Photo Prep & EXIF/GPS Stripper',
        summary: 'Strip camera GPS coordinates and EXIF metadata from evidence photos before court filing.',
      },
    ],
  },

  '/exhibit-sticker-pdf': {
    eyebrow: 'Digital Court Exhibit Sticker & Label Stamper · pdf-lib Local Engine',
    howToHeading: 'How to Add Digital Court Exhibit Stickers & Labels to a PDF Locally',
    howToIntro:
      'Pre-configured with classic court EXHIBIT A-0001 top-right margin labeling, Times-Roman 11pt typography, and automatic metadata sanitization—100% locally in your browser via pdf-lib.',
    howToSteps: [
      {
        stepTitle: '1. Drop Your Court Exhibit PDF into Browser Memory',
        detail:
          'Load any contract, email printout, deposition attachment, or invoice up to 50MB locally. Zero document data is ever uploaded to external servers.',
      },
      {
        stepTitle: '2. Customize Exhibit Letter, Party Prefix & Starting Page',
        detail:
          'Start with the pre-loaded EXHIBIT A-0001 label or edit the prefix to PLAINTIFF EXH. 1-, DEF. EXHIBIT B-, or JOINT EXH. 12- with 3 to 6 digits of zero-padding.',
      },
      {
        stepTitle: '3. Select Margin Corner, Font & White-Backing Contrast',
        detail:
          'Keep the top-right court sticker anchor or move to bottom-right / bottom-center, pick Times-Roman, Helvetica, or Courier (7–24pt), and inspect the exact placement on the live pdfjs-dist preview.',
      },
      {
        stepTitle: '4. Export Clean Exhibit PDF & Combine into a Court Binder',
        detail:
          'Download your stamped PDF with crisp embedded vector text and scrubbed XMP metadata, then click Next Step to merge multiple labeled exhibits with US Letter divider slip-sheets.',
      },
    ],
    visualMode: 'spec-grid',
    specEyebrow: 'Court Filing Exhibit Conventions · Top-Right & Bottom-Right Anchors',
    specHeading: 'Pre-Configured for Depositions, Motions & Trial Exhibit Binders',
    specCards: [
      {
        title: 'Pre-Loaded Sticker Format',
        metric: 'EXHIBIT A-0001',
        detail:
          'Pre-set with Times-Roman 11pt, 4-digit padding, and crisp top-right placement so motion attachments are court-ready immediately.',
      },
      {
        title: 'Zero Clipping Margin Inset',
        metric: '32pt Safe Margin · 6 Zones',
        detail:
          'Keeps exhibit stickers clear of court clerk e-filing header banners and prevents text overlap on dense scanned contracts.',
      },
      {
        title: 'Consistent Vector Output',
        metric: 'pdf-lib Type 1 Embedding',
        detail:
          'Draws crisp, selectable vector exhibit labels without re-compressing or blurring the original document pages.',
      },
    ],
    comparisonHeading: 'Physical Paper Stickers / Image Stamps vs. Digital Vector Exhibit Stickers',
    comparisonColA: 'Manual Image Sticker / Print-Scan Loop (Slow)',
    comparisonColB: 'LegalBates Vector Exhibit Sticker Tool (pdf-lib)',
    comparisonRows: [
      {
        criterion: 'Visual Sharpness & OCR Quality',
        unsafeOrDesktop: 'Printing, sticking physical labels, and re-scanning degrades text legibility and strips native OCR.',
        legalBates: 'Embeds crisp vector typography via pdf-lib while keeping original page text sharp and searchable.',
      },
      {
        criterion: 'Multi-Page Sequential Continuity',
        unsafeOrDesktop: 'Pasting a static PNG sticker page-by-page in a PDF editor is tedious and prone to misnumbering.',
        legalBates: 'Automatically increments EXHIBIT A-0001, EXHIBIT A-0002, etc., across every page in one pass.',
      },
      {
        criterion: 'E-Filing Margin Compliance',
        unsafeOrDesktop: 'Hand-placed stickers drift between pages or collide with CM-ECF / state e-filing header timestamps.',
        legalBates: 'Locks every stamp to an exact 32pt margin coordinate verified on the live pdfjs-dist preview.',
      },
      {
        criterion: 'Client Confidentiality',
        unsafeOrDesktop: 'Cloud exhibit stampers upload unredacted litigation exhibits to remote third-party servers.',
        legalBates: '100% local in-browser processing with automatic Document Info & XMP metadata scrubbing.',
      },
    ],
    editorialSections: [
      {
        heading: 'Standard Courtroom Exhibit Labeling Conventions for E-Filing & Depositions',
        paragraphs: [
          'Clear, uniform exhibit labels help judges, court reporters, and opposing counsel jump straight to the right page during hearings, summary judgment arguments, and remote Zoom depositions. While local court rules vary, federal and state civil courts widely expect plaintiffs to use numeric or alphabetic exhibit identifiers (for example, "PLAINTIFF EXH. 1" or "EXHIBIT A-0001") and defendants to use a distinct matching convention (such as "DEF. EXHIBIT A-0001").',
          'Placing a sequential digital exhibit sticker in the top-right or bottom-right 32pt safe margin ensures every single page of a multi-page attachment remains identifiable even if printed or excerpted out of context. Whenever a court’s CM-ECF system stamps its own filing header across the very top edge of each page, switching the LegalBates anchor to bottom-right or bottom-center keeps your exhibit label completely unobstructed.',
        ],
      },
      {
        heading: 'Combining Exhibit Stickers with Slip-Sheets, Bates Numbers & Redaction',
        paragraphs: [
          'In modern e-filing workflows, labeling individual exhibits is usually step one of a five-stage preparation pipeline. After applying EXHIBIT A-0001 labels with pdf-lib on /exhibit-sticker-pdf, paralegals routinely move to /merge-court-exhibits to insert clean US Letter divider slip-sheets and clickable bookmarks between Exhibit A, Exhibit B, and Exhibit C.',
          'Because every LegalBates tool runs strictly inside local browser memory via pdfjs-dist and pdf-lib, you can label exhibits, merge court binders, apply sequential discovery Bates numbers, burn in permanent FRCP Rule 5.2 redactions, and strip hidden XMP metadata without ever uploading privileged files or paying per-seat desktop subscription fees.',
        ],
        bullets: [
          'Instant live preview lets you verify label legibility against dense headers, letterheads, and scanned borders before exporting.',
          'Supports single-file exhibit labeling or continuous multi-file batch sequencing with automatic metadata scrubbing.',
          'Zero watermarks, zero signups, and 50MB local file support right inside Chrome, Edge, Firefox, or Safari.',
        ],
      },
    ],
    relatedGuides: [
      {
        route: '/merge-court-exhibits',
        anchorText: 'Merge Court Exhibits & Insert US Letter Slip-Sheets',
        summary: 'Combine labeled exhibits into a single motion binder with divider pages and bookmarks.',
      },
      {
        route: '/guides/how-to-bates-stamp-a-pdf-for-court-exhibits',
        anchorText: 'How to Bates Stamp a PDF for Court Exhibits (Step-by-Step)',
        summary: 'Learn exhibit prefix conventions, margin placement, and binder assembly standards.',
      },
      {
        route: '/bates-numbering',
        anchorText: 'Free Bates Numbering & Bates Stamping Tool for PDFs',
        summary: 'Apply sequential PLTF-000001 discovery numbering across multi-file batches.',
      },
    ],
  },

  '/merge-court-exhibits': {
    eyebrow: 'Court Exhibit Binder & US Letter Slip-Sheet Builder · Local pdf-lib Engine',
    howToHeading: 'How to Merge Court Exhibits with US Letter Slip-Sheets & Table of Contents',
    howToIntro:
      'Combine multiple PDF exhibits into one organized filing packet complete with auto-generated US Letter divider slip-sheets, a clickable Table of Contents, and PDF outline bookmarks—100% locally in your browser.',
    howToSteps: [
      {
        stepTitle: '1. Queue Your Exhibit PDFs in Filing Order Locally',
        detail:
          'Upload multiple exhibit PDFs directly into browser RAM (up to 50MB total per session) and reorder them with one click so Exhibit A, Exhibit B, and Exhibit C appear in exact brief sequence.',
      },
      {
        stepTitle: '2. Assign Exhibit Labels & Custom Slip-Sheet Titles',
        detail:
          'Configure alphabetic (Exhibit A, B, C) or numeric (Exhibit 1, 2, 3) dividers and enter descriptive exhibit captions such as "Executed Master Services Agreement (Jan 2026)" for each slip-sheet.',
      },
      {
        stepTitle: '3. Enable Table of Contents & PDF Bookmarks',
        detail:
          'Toggle the auto-generated front Index / Table of Contents page and embedded PDF outline bookmarks required by federal CM-ECF and state appellate e-filing rules.',
      },
      {
        stepTitle: '4. Build & Download One Court-Ready Exhibit Binder',
        detail:
          'LegalBates merges every exhibit and inserts clean 8.5×11" US Letter divider pages locally via pdf-lib with scrubbed drafting metadata—ready for Bates stamping or direct e-filing.',
      },
    ],
    visualMode: 'spec-grid',
    specEyebrow: 'E-Filing Binder Specifications · US Letter Dividers & Bookmarks',
    specHeading: 'Engineered for Summary Judgment Packets, Motions & Hearing Binders',
    specCards: [
      {
        title: 'US Letter Slip-Sheets',
        metric: '8.5" × 11" Clean Dividers',
        detail:
          'Automatically generates centered, courtroom-clean divider pages displaying the Exhibit ID and document title before every attachment.',
      },
      {
        title: 'Front Exhibit Index',
        metric: 'Auto Page-Range TOC',
        detail:
          'Calculates exact starting page numbers across every exhibit so judges and clerks can navigate directly to any attachment.',
      },
      {
        title: 'Zero Server Uploads',
        metric: '100% Client-Side pdf-lib',
        detail:
          'Sensitive declarations, contracts, and exhibits are combined strictly inside local browser memory with zero remote retention.',
      },
    ],
    comparisonHeading: 'Generic Online PDF Mergers vs. LegalBates Court Exhibit Binder Merger',
    comparisonColA: 'Generic Cloud PDF Merger (Consumer Tool)',
    comparisonColB: 'LegalBates Court Exhibit Merger (Legal-Native)',
    comparisonRows: [
      {
        criterion: 'Auto-Generated Exhibit Slip-Sheets',
        unsafeOrDesktop: 'None — requires manually creating separate Word cover pages, converting each to PDF, and interleaving them.',
        legalBates: 'Generates crisp US Letter Exhibit A / B / C divider pages automatically with custom captions.',
      },
      {
        criterion: 'Table of Contents & Page Mapping',
        unsafeOrDesktop: 'No index generation; attorneys must count pages manually after merging.',
        legalBates: 'Builds an accurate Exhibit Index page showing exact page starts for every attached exhibit.',
      },
      {
        criterion: 'Client Confidentiality & Uploads',
        unsafeOrDesktop: 'Uploads unredacted court exhibits and declarations to external third-party cloud servers.',
        legalBates: 'Merges PDFs 100% locally inside your browser using pdf-lib with zero network transmission.',
      },
      {
        criterion: 'Downstream Bates & Redaction Handoff',
        unsafeOrDesktop: 'Disconnected consumer workflow with daily file limits and paid upsells.',
        legalBates: 'Connects directly to sequential Bates numbering, permanent 300-DPI redaction, and metadata scrubbing.',
      },
    ],
    editorialSections: [
      {
        heading: 'Why Judges and Court Clerks Require Slip-Sheets & Indexed Exhibit Binders',
        paragraphs: [
          'Submitting twenty raw PDFs—or one unstructured 200-page merged PDF with no divider pages—makes it difficult for chambers staff to locate cited exhibits during motion review or live oral argument. Many state trial courts and federal district local rules expressly instruct counsel to separate exhibits with clear cover slip-sheets and provide an indexed table of exhibits at the front of the filing.',
          'Historically, building a properly tabbed electronic exhibit binder required creating individual cover pages in Microsoft Word, exporting each cover page to PDF, manually interleaving them inside Adobe Acrobat Pro, and re-checking page numbers whenever an exhibit changed. LegalBates automates that entire binder assembly step locally in your browser via pdf-lib in under a minute.',
        ],
      },
      {
        heading: 'Best-Practice Order: Label, Merge, Bates Stamp, Redact & Scrub Metadata',
        paragraphs: [
          'For clean, reproducible litigation packets, verify whether individual exhibits have mixed page sizes (such as oversized scans or receipts) using /normalize-pdf-margins before merging. Once combined on /merge-court-exhibits, you can pass the resulting binder directly into /bates-numbering for continuous sequential page numbers, then into /redact-pdf if any page contains FRCP Rule 5.2 personal identifiers.',
          'Because LegalBates processes every byte inside local browser memory using pdf-lib and pdfjs-dist, solo practitioners, litigation paralegals, and in-house legal teams can assemble confidential mediation packets, arbitration exhibits, and court motions offline with zero cloud storage exposure.',
        ],
        bullets: [
          'Supports drag-and-drop ordering of multiple PDF exhibits up to 50MB per local browser session.',
          'Generates uniform 8.5×11" US Letter divider slip-sheets with legible high-contrast typography.',
          'Zero account registration, zero per-file fees, and zero LegalBates promotional watermarks.',
        ],
      },
    ],
    relatedGuides: [
      {
        route: '/exhibit-sticker-pdf',
        anchorText: 'Free PDF Exhibit Sticker & Court Stamp Tool',
        summary: 'Stamp EXHIBIT A-0001 top-right labels onto individual exhibit PDFs before merging.',
      },
      {
        route: '/bates-numbering',
        anchorText: 'Free Bates Numbering & Bates Stamping Tool for PDFs',
        summary: 'Apply sequential PLTF-000001 page numbering across your finished exhibit binder.',
      },
      {
        route: '/normalize-pdf-margins',
        anchorText: 'Normalize Mixed PDF Page Sizes to US Letter',
        summary: 'Standardize odd-sized scans and receipts to uniform 8.5×11" pages before binding.',
      },
    ],
  },

  '/privilege-watermark-pdf': {
    eyebrow: 'Protective Order & Confidentiality Banner Stamper · Local pdf-lib Engine',
    howToHeading: 'How to Stamp Confidentiality & Attorney-Client Privilege Banners on PDFs Locally',
    howToIntro:
      'Apply crisp Protective Order legends—CONFIDENTIAL, ATTORNEYS’ EYES ONLY, or PRIVILEGED & WORK PRODUCT—across single or multi-page discovery PDFs locally in your browser with pdf-lib and zero server uploads.',
    howToSteps: [
      {
        stepTitle: '1. Load Your Discovery or Privileged PDF Locally',
        detail:
          'Drop any responsive document, trade secret exhibit, or client memo up to 50MB into your browser tab. Zero file contents ever leave your local machine.',
      },
      {
        stepTitle: '2. Select a Protective Order Preset or Custom Legend',
        detail:
          'Choose a litigation-ready designation (CONFIDENTIAL, HIGHLY CONFIDENTIAL — ATTORNEYS’ EYES ONLY, ATTORNEY-CLIENT PRIVILEGED, or DRAFT) or type your case’s exact stipulated Protective Order wording.',
      },
      {
        stepTitle: '3. Choose Margin Header/Footer or Subtle Diagonal Placement',
        detail:
          'Anchor banners cleanly in the bottom-left or top-center safe margin so they never collide with bottom-right Bates numbers, or apply a low-opacity diagonal watermark across every page.',
      },
      {
        stepTitle: '4. Export Stamped PDF with Clean Metadata',
        detail:
          'Download a crisp, vector-stamped PDF via pdf-lib with preserved selectable text and scrubbed drafting metadata—ready for discovery production or privilege review.',
      },
    ],
    visualMode: 'spec-grid',
    specEyebrow: 'Protective Order Typography · Zero Collision with Bates Margins',
    specHeading: 'Designed for Stipulated Protective Orders & Trade Secret Productions',
    specCards: [
      {
        title: 'Standard Tier Legends',
        metric: 'CONFIDENTIAL · AEO · PRIVILEGED',
        detail:
          'One-click presets match standard federal and state civil protective order designation tiers with customizable wording.',
      },
      {
        title: 'Non-Obstructive Placement',
        metric: 'Bottom-Left / Diagonal Watermark',
        detail:
          'Keeps confidentiality legends visually distinct from bottom-right Bates numbers so both stamps remain cleanly legible.',
      },
      {
        title: 'Local Browser Privacy',
        metric: '0 Bytes Uploaded · pdf-lib',
        detail:
          'Prevents third-party waiver risks by stamping trade secrets and privileged records strictly inside local browser memory.',
      },
    ],
    comparisonHeading: 'Cloud Watermark Tools vs. LegalBates Local Privilege & Confidentiality Stamper',
    comparisonColA: 'Consumer Cloud Watermark Website',
    comparisonColB: 'LegalBates Local Privilege Stamper (pdf-lib)',
    comparisonRows: [
      {
        criterion: 'Third-Party Confidentiality Risk',
        unsafeOrDesktop: 'Requires uploading trade secrets, M&A diligence, or privileged memos to remote servers.',
        legalBates: '100% client-side in-browser execution via pdf-lib; zero outbound file uploads.',
      },
      {
        criterion: 'Bates Margin Coordination',
        unsafeOrDesktop: 'Centers oversized graphics across text or overlaps bottom-right Bates numbers.',
        legalBates: 'Offers clean margin header/footer anchoring and subtle diagonal opacity calibrated for legal text.',
      },
      {
        criterion: 'Document Info & XMP Scrubbing',
        unsafeOrDesktop: 'Injects the cloud website’s own /Producer tag and leaves original /Author metadata exposed.',
        legalBates: 'Strips drafting metadata and pairs directly with /strip-pdf-metadata for clean productions.',
      },
      {
        criterion: 'Cost & Account Friction',
        unsafeOrDesktop: 'Caps free users at 1–2 files per hour or adds vendor branding watermarks.',
        legalBates: 'Completely free with zero signups, zero vendor watermarks, and 50MB local file capacity.',
      },
    ],
    editorialSections: [
      {
        heading: 'Stipulated Protective Order Designations: CONFIDENTIAL vs. ATTORNEYS’ EYES ONLY',
        paragraphs: [
          'In commercial, IP, employment, and trade secret litigation, stipulated Protective Orders typically establish two designation tiers. "CONFIDENTIAL" restricts disclosure to counsel, the parties, retained experts, and the court for sensitive non-public financial or HR records. "HIGHLY CONFIDENTIAL — ATTORNEYS’ EYES ONLY (AEO)" imposes a stricter wall for source code, customer pricing lists, or strategic plans so competing business executives cannot view them.',
          'To remain enforceable under the Protective Order, every designated page must carry a clear, prominent legend before production. Stamping the confidentiality legend in the bottom-left or bottom-center 32pt margin leaves the bottom-right corner completely open for sequential Bates numbers (such as DEF-000142) without visual clutter.',
        ],
      },
      {
        heading: 'Why Local Browser Stamping Matters for Privileged & Trade Secret Files',
        paragraphs: [
          'Uploading a document marked ATTORNEY-CLIENT PRIVILEGED or ATTORNEYS’ EYES ONLY to an unvetted consumer PDF watermark website directly undermines the confidentiality you are trying to protect. LegalBates executes every vector stamp operation locally inside your browser tab using pdf-lib, ensuring zero bytes of your file traverse the internet or touch third-party storage.',
          'Remember that stamping a confidentiality banner is a visual notice, not a redaction: if a page contains Social Security numbers, privileged paragraphs, or protected health information that must be withheld altogether, permanently burn out those regions first on /redact-pdf before stamping your Protective Order banner and stripping metadata on /strip-pdf-metadata.',
        ],
        bullets: [
          'Preserves sharp, searchable vector text across all stamped pages without degrading print clarity.',
          'Allows full customization of Protective Order text, font size, opacity, and margin or diagonal placement.',
          'Works completely offline once loaded in Chrome, Edge, Firefox, or Safari—verifiable in DevTools Network tab.',
        ],
      },
    ],
    relatedGuides: [
      {
        route: '/bates-numbering',
        anchorText: 'Free Bates Numbering & Bates Stamping Tool for PDFs',
        summary: 'Stamp bottom-right sequential Bates numbers alongside your confidentiality banners.',
      },
      {
        route: '/strip-pdf-metadata',
        anchorText: 'Strip PDF Metadata & XMP Data Free Locally',
        summary: 'Purge /Author, /Creator, and Adobe XMP packets before serving opposing counsel.',
      },
      {
        route: '/redact-pdf',
        anchorText: 'Free Online PDF Redactor — Permanent Burn-In Redaction',
        summary: 'Permanently black out privileged paragraphs or PII before applying Protective Order stamps.',
      },
    ],
  },
};

interface HighIntentToolLandingSectionProps {
  route: HighIntentToolRoute;
  onNavigateToRoute: (route: string) => void;
}

export const HighIntentToolLandingSection: React.FC<HighIntentToolLandingSectionProps> = ({
  route,
  onNavigateToRoute,
}) => {
  const content = HIGH_INTENT_CONTENT_BY_ROUTE[route];
  const seoDef = getRouteSeoPageDefinition(route);
  const proofAndTrust = getProofAndTrustForRoute(route);

  const navigate = (e: React.MouseEvent<HTMLAnchorElement>, target: string) => {
    e.preventDefault();
    onNavigateToRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      data-testid="high-intent-tool-landing-section"
      className="mt-14 max-w-5xl mx-auto space-y-10"
    >
      {/* 0. Contextual Next Step in Workflow Pipeline */}
      <WorkflowNextStepBanner currentRoute={route} onNavigateToRoute={onNavigateToRoute} />

      {/* 0b. "When to use this page" Callout Box & Unique Practitioner Workflow Example */}
      {(seoDef.whenToUse || seoDef.uniqueWorkflowExample) && (
        <section
          aria-label="When to Use This Page and Unique Workflow Example"
          data-testid="topic-cluster-differentiation-box"
          className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-2xs space-y-5"
        >
          {seoDef.whenToUse && (
            <div
              data-testid="when-to-use-callout"
              className="p-5 rounded-xl bg-blue-50/60 border border-blue-200 space-y-1.5"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                When to use this page
              </div>
              <p className="text-sm sm:text-base text-[#0F172A] leading-relaxed">
                {seoDef.whenToUse}
              </p>
            </div>
          )}

          {seoDef.uniqueWorkflowExample && (
            <div
              data-testid="unique-workflow-example"
              className="p-5 rounded-xl bg-[#F9F9F8] border border-[#E2E8F0] space-y-2"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                Practitioner Workflow Example
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
                {seoDef.uniqueWorkflowExample.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                <strong className="text-[#0F172A]">Scenario:</strong>{' '}
                {seoDef.uniqueWorkflowExample.scenario}
              </p>
              <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                <strong className="text-[#0F172A]">Execution Steps:</strong>{' '}
                {seoDef.uniqueWorkflowExample.steps}
              </p>
            </div>
          )}

          {seoDef.contextualLinks.length > 0 && (
            <div className="pt-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2.5">
                Compare Related Redaction &amp; Metadata Cluster Tools
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {seoDef.contextualLinks.map((cl) => (
                  <a
                    key={cl.route + cl.anchorText}
                    href={cl.route}
                    onClick={(e) => navigate(e, cl.route)}
                    className="group p-3.5 rounded-xl bg-[#F9F9F8] border border-[#E2E8F0] hover:border-[#2563EB] transition-colors flex flex-col justify-between gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold text-[#2563EB] group-hover:underline">
                        {cl.anchorText}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#2563EB] shrink-0" aria-hidden="true" />
                    </div>
                    <p className="text-xs text-[#475569] leading-snug">{cl.description}</p>
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 1. Step-by-Step HowTo Section */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-2xs">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
          {content.eyebrow}
        </p>
        <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight mt-1">
          {content.howToHeading}
        </h2>
        <p className="text-sm sm:text-base text-[#475569] mt-2 leading-relaxed">
          {content.howToIntro}
        </p>

        <ol className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {content.howToSteps.map((step) => (
            <li
              key={step.stepTitle}
              className="p-4 rounded-xl bg-[#F9F9F8] border border-[#E2E8F0]"
            >
              <div className="text-sm font-bold text-[#0F172A]">{step.stepTitle}</div>
              <p className="text-xs sm:text-sm text-[#475569] mt-1.5 leading-relaxed">
                {step.detail}
              </p>
            </li>
          ))}
        </ol>

        {/* Contextual Before-and-After UI Diagram with Descriptive Alt Text */}
        <figure className="mt-6 rounded-xl bg-[#F9F9F8] border border-[#E2E8F0] p-4 sm:p-5 space-y-2.5">
          <img
            src={proofAndTrust.comparisonImage.src}
            alt={proofAndTrust.comparisonImage.alt}
            loading="lazy"
            width={960}
            height={420}
            className="w-full h-auto rounded-lg border border-[#E2E8F0] bg-white"
          />
          <figcaption className="text-xs text-[#475569] leading-relaxed">
            <strong className="font-semibold text-[#0F172A]">Before &amp; After Verification:</strong>{' '}
            {proofAndTrust.comparisonImage.caption}
          </figcaption>
        </figure>
      </section>

      {/* 2. Visual Side-by-Side Architecture Comparison or 3-Card Technical Spec Grid */}
      {content.visualMode === 'redaction-comparison' || content.visualMode === 'blur-vs-burn' ? (
        <section
          aria-label="Unsafe Overlay vs Permanent Burn-In Visual Comparison"
          className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-2xs"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            Forensic Comparison · Why Underlying Text Streams Matter
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight mt-1">
            {content.visualMode === 'redaction-comparison'
              ? 'Black Box Overlay (Unsafe) vs. Permanent Burn-In Raster Redaction (Safe)'
              : 'Blurred or Highlighted Text (Reversible) vs. Solid Burn-In Redaction (Permanent)'}
          </h2>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Left: Unsafe Panel */}
            <div className="rounded-xl border border-red-200 bg-[#F9F9F8] p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-red-700 font-bold text-sm">
                  <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {content.visualMode === 'redaction-comparison'
                      ? 'Black Box Overlay (Unsafe)'
                      : 'Blur / Pixelation / Black Marker (Unsafe)'}
                  </span>
                </div>
                <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">
                  {content.visualMode === 'redaction-comparison'
                    ? 'A black rectangle annotation is drawn above intact PDF text. Pressing Ctrl+A and pasting into a text editor immediately reveals the hidden SSN.'
                    : 'Blur filters average adjacent pixels while keeping digit geometry and often leaving the vector text stream untouched beneath the image effect.'}
                </p>

                <div className="mt-4 p-4 rounded-lg bg-white border border-[#E2E8F0] font-mono text-xs space-y-2">
                  <div className="text-[10px] uppercase tracking-wider text-[#64748B]">
                    Exhibit Page View vs. Ctrl+C Clipboard Output
                  </div>
                  <div className="flex items-center gap-2 text-[#0F172A]">
                    <span>Taxpayer SSN:</span>
                    {content.visualMode === 'redaction-comparison' ? (
                      <span className="inline-block px-2 py-0.5 bg-[#0F172A] text-[#0F172A] select-all rounded-xs">
                        123-45-6789
                      </span>
                    ) : (
                      <span className="inline-block px-2 py-0.5 bg-slate-200 text-slate-500 blur-[2px] rounded-xs">
                        123-45-6789
                      </span>
                    )}
                  </div>
                  <div className="pt-2 border-t border-dashed border-red-200 flex items-center justify-between text-[11px] text-red-700">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      Clipboard / Ctrl+F Result:
                    </span>
                    <span className="font-bold tabular-nums">&quot;123-45-6789&quot; LEAKED</span>
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-[#64748B] font-mono">
                /Contents text stream: INTACT · /Annots: REMOVABLE · XMP: PRESENT
              </div>
            </div>

            {/* Right: Safe LegalBates Panel */}
            <div className="rounded-xl border border-emerald-200 bg-[#F9F9F8] p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Permanent Burn-In Raster Redaction (Safe)</span>
                </div>
                <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">
                  LegalBates renders the page to an HTML5 Canvas via <code className="font-mono text-[#0F172A]">pdfjs-dist</code>, burns solid <code className="font-mono text-[#0F172A]">#000000</code> pixels directly over the region, and rebuilds a text-free PDF via <code className="font-mono text-[#0F172A]">pdf-lib</code>.
                </p>

                <div className="mt-4 p-4 rounded-lg bg-white border border-[#E2E8F0] font-mono text-xs space-y-2">
                  <div className="text-[10px] uppercase tracking-wider text-[#64748B]">
                    LegalBates Flattened Output vs. Ctrl+C Clipboard
                  </div>
                  <div className="flex items-center gap-2 text-[#0F172A]">
                    <span>Taxpayer SSN:</span>
                    <span
                      aria-label="Permanently burned black redaction pixels"
                      className="inline-block w-24 h-4 bg-[#000000] rounded-xs align-middle"
                    />
                  </div>
                  <div className="pt-2 border-t border-dashed border-emerald-200 flex items-center justify-between text-[11px] text-emerald-800">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Clipboard / Ctrl+F Result:
                    </span>
                    <span className="font-bold tabular-nums">0 MATCHES · 0 TEXT BYTES</span>
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-emerald-800 font-mono">
                /Contents text stream: REMOVED · Bitmap: SOLID #000 · XMP: PURGED
              </div>
            </div>
          </div>

          {/* Raster Redaction Trade-Off Disclosure & Contextual OCR Link */}
          <div className="mt-5 p-4 sm:p-5 rounded-xl bg-[#F9F9F8] border border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#0F172A]">
                Technical Trade-Off: Flattened Redacted PDFs Are Non-Searchable
              </p>
              <p className="text-xs text-[#475569] leading-relaxed">
                Because pages are flattened into high-DPI images to permanently destroy underlying text streams, redacted PDFs become non-searchable. Need selectable text after redaction? Re-run OCR on your redacted file using our OCR PDF tool.
              </p>
            </div>
            <a
              href="/ocr-pdf"
              onClick={(e) => navigate(e, '/ocr-pdf')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-[#2563EB] hover:border-[#2563EB] hover:bg-blue-50/40 transition-colors shrink-0 whitespace-nowrap"
            >
              <span>Open OCR PDF Tool</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </section>
      ) : (
        <section
          aria-label="Technical Specifications"
          className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-2xs"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            {content.specEyebrow}
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight mt-1">
            {content.specHeading}
          </h2>
          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            {(content.specCards || []).map((card, idx) => (
              <div key={card.title} className="p-4 rounded-xl bg-[#F9F9F8] border border-[#E2E8F0]">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                  {idx === 0 ? (
                    <Layers className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                  ) : idx === 1 ? (
                    <FileCheck2 className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                  )}
                  <span>{card.title}</span>
                </div>
                <div className="font-mono text-sm font-bold text-[#2563EB] tabular-nums mt-2">
                  {card.metric}
                </div>
                <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">{card.detail}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Structured Technical Comparison Table */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-2xs">
        <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
          {content.comparisonHeading}
        </h2>
        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0]">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F9F9F8] border-b border-[#E2E8F0]">
                <th scope="col" className="px-4 py-3 font-semibold text-[#0F172A]">
                  Evaluation Factor
                </th>
                <th scope="col" className="px-4 py-3 font-semibold text-[#475569]">
                  {content.comparisonColA}
                </th>
                <th scope="col" className="px-4 py-3 font-semibold text-[#2563EB]">
                  {content.comparisonColB}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {content.comparisonRows.map((row) => (
                <tr key={row.criterion} className="bg-white">
                  <th scope="row" className="px-4 py-3 font-semibold text-[#0F172A] align-top">
                    {row.criterion}
                  </th>
                  <td className="px-4 py-3 text-[#475569] align-top leading-relaxed">
                    {row.unsafeOrDesktop}
                  </td>
                  <td className="px-4 py-3 text-[#0F172A] font-medium align-top leading-relaxed">
                    {row.legalBates}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Deep Editorial Architecture & Legal Practice Sections */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-2xs space-y-6">
        {content.editorialSections.map((sec) => (
          <div key={sec.heading} className="space-y-3">
            <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">{sec.heading}</h2>
            {sec.paragraphs.map((p, idx) => (
              <p key={idx} className="text-sm sm:text-base text-[#334155] leading-relaxed">
                {p}
              </p>
            ))}
            {sec.bullets && sec.bullets.length > 0 && (
              <ul className="pt-2 space-y-2">
                {sec.bullets.map((b) => (
                  <li
                    key={b}
                    className="flex items-start gap-2.5 text-sm text-[#0F172A] leading-relaxed"
                  >
                    <CheckCircle2
                      className="w-4 h-4 text-[#2563EB] shrink-0 mt-1"
                      aria-hidden="true"
                    />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}

        {/* Primary Statutory & Regulatory References (Authoritative Primary Sources) */}
        <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            Authoritative Statutory &amp; Regulatory Primary Sources
          </div>
          <p className="text-xs text-[#475569] leading-relaxed">
            LegalBates is a technical document utility and does not provide legal advice. Review official federal rules and professional conduct standards directly from primary legal repositories:
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <li className="p-3 rounded-xl bg-[#F9F9F8] border border-[#E2E8F0]">
              <a
                href="https://www.law.cornell.edu/rules/frcp/rule_34"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#2563EB] hover:underline"
              >
                FRCP Rule 34 — Producing Documents, ESI, and Tangible Things (Cornell LII) ↗
              </a>
              <p className="text-[11px] text-[#475569] mt-0.5">
                Federal rule governing civil discovery document requests and organized production formats.
              </p>
            </li>
            <li className="p-3 rounded-xl bg-[#F9F9F8] border border-[#E2E8F0]">
              <a
                href="https://www.law.cornell.edu/rules/frcp/rule_5.2"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#2563EB] hover:underline"
              >
                FRCP Rule 5.2 — Privacy Protection For Filings Made with the Court (Cornell LII) ↗
              </a>
              <p className="text-[11px] text-[#475569] mt-0.5">
                Mandatory redaction of SSNs, taxpayer IDs, birthdates, minor initials, and financial account numbers.
              </p>
            </li>
            <li className="p-3 rounded-xl bg-[#F9F9F8] border border-[#E2E8F0]">
              <a
                href="https://www.hhs.gov/hipaa/for-professionals/privacy/special-topics/de-identification/index.html"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#2563EB] hover:underline"
              >
                HIPAA Safe Harbor De-Identification (45 CFR § 164.514(b)) — HHS.gov ↗
              </a>
              <p className="text-[11px] text-[#475569] mt-0.5">
                Official U.S. Department of Health &amp; Human Services guidance on the 18 Protected Health Information identifiers.
              </p>
            </li>
            <li className="p-3 rounded-xl bg-[#F9F9F8] border border-[#E2E8F0]">
              <a
                href="https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_1_6_confidentiality_of_information/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#2563EB] hover:underline"
              >
                ABA Model Rule 1.6(c) — Confidentiality of Information (American Bar Association) ↗
              </a>
              <p className="text-[11px] text-[#475569] mt-0.5">
                Ethical duty to make reasonable efforts to prevent inadvertent or unauthorized disclosure of client information.
              </p>
            </li>
          </ul>
        </div>
      </section>

      {/* 5. Frequently Asked Questions (h2 section + h3 questions) */}
      {seoDef.faqs.length > 0 && (
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Technical &amp; Legal Workflow Answers</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight mt-1">
            Frequently Asked Questions
          </h2>
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            {seoDef.faqs.map((faq) => (
              <div
                key={faq.question}
                className="p-4 rounded-xl bg-[#F9F9F8] border border-[#E2E8F0]"
              >
                <h3 className="text-sm font-bold text-[#0F172A] leading-snug">{faq.question}</h3>
                <p className="text-xs sm:text-sm text-[#475569] mt-2 leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6. Related High-Intent Guides & Companion Tools */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-2xs">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
          Continue Your Workflow
        </p>
        <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] tracking-tight mt-1">
          Related Legal PDF Tools &amp; Practice Guides
        </h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          {content.relatedGuides.map((item) => (
            <a
              key={item.route}
              href={item.route}
              onClick={(e) => navigate(e, item.route)}
              className="group p-4 rounded-xl bg-[#F9F9F8] border border-[#E2E8F0] hover:border-[#2563EB] transition-colors flex flex-col justify-between gap-2"
            >
              <div>
                <div className="text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                  {item.anchorText}
                </div>
                <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">{item.summary}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB]">
                <span>Explore {item.anchorText}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
};
