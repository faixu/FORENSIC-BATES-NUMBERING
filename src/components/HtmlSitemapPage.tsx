/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Clean, light-mode HTML Sitemap & All Legal Tools Directory (/sitemap).
 * Ensures every indexable legal route in sitemap.xml is reachable in <= 2 clicks with zero orphan pages.
 */

import React from 'react';
import { ArrowRight, BookOpen, FileText, Scale, ShieldCheck } from 'lucide-react';
import { GUIDE_HUB_ARTICLES } from '../data/seoRoutesRegistry';

interface HtmlSitemapPageProps {
  route?: string;
  onNavigateToRoute: (route: string) => void;
}

interface DirectoryLink {
  label: string;
  route: string;
  external?: boolean;
}

interface DirectoryGroup {
  id: string;
  title: string;
  description: string;
  icon: 'scale' | 'shield' | 'file' | 'book';
  links: DirectoryLink[];
}

export const ALL_SITEMAP_DIRECTORY_GROUPS: DirectoryGroup[] = [
  {
    id: 'bates-and-core-legal',
    title: 'Bates Numbering & Core Legal Tools',
    description:
      'Discovery-ready sequential numbering, permanent 300-DPI raster redaction, court exhibit assembly, and metadata scrubbing executed locally in your browser.',
    icon: 'scale',
    links: [
      { label: 'LegalBates Home Workspace', route: '/' },
      { label: 'Free Bates Numbering & Bates Stamping Tool', route: '/bates-numbering' },
      { label: 'Bates Stamp PDF', route: '/bates-stamp-pdf' },
      { label: 'Redact PDF Free Online (Permanent Burn-In)', route: '/redact-pdf' },
      { label: 'Redact Text in PDF Permanently (SSNs & PII)', route: '/redact-text-in-pdf' },
      { label: 'Strip PDF Metadata & XMP Data', route: '/strip-pdf-metadata' },
      { label: 'PDF Metadata & XMP Sanitizer', route: '/sanitize-pdf-metadata' },
      { label: 'PDF Exhibit Sticker & Court Stamp Tool', route: '/exhibit-sticker-pdf' },
      { label: 'Privilege & Confidentiality Stamps', route: '/privilege-watermark-pdf' },
      { label: 'Court Exhibit Merger & Slip-Sheets', route: '/merge-court-exhibits' },
      { label: 'Split Discovery PDF by Bates Range', route: '/split-discovery-pdf' },
      { label: 'Normalize PDF Margins (US Letter)', route: '/normalize-pdf-margins' },
      { label: 'Evidence Photo Prep & EXIF Stripper', route: '/evidence-photo-prep' },
    ],
  },
  {
    id: 'presets-and-workflows',
    title: 'Redaction, HIPAA & Litigation Presets',
    description:
      'Pre-configured practice workflows for court exhibits, Rule 34 productions, SSN/PII, financial redaction, and healthcare compliance.',
    icon: 'shield',
    links: [
      { label: 'Bates Stamp Court Exhibits (EXH-0001)', route: '/bates-stamp-court-exhibits' },
      { label: 'Permanent SSN & PII Redaction (Offline)', route: '/redact-ssn-pii-pdf' },
      { label: 'HIPAA Safe Harbor PDF Redaction Preset', route: '/hipaa-compliant-pdf-redaction' },
      { label: 'Redact Medical Records in PDF', route: '/tools/redact-medical-records-pdf' },
      { label: 'Remove PDF Metadata Before Filing', route: '/remove-pdf-metadata-before-filing' },
      { label: 'Court Exhibits Practice Workflow', route: '/court-exhibits' },
      { label: 'Discovery Productions Batch Workflow', route: '/discovery-productions' },
      { label: 'Redact SSN & PII Workflow', route: '/redact-ssn-pii' },
      { label: 'Confidential Protective Order Stamps', route: '/confidential-stamps' },
      { label: 'Financial Account & IBAN Redaction', route: '/financial-redaction' },
      { label: 'HIPAA Medical Records De-Identification', route: '/hipaa-medical-records' },
    ],
  },
  {
    id: 'guides-and-comparisons',
    title: 'Practice Guides & Legal Comparisons',
    description:
      'Technical guides on FRCP Rule 34, FRCP Rule 5.2, ABA Model Rule 1.6 confidentiality, HIPAA Safe Harbor, and legal software comparisons.',
    icon: 'book',
    links: [
      { label: 'All Legal PDF Practice Guides', route: '/guides' },
      { label: 'Bates Numbering Best Practices', route: '/guides/bates-numbering-best-practices' },
      ...GUIDE_HUB_ARTICLES.map((art) => ({
        label: art.title,
        route: `/guides/${art.slug}`,
      })),
      { label: 'LegalBates vs. Smallpdf & Sejda', route: '/compare/legalbates-vs-smallpdf-sejda' },
      {
        label: 'Adobe Acrobat Bates Stamping Alternative',
        route: '/compare/adobe-acrobat-bates-stamping-alternative',
      },
      {
        label: 'LegalBates vs. Xodo PDF Redaction',
        route: '/compare/legalbates-vs-xodo-pdf-redaction',
      },
    ],
  },
  {
    id: 'policies-and-resources',
    title: 'Policies, Trust & Technical Index',
    description:
      'Architecture documentation, zero-upload privacy commitments, terms of use, support contacts, and machine-readable indexes.',
    icon: 'file',
    links: [
      { label: 'About LegalBates', route: '/about' },
      { label: 'Privacy Policy', route: '/privacy' },
      { label: 'Terms of Use', route: '/terms' },
      { label: 'Contact Support', route: '/contact' },
      { label: 'All Utilities Directory (/tools)', route: '/tools' },
      { label: 'HTML Sitemap (/sitemap)', route: '/sitemap' },
      { label: 'XML Sitemap (/sitemap.xml)', route: '/sitemap.xml', external: true },
      { label: 'Agentic Resource Discovery (ARD)', route: '/.well-known/ard.json', external: true },
      { label: 'AI Index (/llms.txt)', route: '/llms.txt', external: true },
      { label: 'Full Technical Reference (/llms-full.txt)', route: '/llms-full.txt', external: true },
    ],
  },
];

function renderGroupIcon(icon: DirectoryGroup['icon']) {
  switch (icon) {
    case 'scale':
      return <Scale className="w-4 h-4 text-blue-700" aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className="w-4 h-4 text-blue-700" aria-hidden="true" />;
    case 'file':
      return <FileText className="w-4 h-4 text-blue-700" aria-hidden="true" />;
    case 'book':
      return <BookOpen className="w-4 h-4 text-blue-700" aria-hidden="true" />;
  }
}

export const HtmlSitemapPage: React.FC<HtmlSitemapPageProps> = ({
  route = '/sitemap',
  onNavigateToRoute,
}) => {
  const isToolsDirectory = route === '/tools';

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, link: DirectoryLink) => {
    if (link.external) return;
    e.preventDefault();
    onNavigateToRoute(link.route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section
      aria-label={
        isToolsDirectory
          ? 'All Legal PDF Utilities and eDiscovery Browser Tools Directory'
          : 'HTML Sitemap and Complete LegalBates Directory'
      }
      data-testid="html-sitemap-directory"
      className="space-y-10"
    >
      <div className="text-center max-w-3xl mx-auto">
        <span className="inline-block font-mono text-xs font-medium uppercase tracking-wider text-blue-700 mb-2">
          {isToolsDirectory ? 'Complete Legal Browser Toolset' : 'Complete Legal Site Directory'}
        </span>
        <h1 className="text-3xl sm:text-4xl font-semibold text-zinc-950 tracking-tight">
          {isToolsDirectory
            ? 'All Legal PDF Utilities & eDiscovery Browser Tools'
            : 'All Legal Document & e-Discovery Tools — HTML Sitemap'}
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 mt-3 leading-relaxed">
          {isToolsDirectory
            ? 'Launch any client-side Bates numbering utility, 300-DPI permanent redaction workflow, metadata sanitizer, court exhibit merger, or legal practice guide on LegalBates.'
            : 'Browse every client-side Bates numbering utility, permanent 300-DPI raster redaction workflow, metadata sanitizer, exhibit builder, vendor comparison, and legal practice guide on LegalBates.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {ALL_SITEMAP_DIRECTORY_GROUPS.map((group) => (
          <div
            key={group.id}
            className="bg-white rounded-xl border border-zinc-200 p-6 flex flex-col"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                {renderGroupIcon(group.icon)}
              </span>
              <h2 className="text-lg font-semibold text-zinc-950 tracking-tight">{group.title}</h2>
            </div>
            <p className="text-xs text-zinc-600 mt-2 leading-relaxed">{group.description}</p>

            <ul className="mt-4 pt-4 border-t border-zinc-200 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
              {group.links.map((link) => (
                <li key={link.route}>
                  <a
                    href={link.route}
                    onClick={(e) => handleLinkClick(e, link)}
                    className="group inline-flex items-center gap-1.5 font-medium text-zinc-700 hover:text-blue-700 transition-colors"
                  >
                    <ArrowRight
                      className="w-3 h-3 text-zinc-500 group-hover:text-blue-700 shrink-0 transition-colors"
                      aria-hidden="true"
                    />
                    <span className="group-hover:underline">{link.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};
