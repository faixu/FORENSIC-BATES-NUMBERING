/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ArrowRight } from 'lucide-react';

interface WorkflowPipelineStep {
  stepNumber: string;
  label: string;
  title: string;
  route: string;
  shortNote: string;
}

const LITIGATION_WORKFLOW_PIPELINE: readonly WorkflowPipelineStep[] = [
  {
    stepNumber: '01',
    label: 'Exhibit Sticker',
    title: 'Exhibit Sticker PDF Tool',
    route: '/exhibit-sticker-pdf',
    shortNote: 'Label EXHIBIT A-0001 tabs',
  },
  {
    stepNumber: '02',
    label: 'Merge Exhibits',
    title: 'Merge Court Exhibits',
    route: '/merge-court-exhibits',
    shortNote: 'Combine binder & slip-sheets',
  },
  {
    stepNumber: '03',
    label: 'Bates Numbering',
    title: 'Free Bates Numbering Tool',
    route: '/bates-numbering',
    shortNote: 'Stamp sequential PLTF-000001',
  },
  {
    stepNumber: '04',
    label: 'Permanent Redaction',
    title: 'Redact PDF Client-Side',
    route: '/redact-pdf',
    shortNote: 'Burn-in raster PII blackout',
  },
  {
    stepNumber: '05',
    label: 'Strip Metadata',
    title: 'Strip PDF Metadata',
    route: '/strip-pdf-metadata',
    shortNote: 'Purge /Author & XMP XML',
  },
];

interface NextStepRecommendation {
  nextRoute: string;
  nextLabel: string;
  nextTitle: string;
  rationale: string;
}

function getContextualNextStep(route: string): NextStepRecommendation {
  const clean = route.replace(/\/+$/, '').toLowerCase() || '/';
  const map: Record<string, NextStepRecommendation> = {
    '/exhibit-sticker-pdf': {
      nextRoute: '/merge-court-exhibits',
      nextLabel: 'Merge Court Exhibits & Slip-Sheets',
      nextTitle: 'Merge Court Exhibits',
      rationale:
        'Once individual PDFs carry Exhibit A/B labels, combine them into a single filing binder with US Letter divider pages and bookmarks.',
    },
    '/merge-court-exhibits': {
      nextRoute: '/bates-numbering',
      nextLabel: 'Apply Sequential Bates Numbering',
      nextTitle: 'Free Bates Numbering Tool',
      rationale:
        'Stamp continuous PLTF-000001 or EXH-0001 Bates identifiers across every page of your merged court exhibit binder.',
    },
    '/bates-numbering': {
      nextRoute: '/redact-pdf',
      nextLabel: 'Permanently Redact SSNs & Sensitive PII',
      nextTitle: 'Redact PDF Client-Side',
      rationale:
        'Before serving discovery or e-filing on PACER/CM-ECF, burn in permanent raster redactions over Social Security numbers and confidential terms.',
    },
    '/bates-stamp-pdf': {
      nextRoute: '/redact-pdf',
      nextLabel: 'Permanently Redact Sensitive Text',
      nextTitle: 'Redact PDF Client-Side',
      rationale:
        'Verify whether any stamped pages expose FRCP Rule 5.2 identifiers and flatten sensitive regions permanently in your browser.',
    },
    '/redact-pdf': {
      nextRoute: '/strip-pdf-metadata',
      nextLabel: 'Strip Hidden PDF Metadata & XMP Data',
      nextTitle: 'Strip PDF Metadata',
      rationale:
        'Run a final metadata scrub to confirm zero /Author, /Creator, /Producer, timestamps, or Adobe XMP packets remain in your exported PDF.',
    },
    '/redact-text-in-pdf': {
      nextRoute: '/strip-pdf-metadata',
      nextLabel: 'Strip Hidden PDF Metadata & XMP Data',
      nextTitle: 'Strip PDF Metadata',
      rationale:
        'After blacking out SSNs and account numbers, verify all hidden Document Info and XMP metadata fields are completely empty.',
    },
    '/strip-pdf-metadata': {
      nextRoute: '/privilege-watermark-pdf',
      nextLabel: 'Add Privilege & Confidentiality Banners',
      nextTitle: 'Privilege Watermark PDF',
      rationale:
        'Need Protective Order legends before serving opposing counsel? Stamp CONFIDENTIAL or ATTORNEYS’ EYES ONLY headers across every page.',
    },
    '/sanitize-pdf-metadata': {
      nextRoute: '/privilege-watermark-pdf',
      nextLabel: 'Add Privilege & Confidentiality Banners',
      nextTitle: 'Privilege Watermark PDF',
      rationale:
        'Apply non-obstructive Protective Order confidentiality legends locally before delivering your sanitized discovery PDF.',
    },
    '/privilege-watermark-pdf': {
      nextRoute: '/strip-pdf-metadata',
      nextLabel: 'Strip Hidden PDF Metadata Before Filing',
      nextTitle: 'Strip PDF Metadata',
      rationale:
        'Finish your production by purging drafting history, /Author names, and embedded XMP XML packets from your stamped documents.',
    },
    '/split-discovery-pdf': {
      nextRoute: '/bates-numbering',
      nextLabel: 'Apply Sequential Bates Numbering',
      nextTitle: 'Free Bates Numbering Tool',
      rationale:
        'Re-number extracted discovery exhibits sequentially with custom party prefixes and 6-digit zero-padding.',
    },
    '/normalize-pdf-margins': {
      nextRoute: '/bates-numbering',
      nextLabel: 'Apply Sequential Bates Numbering',
      nextTitle: 'Free Bates Numbering Tool',
      rationale:
        'With uniform US Letter dimensions and 32pt safe margins established, stamp crisp Bates numbers without text overlap.',
    },
    '/evidence-photo-prep': {
      nextRoute: '/exhibit-sticker-pdf',
      nextLabel: 'Add Digital Court Exhibit Stickers',
      nextTitle: 'Exhibit Sticker PDF Tool',
      rationale:
        'Stamp EXHIBIT A-0001 labels onto your EXIF-scrubbed photo exhibit PDF before merging into your motion packet.',
    },
  };

  return (
    map[clean] || {
      nextRoute: '/redact-pdf',
      nextLabel: 'Permanently Redact Sensitive Text',
      nextTitle: 'Redact PDF Client-Side',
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
          title={nextStep.nextTitle}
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
                  title={stage.title}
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
                    <span className={isRecommendedNext ? 'text-[#2563EB]' : 'text-[#475569]'}>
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
