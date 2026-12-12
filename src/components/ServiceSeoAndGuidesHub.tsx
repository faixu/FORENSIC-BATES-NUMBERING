/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileBadge,
  FileCheck2,
  HelpCircle,
  Info,
  MessageSquare,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import {
  GUIDE_HUB_ARTICLES,
  getGuideArticleByRoute,
  getGuideThreeLinkPath,
  getProofAndTrustForRoute,
  getRouteSeoPageDefinition,
  type GuideArticleDefinition,
} from '../data/seoRoutesRegistry';
import {
  getGeoAeoBundleForRoute,
  mergeDeduplicatedFaqs,
} from '../data/geoAeoContent';
import {
  RelatedToolsInternalLinks,
  ToolBreadcrumbs,
} from './InternalLinkingSection';
import { BatesFormatPreviewer } from './BatesFormatPreviewer';
import { WorkflowNextStepBanner } from './WorkflowNextStepBanner';
import { getDescriptiveLinkTitle } from '../data/linkTitles';

function navigateInternalLink(
  e: React.MouseEvent<HTMLAnchorElement>,
  targetRoute: string,
  onNavigateToRoute: (route: string) => void
) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
    return;
  }
  e.preventDefault();
  const [pathOnly, hashPart] = targetRoute.split('#');
  const cleanTargetPath = pathOnly || '/';
  onNavigateToRoute(cleanTargetPath);
  if (hashPart) {
    setTimeout(() => {
      document.getElementById(hashPart)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

interface ProofAndTrustSectionProps {
  route: string;
  onNavigateToRoute: (route: string) => void;
  hideComparisonImage?: boolean;
}

/**
 * Renders priority-page proof and trust content:
 * 1. Short pre-filing / production review checklist
 * 2. Before-and-after visual comparison diagram with descriptive alt text
 * 3. Supported file formats & 50 MB zero-upload browser limits
 * 4. 3-step redaction text-removal verification guide
 * 5. About / Author expertise attribution linking to /about
 */
const CORE_LEGAL_TOOL_ROUTES = new Set<string>([
  '/',
  '/bates-stamp-pdf',
  '/bates-numbering',
  '/redact-pdf',
  '/redact-text-in-pdf',
  '/strip-pdf-metadata',
  '/exhibit-sticker-pdf',
  '/tools/redact-medical-records-pdf',
  '/sanitize-pdf-metadata',
  '/privilege-watermark-pdf',
  '/merge-court-exhibits',
  '/split-discovery-pdf',
  '/normalize-pdf-margins',
  '/evidence-photo-prep',
]);

export const ProofAndTrustSection: React.FC<ProofAndTrustSectionProps> = ({
  route,
  onNavigateToRoute,
  hideComparisonImage = false,
}) => {
  const proof = getProofAndTrustForRoute(route);
  const [feedbackVote, setFeedbackVote] = useState<'yes' | 'no' | null>(null);
  const isRedactionRoute =
    route.includes('redact') || route.includes('hipaa') || route.includes('financial');

  return (
    <div
      data-testid="proof-and-trust-section"
      className="space-y-6"
    >
      {/* Pre-Filing Review Checklist + Before-and-After Diagram */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
          <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Verification &amp; Visual Proof</span>
        </div>
        <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] mt-1">
          {proof.checklistTitle}
        </h2>

        <ul className="mt-4 space-y-2.5">
          {proof.checklistItems.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 text-sm text-[#334155] leading-relaxed"
            >
              <CheckCircle2
                className="w-4 h-4 text-[#2563EB] shrink-0 mt-1"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        {!hideComparisonImage && (
          <figure className="mt-6 pt-6 border-t border-slate-100">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-[#F8FAFC] p-2">
              <div className="aspect-[920/360] w-full overflow-hidden rounded-lg">
                <img
                  src={proof.comparisonImage.src}
                  alt={proof.comparisonImage.alt}
                  width={proof.comparisonImage.width}
                  height={proof.comparisonImage.height}
                  loading="eager"
                  fetchPriority="high"
                  className="w-full h-full object-contain rounded-lg block"
                />
              </div>
            </div>
            <figcaption className="mt-2.5 text-xs text-[#475569] leading-relaxed">
              {proof.comparisonImage.caption}
            </figcaption>
          </figure>
        )}
      </div>

      {/* Supported Formats / 50 MB Limits (+ 3-Step Redaction Verification Guide on redaction routes only) */}
      <div className={`grid grid-cols-1 ${isRedactionRoute ? 'lg:grid-cols-2' : ''} gap-6`}>
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Technical Specifications</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A] mt-1">
              {proof.specsHeading}
            </h2>
            <p className="text-xs sm:text-sm text-[#334155] mt-2 leading-relaxed">
              {proof.sizeLimitSummary}
            </p>
            <ul className="mt-4 space-y-2">
              {proof.supportedFormats.map((fmt) => (
                <li
                  key={fmt}
                  className="flex items-start gap-2 text-xs sm:text-sm text-[#0F172A] font-medium"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{fmt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
            <span>Max File / Session Limit: <strong className="text-[#0F172A]">50 MB</strong></span>
            <span>Output: <strong className="text-[#0F172A]">No Watermarks · No Daily Limits</strong></span>
            <span>Retention: <strong className="text-[#0F172A]">0 Bytes on Server</strong></span>
          </div>
        </div>

        {isRedactionRoute && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              <SearchCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Independent Forensic Check</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A] mt-1">
              {proof.redactionVerificationTitle}
            </h2>
            <ol className="mt-4 space-y-3">
              {proof.redactionVerificationSteps.map((item) => (
                <li
                  key={item.step}
                  className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80"
                >
                  <div className="text-xs font-bold text-[#0F172A]">{item.step}</div>
                  <p className="text-xs text-[#475569] mt-1 leading-relaxed">{item.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      {/* Testing Methodology, Honest Limitations & Primary Regulatory Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            <Info className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Verification &amp; Scope Boundaries</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
            {proof.testingHeading}
          </h2>
          <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
            {proof.testingMethodology}
          </p>
          <ul className="space-y-2 pt-1">
            {proof.honestLimitations.map((limitation) => (
              <li
                key={limitation}
                className="flex items-start gap-2 text-xs text-[#475569] leading-relaxed"
              >
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
                <span>{limitation}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Authoritative Primary References</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
            {proof.sourcesHeading}
          </h2>
          <p className="text-xs text-[#475569] leading-relaxed">
            {proof.sourcesIntro}
          </p>
          <ul className="space-y-2.5 pt-1">
            {proof.primarySources.map((src) => (
              <li
                key={src.url}
                className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-1"
              >
                <a
                  href={src.url}
                  title={getDescriptiveLinkTitle(src.url, src.label)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:underline"
                >
                  <span>{src.label}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
                <div className="text-[11px] font-medium text-slate-600">{src.publisher}</div>
                <p className="text-xs text-[#475569] leading-relaxed">{src.summary}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Author Attribution & People-First Utility Feedback */}
      <div className="bg-[#F8FAFC] rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-[#2563EB]" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                Authored &amp; Maintained By · {proof.authorReviewedDate}
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[#0F172A] mt-0.5">
                {proof.authorName}
              </h3>
              <p className="text-xs text-[#475569] font-medium">{proof.authorRole}</p>
              <p className="text-xs text-[#475569] mt-1.5 leading-relaxed max-w-3xl">
                {proof.authorBio}
              </p>
            </div>
          </div>
          <a
            href="/about"
            title="About LegalBates"
            onClick={(e) => navigateInternalLink(e, '/about', onNavigateToRoute)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors shrink-0 self-start sm:self-center whitespace-nowrap"
          >
            <span>About Our Engineering Standards</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="pt-4 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#475569]">
            <MessageSquare className="w-3.5 h-3.5 text-[#2563EB] shrink-0" aria-hidden="true" />
            {feedbackVote === null ? (
              <span>Was this tool and compliance guidance helpful for your workflow?</span>
            ) : feedbackVote === 'yes' ? (
              <span className="font-medium text-emerald-700">
                Thank you for your feedback — we review user input to keep every guide accurate and practical.
              </span>
            ) : (
              <span>
                Thanks for letting us know.{' '}
                <a
                  href={`mailto:contact@legalbates.com?subject=${encodeURIComponent(`Page Feedback: ${route}`)}`}
                  title="Email LegalBates Feedback"
                  aria-label="Email LegalBates Feedback"
                  className="font-semibold text-[#1D4ED8] underline"
                >
                  Send us specific improvement notes
                </a>{' '}
                so we can fix missing details.
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFeedbackVote('yes')}
              aria-pressed={feedbackVote === 'yes'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                feedbackVote === 'yes'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
              }`}
            >
              <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Yes, helpful</span>
            </button>
            <button
              type="button"
              onClick={() => setFeedbackVote('no')}
              aria-pressed={feedbackVote === 'no'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                feedbackVote === 'no'
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
              }`}
            >
              <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Needs improvement</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface GuidesTopicalHubViewProps {
  onNavigateToRoute: (route: string) => void;
}

export const GuidesTopicalHubView: React.FC<GuidesTopicalHubViewProps> = ({
  onNavigateToRoute,
}) => {
  const seoDef = getRouteSeoPageDefinition('/guides');

  return (
    <div data-testid="guides-topical-hub-view" className="space-y-12">
      <ToolBreadcrumbs route="/guides" onNavigate={onNavigateToRoute} />

      {/* Centered Hero Header for Guides Topical Hub */}
      <section className="text-center max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-semibold mb-4">
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{seoDef.heroBadge}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-bold text-[#0F172A] tracking-tight leading-tight">
          {seoDef.h1}
        </h1>
        <p className="text-base sm:text-lg text-[#475569] mt-4 leading-relaxed">
          {seoDef.subtitle}
        </p>

        {/* Priority Core Tool Links + Malformed PDF Troubleshooting Link */}
        <div
          data-testid="guides-hub-priority-tool-links"
          className="mt-5 p-4 rounded-xl bg-white border border-slate-200 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs sm:text-sm"
        >
          <span className="font-semibold text-slate-600">Priority Tools:</span>
          <a
            href="/redact-pdf"
            title="Redact PDF Client-Side"
            onClick={(e) => navigateInternalLink(e, '/redact-pdf', onNavigateToRoute)}
            className="font-semibold text-[#2563EB] hover:underline"
          >
            Permanent PDF redaction
          </a>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <a
            href="/merge-court-exhibits"
            title="Merge Court Exhibits"
            onClick={(e) => navigateInternalLink(e, '/merge-court-exhibits', onNavigateToRoute)}
            className="font-semibold text-[#2563EB] hover:underline"
          >
            Merge court exhibits
          </a>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <a
            href="/privilege-watermark-pdf"
            title="Privilege Watermark PDF"
            onClick={(e) => navigateInternalLink(e, '/privilege-watermark-pdf', onNavigateToRoute)}
            className="font-semibold text-[#2563EB] hover:underline"
          >
            Privilege watermark PDF
          </a>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <a
            href="/bates-stamp-pdf"
            title="Bates Stamp PDF Tool"
            onClick={(e) => navigateInternalLink(e, '/bates-stamp-pdf', onNavigateToRoute)}
            className="font-semibold text-[#2563EB] hover:underline"
          >
            Bates stamp PDF
          </a>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <a
            href="/guides/bates-numbering-best-practices"
            title="Bates Numbering Guide"
            onClick={(e) =>
              navigateInternalLink(e, '/guides/bates-numbering-best-practices', onNavigateToRoute)
            }
            className="font-semibold text-[#2563EB] hover:underline"
          >
            Bates numbering best practices
          </a>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <a
            href="/guides/malformed-pdf-structure"
            title="Malformed PDF Structure Repair Guide"
            onClick={(e) =>
              navigateInternalLink(e, '/guides/malformed-pdf-structure', onNavigateToRoute)
            }
            className="font-semibold text-[#2563EB] hover:underline"
          >
            fix a malformed PDF structure
          </a>
        </div>

        {/* Featured Guide + Concise "What are Bates-stamped documents?" Explainer */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-4 text-left">
          <div
            data-testid="guides-what-are-bates-stamped-documents"
            className="md:col-span-7 p-5 rounded-2xl bg-white border border-slate-200 space-y-2"
          >
            <div className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              Discovery Basics
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
              What are Bates-stamped documents?
            </h2>
            <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
              Bates-stamped documents are litigation records, discovery productions, or court exhibits
              marked with a unique sequential identifier (such as{' '}
              <span className="font-mono text-xs text-[#0F172A]">PLTF-000001</span> or{' '}
              <span className="font-mono text-xs text-[#0F172A]">EXH-A-0001</span>) on every page so
              attorneys, witnesses, and judges cite the exact page without ambiguity. Ready to prepare a
              filing? You can{' '}
              <a
                href="/bates-stamp-pdf"
                title="Bates Stamp PDF Tool"
                onClick={(e) => navigateInternalLink(e, '/bates-stamp-pdf', onNavigateToRoute)}
                className="font-semibold text-[#1D4ED8] underline underline-offset-2 hover:text-blue-900"
              >
                stamp Bates numbers on a PDF
              </a>{' '}
              or apply{' '}
              <a
                href="/redact-pdf"
                title="Redact PDF Client-Side"
                onClick={(e) => navigateInternalLink(e, '/redact-pdf', onNavigateToRoute)}
                className="font-semibold text-[#1D4ED8] underline underline-offset-2 hover:text-blue-900"
              >
                permanent PDF redaction
              </a>{' '}
              locally inside your browser.
            </p>
          </div>
          <div className="md:col-span-5 p-5 rounded-2xl bg-blue-50/70 border border-blue-200 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
                Featured Standards Reference
              </div>
              <h2 className="text-base font-bold text-[#0F172A]">
                <a
                  href="/guides/bates-numbering-best-practices"
                  title="Bates Numbering Guide"
                  onClick={(e) =>
                    navigateInternalLink(
                      e,
                      '/guides/bates-numbering-best-practices',
                      onNavigateToRoute
                    )
                  }
                  className="hover:text-[#1D4ED8] transition-colors"
                >
                  Bates numbering best practices
                </a>
              </h2>
              <p className="text-xs text-[#334155] leading-relaxed">
                Standard party prefixes, 6-to-8 digit zero-padding rules, 36pt safe margin geometry,
                and Confidential / AEO legends with an interactive US Letter preview.
              </p>
            </div>
            <a
              href="/guides/bates-numbering-best-practices"
              title="Bates Numbering Guide"
              onClick={(e) =>
                navigateInternalLink(
                  e,
                  '/guides/bates-numbering-best-practices',
                  onNavigateToRoute
                )
              }
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:underline"
            >
              <span>Read Bates numbering best practices</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Named Editorial Authorship & Review Attribution Block on /guides */}
        <div
          data-testid="guides-hub-editorial-authorship"
          className="mt-4 p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
              <Award className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-bold text-[#0F172A]">
                Written &amp; Reviewed by Faisal Hassan Dar, Lead Legal PDF Systems Engineer — LegalBates Editorial Team
              </div>
              <p className="text-xs text-[#475569]">
                Specializing in client-side <code className="font-mono text-[#0F172A]">pdf-lib</code> / <code className="font-mono text-[#0F172A]">pdfjs-dist</code> browser architecture, FRCP Rule 5.2, and HIPAA Safe Harbor formatting · <strong className="text-[#0F172A]">Last Reviewed: December 10, 2026</strong>
              </p>
              <p className="text-[11px] text-[#475569]">
                LegalBates provides local PDF processing software and technical workflow documentation—it does not constitute legal advice.
              </p>
            </div>
          </div>
          <a
            href="/about"
            title="About LegalBates"
            onClick={(e) => navigateInternalLink(e, '/about', onNavigateToRoute)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors shrink-0 self-start sm:self-center whitespace-nowrap"
          >
            <span>Editorial Standards</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>

        {/* Prominent Editorial Cards Linking to All Standalone Guide Pages */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-left">
          <a
            href="/guides/bates-numbering-best-practices"
            title="Bates Numbering Guide"
            onClick={(e) =>
              navigateInternalLink(e, '/guides/bates-numbering-best-practices', onNavigateToRoute)
            }
            className="group p-5 bg-white rounded-xl border border-slate-200 hover:border-[#2563EB] hover:bg-[#F8FAFC] transition-all shadow-2xs flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                <span className="truncate">Discovery Standards · FRCP 34</span>
                <span className="text-slate-600 shrink-0">8 min read</span>
              </div>
              <h2 className="text-sm sm:text-base font-bold text-[#0F172A] group-hover:text-[#2563EB] mt-2 transition-colors leading-snug">
                Bates numbering best practices
              </h2>
              <p className="text-xs text-[#475569] mt-2 line-clamp-3 leading-relaxed">
                Formatting prefixes (SMITH-000001), 6-to-8 digit zero-padding rules, bottom-right safe margin placement, and Confidential / AEO legends with an interactive layout preview.
              </p>
            </div>
            <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#2563EB]">
              <span>Read full guide</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
            </div>
          </a>
          {GUIDE_HUB_ARTICLES.map((article) => {
            const articleRoute = `/guides/${article.slug}`;
            return (
              <a
                key={article.id}
                href={articleRoute}
                title={getDescriptiveLinkTitle(articleRoute, article.title)}
                onClick={(e) => navigateInternalLink(e, articleRoute, onNavigateToRoute)}
                className="group p-5 bg-white rounded-xl border border-slate-200 hover:border-[#2563EB] hover:bg-[#F8FAFC] transition-all shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                    <span className="truncate">{article.categoryBadge}</span>
                    <span className="text-slate-600 shrink-0">{article.readingTime}</span>
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-[#0F172A] group-hover:text-[#2563EB] mt-2 transition-colors leading-snug">
                    {article.title}
                  </h2>
                  <p className="text-xs text-[#475569] mt-2 line-clamp-3 leading-relaxed">
                    {article.summary}
                  </p>
                </div>
                <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#2563EB]">
                  <span>Read full guide</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Three Full-Length Practice Articles */}
      <section aria-label="Published Legal PDF Guide Articles" className="space-y-8">
        {GUIDE_HUB_ARTICLES.map((article) => {
          const articleRoute = `/guides/${article.slug}`;
          return (
            <article
              key={article.id}
              id={article.id}
              data-testid={`guide-article-${article.id}`}
              className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-100">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                    {article.categoryBadge} • {article.readingTime}
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1 tracking-tight">
                    <a
                      href={articleRoute}
                      title={getDescriptiveLinkTitle(articleRoute, article.title)}
                      onClick={(e) => navigateInternalLink(e, articleRoute, onNavigateToRoute)}
                      className="hover:text-[#2563EB] transition-colors"
                    >
                      {article.title}
                    </a>
                  </h2>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <a
                    href={articleRoute}
                    title={getDescriptiveLinkTitle(articleRoute, article.title)}
                    onClick={(e) => navigateInternalLink(e, articleRoute, onNavigateToRoute)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-[#0F172A] text-xs font-semibold hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
                  >
                    <span>Standalone Guide</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <a
                    href={article.primaryToolLink.route}
                    title={getDescriptiveLinkTitle(article.primaryToolLink.route, article.primaryToolLink.anchorText)}
                    onClick={(e) => navigateInternalLink(e, article.primaryToolLink.route, onNavigateToRoute)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700 transition-colors shadow-2xs"
                  >
                    <span>{article.primaryToolLink.anchorText}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <p className="text-sm sm:text-base text-[#334155] mt-5 leading-relaxed font-medium">
                {article.summary}
              </p>

              <div className="mt-6 space-y-6">
                {article.sections.map((sec) => (
                  <div key={sec.heading} className="p-5 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
                    <h3 className="text-base sm:text-lg font-bold text-[#0F172A]">
                      {sec.heading}
                    </h3>
                    <div className="mt-2 space-y-2.5 text-sm text-[#334155] leading-relaxed">
                      {sec.paragraphs.map((p, pIdx) => (
                        <p key={pIdx}>{p}</p>
                      ))}
                    </div>
                    {sec.checklist && sec.checklist.length > 0 && (
                      <ul className="mt-3.5 space-y-1.5 border-t border-slate-200/70 pt-3">
                        {sec.checklist.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-xs sm:text-sm text-[#0F172A] font-medium"
                          >
                            <CheckCircle2
                              className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>

              {/* Key Takeaway & Descriptive Internal Tool Anchors */}
              <div className="mt-6 p-4 rounded-xl bg-blue-50/70 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1E40AF]">
                      Practitioner Takeaway
                    </span>
                    <p className="text-xs sm:text-sm text-[#0F172A] mt-0.5 leading-relaxed">
                      {article.keyTakeaway}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3 text-xs">
                <span className="font-semibold uppercase tracking-wider text-slate-600">
                  Matching Tools &amp; Workflows:
                </span>
                <a
                  href={article.primaryToolLink.route}
                  title={getDescriptiveLinkTitle(article.primaryToolLink.route, article.primaryToolLink.anchorText)}
                  onClick={(e) => navigateInternalLink(e, article.primaryToolLink.route, onNavigateToRoute)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-[#2563EB] font-semibold border border-blue-200 hover:bg-blue-100 transition-colors"
                >
                  <span>{article.primaryToolLink.anchorText}</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </a>
                {article.secondaryLinks.map((secLink) => (
                  <a
                    key={secLink.route + secLink.anchorText}
                    href={secLink.route}
                    title={getDescriptiveLinkTitle(secLink.route, secLink.anchorText)}
                    onClick={(e) => navigateInternalLink(e, secLink.route, onNavigateToRoute)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8FAFC] text-[#0F172A] font-semibold border border-slate-200 hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
                  >
                    <span>{secLink.anchorText}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </article>
          );
        })}
      </section>

      {/* Guides Hub Proof/Trust, FAQ & Related Tools */}
      <ServiceRouteSeoSection route="/guides" onNavigateToRoute={onNavigateToRoute} />
      <RelatedToolsInternalLinks route="/guides" onNavigate={onNavigateToRoute} />
    </div>
  );
};

interface GuideArticlePageViewProps {
  article: GuideArticleDefinition;
  onNavigateToRoute: (route: string) => void;
}

/**
 * Dedicated standalone guide article route (/guides/<slug>) for high-intent search queries.
 */
export const GuideArticlePageView: React.FC<GuideArticlePageViewProps> = ({
  article,
  onNavigateToRoute,
}) => {
  const articleRoute = `/guides/${article.slug}`;
  const seoDef = getRouteSeoPageDefinition(articleRoute);
  const proof = getProofAndTrustForRoute(articleRoute);
  const otherGuides = GUIDE_HUB_ARTICLES.filter((g) => g.slug !== article.slug);

  return (
    <div data-testid="standalone-guide-article-view" className="space-y-10">
      <ToolBreadcrumbs route={articleRoute} onNavigate={onNavigateToRoute} />

      {/* Back to Guides Hub + Hero */}
      <section className="max-w-4xl mx-auto">
        <a
          href="/guides"
          title="Legal PDF Guides"
          onClick={(e) => navigateInternalLink(e, '/guides', onNavigateToRoute)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Legal PDF Practice Guides</span>
        </a>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
          <span>{article.categoryBadge}</span>
          <span aria-hidden="true" className="text-slate-400">•</span>
          <span className="text-slate-600">{article.readingTime}</span>
          <span aria-hidden="true" className="text-slate-400">•</span>
          <time dateTime="2026-12-10" className="text-slate-600 normal-case font-medium">
            Updated December 10, 2026
          </time>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#0F172A] tracking-tight leading-tight mt-2">
          {article.title}
        </h1>
        <p className="text-base sm:text-lg text-[#475569] mt-4 leading-relaxed">
          {article.summary}
        </p>

        {/* Top Callout Card (#F8FAFC) with Direct Royal-Blue CTA Button */}
        {article.topCallout ? (
          <div
            data-testid="guide-top-callout-card"
            className="mt-6 p-5 sm:p-6 rounded-2xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
          >
            <div className="space-y-1.5">
              {article.topCallout.eyebrow && (
                <div className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                  {article.topCallout.eyebrow}
                </div>
              )}
              <p className="text-sm text-[#334155] leading-relaxed max-w-2xl">
                {article.topCallout.description}
              </p>
              <p className="text-xs font-medium text-[#475569] pt-0.5">
                {article.topCallout.trustLine}
              </p>
            </div>
            <a
              href={article.topCallout.ctaRoute}
              title={getDescriptiveLinkTitle(article.topCallout.ctaRoute, article.topCallout.ctaLabel)}
              onClick={(e) => navigateInternalLink(e, article.topCallout!.ctaRoute, onNavigateToRoute)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 transition-colors shadow-2xs shrink-0 whitespace-nowrap"
            >
              <span>{article.topCallout.ctaLabel}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        ) : (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href={article.primaryToolLink.route}
              title={getDescriptiveLinkTitle(article.primaryToolLink.route, article.primaryToolLink.anchorText)}
              onClick={(e) => navigateInternalLink(e, article.primaryToolLink.route, onNavigateToRoute)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 transition-colors shadow-2xs"
            >
              <span>{article.primaryToolLink.anchorText}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            {article.secondaryLinks.map((secLink) => (
              <a
                key={secLink.route}
                href={secLink.route}
                title={getDescriptiveLinkTitle(secLink.route, secLink.anchorText)}
                onClick={(e) => navigateInternalLink(e, secLink.route, onNavigateToRoute)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
              >
                <span>{secLink.anchorText}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Interactive Bates Format Previewer Widget on /guides/bates-number-examples */}
      {article.slug === 'bates-number-examples' && (
        <BatesFormatPreviewer onNavigateToRoute={onNavigateToRoute} />
      )}

      {/* Main Article Body */}
      <article className="max-w-4xl mx-auto bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-2xs space-y-6">
        {article.sections.map((sec) => (
          <div key={sec.heading} className="p-5 sm:p-6 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
            <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">{sec.heading}</h2>
            <div className="mt-2.5 space-y-3 text-sm sm:text-base text-[#334155] leading-relaxed">
              {sec.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            {sec.table && (
              <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <caption className="sr-only">{sec.table.caption}</caption>
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-slate-200">
                      {sec.table.headers.map((header) => (
                        <th
                          key={header}
                          scope="col"
                          className="px-4 py-3 font-semibold text-[#0F172A] whitespace-nowrap"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sec.table.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-[#F8FAFC]/60 transition-colors">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-4 py-3 align-top ${
                              cIdx === 0
                                ? 'font-semibold text-[#0F172A]'
                                : cIdx === 1 && cell.includes('-') && /[0-9]{3,}/.test(cell)
                                ? 'font-mono text-xs text-[#2563EB] font-semibold'
                                : 'text-[#334155]'
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {sec.checklist && sec.checklist.length > 0 && (
              <ul className="mt-4 space-y-2.5 border-t border-slate-200/70 pt-4">
                {sec.checklist.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-[#0F172A] font-medium leading-relaxed"
                  >
                    <CheckCircle2
                      className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}

            {sec.inlineLinks && sec.inlineLinks.length > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-200/70 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {sec.inlineLinks.map((il) => (
                  <a
                    key={il.route + il.label}
                    href={il.route}
                    title={getDescriptiveLinkTitle(il.route, il.label)}
                    onClick={(e) => navigateInternalLink(e, il.route, onNavigateToRoute)}
                    className="group p-3.5 rounded-xl bg-white border border-slate-200 hover:border-[#2563EB] transition-colors flex flex-col justify-between gap-1.5"
                  >
                    <span className="text-xs sm:text-sm font-bold text-[#2563EB] group-hover:underline flex items-center justify-between gap-2">
                      <span>{il.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </span>
                    <span className="text-xs text-[#475569] leading-relaxed">{il.context}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}

        <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#1E40AF]">
              Practitioner Takeaway
            </span>
            <p className="text-sm text-[#0F172A] mt-0.5 leading-relaxed">{article.keyTakeaway}</p>
          </div>
        </div>

        {/* Structured 3-Link Guide-to-Tool Pathway (Matching Tool -> Checklist/Verification Guide -> Next Related Workflow) */}
        {(() => {
          const path3 = getGuideThreeLinkPath(article.slug);
          const steps = [path3.matchingTool, path3.checklistGuide, path3.nextWorkflow];
          return (
            <div
              data-testid="guide-three-link-pathway"
              className="pt-5 border-t border-slate-200 space-y-3"
            >
              <div className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                Recommended 3-Step Legal Workflow Path
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {steps.map((step) => (
                  <a
                    key={step.role + step.route}
                    href={step.route}
                    title={getDescriptiveLinkTitle(step.route, step.anchorText)}
                    onClick={(e) => navigateInternalLink(e, step.route, onNavigateToRoute)}
                    className="group p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 hover:border-[#2563EB] hover:bg-white transition-all flex flex-col justify-between gap-2"
                  >
                    <div>
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#2563EB] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                        {step.role}
                      </span>
                      <div className="text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] mt-2 flex items-center justify-between gap-2">
                        <span>{step.anchorText}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </div>
                      <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          );
        })()}
      </article>

      {/* Compact Editorial Credentials & Primary Regulatory References (differentiates guides from product pages) */}
      <section
        aria-label="Editorial Credentials and Primary Regulatory Sources"
        className="max-w-4xl mx-auto bg-[#F8FAFC] rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5"
      >
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{proof.sourcesHeading}</span>
          </div>
          <ul className="mt-3 space-y-2.5">
            {proof.primarySources.map((src) => (
              <li
                key={src.url}
                className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-1"
              >
                <a
                  href={src.url}
                  title={getDescriptiveLinkTitle(src.url, src.label)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:underline"
                >
                  <span>{src.label}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
                <div className="text-[11px] font-medium text-slate-600">{src.publisher}</div>
                <p className="text-xs text-[#475569] leading-relaxed">{src.summary}</p>
              </li>
            ))}
          </ul>
        </div>
        <div
          data-testid="guide-article-editorial-authorship"
          className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
              <Award className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-bold text-[#0F172A]">
                {proof.authorName}
              </div>
              <p className="text-xs text-[#475569] font-medium">
                {proof.authorRole} · <strong className="text-[#0F172A]">{proof.authorReviewedDate}</strong>
              </p>
              <p className="text-xs text-[#475569] leading-relaxed">
                {proof.authorBio}
              </p>
            </div>
          </div>
          <a
            href="/about"
            title="About LegalBates"
            onClick={(e) => navigateInternalLink(e, '/about', onNavigateToRoute)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors shrink-0 self-start sm:self-center whitespace-nowrap"
          >
            <span>Editorial Standards</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* Article-Specific FAQs */}
      {seoDef.faqs.length > 0 && (
        <section className="max-w-4xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Guide Questions &amp; Verification</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] mt-1">
            Frequently Asked Questions
          </h2>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {seoDef.faqs.map((faq) => (
              <div key={faq.question} className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200">
                <h3 className="text-sm font-bold text-[#0F172A]">{faq.question}</h3>
                <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Continue Reading Other Guides */}
      <section className="max-w-4xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs">
        <div className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
          Continue Reading
        </div>
        <h2 className="text-lg font-bold text-[#0F172A] mt-1">More Legal PDF Practice Guides</h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {otherGuides.map((g) => {
            const target = `/guides/${g.slug}`;
            return (
              <a
                key={g.slug}
                href={target}
                title={getDescriptiveLinkTitle(target, g.title)}
                onClick={(e) => navigateInternalLink(e, target, onNavigateToRoute)}
                className="group p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 hover:border-[#2563EB] hover:bg-white transition-all flex flex-col justify-between"
              >
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                    {g.categoryBadge}
                  </span>
                  <h3 className="text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] mt-1">
                    {g.title}
                  </h3>
                  <p className="text-xs text-[#475569] mt-1.5 line-clamp-2 leading-relaxed">
                    {g.summary}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB]">
                  <span>Read guide</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </a>
            );
          })}
        </div>
      </section>

      <RelatedToolsInternalLinks route={articleRoute} onNavigate={onNavigateToRoute} />
    </div>
  );
};

interface ServiceRouteSeoSectionProps {
  route: string;
  onNavigateToRoute: (route: string) => void;
}

/**
 * Renders route-specific Service Overview, Formatting Examples, Proof & Trust verification block,
 * Contextual Internal Links (Related Workflow + Relevant Guide + Main Tool),
 * and Route-Specific FAQs so every page has unique, authoritative content.
 */
export const ServiceRouteSeoSection: React.FC<ServiceRouteSeoSectionProps> = ({
  route,
  onNavigateToRoute,
}) => {
  const def = getRouteSeoPageDefinition(route);
  const proof = getProofAndTrustForRoute(route);
  const geoAeo = getGeoAeoBundleForRoute(route);
  const isHomeRoute = route === '/';
  const isCoreLegalToolRoute = CORE_LEGAL_TOOL_ROUTES.has(route);
  const synchronizedFaqs = isHomeRoute
    ? mergeDeduplicatedFaqs(def.faqs, geoAeo.queryFanOutFaqs)
    : def.faqs;

  const showWorkflowNextStep =
    !['/guides', '/about', '/privacy', '/terms', '/contact', '/sitemap'].includes(route) &&
    !route.startsWith('/guides/') &&
    !route.startsWith('/compare/');

  return (
    <section
      aria-label={`${def.h1} Specifications, Workflow Overview, and Contextual Links`}
      data-testid="service-route-seo-section"
      className="mt-14 pt-10 border-t border-slate-200 space-y-10"
    >
      {/* Contextual Next Step in Litigation Workflow Banner */}
      {showWorkflowNextStep && (
        <WorkflowNextStepBanner
          currentRoute={route}
          onNavigateToRoute={onNavigateToRoute}
        />
      )}

      {/* 0. AEO Direct Answer Blocks & Entity Summary (Homepage only — avoids cross-page boilerplate repetition) */}
      {isHomeRoute && (
        <div
          data-testid="aeo-direct-answers"
          className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs space-y-6"
        >
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
              Verified Local-Browser Architecture
            </div>
            <p className="text-sm text-[#0F172A] font-medium mt-1 leading-relaxed">
              {geoAeo.entitySummary}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {geoAeo.directAnswers.map((block) => (
              <article
                key={block.questionHeading}
                className="p-5 rounded-xl bg-[#F8FAFC] border border-slate-200/90"
              >
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#2563EB] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                  {block.keyFactTag}
                </span>
                <h2 className="text-base sm:text-lg font-bold text-[#0F172A] mt-2 leading-snug">
                  {block.questionHeading}
                </h2>
                <p className="text-sm text-[#334155] mt-2 leading-relaxed">
                  {block.directAnswer}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* 1. Service Overview & Unique Copy */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              {def.heroBadge}
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] mt-1 tracking-tight">
              {isCoreLegalToolRoute ? proof.firstSupportingHeading : `${def.h1} — Practice Summary`}
            </h2>
          </div>
          <a
            href="#workspace"
            title={getDescriptiveLinkTitle(def.primaryActionRoute, def.primaryActionLabel)}
            onClick={(e) => {
              e.preventDefault();
              const el = document.getElementById('workspace');
              if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              } else {
                onNavigateToRoute(def.primaryActionRoute);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
          >
            <span>{def.primaryActionLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>

        {def.whenToUse && (
          <div
            data-testid="when-to-use-callout"
            className="mb-5 p-5 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1.5"
          >
            <div className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
              When to use this page
            </div>
            <p className="text-sm sm:text-base text-[#0F172A] leading-relaxed">
              {def.whenToUse}
            </p>
          </div>
        )}

        <div className="space-y-3 text-sm text-[#334155] leading-relaxed">
          {def.introParagraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        {def.uniqueWorkflowExample && (
          <div
            data-testid="unique-workflow-example"
            className="mt-5 p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2"
          >
            <div className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
              Practitioner Workflow Example
            </div>
            <h3 className="text-base font-bold text-[#0F172A]">
              {def.uniqueWorkflowExample.title}
            </h3>
            <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
              <strong className="text-[#0F172A]">Scenario:</strong>{' '}
              {def.uniqueWorkflowExample.scenario}
            </p>
            <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
              <strong className="text-[#0F172A]">Execution Steps:</strong>{' '}
              {def.uniqueWorkflowExample.steps}
            </p>
          </div>
        )}

        {/* 2. Practical Examples & Formatting Specifications */}
        {def.examples.length > 0 && (
          <div className="mt-6 pt-6 border-t border-slate-100">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 mb-3 flex items-center gap-1.5">
              <FileBadge className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
              <span>Practical Examples &amp; Formatting Specifications</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {def.examples.map((ex) => (
                <div
                  key={ex.label}
                  className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/90 flex flex-col justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-[#0F172A]">{ex.label}</div>
                    <code className="block mt-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-mono text-[#2563EB] font-semibold break-all">
                      {ex.codeSample}
                    </code>
                  </div>
                  <p className="text-xs text-[#475569] mt-2.5 leading-relaxed">{ex.useCase}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Proof & Trust: Pre-Filing Checklist, Before-and-After Diagram, Limits & Author (Core legal tools only) */}
      {isCoreLegalToolRoute && (
        <ProofAndTrustSection route={route} onNavigateToRoute={onNavigateToRoute} />
      )}

      {/* 4. Clear Internal-Link Structure: Related Workflow + Relevant Guide + Main Tool */}
      {def.contextualLinks.length > 0 && (
        <div
          data-testid="contextual-service-internal-links"
          className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Connected Legal Workflows &amp; Practice Guides</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] mt-1">
            Recommended Next Steps, Guides &amp; Companion Tools
          </h2>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            {def.contextualLinks.map((item) => (
              <a
                key={item.route + item.anchorText}
                href={item.route}
                title={getDescriptiveLinkTitle(item.route, item.anchorText)}
                onClick={(e) => navigateInternalLink(e, item.route, onNavigateToRoute)}
                className="group p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 hover:border-[#2563EB] hover:bg-white transition-all flex flex-col justify-between"
              >
                <div>
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#2563EB] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                    {item.roleLabel}
                  </span>
                  <div className="text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] mt-2 flex items-center justify-between gap-2 transition-colors">
                    <span>{item.anchorText}</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#2563EB] group-hover:translate-x-0.5 transition-all shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* 4b. GEO Platform Comparison Table & Technical Specifications (Homepage only) */}
      {isHomeRoute && (
        <div
          data-testid="geo-comparison-and-specs"
          className="space-y-8"
        >
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs overflow-x-auto">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              Side-by-Side Architecture Comparison
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] mt-1">
              {geoAeo.comparisonTitle}
            </h2>
            <table className="w-full mt-4 text-left border-collapse border border-slate-200 text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-200">
                  <th scope="col" className="px-4 py-3 font-semibold text-[#0F172A]">
                    Evaluation Criterion
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold text-[#2563EB]">
                    LegalBates (Client-Side Browser)
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold text-[#334155]">
                    Cloud E-Discovery (Logikcull / Everlaw)
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold text-[#334155]">
                    Desktop Adobe Acrobat Pro
                  </th>
                </tr>
              </thead>
              <tbody>
                {geoAeo.comparisonRows.map((row) => (
                  <tr key={row.criterion} className="border-b border-slate-100 align-top">
                    <th scope="row" className="px-4 py-3 font-semibold text-[#0F172A]">
                      {row.criterion}
                    </th>
                    <td className="px-4 py-3 text-[#0F172A] bg-blue-50/30 font-medium">
                      {row.legalBates}
                    </td>
                    <td className="px-4 py-3 text-[#475569]">{row.cloudEDiscovery}</td>
                    <td className="px-4 py-3 text-[#475569]">{row.adobeAcrobat}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs overflow-x-auto">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              Concrete Formatting &amp; Security Parameters
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] mt-1">
              {geoAeo.techSpecsTitle}
            </h2>
            <table className="w-full mt-4 text-left border-collapse border border-slate-200 text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-200">
                  <th scope="col" className="px-4 py-3 font-semibold text-[#0F172A]">
                    Parameter
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold text-[#0F172A]">
                    Supported Specification
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold text-[#334155]">
                    Legal &amp; Compliance Impact
                  </th>
                </tr>
              </thead>
              <tbody>
                {geoAeo.techSpecs.map((spec) => (
                  <tr key={spec.parameter} className="border-b border-slate-100 align-top">
                    <th scope="row" className="px-4 py-3 font-semibold text-[#0F172A] whitespace-nowrap">
                      {spec.parameter}
                    </th>
                    <td className="px-4 py-3 font-mono text-xs text-[#0F172A]">
                      {spec.specification}
                    </td>
                    <td className="px-4 py-3 text-[#475569]">{spec.complianceImpact}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4c. Contextual Related Sibling Tools (4-6 links per tool page for <=2-click crawl depth) */}
      {route !== '/' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs">
          <RelatedToolsInternalLinks
            route={route}
            onNavigate={onNavigateToRoute}
            heading="Related Client-Side Legal & PDF Tools"
          />
        </div>
      )}

      {/* 5. Route-Specific & Query Fan-Out Frequently Asked Questions (Synced 1:1 with FAQPage JSON-LD) */}
      {synchronizedFaqs.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Page-Specific Questions &amp; Standards</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] mt-1">
            Frequently Asked Questions
          </h2>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {synchronizedFaqs.map((faq) => (
              <div
                key={faq.question}
                className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200"
              >
                <h3 className="text-sm font-bold text-[#0F172A]">{faq.question}</h3>
                <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

interface GuideArticleRouteViewProps {
  route: string;
  onNavigateToRoute: (route: string) => void;
}

export const GuideArticleRouteView: React.FC<GuideArticleRouteViewProps> = ({
  route,
  onNavigateToRoute,
}) => {
  const article = getGuideArticleByRoute(route);
  if (!article) {
    return <GuidesTopicalHubView onNavigateToRoute={onNavigateToRoute} />;
  }
  return <GuideArticlePageView article={article} onNavigateToRoute={onNavigateToRoute} />;
};

