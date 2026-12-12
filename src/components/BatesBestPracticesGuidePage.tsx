/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dedicated SEO Guide Page: /guides/bates-numbering-best-practices
 * Nordic Editorial light-mode guide covering legal discovery Bates numbering
 * standards, an interactive visual Bates stamp layout simulator, actionable
 * checklists, direct Bates Stamper CTA, and FAQPage-synced Q&A.
 */

import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  HelpCircle,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { ToolBreadcrumbs } from './InternalLinkingSection';
import {
  getGuideThreeLinkPath,
  getRouteSeoPageDefinition,
} from '../data/seoRoutesRegistry';
import { getDescriptiveLinkTitle } from '../data/linkTitles';

interface BatesBestPracticesGuidePageProps {
  onNavigateToRoute: (route: string) => void;
}

type StampCorner = 'bottom-right' | 'top-right' | 'bottom-left';
type ConfidentialityStamp = 'none' | 'CONFIDENTIAL' | "ATTORNEYS' EYES ONLY";

interface BatesLayoutPreset {
  id: string;
  label: string;
  prefix: string;
  sampleNumber: number;
  defaultPadding: 6 | 7 | 8;
  defaultConfidentiality: ConfidentialityStamp;
  caption: string;
}

const BATES_LAYOUT_PRESETS: BatesLayoutPreset[] = [
  {
    id: 'plaintiff',
    label: 'Plaintiff Discovery',
    prefix: 'SMITH-',
    sampleNumber: 1,
    defaultPadding: 6,
    defaultConfidentiality: 'none',
    caption: 'Standard 6-digit civil litigation prefix identifying the producing party.',
  },
  {
    id: 'confidential',
    label: 'Confidential Production',
    prefix: 'DEF-',
    sampleNumber: 42,
    defaultPadding: 7,
    defaultConfidentiality: 'CONFIDENTIAL',
    caption: 'Pairs a 7-digit party range with a protective-order stamp on the opposite corner.',
  },
  {
    id: 'aeo',
    label: 'Trade Secret (AEO)',
    prefix: 'ACME-LIT-',
    sampleNumber: 108,
    defaultPadding: 8,
    defaultConfidentiality: "ATTORNEYS' EYES ONLY",
    caption: '8-digit enterprise padding with an Attorneys’ Eyes Only designation kept clear of page numbers.',
  },
];

const CHECKLIST_SECTIONS = [
  {
    number: '01',
    title: 'Prefix & Suffix Naming Conventions',
    summary:
      'Use a short, unambiguous uppercase prefix tied to the producing party, custodian, or case matter (for example, SMITH-000001 or ACME-PROD-000001).',
    rules: [
      'Keep prefixes under 10–12 characters using only letters, digits, and hyphens so e-discovery load files (.DAT / .OPT) parse without escaping errors.',
      'Avoid spaces, slashes (/), periods, or punctuation that break Windows and court CM/ECF filename parsers.',
      'Reserve suffixes strictly for supplemental or clawed-back replacement pages (e.g., SMITH-000142-REV) rather than routine numbering.',
    ],
  },
  {
    number: '02',
    title: 'Zero-Padding Standards (6 to 8 Digits)',
    summary:
      'Fixed-width leading zeros guarantee that alphabetical sorting in Windows Explorer, macOS Finder, and Relativity matches exact chronological page order.',
    rules: [
      'Use 6 digits (SMITH-000001 to SMITH-999999) for standard single-matter civil discovery productions up to 999,999 pages.',
      'Use 7 or 8 digits (ACME-00000001) for multi-year commercial litigation, MDL proceedings, or rolling custodian productions.',
      'Never drop leading zeros: without padding, SMITH-10 sorts immediately after SMITH-1 instead of after SMITH-9.',
    ],
  },
  {
    number: '03',
    title: 'Font Selection & Legibility Rules',
    summary:
      'Bates numbers must remain crisp after printing, re-scanning, courtroom projection, and OCR ingestion by opposing counsel.',
    rules: [
      'Choose a clean sans-serif or monospace standard PDF font (Helvetica, Courier, or Times-Roman) embedded cleanly at 9pt to 11pt.',
      'Use solid high-contrast dark ink (#0F172A or #000000) against an opaque white margin—never light gray, translucent overlays, or stylized script fonts.',
      'Keep uniform font family, size, and casing across every rolling volume within the same litigation matter.',
    ],
  },
  {
    number: '04',
    title: 'Margin Placement Without Obscuring Text',
    summary:
      'Bottom-right placement is the universal federal and state litigation convention because it stays visible when flipping bound trial exhibits.',
    rules: [
      'Anchor the Bates stamp inside a 0.35"–0.50" (25pt–36pt) safe margin at the bottom-right corner so existing footers and page numbers stay readable.',
      'Before stamping mixed landscape spreadsheets or edge-to-edge scans, run pages through a margin normalizer or scale content to 92%–95% inside US Letter.',
      'Never stamp over native signatures, fax headers, notary seals, or contract clause numbers.',
    ],
  },
  {
    number: '05',
    title: "Confidential & Attorneys' Eyes Only Designations",
    summary:
      'Protective-order legends must sit on an opposing margin corner so they never collide with or truncate the Bates identifier.',
    rules: [
      'Place CONFIDENTIAL or HIGHLY CONFIDENTIAL – ATTORNEYS’ EYES ONLY at the bottom-left corner while keeping the Bates label fixed at bottom-right.',
      'Keep confidentiality designations visually distinct (e.g., uppercase bold 9pt) without overlapping document footers or exhibit tabs.',
      'Strip hidden PDF metadata (/Author, /Creator, /Title, XMP streams) before production so internal draft notes do not leak alongside stamped pages.',
    ],
  },
];

export const BatesBestPracticesGuidePage: React.FC<BatesBestPracticesGuidePageProps> = ({
  onNavigateToRoute,
}) => {
  const seoDef = getRouteSeoPageDefinition('/guides/bates-numbering-best-practices');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('plaintiff');
  const [paddingDigits, setPaddingDigits] = useState<6 | 7 | 8>(6);
  const [corner, setCorner] = useState<StampCorner>('bottom-right');
  const [confidentiality, setConfidentiality] = useState<ConfidentialityStamp>('none');
  const [showSafeGuides, setShowSafeGuides] = useState<boolean>(true);
  const [copiedLabel, setCopiedLabel] = useState<boolean>(false);

  const activePreset =
    BATES_LAYOUT_PRESETS.find((p) => p.id === selectedPresetId) || BATES_LAYOUT_PRESETS[0];

  const formattedBates = `${activePreset.prefix}${String(activePreset.sampleNumber).padStart(
    paddingDigits,
    '0'
  )}`;

  const handlePresetChange = (preset: BatesLayoutPreset) => {
    setSelectedPresetId(preset.id);
    setPaddingDigits(preset.defaultPadding);
    setConfidentiality(preset.defaultConfidentiality);
  };

  const handleCopySample = async () => {
    try {
      await navigator.clipboard.writeText(formattedBates);
      setCopiedLabel(true);
      setTimeout(() => setCopiedLabel(false), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, target: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigateToRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const batesPositionClass =
    corner === 'bottom-right'
      ? 'bottom-4 right-5 text-right'
      : corner === 'top-right'
      ? 'top-4 right-5 text-right'
      : 'bottom-4 left-5 text-left';

  const confidentialityPositionClass =
    corner === 'bottom-left' ? 'bottom-4 right-5 text-right' : 'bottom-4 left-5 text-left';

  return (
    <article
      data-testid="bates-best-practices-guide-page"
      className="max-w-5xl mx-auto space-y-12 pb-8"
    >
      <ToolBreadcrumbs
        route="/guides/bates-numbering-best-practices"
        onNavigate={onNavigateToRoute}
      />

      {/* 1. Editorial Hero Header */}
      <header className="space-y-5 border-b border-slate-200 pb-10">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
          <span className="text-[#1D4ED8] font-semibold">Discovery Standards Guide</span>
          <span aria-hidden="true">·</span>
          <span>FRCP 34 &amp; Court Filing Conventions</span>
          <span aria-hidden="true">·</span>
          <span>8 min read</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold text-[#0F172A] tracking-tight leading-[1.12] max-w-4xl [text-wrap:balance]">
          Bates Numbering Best Practices: Formatting, Prefixes &amp; Margin Placement
        </h1>

        <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl">
          Standardized Bates numbering assigns every produced page a permanent, conflict-free
          identifier. Following consistent prefix rules, 6-to-8 digit zero padding, and safe
          bottom-right margin placement prevents discovery disputes, eliminates broken exhibit
          citations at depositions, and keeps multi-volume productions sorted accurately across
          every e-discovery platform.
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <a
            href="/bates-stamp-pdf"
            title="Bates Stamp PDF Tool"
            onClick={(e) => handleNav(e, '/bates-stamp-pdf')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1D4ED8] hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span>Open Free Browser Bates Stamper</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
          <a
            href="#interactive-bates-layout"
            title="Interactive Bates Stamp Layout Preview"
            onClick={(e) => {
              e.preventDefault();
              document
                .getElementById('interactive-bates-layout')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-white border border-slate-300 hover:border-slate-900 text-slate-900 text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span>Inspect Visual Stamp Layout</span>
          </a>
        </div>
      </header>

      {/* Why Standardized Bates Numbering Prevents Discovery Disputes */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
          <h2 className="text-sm font-bold text-[#0F172A]">
            Zero Duplicate Citations
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            When opposing counsel cites <span className="font-mono text-xs text-slate-900">SMITH-000148</span> in
            a summary judgment brief or deposition transcript, every party opens the exact same
            page without ambiguity.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
          <h2 className="text-sm font-bold text-[#0F172A]">
            Clean Rolling Productions
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Consistent 6-to-8 digit padding and continuous start numbers let legal teams append
            supplemental productions months later without gaps, overlaps, or re-stamping prior
            volumes.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
          <h2 className="text-sm font-bold text-[#0F172A]">
            Zero Privilege Exposure
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Running Bates stamping locally inside your browser avoids uploading privileged exhibits
            to third-party cloud converters while keeping original document content untouched.
          </p>
        </div>
      </section>

      {/* 2. Actionable 5-Part Bates Numbering Checklist */}
      <section aria-labelledby="bates-checklist-heading" className="space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#1D4ED8]">
            Pre-Production Litigation Checklist
          </p>
          <h2
            id="bates-checklist-heading"
            className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight"
          >
            Five Core Standards for Court-Ready Bates Numbering
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
            Verify each specification below before exporting a discovery production or filing
            electronic court exhibits.
          </p>
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl bg-white">
          {CHECKLIST_SECTIONS.map((item) => (
            <div key={item.number} className="p-6 sm:p-8 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-4">
                <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                  {item.number}.
                </span>
                <div className="space-y-1.5 flex-1">
                  <h3 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {item.summary}
                  </p>
                </div>
              </div>

              <ul className="sm:pl-10 space-y-2.5">
                {item.rules.map((rule) => (
                  <li
                    key={rule}
                    className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed"
                  >
                    <CheckCircle2
                      className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Interactive Visual Example of a Properly Formatted Bates Stamp Layout */}
      <section
        id="interactive-bates-layout"
        aria-labelledby="bates-layout-heading"
        className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#1D4ED8]">
              Interactive Document Margin Diagram
            </p>
            <h2
              id="bates-layout-heading"
              className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight"
            >
              Visual Example: Properly Formatted Bates Stamp Layout
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl">
              Toggle realistic prefixes, zero-padding widths, and protective-order legends to
              inspect safe margin geometry on a standard US Letter (8.5&quot; × 11&quot;) page.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono text-xs font-semibold text-[#0F172A] bg-white border border-slate-200 px-3 py-2 rounded-lg tabular-nums">
              {formattedBates}
            </span>
            <button
              type="button"
              onClick={handleCopySample}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 hover:border-slate-900 text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap"
            >
              {copiedLabel ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Sample</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">1. Production Convention</div>
              <div className="flex flex-col gap-2">
                {BATES_LAYOUT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePresetChange(preset)}
                    className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors ${
                      selectedPresetId === preset.id
                        ? 'bg-white border-[#1D4ED8] text-[#0F172A]'
                        : 'bg-white/60 border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{preset.label}</span>
                      <span className="font-mono text-[11px] text-[#1D4ED8] tabular-nums">
                        {preset.prefix}
                        {String(preset.sampleNumber).padStart(preset.defaultPadding, '0')}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                      {preset.caption}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">2. Zero-Padding Width</div>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/70 rounded-lg">
                {([6, 7, 8] as const).map((digits) => (
                  <button
                    key={digits}
                    type="button"
                    onClick={() => setPaddingDigits(digits)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      paddingDigits === digits
                        ? 'bg-white text-[#0F172A] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {digits} Digits
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">3. Corner Placement</div>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/70 rounded-lg">
                {(
                  [
                    { id: 'bottom-right', label: 'Bottom-Right' },
                    { id: 'top-right', label: 'Top-Right' },
                    { id: 'bottom-left', label: 'Bottom-Left' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCorner(opt.id)}
                    className={`px-2 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      corner === opt.id
                        ? 'bg-white text-[#0F172A] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">
                4. Protective Order Legend
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/70 rounded-lg">
                {(
                  [
                    { id: 'none', label: 'None' },
                    { id: 'CONFIDENTIAL', label: 'Confidential' },
                    { id: "ATTORNEYS' EYES ONLY", label: 'AEO' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setConfidentiality(opt.id)}
                    className={`px-2 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      confidentiality === opt.id
                        ? 'bg-white text-[#0F172A] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={showSafeGuides}
                onChange={(e) => setShowSafeGuides(e.target.checked)}
                className="rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
              />
              <span>Show 0.5&quot; (36pt) Safe Margin Boundary Guides</span>
            </label>
          </div>

          {/* Live US Letter Document Diagram */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div className="w-full max-w-[460px] aspect-[8.5/11] bg-white border border-slate-300 rounded-xl shadow-xs relative overflow-hidden p-8 sm:p-10 flex flex-col justify-between">
              {/* Optional Safe Margin Guide Overlay */}
              {showSafeGuides && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-4 border border-dashed border-blue-300/90 rounded-sm"
                />
              )}

              {/* Simulated Legal Filing Content */}
              <div className="space-y-4 pt-3 text-left">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    Exhibit A · Master Services Agreement
                  </div>
                  <div className="text-[10px] font-mono text-slate-600">US Letter · 8.5×11 in</div>
                </div>

                <div className="space-y-2.5 pt-1">
                  <div className="text-xs font-bold text-slate-900">
                    Section 4.2 — Production &amp; Document Retention Schedule
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    All responsive electronic records produced pursuant to Rule 34 shall carry
                    sequential, non-overlapping alphanumeric Bates numbers rendered cleanly within
                    the page margin without obscuring native headers, signatures, or footers.
                  </p>
                  <div className="space-y-1.5 pt-2">
                    <div className="h-2 bg-slate-100 rounded-xs w-full" />
                    <div className="h-2 bg-slate-100 rounded-xs w-11/12" />
                    <div className="h-2 bg-slate-100 rounded-xs w-10/12" />
                    <div className="h-2 bg-slate-100 rounded-xs w-full" />
                    <div className="h-2 bg-slate-100 rounded-xs w-4/5" />
                  </div>
                </div>

                <div className="pt-4 grid grid-cols-2 gap-4 text-[10px] text-slate-600 border-t border-slate-100">
                  <div>
                    <div className="font-semibold text-slate-700">Original Footer Zone</div>
                    <div className="mt-0.5">Page 1 of 14 · Agreement v3</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-slate-700">Safe Stamp Clearance</div>
                    <div className="mt-0.5 font-mono tabular-nums">36pt margin · 10pt font</div>
                  </div>
                </div>
              </div>

              {/* Native Center Footer (kept clear of Bates corner) */}
              <div className="text-center text-[10px] text-slate-600 pb-6">
                — Native Document Page 1 —
              </div>

              {/* Live Positioned Bates Stamp */}
              <div
                data-testid="interactive-bates-stamp-preview"
                className={`absolute ${batesPositionClass} font-mono text-xs sm:text-[13px] font-bold tracking-wide text-[#0F172A] bg-white/95 px-2 py-0.5 border border-slate-200 rounded-xs tabular-nums`}
              >
                {formattedBates}
              </div>

              {/* Live Positioned Protective Order Designation */}
              {confidentiality !== 'none' && (
                <div
                  className={`absolute ${confidentialityPositionClass} font-sans text-[10px] sm:text-[11px] font-bold tracking-wider uppercase text-red-700 bg-white/95 px-2 py-0.5 border border-red-200 rounded-xs`}
                >
                  {confidentiality}
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600">
              <span>Font: 10pt Monospace / Helvetica</span>
              <span aria-hidden="true">·</span>
              <span>Offset: 36pt from edge</span>
              <span aria-hidden="true">·</span>
              <span>Zero footer overlap</span>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Naming Reference Table */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 bg-[#F8FAFC]">
          <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
            Bates Formatting Reference by Litigation Matter Type
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-600">
                <th scope="col" className="py-3 px-5 font-semibold">Matter / Production Type</th>
                <th scope="col" className="py-3 px-5 font-semibold">Recommended Format</th>
                <th scope="col" className="py-3 px-5 font-semibold">Padding</th>
                <th scope="col" className="py-3 px-5 font-semibold">Corner Placement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              <tr>
                <td className="py-3.5 px-5 font-semibold text-[#0F172A]">Plaintiff Initial Discovery</td>
                <td className="py-3.5 px-5 font-mono text-xs text-[#1D4ED8] tabular-nums">SMITH-000001</td>
                <td className="py-3.5 px-5 tabular-nums">6 digits</td>
                <td className="py-3.5 px-5">Bottom-right (32–36pt)</td>
              </tr>
              <tr>
                <td className="py-3.5 px-5 font-semibold text-[#0F172A]">Multi-Custodian Corporate MDL</td>
                <td className="py-3.5 px-5 font-mono text-xs text-[#1D4ED8] tabular-nums">ACME-00000001</td>
                <td className="py-3.5 px-5 tabular-nums">8 digits</td>
                <td className="py-3.5 px-5">Bottom-right + Bottom-left legend</td>
              </tr>
              <tr>
                <td className="py-3.5 px-5 font-semibold text-[#0F172A]">Court Motion Exhibits</td>
                <td className="py-3.5 px-5 font-mono text-xs text-[#1D4ED8] tabular-nums">EXH-A-0001</td>
                <td className="py-3.5 px-5 tabular-nums">4–6 digits</td>
                <td className="py-3.5 px-5">Bottom-right or Top-right</td>
              </tr>
              <tr>
                <td className="py-3.5 px-5 font-semibold text-[#0F172A]">Medical / HIPAA Production</td>
                <td className="py-3.5 px-5 font-mono text-xs text-[#1D4ED8] tabular-nums">MED-000001</td>
                <td className="py-3.5 px-5 tabular-nums">6 digits</td>
                <td className="py-3.5 px-5">Bottom-right after 300-DPI redaction</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Direct CTA Card Linking to Main Bates Stamping Tool */}
      <section className="bg-white border border-slate-300 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>100% Client-Side Browser Execution</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
            Stamp your PDFs locally in your browser—zero uploads
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Configure custom prefixes (like <span className="font-mono text-xs text-slate-900">SMITH-000001</span>),
            6-to-8 digit zero padding, safe margin offsets, and automatic metadata scrubbing without
            sending confidential exhibits to any cloud server. Need to remove patient identifiers
            first?{' '}
            <a
              href="/tools/redact-medical-records-pdf"
              title="HIPAA Medical Records Redaction"
              onClick={(e) => handleNav(e, '/tools/redact-medical-records-pdf')}
              className="font-semibold text-[#1D4ED8] underline underline-offset-2 hover:text-blue-900"
            >
              Redact medical records in PDF
            </a>{' '}
            before applying Bates numbers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href="/bates-stamp-pdf"
            title="Bates Stamp PDF Tool"
            onClick={(e) => handleNav(e, '/bates-stamp-pdf')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1D4ED8] hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>Launch Bates Stamper</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
          <a
            href="/normalize-pdf-margins"
            title="Normalize PDF Margins"
            onClick={(e) => handleNav(e, '/normalize-pdf-margins')}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-[#F8FAFC] border border-slate-200 hover:border-slate-400 text-slate-800 text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Layers className="w-4 h-4" aria-hidden="true" />
            <span>Normalize Margins</span>
          </a>
        </div>
      </section>

      {/* 4b. Structured 3-Link Guide-to-Tool Pathway */}
      {(() => {
        const path3 = getGuideThreeLinkPath('bates-numbering-best-practices');
        const steps = [path3.matchingTool, path3.checklistGuide, path3.nextWorkflow];
        return (
          <section
            aria-label="Recommended 3-Step Legal Workflow Path"
            data-testid="bates-guide-three-link-pathway"
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4"
          >
            <div className="space-y-1">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
                Recommended 3-Step Legal Workflow Path
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                Apply These Bates Standards in Your Next Production
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {steps.map((step) => (
                <a
                  key={step.role + step.route}
                  href={step.route}
                  title={getDescriptiveLinkTitle(step.route, step.anchorText)}
                  onClick={(e) => handleNav(e, step.route)}
                  className="group p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 hover:border-[#1D4ED8] hover:bg-white transition-all flex flex-col justify-between gap-2"
                >
                  <div>
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                      {step.role}
                    </span>
                    <div className="text-sm font-bold text-[#0F172A] group-hover:text-[#1D4ED8] mt-2 flex items-center justify-between gap-2">
                      <span>{step.anchorText}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </section>
        );
      })()}

      {/* 5. Frequently Asked Questions (Synced 1:1 with FAQPage JSON-LD in <head>) */}
      <section
        aria-labelledby="bates-faq-heading"
        className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
            <span>Frequently Asked Questions</span>
          </div>
          <h2 id="bates-faq-heading" className="text-xl sm:text-2xl font-bold text-[#0F172A]">
            Common Questions on Bates Numbering Best Practices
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

      {/* 6. Editorial Authorship & Review Attribution */}
      <section
        aria-label="Editorial Authorship and Review Attribution"
        data-testid="bates-guide-editorial-authorship"
        className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="text-xs sm:text-sm font-bold text-[#0F172A]">
            Written &amp; Reviewed by Faisal Hassan Dar, Lead Legal PDF Systems Engineer — LegalBates Editorial Team
          </div>
          <p className="text-xs text-slate-600 font-medium">
            Specializing in client-side <code className="font-mono text-[#0F172A]">pdf-lib</code> / <code className="font-mono text-[#0F172A]">pdfjs-dist</code> browser architecture, FRCP Rule 5.2, and HIPAA Safe Harbor formatting · <strong className="text-[#0F172A]">Last Reviewed: December 10, 2026</strong>
          </p>
          <p className="text-xs text-slate-600">
            LegalBates provides local PDF processing software and technical workflow documentation—it does not constitute legal advice.
          </p>
        </div>
        <a
          href="/about"
          title="About LegalBates"
          onClick={(e) => handleNav(e, '/about')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#0F172A] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors shrink-0 self-start sm:self-center whitespace-nowrap"
        >
          <span>Editorial Standards</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </section>
    </article>
  );
};
