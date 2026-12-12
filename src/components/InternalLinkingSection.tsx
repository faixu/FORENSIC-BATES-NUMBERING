/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ArrowRight, ChevronRight, Compass, Home, Layers } from 'lucide-react';
import {
  FULL_INTERNAL_LINK_DIRECTORY,
  getBreadcrumbsForRoute,
  getContextualRelatedToolsForRoute,
} from '../data/toolsRegistry';

interface ToolBreadcrumbsProps {
  route: string;
  onNavigate?: (route: string) => void;
}

export const ToolBreadcrumbs: React.FC<ToolBreadcrumbsProps> = ({ route, onNavigate }) => {
  const crumbs = getBreadcrumbsForRoute(route);
  const relatedQuickLinks = getContextualRelatedToolsForRoute(route).slice(0, 3);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, targetRoute: string) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(targetRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div
      data-testid="internal-breadcrumb-bar"
      className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs"
    >
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-slate-600">
        {crumbs.map((crumb, idx) => {
          const isLast = idx === crumbs.length - 1;
          return (
            <React.Fragment key={`${crumb.route}-${idx}`}>
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
              {isLast ? (
                <span
                  aria-current="page"
                  className="font-semibold text-[#0F172A] truncate max-w-[240px] sm:max-w-none"
                >
                  {crumb.label}
                </span>
              ) : (
                <a
                  href={crumb.route}
                  title={crumb.title}
                  onClick={(e) => handleLinkClick(e, crumb.route)}
                  className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-[#2563EB] transition-colors"
                >
                  {idx === 0 && <Home className="w-3.5 h-3.5 text-[#2563EB]" />}
                  <span>{crumb.label}</span>
                </a>
              )}
            </React.Fragment>
          );
        })}
      </nav>

      {/* Contextual Quick Internal Links in Breadcrumb Bar */}
      <div className="hidden md:flex items-center gap-2 text-[11px]">
        <span className="text-slate-600 font-semibold uppercase tracking-wider">Related:</span>
        {relatedQuickLinks.map((item, i) => (
          <React.Fragment key={item.route}>
            {i > 0 && <span aria-hidden="true" className="text-slate-400">·</span>}
            <a
              href={item.route}
              title={item.title}
              onClick={(e) => handleLinkClick(e, item.route)}
              className="font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
            >
              {item.label}
            </a>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

interface RelatedToolsInternalLinksProps {
  route: string;
  onNavigate?: (route: string) => void;
  heading?: string;
}

export const RelatedToolsInternalLinks: React.FC<RelatedToolsInternalLinksProps> = ({
  route,
  onNavigate,
  heading = 'Related Legal Discovery & Client-Side PDF Tools',
}) => {
  const cleanRoute = route.replace(/\/+$/, '').toLowerCase() || '/';
  const relatedTools = getContextualRelatedToolsForRoute(cleanRoute);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, targetRoute: string) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(targetRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div
      data-testid="related-internal-links-section"
      className="pt-6 border-t border-slate-100 space-y-6"
    >
      {/* Top 4 Contextual Sibling & Workflow Tools */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#2563EB]" />
            <h2 className="text-lg font-bold text-[#0F172A]">{heading}</h2>
          </div>
          <span className="text-[11px] font-semibold text-slate-600">
            100% Client-Side Workflow • Zero Server Uploads
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {relatedTools.map((item) => (
            <a
              key={item.route}
              href={item.route}
              title={item.title}
              onClick={(e) => handleLinkClick(e, item.route)}
              data-testid={`related-tool-link-${item.route.replace(/^\//, '')}`}
              className="group p-4 rounded-xl bg-[#F8FAFC] hover:bg-blue-50/50 border border-slate-200 hover:border-[#2563EB]/40 transition-all flex flex-col justify-between gap-2"
            >
              <div className="space-y-1">
                <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-[#2563EB]">
                  {item.category}
                </span>
                <span className="text-xs font-bold text-[#0F172A] group-hover:text-[#2563EB] flex items-center justify-between gap-1.5">
                  <span>{item.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#2563EB] group-hover:translate-x-0.5 transition-transform shrink-0" />
                </span>
                <span className="text-[11px] text-slate-600 block leading-relaxed">
                  {item.subtext}
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>

      {/* Categorized Site-Wide Internal Linking Hub (Crawlable Anchor Links) */}
      <details className="group rounded-xl bg-[#F8FAFC] border border-slate-200 p-4">
        <summary className="flex items-center justify-between gap-3 cursor-pointer list-none text-xs font-bold text-[#0F172A]">
          <span className="inline-flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#2563EB]" />
            <span>Explore Complete Legal Discovery &amp; Client-Side PDF Tools Directory</span>
          </span>
          <span className="text-[11px] font-semibold text-[#2563EB] group-open:underline">
            View All Internal Tool Links ▾
          </span>
        </summary>

        <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FULL_INTERNAL_LINK_DIRECTORY.map((group) => (
            <div key={group.category} className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                {group.category}
              </div>
              <ul className="space-y-1">
                {group.items.map((tool) => {
                  const isCurrent = tool.route === cleanRoute;
                  return (
                    <li key={`${group.category}-${tool.route}`}>
                      <a
                        href={tool.route}
                        title={tool.title}
                        onClick={(e) => handleLinkClick(e, tool.route)}
                        aria-current={isCurrent ? 'page' : undefined}
                        className={`inline-flex items-center gap-1.5 text-xs transition-colors ${
                          isCurrent
                            ? 'font-bold text-[#2563EB]'
                            : 'font-medium text-slate-700 hover:text-[#2563EB] hover:underline'
                        }`}
                      >
                        <span aria-hidden="true" className="text-slate-500">→</span>
                        <span>{tool.label}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
};
