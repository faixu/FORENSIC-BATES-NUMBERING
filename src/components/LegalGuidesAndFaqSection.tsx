import React from 'react';
import { BookOpen, HelpCircle, Lock, ShieldCheck } from 'lucide-react';
import { RelatedToolsInternalLinks } from './InternalLinkingSection';

interface FaqItem {
  question: string;
  answer: string;
  relatedLink?: { label: string; route: string; title: string };
}

const SEO_FAQ_ITEMS: FaqItem[] = [
  {
    question: 'How does zero-upload browser Bates stamping protect client confidentiality?',
    answer:
      'LegalBates executes PDF parsing, Bates stamping, and raster redaction directly inside your browser memory using WebAssembly and HTML5 Canvas. Confidential court exhibits, discovery productions, and medical records are never stored on external servers.',
    relatedLink: {
      label: 'Open Bates Numbering & Stamping Suite →',
      route: '/bates-stamp-pdf',
      title: 'Bates Stamp PDF Tool',
    },
  },
  {
    question: 'Why is high-DPI raster flattening required for permanent PDF redaction?',
    answer:
      'Drawing a black rectangle over text in a standard PDF editor leaves the underlying text stream intact and copy-pasteable. LegalBates burns opaque black boxes into a high-DPI rasterized page image, completely deletes the underlying text layer, and purges XMP metadata so redacted content can never be recovered.',
    relatedLink: {
      label: 'Open Permanent PDF Redaction (300 DPI) →',
      route: '/redact-pdf',
      title: 'Redact PDF Client-Side',
    },
  },
  {
    question: 'What patterns are detected in HIPAA Safe Harbor and PII redaction modes?',
    answer:
      'Automated pattern scanning detects US Social Security Numbers (SSNs), 12-digit Aadhaar numbers, email addresses, telephone numbers, bank account and ABA routing numbers, SWIFT/BIC codes, IBAN strings, Medical Record Numbers (MRNs), patient name headers, dates, and health plan beneficiary IDs.',
    relatedLink: {
      label: 'Prepare & Strip EXIF from Evidence Photos →',
      route: '/evidence-photo-prep',
      title: 'Evidence Photo Prep Tool',
    },
  },
  {
    question: 'Can I apply continuous Bates numbering across multiple discovery production PDFs?',
    answer:
      'Yes. Activate the Discovery Productions workflow, use the Exhibit Merger & Slip-Sheets builder to combine exhibits with Table of Contents bookmarks, or split multi-volume productions using the Bates Production Splitter.',
    relatedLink: {
      label: 'Open Court Exhibit Merger & Slip-Sheets →',
      route: '/merge-court-exhibits',
      title: 'Merge Court Exhibits',
    },
  },
  {
    question: 'What hidden metadata does LegalBates strip on export?',
    answer:
      'When metadata sanitization is enabled, LegalBates purges the PDF Document Info dictionary (Author, Creator, Producer, Title, Subject, Keywords, CreationDate, and ModDate) as well as embedded XMP XML catalog streams and PieceInfo dictionaries.',
    relatedLink: {
      label: 'Open Metadata & XMP Sanitization Tool →',
      route: '/sanitize-pdf-metadata',
      title: 'Sanitize PDF Metadata',
    },
  },
];

interface LegalGuidesAndFaqSectionProps {
  currentRoute?: string;
  onNavigateToRoute?: (route: string) => void;
}

export const LegalGuidesAndFaqSection: React.FC<LegalGuidesAndFaqSectionProps> = ({
  currentRoute = '/',
  onNavigateToRoute,
}) => {
  const handleInternalLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetRoute: string
  ) => {
    if (onNavigateToRoute) {
      e.preventDefault();
      onNavigateToRoute(targetRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <section
      id="guides"
      aria-labelledby="legal-guides-heading"
      className="py-12 border-t border-slate-200 scroll-mt-16 space-y-12"
    >
      {/* How-To Guide Articles with Contextual Inline Internal Links */}
      <div>
        <div className="max-w-3xl mb-8">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#1D4ED8] mb-2">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Practice Guides &amp; Compliance Standards</span>
          </div>
          <h2
            id="legal-guides-heading"
            className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
          >
            How to Bates Stamp &amp; Permanently Redact Legal PDFs
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5">
            Court-ready document numbering, irreversible PII/PHI de-identification, and forensic
            metadata scrubbing in four verifiable steps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <article className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-col justify-between gap-3">
            <div>
              <span className="inline-block text-xs font-mono font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md mb-3">
                Step 01
              </span>
              <h3 className="text-base font-bold text-slate-900 mb-1.5">
                Load &amp; Normalize PDFs (Up to 50MB)
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Drag and drop court exhibits, financial wire schedules, or medical charts into the
                browser workspace, or standardize mixed scan sizes first with the{' '}
                <a
                  href="/normalize-pdf-margins"
                  title="Normalize PDF Margins"
                  onClick={(e) => handleInternalLinkClick(e, '/normalize-pdf-margins')}
                  className="font-semibold text-[#2563EB] hover:underline"
                >
                  Page Size &amp; Margin Normalizer
                </a>
                .
              </p>
            </div>
            <a
              href="/merge-court-exhibits"
              title="Merge Court Exhibits"
              onClick={(e) => handleInternalLinkClick(e, '/merge-court-exhibits')}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Combine Exhibits &amp; Slip-Sheets →
            </a>
          </article>

          <article className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-col justify-between gap-3">
            <div>
              <span className="inline-block text-xs font-mono font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md mb-3">
                Step 02
              </span>
              <h3 className="text-base font-bold text-slate-900 mb-1.5">
                Configure Sequential Bates Stamps
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Specify custom prefixes (<code className="font-mono text-slate-800">EXH-</code>,{' '}
                <code className="font-mono text-slate-800">PROD-</code>,{' '}
                <code className="font-mono text-slate-800">CONFIDENTIAL-</code>) or apply protective
                order banners via{' '}
                <a
                  href="/privilege-watermark-pdf"
                  title="Privilege Watermark PDF"
                  onClick={(e) => handleInternalLinkClick(e, '/privilege-watermark-pdf')}
                  className="font-semibold text-[#2563EB] hover:underline"
                >
                  Privilege &amp; Confidentiality Stamps
                </a>
                .
              </p>
            </div>
            <a
              href="/bates-stamp-pdf"
              title="Bates Stamp PDF Tool"
              onClick={(e) => handleInternalLinkClick(e, '/bates-stamp-pdf')}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Open Bates Numbering Workspace →
            </a>
          </article>

          <article className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-col justify-between gap-3">
            <div>
              <span className="inline-block text-xs font-mono font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md mb-3">
                Step 03
              </span>
              <h3 className="text-base font-bold text-slate-900 mb-1.5">
                Auto-Scan &amp; Draw Redactions
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Run automated regex scans for SSNs, Aadhaar numbers, bank routing/IBAN codes, and
                HIPAA Safe Harbor 18 identifiers, or format photographic exhibits in the{' '}
                <a
                  href="/evidence-photo-prep"
                  title="Evidence Photo Prep Tool"
                  onClick={(e) => handleInternalLinkClick(e, '/evidence-photo-prep')}
                  className="font-semibold text-[#2563EB] hover:underline"
                >
                  Evidence Photo EXIF Stripper &amp; Sheet Builder
                </a>
                .
              </p>
            </div>
            <a
              href="/redact-pdf"
              title="Redact PDF Client-Side"
              onClick={(e) => handleInternalLinkClick(e, '/redact-pdf')}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Open 300-DPI PDF Redactor →
            </a>
          </article>

          <article className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-col justify-between gap-3">
            <div>
              <span className="inline-block text-xs font-mono font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md mb-3">
                Step 04
              </span>
              <h3 className="text-base font-bold text-slate-900 mb-1.5">
                Flatten at 300 DPI &amp; Strip XMP
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Export flattened pages with zero underlying text streams and sanitized Document Info /
                XMP metadata dictionaries using{' '}
                <a
                  href="/sanitize-pdf-metadata"
                  title="Sanitize PDF Metadata"
                  onClick={(e) => handleInternalLinkClick(e, '/sanitize-pdf-metadata')}
                  className="font-semibold text-[#2563EB] hover:underline"
                >
                  Metadata &amp; XMP Sanitization
                </a>
                .
              </p>
            </div>
            <a
              href="/sanitize-pdf-metadata"
              title="Sanitize PDF Metadata"
              onClick={(e) => handleInternalLinkClick(e, '/sanitize-pdf-metadata')}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Sanitize PDF Metadata →
            </a>
          </article>
        </div>

        {/* Guides & Legal Formatting Resources — Direct Homepage Crawl Links to Standalone Guides */}
        <div
          data-testid="homepage-guides-formatting-resources"
          className="mt-8 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                Guides &amp; Legal Formatting Resources
              </span>
              <h3 className="text-lg font-bold text-[#0F172A] mt-0.5">
                Bates Numbering Rules, Prefixes &amp; Adobe Alternatives
              </h3>
            </div>
            <a
              href="/guides"
              title="Legal PDF Guides"
              onClick={(e) => handleInternalLinkClick(e, '/guides')}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Browse All Practice Guides →
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <a
              href="/guides/how-to-add-bates-numbers-to-pdf"
              title="How to Add Bates Numbers to PDF"
              onClick={(e) => handleInternalLinkClick(e, '/guides/how-to-add-bates-numbers-to-pdf')}
              className="group bg-white border border-slate-200 hover:border-[#2563EB] rounded-xl p-4 transition-colors flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                  <span>Litigation Basics • Bates Guide</span>
                  <span className="text-slate-600">6 min read</span>
                </div>
                <div className="text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] mt-1 transition-colors">
                  How to Add Bates Numbers to a PDF (Step-by-Step Guide &amp; Rules)
                </div>
                <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                  Learn what Bates numbering is, standard prefix and 5–8 digit zero-padding rules
                  (<code className="font-mono text-slate-700">DEF-000001</code>,{' '}
                  <code className="font-mono text-slate-700">EXH-A-001</code>), and 4-step zero-upload stamping.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#2563EB] group-hover:underline">
                Read step-by-step Bates numbering guide →
              </span>
            </a>

            <a
              href="/guides/bates-numbering-without-adobe-acrobat"
              title="Bates Numbering Without Acrobat"
              onClick={(e) =>
                handleInternalLinkClick(e, '/guides/bates-numbering-without-adobe-acrobat')
              }
              className="group bg-white border border-slate-200 hover:border-[#2563EB] rounded-xl p-4 transition-colors flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                  <span>Adobe Alternative • Batch</span>
                  <span className="text-slate-600">5 min read</span>
                </div>
                <div className="text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] mt-1 transition-colors">
                  Adobe Bates Numbering Alternative: Free Browser PDF Bates Stamper
                </div>
                <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                  Compare Adobe Acrobat Pro vs. LegalBates and batch Bates stamp multiple PDFs on
                  Windows, Mac, or Chromebook without desktop software.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#2563EB] group-hover:underline">
                Compare Adobe vs. browser Bates stamping →
              </span>
            </a>

            <a
              href="/guides/why-black-boxes-fail-pdf-redaction"
              title="Why Black Boxes Fail PDF Redaction"
              onClick={(e) =>
                handleInternalLinkClick(e, '/guides/why-black-boxes-fail-pdf-redaction')
              }
              className="group bg-white border border-slate-200 hover:border-[#2563EB] rounded-xl p-4 transition-colors flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                  <span>Document Privacy • FRCP 5.2</span>
                  <span className="text-slate-600">6 min read</span>
                </div>
                <div className="text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] mt-1 transition-colors">
                  Why Black Boxes Fail in PDF Redaction (FRCP 5.2 &amp; 300 DPI Guide)
                </div>
                <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                  See why cosmetic black boxes leave SSNs and HIPAA 18 identifiers copy-pasteable
                  and how 300-DPI raster flattening removes hidden text permanently (producing
                  non-searchable rasterized PDFs for maximum FRCP 5.2 security).
                </p>
              </div>
              <span className="text-xs font-semibold text-[#2563EB] group-hover:underline">
                Read FRCP 5.2 &amp; 300-DPI redaction guide →
              </span>
            </a>

            <a
              href="/guides/client-side-bates-stamping-vs-cloud-ediscovery"
              title="Client-Side Bates vs Cloud eDiscovery"
              onClick={(e) =>
                handleInternalLinkClick(e, '/guides/client-side-bates-stamping-vs-cloud-ediscovery')
              }
              className="group bg-white border border-slate-200 hover:border-[#2563EB] rounded-xl p-4 transition-colors flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                  <span>Small Law Firms • E-Discovery</span>
                  <span className="text-slate-600">7 min read</span>
                </div>
                <div className="text-sm font-bold text-[#0F172A] group-hover:text-[#2563EB] mt-1 transition-colors">
                  Client-Side Bates Stamping vs. Cloud E-Discovery Software for Small Law Firms
                </div>
                <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                  Compare zero-upload browser Bates stamping and 300-DPI redaction against cloud
                  platforms like Logikcull and Everlaw under ABA Rule 1.6.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#2563EB] group-hover:underline">
                Compare client-side vs. cloud e-discovery →
              </span>
            </a>
          </div>
        </div>
      </div>

      {/* Frequently Asked Questions (Schema.org FAQPage aligned) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-4">
        <div className="lg:col-span-4 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#1D4ED8]">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Frequently Asked Questions</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            eDiscovery, Redaction &amp; Privacy Architecture
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Answers for litigation teams, paralegals, and compliance officers regarding
            zero-retention processing, FRCP discovery numbering, and HIPAA Safe Harbor
            de-identification.
          </p>
          <div className="pt-2 space-y-2 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#1D4ED8] shrink-0" />
              <span>100% client-side WebAssembly execution available</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1D4ED8] shrink-0" />
              <span>Full XMP &amp; Document Info metadata scrubbing</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-3">
          {SEO_FAQ_ITEMS.map((item, idx) => (
            <details
              key={item.question}
              open={idx === 0}
              className="group bg-white border border-slate-200 rounded-xl p-5 shadow-2xs"
            >
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none text-sm sm:text-base font-bold text-slate-900">
                <span>{item.question}</span>
                <span className="text-xs font-mono text-[#1D4ED8] group-open:rotate-180 transition-transform">
                  ▼
                </span>
              </summary>
              <div className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3 space-y-2">
                <p>{item.answer}</p>
                {item.relatedLink && (
                  <div>
                    <a
                      href={item.relatedLink.route}
                      title={item.relatedLink.title}
                      onClick={(e) => handleInternalLinkClick(e, item.relatedLink!.route)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      <span>{item.relatedLink.label}</span>
                    </a>
                  </div>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>

      {/* Authoritative Statutory & Regulatory Primary Sources */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
          Authoritative Statutory &amp; Regulatory Primary Sources
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          LegalBates provides client-side PDF processing utilities and does not offer legal advice. Consult primary statutory texts and regulatory guidance for discovery and redaction obligations:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <a
            href="https://www.law.cornell.edu/rules/frcp/rule_34"
            title="Cornell LII FRCP Rule 34 Reference"
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-xl bg-[#F9F9F8] border border-slate-200 hover:border-[#2563EB] transition-colors block"
          >
            <span className="font-bold text-[#0F172A] block">FRCP Rule 34 (Cornell LII) ↗</span>
            <span className="text-[11px] text-slate-600 mt-0.5 block">
              Producing Documents, Electronically Stored Information, and Tangible Things
            </span>
          </a>
          <a
            href="https://www.law.cornell.edu/rules/frcp/rule_5.2"
            title="Cornell LII FRCP Rule 5.2 Reference"
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-xl bg-[#F9F9F8] border border-slate-200 hover:border-[#2563EB] transition-colors block"
          >
            <span className="font-bold text-[#0F172A] block">FRCP Rule 5.2 (Cornell LII) ↗</span>
            <span className="text-[11px] text-slate-600 mt-0.5 block">
              Privacy Protection For Filings Made with the Court (SSNs, Tin, Birthdates)
            </span>
          </a>
          <a
            href="https://www.hhs.gov/hipaa/for-professionals/privacy/special-topics/de-identification/index.html"
            title="HHS HIPAA Safe Harbor De-Identification Guidance"
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-xl bg-[#F9F9F8] border border-slate-200 hover:border-[#2563EB] transition-colors block"
          >
            <span className="font-bold text-[#0F172A] block">45 CFR § 164.514(b) (HHS.gov) ↗</span>
            <span className="text-[11px] text-slate-600 mt-0.5 block">
              HIPAA Privacy Rule Safe Harbor De-Identification (18 PHI Identifiers)
            </span>
          </a>
          <a
            href="https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_1_6_confidentiality_of_information/"
            title="ABA Model Rule 1.6 Confidentiality Reference"
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-xl bg-[#F9F9F8] border border-slate-200 hover:border-[#2563EB] transition-colors block"
          >
            <span className="font-bold text-[#0F172A] block">ABA Model Rule 1.6(c) (ABA) ↗</span>
            <span className="text-[11px] text-slate-600 mt-0.5 block">
              Confidentiality of Information &amp; Reasonable Safeguards Against Disclosure
            </span>
          </a>
        </div>
      </div>

      {/* Contextual Related Tools & Full Categorized Internal Linking Directory */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-2xs">
        <RelatedToolsInternalLinks
          route={currentRoute}
          onNavigate={onNavigateToRoute}
          heading="Featured Legal Discovery & Client-Side PDF Utilities"
        />
      </div>
    </section>
  );
};
