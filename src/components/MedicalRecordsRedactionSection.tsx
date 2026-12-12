/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dedicated SEO Tool Landing Content: /tools/redact-medical-records-pdf
 * Provides:
 * 1. MedicalRecordsRedactionHero — HIPAA-friendly, zero-upload local hero with primary CTA
 *    scrolling directly into the live 300-DPI redaction tool workspace.
 * 2. MedicalRecordsRedactionLandingSection — "True Burn-In Redaction vs. Black Boxes"
 *    interactive forensic comparison, 4-step PHI redaction workflow (Names, DOB, SSN, MRN),
 *    cross-links, and FAQPage-synced Q&A.
 */

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  EyeOff,
  FileWarning,
  HelpCircle,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { getRouteSeoPageDefinition } from '../data/seoRoutesRegistry';

interface MedicalRecordsRedactionHeroProps {
  onScrollToWorkspace: () => void;
  onNavigateToRoute: (route: string) => void;
}

export const MedicalRecordsRedactionHero: React.FC<MedicalRecordsRedactionHeroProps> = ({
  onScrollToWorkspace,
  onNavigateToRoute,
}) => {
  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, target: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigateToRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section
      data-testid="medical-records-redaction-hero"
      className="max-w-5xl mx-auto text-center space-y-5 mb-10 border-b border-slate-200 pb-9"
    >
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-slate-600">
        <span className="text-[#1D4ED8] font-semibold">HIPAA Safe Harbor Workflow</span>
        <span aria-hidden="true">·</span>
        <span>Client-Side Browser Execution</span>
        <span aria-hidden="true">·</span>
        <span>Zero Server Uploads</span>
      </div>

      <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#0F172A] tracking-tight leading-[1.12] max-w-4xl mx-auto [text-wrap:balance]">
        Redact Medical Records in PDF — 100% Offline &amp; Private
      </h1>

      <p className="text-base sm:text-lg text-slate-600 max-w-3xl mx-auto leading-relaxed">
        Permanently burn in black redactions, flatten pages at 300 DPI, and strip hidden metadata
        from clinical charts, discharge summaries, and billing PDFs directly inside your browser.
        Patient records never leave your workstation or touch an external server.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <a
          href="#workspace"
          title="LegalBates Medical PDF Redaction Workspace"
          onClick={(e) => {
            e.preventDefault();
            onScrollToWorkspace();
          }}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1D4ED8] hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap"
        >
          <EyeOff className="w-4 h-4" aria-hidden="true" />
          <span>Start Redacting Medical PDF Locally</span>
          <ArrowDown className="w-4 h-4" aria-hidden="true" />
        </a>
        <a
          href="/guides/bates-numbering-best-practices"
          title="Bates Numbering Guide"
          onClick={(e) => handleNav(e, '/guides/bates-numbering-best-practices')}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-white border border-slate-300 hover:border-slate-900 text-slate-800 text-sm font-semibold transition-colors whitespace-nowrap"
        >
          <span>Bates numbering best practices</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </a>
      </div>

      <div className="pt-2 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
          <span>Files stay on your device — 0 bytes transmitted</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
          <span>Flattens underlying text layer &amp; clears XMP metadata</span>
        </span>
        <span>Works offline after initial page load</span>
      </div>
    </section>
  );
};

interface MedicalRecordsRedactionLandingSectionProps {
  onScrollToWorkspace: () => void;
  onNavigateToRoute: (route: string) => void;
}

const PHI_WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Load the Medical PDF Locally in Your Browser',
    detail:
      'Drop clinical records, lab panels, EHR exports, or insurance EOBs into the local workspace above. Files load strictly into browser RAM via pdfjs-dist and pdf-lib with zero network upload.',
    targets: 'Supports scanned & digital EHR PDFs up to 50 MB',
  },
  {
    step: '02',
    title: 'Auto-Scan & Stage HIPAA Protected Health Information (PHI)',
    detail:
      'Run the HIPAA Safe Harbor scanner to automatically locate Social Security Numbers (SSNs), Dates of Birth (DOB), Medical Record Numbers (MRNs), phone numbers, and email addresses. Add patient names, provider IDs, or account numbers as custom keywords.',
    targets: 'Patient Names · DOB · SSN · Medical Record Numbers (MRNs)',
  },
  {
    step: '03',
    title: 'Draw Manual Boxes Over Scanned Headers & Handwritten Notes',
    detail:
      'Inspect every page preview and drag opaque redaction boxes over clinic intake headers, barcode labels, patient signatures, or scanned chart stamps that OCR cannot catch reliably.',
    targets: 'Visual review across every chart page before export',
  },
  {
    step: '04',
    title: 'Flatten at 300 DPI, Scrub Hidden Metadata & Verify with Ctrl+F',
    detail:
      'Export the permanently redacted PDF. LegalBates burns redactions into 300-DPI raster images, destroys the selectable text stream underneath, and wipes /Author, /Creator, /Title, and XMP XML metadata. Open the output and press Ctrl+F to confirm zero PHI matches remain.',
    targets: 'Zero selectable hidden text · Blank Document Properties',
  },
];

const COMPARISON_ROWS = [
  {
    factor: 'Underlying PDF Text Layer',
    burnIn: 'Completely destroyed by 300-DPI canvas flattening—redacted pixels replace original text.',
    blackBox: 'Vector text remains intact underneath the black shape and is exposed by Ctrl+A or Ctrl+F.',
  },
  {
    factor: 'Copy-Paste & Search Extraction',
    burnIn: 'Zero copyable text or search hits for redacted Patient Names, DOB, SSN, or MRN.',
    blackBox: 'Opposing counsel or third parties can highlight behind the box and paste raw PHI into Notepad.',
  },
  {
    factor: 'Hidden Document Metadata (XMP / Info)',
    burnIn: 'Automatically strips /Author, /Creator, /Producer, /Title, timestamps, and XMP XML streams.',
    blackBox: 'Leaves EHR export metadata, clinician usernames, and patient filenames embedded inside the PDF.',
  },
  {
    factor: 'HIPAA Cloud Upload Exposure',
    burnIn: '100% local in-browser execution—patient records never leave your device or touch a server.',
    blackBox: 'Online cloud PDF editors upload raw PHI to remote servers, creating potential HIPAA breach risk.',
  },
];

export const MedicalRecordsRedactionLandingSection: React.FC<
  MedicalRecordsRedactionLandingSectionProps
> = ({ onScrollToWorkspace, onNavigateToRoute }) => {
  const seoDef = getRouteSeoPageDefinition('/tools/redact-medical-records-pdf');
  const [inspectMode, setInspectMode] = useState<'blackbox' | 'burnin'>('burnin');

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, target: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigateToRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      data-testid="medical-records-redaction-landing-section"
      className="max-w-5xl mx-auto mt-14 space-y-12"
    >
      {/* 1. True Burn-In Redaction vs. Black Boxes Comparison */}
      <section aria-labelledby="burnin-vs-blackbox-heading" className="space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#1D4ED8]">
            Forensic Security Architecture
          </p>
          <h2
            id="burnin-vs-blackbox-heading"
            className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight"
          >
            True Burn-In Redaction vs. Black Boxes
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
            Drawing black rectangles in Preview, Chrome, or basic PDF editors only hides text
            visually—the patient’s name, date of birth, and Social Security number remain stored in
            the PDF text layer. LegalBates flattens redacted pages into 300-DPI images and strips
            hidden metadata so deleted PHI cannot be recovered.
          </p>
        </div>

        {/* Interactive Forensic Demonstration */}
        <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-bold text-[#0F172A]">
              Inspect What Happens When Someone Runs Ctrl+A → Copy on a Redacted Medical Chart
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-200/80 rounded-lg">
              <button
                type="button"
                onClick={() => setInspectMode('blackbox')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  inspectMode === 'blackbox'
                    ? 'bg-white text-red-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Standard Black Box (Unsafe)
              </button>
              <button
                type="button"
                onClick={() => setInspectMode('burnin')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  inspectMode === 'burnin'
                    ? 'bg-white text-[#1D4ED8] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                LegalBates 300-DPI Burn-In
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Visual Appearance */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="text-xs font-semibold text-slate-600">
                Visual Appearance in PDF Viewer
              </div>
              <div className="space-y-2 text-xs text-slate-800 font-mono">
                <div className="flex items-center gap-2">
                  <span className="text-slate-600 w-24 shrink-0">Patient Name:</span>
                  <span
                    aria-label="Permanently redacted patient name"
                    className="inline-block bg-slate-950 text-white px-3 py-0.5 rounded-xs select-none"
                  >
                    [REDACTED]
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-600 w-24 shrink-0">Date of Birth:</span>
                  <span
                    aria-label="Permanently redacted date of birth"
                    className="inline-block bg-slate-950 text-white px-3 py-0.5 rounded-xs select-none"
                  >
                    [REDACTED]
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-600 w-24 shrink-0">SSN / MRN:</span>
                  <span
                    aria-label="Permanently redacted SSN and MRN"
                    className="inline-block bg-slate-950 text-white px-3 py-0.5 rounded-xs select-none"
                  >
                    [REDACTED]
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-600 w-24 shrink-0">Diagnosis:</span>
                  <span>Lumbar disc herniation (L4-L5)</span>
                </div>
              </div>
            </div>

            {/* Underlying Extracted Data */}
            <div
              className={`rounded-xl p-5 border space-y-3 ${
                inspectMode === 'burnin'
                  ? 'bg-white border-emerald-200'
                  : 'bg-red-50/40 border-red-200'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold">
                {inspectMode === 'burnin' ? (
                  <>
                    <ShieldCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                    <span className="text-emerald-800">
                      Extracted Text &amp; Metadata Result: Clean &amp; Permanent
                    </span>
                  </>
                ) : (
                  <>
                    <FileWarning className="w-4 h-4 text-red-600" aria-hidden="true" />
                    <span className="text-red-800">
                      Extracted Text &amp; Metadata Result: PHI Leaked
                    </span>
                  </>
                )}
              </div>

              {inspectMode === 'burnin' ? (
                <div className="space-y-1.5 font-mono text-xs text-slate-700">
                  <div>Ctrl+F &quot;Jane&quot; → 0 matches found</div>
                  <div>Ctrl+F &quot;123-45-6789&quot; → 0 matches found</div>
                  <div>Text Layer → Flattened to 300-DPI bitmap</div>
                  <div>XMP / Info Metadata → Stripped blank</div>
                </div>
              ) : (
                <div className="space-y-1.5 font-mono text-xs text-red-900">
                  <div>Copied text: &quot;Patient Name: JANE M. DOE&quot;</div>
                  <div>Copied text: &quot;DOB: 04/19/1978 · SSN: 123-45-6789&quot;</div>
                  <div>Annotation layer → Removable black rectangle</div>
                  <div>Metadata → /Author: Dr_Intake_EHR_Export.pdf</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs text-slate-600">
                  <th scope="col" className="py-3.5 px-5 font-semibold w-[24%]">
                    Security Check
                  </th>
                  <th scope="col" className="py-3.5 px-5 font-bold text-[#1D4ED8] w-[38%]">
                    LegalBates Burn-In Flattening
                  </th>
                  <th scope="col" className="py-3.5 px-5 font-semibold text-slate-700 w-[38%]">
                    Standard PDF Black Boxes
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.factor} className="align-top">
                    <th scope="row" className="py-4 px-5 font-semibold text-[#0F172A]">
                      {row.factor}
                    </th>
                    <td className="py-4 px-5 text-slate-800">
                      <div className="flex items-start gap-2">
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span className="leading-relaxed">{row.burnIn}</span>
                      </div>
                    </td>
                    <td className="py-4 px-5 text-slate-600">
                      <div className="flex items-start gap-2">
                        <XCircle
                          className="w-4 h-4 text-slate-400 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span className="leading-relaxed">{row.blackBox}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 2. Step-by-Step Workflow for Redacting PHI */}
      <section aria-labelledby="phi-workflow-heading" className="space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#1D4ED8]">
            HIPAA Safe Harbor De-Identification Protocol
          </p>
          <h2
            id="phi-workflow-heading"
            className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight"
          >
            Step-by-Step Workflow for Redacting PHI in Medical PDFs
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
            Follow these four steps to permanently remove Patient Names, Dates of Birth (DOB),
            Social Security Numbers (SSN), and Medical Record Numbers (MRNs) before discovery
            production, IME review, or third-party record sharing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {PHI_WORKFLOW_STEPS.map((item) => (
            <div
              key={item.step}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3"
            >
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
                  Step {item.step}
                </span>
                <h3 className="text-base font-bold text-[#0F172A]">{item.title}</h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{item.detail}</p>
              <div className="pt-2 border-t border-slate-100 text-xs font-medium text-slate-600">
                {item.targets}
              </div>
            </div>
          ))}
        </div>

        {/* Direct Action Strip */}
        <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#0F172A]">
              Preparing Redacted Medical Exhibits for Discovery?
            </h3>
            <p className="text-xs sm:text-sm text-slate-600">
              After flattening PHI, review our{' '}
              <a
                href="/guides/bates-numbering-best-practices"
                title="Bates Numbering Guide"
                onClick={(e) => handleNav(e, '/guides/bates-numbering-best-practices')}
                className="font-semibold text-[#1D4ED8] underline underline-offset-2 hover:text-blue-900"
              >
                Bates numbering best practices
              </a>{' '}
              guide or stamp sequential exhibit numbers locally.
            </p>
          </div>
          <a
            href="#workspace"
            title="LegalBates Medical PDF Redaction Workspace"
            onClick={(e) => {
              e.preventDefault();
              onScrollToWorkspace();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <span>Jump to Medical Redaction Workspace</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* 3. Frequently Asked Questions (Synced 1:1 with FAQPage JSON-LD in <head>) */}
      <section
        aria-labelledby="medical-redaction-faq-heading"
        className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
            <span>Frequently Asked Questions</span>
          </div>
          <h2
            id="medical-redaction-faq-heading"
            className="text-xl sm:text-2xl font-bold text-[#0F172A]"
          >
            Medical PDF Redaction &amp; HIPAA Privacy Questions
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {seoDef.faqs.map((faq) => (
            <div
              key={faq.question}
              className="p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2"
            >
              <h3 className="text-sm font-bold text-[#0F172A] leading-snug">{faq.question}</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
