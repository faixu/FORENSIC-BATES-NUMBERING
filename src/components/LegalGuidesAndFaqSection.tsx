import React from 'react';
import { BookOpen, HelpCircle, Lock, ShieldCheck } from 'lucide-react';

interface FaqItem {
  question: string;
  answer: string;
}

const SEO_FAQ_ITEMS: FaqItem[] = [
  {
    question: 'How does zero-upload browser Bates stamping protect client confidentiality?',
    answer:
      'LegalBates executes PDF parsing, Bates stamping, and raster redaction directly inside your browser memory using WebAssembly and HTML5 Canvas. Confidential court exhibits, discovery productions, and medical records are never stored on external servers.',
  },
  {
    question: 'Why is high-DPI raster flattening required for permanent PDF redaction?',
    answer:
      'Drawing a black rectangle over text in a standard PDF editor leaves the underlying text stream intact and copy-pasteable. LegalBates burns opaque black boxes into a high-DPI rasterized page image, completely deletes the underlying text layer, and purges XMP metadata so redacted content can never be recovered.',
  },
  {
    question: 'What patterns are detected in HIPAA Safe Harbor and PII redaction modes?',
    answer:
      'Automated pattern scanning detects US Social Security Numbers (SSNs), 12-digit Aadhaar numbers, email addresses, telephone numbers, bank account and ABA routing numbers, SWIFT/BIC codes, IBAN strings, Medical Record Numbers (MRNs), patient name headers, dates, and health plan beneficiary IDs.',
  },
  {
    question: 'Can I apply continuous Bates numbering across multiple discovery production PDFs?',
    answer:
      'Yes. Activate the Discovery Productions workflow or upload multiple PDFs at once to automatically calculate continuous sequential Bates ranges across all volumes and export a signed Chain-of-Custody Production Certificate PDF.',
  },
  {
    question: 'What hidden metadata does LegalBates strip on export?',
    answer:
      'When metadata sanitization is enabled, LegalBates purges the PDF Document Info dictionary (Author, Creator, Producer, Title, Subject, Keywords, CreationDate, and ModDate) as well as embedded XMP XML catalog streams and PieceInfo dictionaries.',
  },
];

export const LegalGuidesAndFaqSection: React.FC = () => {
  return (
    <section
      id="guides"
      aria-labelledby="legal-guides-heading"
      className="py-12 border-t border-slate-200 scroll-mt-16 space-y-12"
    >
      {/* How-To Guide Articles */}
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
            Court-ready document numbering, irreversible PII/PHI de-identification, and forensic metadata scrubbing in four verifiable steps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <article className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
            <span className="inline-block text-xs font-mono font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md mb-3">
              Step 01
            </span>
            <h3 className="text-base font-bold text-slate-900 mb-1.5">
              Load PDFs Locally (Up to 50MB)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Drag and drop court exhibits, financial wire schedules, or medical charts into the browser workspace. Every file is verified via PDF magic-byte headers without leaving your device.
            </p>
          </article>

          <article className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
            <span className="inline-block text-xs font-mono font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md mb-3">
              Step 02
            </span>
            <h3 className="text-base font-bold text-slate-900 mb-1.5">
              Configure Sequential Bates Stamps
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Specify custom prefixes (<code className="font-mono text-slate-800">EXH-</code>, <code className="font-mono text-slate-800">PROD-</code>, <code className="font-mono text-slate-800">CONFIDENTIAL-</code>), starting sequence numbers, 3–8 digit zero-padding, and margin placement with live canvas preview.
            </p>
          </article>

          <article className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
            <span className="inline-block text-xs font-mono font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md mb-3">
              Step 03
            </span>
            <h3 className="text-base font-bold text-slate-900 mb-1.5">
              Auto-Scan &amp; Draw Redactions
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Run automated regex scans for SSNs, Aadhaar numbers, bank routing/IBAN codes, and HIPAA Safe Harbor 18 identifiers, or drag directly on the PDF canvas to mark custom redaction zones.
            </p>
          </article>

          <article className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
            <span className="inline-block text-xs font-mono font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md mb-3">
              Step 04
            </span>
            <h3 className="text-base font-bold text-slate-900 mb-1.5">
              Flatten at 300 DPI &amp; Strip XMP
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Export flattened pages with zero underlying text streams and sanitized Document Info / XMP metadata dictionaries, accompanied by an immutable Chain-of-Custody Audit Log.
            </p>
          </article>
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
            Answers for litigation teams, paralegals, and compliance officers regarding zero-retention processing, FRCP discovery numbering, and HIPAA Safe Harbor de-identification.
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
              <p className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
};
