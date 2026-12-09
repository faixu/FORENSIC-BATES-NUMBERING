/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Clean, light-mode HTML Sitemap & All Legal/PDF/Image Tools Directory (/sitemap).
 * Ensures every indexable route in sitemap.xml is reachable in <= 2 clicks with zero orphan pages.
 */

import React from 'react';
import { ArrowRight, BookOpen, FileText, Image as ImageIcon, Layers, Scale, ShieldCheck } from 'lucide-react';
import { IMAGE_TOOLS_DEFINITIONS, IMAGE_TOOL_ROUTES } from '../data/imageToolsRegistry';
import { PDF_IMAGE_TOOLS_SEO_REGISTRY, type PdfImageToolRoute } from '../utils/pdfImageUtilities';
import { GUIDE_HUB_ARTICLES } from '../data/seoRoutesRegistry';

interface HtmlSitemapPageProps {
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
  icon: 'scale' | 'shield' | 'layers' | 'file' | 'image' | 'book';
  links: DirectoryLink[];
}

const PDF_ORGANIZE_AND_CONVERT_ROUTES: PdfImageToolRoute[] = [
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
  '/resize-pdf',
  '/image-resizer',
  '/png-to-jpg',
  '/images-to-pdf',
];

const PDF_EDIT_AND_SECURITY_ROUTES: PdfImageToolRoute[] = [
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
  '/ai-pdf-summarizer',
  '/translate-pdf',
];

export const ALL_SITEMAP_DIRECTORY_GROUPS: DirectoryGroup[] = [
  {
    id: 'bates-and-core-legal',
    title: 'Bates Numbering & Core Legal Tools',
    description: 'Discovery-ready sequential numbering, exhibit assembly, and courtroom formatting executed locally in your browser.',
    icon: 'scale',
    links: [
      { label: 'LegalBates Home Workspace', route: '/' },
      { label: 'Bates Stamp PDF', route: '/bates-stamp-pdf' },
      { label: 'Permanent PDF Redaction (300 DPI)', route: '/redact-pdf' },
      { label: 'Metadata & XMP Sanitizer', route: '/sanitize-pdf-metadata' },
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
    description: 'Pre-configured practice workflows for court exhibits, Rule 34 productions, SSN/PII, and healthcare compliance.',
    icon: 'shield',
    links: [
      { label: 'Bates Stamp Court Exhibits (EXH-0001)', route: '/bates-stamp-court-exhibits' },
      { label: 'Permanent SSN & PII Redaction (Offline)', route: '/redact-ssn-pii-pdf' },
      { label: 'HIPAA Safe Harbor PDF Redaction Preset', route: '/hipaa-compliant-pdf-redaction' },
      { label: 'Redact medical records in PDF', route: '/tools/redact-medical-records-pdf' },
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
    id: 'pdf-organize-convert',
    title: 'PDF Organization, Optimization & Conversion',
    description: 'Combine, split, compress, OCR, and convert office documents or scans locally without cloud uploads.',
    icon: 'layers',
    links: PDF_ORGANIZE_AND_CONVERT_ROUTES.map((r) => ({
      label: PDF_IMAGE_TOOLS_SEO_REGISTRY[r].dropdownTitle,
      route: r,
    })),
  },
  {
    id: 'pdf-edit-security',
    title: 'PDF Editing, Signing & Security',
    description: 'Annotate, sign, flatten forms, protect, compare, and summarize PDFs directly inside browser memory.',
    icon: 'file',
    links: PDF_EDIT_AND_SECURITY_ROUTES.map((r) => ({
      label: PDF_IMAGE_TOOLS_SEO_REGISTRY[r].dropdownTitle,
      route: r,
    })),
  },
  {
    id: 'image-tools',
    title: 'Client-Side Image Tools',
    description: 'Resize, compress, crop, convert, watermark, and blur faces on photographs completely offline.',
    icon: 'image',
    links: [
      { label: 'Image Resizer (Evidence Photo Prep)', route: '/image-resizer' },
      ...IMAGE_TOOLS_DEFINITIONS.map((tool) => ({
        label: tool.navLabel,
        route: tool.route,
      })),
    ],
  },
  {
    id: 'guides-and-comparisons',
    title: 'Practice Guides, Comparisons & Policies',
    description: 'Technical guides on FRCP 5.2, ABA Model Rule 1.6 confidentiality, vendor comparisons, and legal policies.',
    icon: 'book',
    links: [
      { label: 'All Legal PDF Practice Guides', route: '/guides' },
      { label: 'Bates numbering best practices', route: '/guides/bates-numbering-best-practices' },
      ...GUIDE_HUB_ARTICLES.map((art) => ({
        label: art.title,
        route: `/guides/${art.slug}`,
      })),
      { label: 'LegalBates vs. Smallpdf & Sejda', route: '/compare/legalbates-vs-smallpdf-sejda' },
      { label: 'Adobe Acrobat Bates Stamping Alternative', route: '/compare/adobe-acrobat-bates-stamping-alternative' },
      { label: 'LegalBates vs. Xodo PDF Redaction', route: '/compare/legalbates-vs-xodo-pdf-redaction' },
      { label: 'About LegalBates', route: '/about' },
      { label: 'Privacy Policy', route: '/privacy' },
      { label: 'Terms of Use', route: '/terms' },
      { label: 'Contact Support', route: '/contact' },
      { label: 'XML Sitemap (/sitemap.xml)', route: '/sitemap.xml', external: true },
      { label: 'AI Index (/llms.txt)', route: '/llms.txt', external: true },
      { label: 'Full Technical Reference (/llms-full.txt)', route: '/llms-full.txt', external: true },
    ],
  },
];

function renderGroupIcon(icon: DirectoryGroup['icon']) {
  switch (icon) {
    case 'scale':
      return <Scale className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />;
    case 'layers':
      return <Layers className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />;
    case 'file':
      return <FileText className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />;
    case 'image':
      return <ImageIcon className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />;
    case 'book':
      return <BookOpen className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />;
  }
}

export const HtmlSitemapPage: React.FC<HtmlSitemapPageProps> = ({ onNavigateToRoute }) => {
  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    link: DirectoryLink
  ) => {
    if (link.external) return;
    e.preventDefault();
    onNavigateToRoute(link.route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section
      aria-label="HTML Sitemap and Complete LegalBates Directory"
      data-testid="html-sitemap-directory"
      className="space-y-10"
    >
      <div className="text-center max-w-3xl mx-auto">
        <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#2563EB] mb-2">
          Complete Site Directory • 85 Indexable Routes
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
          All Legal, PDF &amp; Image Tools — HTML Sitemap
        </h1>
        <p className="text-sm sm:text-base text-[#475569] mt-3 leading-relaxed">
          Browse every client-side Bates numbering utility, 300-DPI redaction workflow, metadata
          sanitizer, PDF converter, image editor, vendor comparison, and legal practice guide on
          LegalBates.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {ALL_SITEMAP_DIRECTORY_GROUPS.map((group) => (
          <div
            key={group.id}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs flex flex-col"
          >
            <div className="flex items-center gap-2">
              {renderGroupIcon(group.icon)}
              <h2 className="text-lg font-bold text-[#0F172A]">{group.title}</h2>
            </div>
            <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">{group.description}</p>

            <ul className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
              {group.links.map((link) => (
                <li key={link.route}>
                  <a
                    href={link.route}
                    onClick={(e) => handleLinkClick(e, link)}
                    className="group inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-[#2563EB] transition-colors"
                  >
                    <ArrowRight
                      className="w-3 h-3 text-slate-300 group-hover:text-[#2563EB] shrink-0 transition-colors"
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
