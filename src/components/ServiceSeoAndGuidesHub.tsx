/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileBadge,
  HelpCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  GUIDE_HUB_ARTICLES,
  getRouteSeoPageDefinition,
} from '../data/seoRoutesRegistry';
import {
  RelatedToolsInternalLinks,
  ToolBreadcrumbs,
} from './InternalLinkingSection';

interface GuidesTopicalHubViewProps {
  onNavigateToRoute: (route: string) => void;
}

export const GuidesTopicalHubView: React.FC<GuidesTopicalHubViewProps> = ({
  onNavigateToRoute,
}) => {
  const seoDef = getRouteSeoPageDefinition('/guides');

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, targetRoute: string) => {
    if (
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      e.button !== 0
    ) {
      return;
    }
    e.preventDefault();
    const [pathOnly, hashPart] = targetRoute.split('#');
    const cleanTargetPath = pathOnly || '/guides';
    onNavigateToRoute(cleanTargetPath);
    if (hashPart) {
      setTimeout(() => {
        document.getElementById(hashPart)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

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

        {/* Jump Cards to the 3 Featured Articles */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
          {GUIDE_HUB_ARTICLES.map((article, idx) => (
            <a
              key={article.id}
              href={`#${article.id}`}
              onClick={(e) => {
                e.preventDefault();
                document
                  .getElementById(article.id)
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="group p-4 bg-white rounded-xl border border-slate-200 hover:border-[#2563EB] hover:bg-[#F8FAFC] transition-all shadow-2xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                  <span>Article 0{idx + 1}</span>
                  <span className="text-slate-400">{article.readingTime}</span>
                </div>
                <h2 className="text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] mt-1.5 transition-colors">
                  {article.title}
                </h2>
                <p className="text-xs text-[#64748B] mt-1.5 line-clamp-3 leading-relaxed">
                  {article.summary}
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#2563EB]">
                <span>Read full guide</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Three Full-Length Practice Articles */}
      <section aria-label="Published Legal PDF Guide Articles" className="space-y-8">
        {GUIDE_HUB_ARTICLES.map((article) => (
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
                  {article.title}
                </h2>
              </div>
              <a
                href={article.primaryToolLink.route}
                onClick={(e) => handleLinkClick(e, article.primaryToolLink.route)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700 transition-colors shadow-2xs shrink-0"
              >
                <span>{article.primaryToolLink.anchorText}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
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
              <span className="font-semibold uppercase tracking-wider text-slate-400">
                Matching Tools &amp; Workflows:
              </span>
              <a
                href={article.primaryToolLink.route}
                onClick={(e) => handleLinkClick(e, article.primaryToolLink.route)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-[#2563EB] font-semibold border border-blue-200 hover:bg-blue-100 transition-colors"
              >
                <span>{article.primaryToolLink.anchorText}</span>
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </a>
              {article.secondaryLinks.map((secLink) => (
                <a
                  key={secLink.route + secLink.anchorText}
                  href={secLink.route}
                  onClick={(e) => handleLinkClick(e, secLink.route)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8FAFC] text-[#0F172A] font-semibold border border-slate-200 hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
                >
                  <span>{secLink.anchorText}</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </a>
              ))}
            </div>
          </article>
        ))}
      </section>

      {/* Guides Hub FAQ & Related Tools */}
      <ServiceRouteSeoSection route="/guides" onNavigateToRoute={onNavigateToRoute} />
      <RelatedToolsInternalLinks route="/guides" onNavigate={onNavigateToRoute} />
    </div>
  );
};

interface ServiceRouteSeoSectionProps {
  route: string;
  onNavigateToRoute: (route: string) => void;
}

/**
 * Renders route-specific Service Overview, Formatting Examples, Contextual Internal Links
 * (1 Related Workflow + 1 Relevant Guide + 1 Main Tool with descriptive anchors),
 * and Route-Specific FAQs so every page has unique, authoritative content.
 */
export const ServiceRouteSeoSection: React.FC<ServiceRouteSeoSectionProps> = ({
  route,
  onNavigateToRoute,
}) => {
  const def = getRouteSeoPageDefinition(route);

  const handleInternalClick = (e: React.MouseEvent<HTMLAnchorElement>, targetRoute: string) => {
    if (
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      e.button !== 0
    ) {
      return;
    }
    e.preventDefault();
    const [pathPart, hashPart] = targetRoute.split('#');
    const cleanTarget = pathPart || '/';
    onNavigateToRoute(cleanTarget);
    if (hashPart) {
      setTimeout(() => {
        document.getElementById(hashPart)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <section
      aria-label={`${def.h1} Specifications, Examples, and Contextual Links`}
      data-testid="service-route-seo-section"
      className="mt-14 pt-10 border-t border-slate-200 space-y-10"
    >
      {/* 1. Service Overview & Unique Copy */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              {def.heroBadge}
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] mt-1 tracking-tight">
              {def.h1} — Workflow Overview
            </h2>
          </div>
          <a
            href="#workspace"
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

        <div className="space-y-3 text-sm text-[#334155] leading-relaxed">
          {def.introParagraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        {/* 2. Practical Examples & Formatting Specifications */}
        {def.examples.length > 0 && (
          <div className="mt-6 pt-6 border-t border-slate-100">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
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
                  <p className="text-xs text-[#64748B] mt-2.5 leading-relaxed">{ex.useCase}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Clear Internal-Link Structure: Related Workflow + Relevant Guide + Main Tool */}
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
                onClick={(e) => handleInternalClick(e, item.route)}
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
                  <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <span className="mt-3 text-[11px] font-mono text-slate-400 group-hover:text-[#2563EB]">
                  {item.route}
                </span>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* 4. Route-Specific Frequently Asked Questions */}
      {def.faqs.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Page-Specific Questions &amp; Standards</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] mt-1">
            Frequently Asked Questions — {def.h1}
          </h2>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {def.faqs.map((faq) => (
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
