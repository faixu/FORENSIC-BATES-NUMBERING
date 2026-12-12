/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Hub-and-Spoke Internal Linking Component ("Related Legal Workflows & Comparisons")
 * plus the below-the-fold scannable legal workflow editorial & FAQ component for the
 * 4 high-intent preset routes.
 */

import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  HelpCircle,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import {
  COMPARISON_PAGES,
  COMPARISON_ROUTES,
  HIGH_INTENT_PRESETS,
  HIGH_INTENT_PRESET_ROUTES,
  type HighIntentPresetRoute,
} from '../data/asymmetricSeoData';
import { getDescriptiveLinkTitle } from '../data/linkTitles';

interface RelatedLegalWorkflowsHubProps {
  currentRoute: string;
  onNavigateToRoute: (route: string) => void;
}

const CORE_LEGAL_HUB_LINKS = [
  {
    route: '/',
    title: 'LegalBates Home',
    label: 'Free Browser Bates Stamper',
    summary: 'Sequential Bates numbering & batch discovery production locally.',
  },
  {
    route: '/redact-pdf',
    title: 'Redact PDF Client-Side',
    label: 'Permanent 300-DPI PDF Redaction',
    summary: 'Burn opaque redactions into flattened raster pages with text destroyed.',
  },
  {
    route: '/tools/redact-medical-records-pdf',
    title: 'HIPAA Medical Records Redaction',
    label: 'Redact medical records in PDF',
    summary: '100% offline HIPAA PHI burn-in redaction & metadata scrubbing in browser.',
  },
  {
    route: '/sanitize-pdf-metadata',
    title: 'Sanitize PDF Metadata',
    label: 'PDF Metadata & XMP Sanitizer',
    summary: 'Inspect and strip Author, Creator, Producer, dates & XMP streams.',
  },
  {
    route: '/merge-court-exhibits',
    title: 'Merge Court Exhibits',
    label: 'Exhibit Merger & Slip-Sheet Builder',
    summary: 'Combine exhibits with US Letter slip-sheets & auto-indexed cover sheet.',
  },
];

const TECHNICAL_GUIDE_LINKS = [
  {
    route: '/guides/bates-numbering-best-practices',
    title: 'Bates Numbering Guide',
    label: 'Bates numbering best practices',
    summary: 'Prefixes (SMITH-000001), 6–8 digit zero-padding, safe margins & AEO legends.',
  },
  {
    route: '/guides/how-client-side-redaction-works',
    title: 'How Client-Side Redaction Works',
    label: 'How Client-Side Redaction Works (Technical Deep Dive)',
    summary:
      'Why black-box overlay annotations leak selectable text and how canvas flattening prevents it.',
  },
  {
    route: '/guides/how-to-add-bates-numbers-to-pdf',
    title: 'How to Add Bates Numbers to PDF',
    label: 'How to Add Bates Numbers to a PDF (Rules & Formats)',
    summary: 'Prefix conventions, zero-padding standards, and CM/ECF margin placement.',
  },
  {
    route: '/guides',
    title: 'Legal PDF Guides',
    label: 'All Legal PDF Practice Guides',
    summary: 'Browse all practitioner guides on Bates stamping, redaction, and metadata.',
  },
];

export const RelatedLegalWorkflowsHub: React.FC<RelatedLegalWorkflowsHubProps> = ({
  currentRoute,
  onNavigateToRoute,
}) => {
  const cleanRoute = currentRoute.replace(/\/+$/, '').toLowerCase() || '/';

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, target: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigateToRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section
      data-testid="related-legal-workflows-hub"
      aria-label="Related Legal Workflows and Privacy Comparisons"
      className="mt-12 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-2xs space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hub-and-Spoke Legal Architecture</span>
          </div>
          <h2 className="text-xl font-bold text-[#0F172A] mt-1">
            Related Legal Workflows &amp; Comparisons
          </h2>
        </div>
        <span className="text-xs font-medium text-slate-600">
          100% Client-Side · Zero Server Uploads · Free Forever
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Column 1: High-Intent Workflow Presets */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
            <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
            <span>Pre-Configured Legal Presets</span>
          </div>
          <ul className="space-y-2">
            {HIGH_INTENT_PRESET_ROUTES.map((r) => {
              const preset = HIGH_INTENT_PRESETS[r];
              const isActive = cleanRoute === r;
              return (
                <li key={r}>
                  <a
                    href={r}
                    title={getDescriptiveLinkTitle(r, preset.h1)}
                    onClick={(e) => handleLink(e, r)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`block p-3 rounded-xl border transition-colors ${
                      isActive
                        ? 'bg-blue-50/70 border-[#2563EB] text-[#2563EB]'
                        : 'bg-[#F8FAFC] border-slate-200 hover:border-[#2563EB]/50 hover:bg-blue-50/30 text-[#0F172A]'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-1 text-xs font-bold">
                      <span>{preset.h1.split('(')[0].trim()}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[#2563EB]" aria-hidden="true" />
                    </span>
                    <span className="block text-[11px] text-slate-600 mt-1 leading-snug">
                      {preset.heroBadge}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Column 2: Privacy & Competitor Comparisons */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
            <Scale className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
            <span>Privacy &amp; Tool Comparisons</span>
          </div>
          <ul className="space-y-2">
            {COMPARISON_ROUTES.map((r) => {
              const cmp = COMPARISON_PAGES[r];
              const isActive = cleanRoute === r;
              return (
                <li key={r}>
                  <a
                    href={r}
                    title={getDescriptiveLinkTitle(r, cmp.h1)}
                    onClick={(e) => handleLink(e, r)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`block p-3 rounded-xl border transition-colors ${
                      isActive
                        ? 'bg-blue-50/70 border-[#2563EB] text-[#2563EB]'
                        : 'bg-[#F8FAFC] border-slate-200 hover:border-[#2563EB]/50 hover:bg-blue-50/30 text-[#0F172A]'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-1 text-xs font-bold">
                      <span>{cmp.h1.split(':')[0]}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[#2563EB]" aria-hidden="true" />
                    </span>
                    <span className="block text-[11px] text-slate-600 mt-1 leading-snug">
                      vs. {cmp.competitorName}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Column 3: Core Client-Side Legal Tools */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
            <span>Legal Tools</span>
          </div>
          <ul className="space-y-2">
            {CORE_LEGAL_HUB_LINKS.map((item) => {
              const isActive = cleanRoute === item.route;
              return (
                <li key={item.route}>
                  <a
                    href={item.route}
                    title={item.title}
                    onClick={(e) => handleLink(e, item.route)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`block p-3 rounded-xl border transition-colors ${
                      isActive
                        ? 'bg-blue-50/70 border-[#2563EB] text-[#2563EB]'
                        : 'bg-[#F8FAFC] border-slate-200 hover:border-[#2563EB]/50 hover:bg-blue-50/30 text-[#0F172A]'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-1 text-xs font-bold">
                      <span>{item.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[#2563EB]" aria-hidden="true" />
                    </span>
                    <span className="block text-[11px] text-slate-600 mt-1 leading-snug">
                      {item.summary}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Column 4: Technical Architecture & Guides */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
            <BookOpen className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
            <span>Technical Privacy Guides</span>
          </div>
          <ul className="space-y-2">
            {TECHNICAL_GUIDE_LINKS.map((item) => {
              const isActive = cleanRoute === item.route;
              return (
                <li key={item.route}>
                  <a
                    href={item.route}
                    title={item.title}
                    onClick={(e) => handleLink(e, item.route)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`block p-3 rounded-xl border transition-colors ${
                      isActive
                        ? 'bg-blue-50/70 border-[#2563EB] text-[#2563EB]'
                        : 'bg-[#F8FAFC] border-slate-200 hover:border-[#2563EB]/50 hover:bg-blue-50/30 text-[#0F172A]'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-1 text-xs font-bold">
                      <span>{item.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[#2563EB]" aria-hidden="true" />
                    </span>
                    <span className="block text-[11px] text-slate-600 mt-1 leading-snug">
                      {item.summary}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
};

interface HighIntentPresetWorkflowSectionProps {
  route: HighIntentPresetRoute;
}

/**
 * Renders the 500-700 word scannable legal workflow editorial copy and route-matched
 * FAQ accordion/cards below the fold on the 4 high-intent workflow preset routes.
 */
export const HighIntentPresetWorkflowSection: React.FC<
  HighIntentPresetWorkflowSectionProps
> = ({ route }) => {
  const preset = HIGH_INTENT_PRESETS[route];

  return (
    <section
      data-testid="high-intent-preset-editorial"
      aria-label="Legal Workflow Guide and Frequently Asked Questions"
      className="mt-10 space-y-6"
    >
      {/* Active Preset Summary Strip */}
      <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-semibold text-[#0F172A]">
          Active Pre-Configured Settings:
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {preset.presetSummaryChips.map((chip) => (
            <span
              key={chip}
              className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs font-semibold text-slate-700"
            >
              {chip}
            </span>
          ))}
        </div>
      </div>

      {/* "When to use this page" Callout Box & Unique Workflow Example */}
      {(preset.whenToUse || preset.uniqueWorkflowExample) && (
        <div
          data-testid="preset-cluster-differentiation-box"
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-2xs"
        >
          {preset.whenToUse && (
            <div
              data-testid="when-to-use-callout"
              className="p-5 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1.5"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                When to use this page
              </div>
              <p className="text-sm sm:text-base text-[#0F172A] leading-relaxed">
                {preset.whenToUse}
              </p>
            </div>
          )}

          {preset.uniqueWorkflowExample && (
            <div
              data-testid="unique-workflow-example"
              className="p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                Practitioner Workflow Example
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
                {preset.uniqueWorkflowExample.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                <strong className="text-[#0F172A]">Scenario:</strong>{' '}
                {preset.uniqueWorkflowExample.scenario}
              </p>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                <strong className="text-[#0F172A]">Execution Steps:</strong>{' '}
                {preset.uniqueWorkflowExample.steps}
              </p>
            </div>
          )}

          {preset.clusterCrossLinks && preset.clusterCrossLinks.length > 0 && (
            <div className="pt-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2.5">
                Compare Sister Redaction &amp; Metadata Cluster Workflows
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {preset.clusterCrossLinks.map((cl) => (
                  <a
                    key={cl.route}
                    href={cl.route}
                    title={cl.title}
                    className="group p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 hover:border-[#2563EB] transition-colors flex flex-col justify-between gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold text-[#2563EB] group-hover:underline">
                        {cl.anchorText}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#2563EB] shrink-0" aria-hidden="true" />
                    </div>
                    <p className="text-xs text-slate-600 leading-snug">{cl.description}</p>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 500-700 Word Scannable Legal Workflow Editorial */}
      <div className="space-y-5">
        {preset.workflowSections.map((sec) => (
          <div
            key={sec.heading}
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-3 shadow-2xs"
          >
            <h2 className="text-xl font-bold text-[#0F172A]">{sec.heading}</h2>
            {sec.paragraphs.map((p) => (
              <p
                key={p.slice(0, 48)}
                className="text-sm sm:text-base text-slate-700 leading-relaxed"
              >
                {p}
              </p>
            ))}
            {sec.bullets && sec.bullets.length > 0 && (
              <ul className="pt-1 space-y-2.5">
                {sec.bullets.map((bullet) => (
                  <li
                    key={bullet.slice(0, 40)}
                    className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed"
                  >
                    <CheckCircle2
                      className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      {/* Route-Matched Visible FAQ Section (Synced with FAQPage JSON-LD) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4 shadow-2xs">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
          <HelpCircle className="w-4 h-4" aria-hidden="true" />
          <span>Workflow Questions &amp; Compliance Answers</span>
        </div>
        <h2 className="text-xl font-bold text-[#0F172A]">
          Frequently Asked Questions — {preset.h1}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {preset.faqs.map((faq) => (
            <div
              key={faq.question}
              className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-1.5"
            >
              <h3 className="text-sm font-bold text-[#0F172A]">{faq.question}</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
