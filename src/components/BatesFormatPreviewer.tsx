/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Interactive Bates Format Previewer widget for /guides/bates-number-examples.
 * Follows Swiss / Nordic Editorial design: pure white cards (#FFFFFF), 1px solid #E2E8F0 borders,
 * crisp #0F172A typography, IBM Plex Mono tabular-nums output, and zero static pill clutter.
 */

import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, Layers, RotateCcw } from 'lucide-react';
import { formatBatesLabel, type StampAlignment } from '../utils/legalWorkflows';

interface BatesFormatPreset {
  id: string;
  label: string;
  useCase: string;
  prefix: string;
  suffix: string;
  startNumber: number;
  padding: number;
  alignment: StampAlignment;
  whiteBacking: boolean;
}

const BATES_FORMAT_PRESETS: BatesFormatPreset[] = [
  {
    id: 'plaintiff',
    label: 'Plaintiff Production',
    useCase: 'Standard civil discovery (6-digit)',
    prefix: 'PLTF-',
    suffix: '',
    startNumber: 1,
    padding: 6,
    alignment: 'bottom-right',
    whiteBacking: true,
  },
  {
    id: 'defendant-confidential',
    label: 'Defendant Confidential',
    useCase: 'Protective order designation (6-digit)',
    prefix: 'DEF-',
    suffix: '-CONFIDENTIAL',
    startNumber: 1,
    padding: 6,
    alignment: 'bottom-center',
    whiteBacking: true,
  },
  {
    id: 'multi-volume',
    label: 'Multi-Volume Prefix',
    useCase: 'Supplemental Volume 2 production',
    prefix: 'VOL2-PLTF-',
    suffix: '',
    startNumber: 1481,
    padding: 6,
    alignment: 'bottom-right',
    whiteBacking: true,
  },
  {
    id: 'exhibit',
    label: 'Trial Exhibit',
    useCase: 'Motion appendix & trial binder',
    prefix: 'EXH-A-',
    suffix: '',
    startNumber: 1,
    padding: 4,
    alignment: 'top-right',
    whiteBacking: false,
  },
  {
    id: 'subpoena',
    label: 'Third-Party Subpoena',
    useCase: 'Rule 45 non-party records',
    prefix: 'SUBP-MED-',
    suffix: '',
    startNumber: 500,
    padding: 5,
    alignment: 'bottom-right',
    whiteBacking: true,
  },
];

const ALIGNMENT_OPTIONS: Array<{ value: StampAlignment; label: string; positionClass: string }> = [
  { value: 'top-left', label: 'Top Left', positionClass: 'top-4 left-4 text-left' },
  { value: 'top-center', label: 'Top Center', positionClass: 'top-4 left-1/2 -translate-x-1/2 text-center' },
  { value: 'top-right', label: 'Top Right', positionClass: 'top-4 right-4 text-right' },
  { value: 'bottom-left', label: 'Bottom Left', positionClass: 'bottom-4 left-4 text-left' },
  { value: 'bottom-center', label: 'Bottom Center', positionClass: 'bottom-4 left-1/2 -translate-x-1/2 text-center' },
  { value: 'bottom-right', label: 'Bottom Right', positionClass: 'bottom-4 right-4 text-right' },
];

export interface BatesFormatPreviewerProps {
  onNavigateToRoute: (route: string) => void;
}

export const BatesFormatPreviewer: React.FC<BatesFormatPreviewerProps> = ({
  onNavigateToRoute,
}) => {
  const [activePresetId, setActivePresetId] = useState<string>('plaintiff');
  const [prefix, setPrefix] = useState<string>('PLTF-');
  const [suffix, setSuffix] = useState<string>('');
  const [startNumber, setStartNumber] = useState<number>(1);
  const [padding, setPadding] = useState<number>(6);
  const [pageCount, setPageCount] = useState<number>(25);
  const [alignment, setAlignment] = useState<StampAlignment>('bottom-right');
  const [whiteBacking, setWhiteBacking] = useState<boolean>(true);
  const [copiedRange, setCopiedRange] = useState<boolean>(false);

  const safePageCount = Math.max(1, Math.min(99999, Number.isFinite(pageCount) ? Math.floor(pageCount) : 25));
  const safeStartNumber = Math.max(0, Number.isFinite(startNumber) ? Math.floor(startNumber) : 1);

  const sequencePreview = useMemo(() => {
    const config = {
      prefix,
      suffix,
      startNumber: safeStartNumber,
      padding,
    };
    const first = formatBatesLabel(config, 0);
    const second = formatBatesLabel(config, 1);
    const third = formatBatesLabel(config, 2);
    const last = formatBatesLabel(config, Math.max(0, safePageCount - 1));
    return {
      first,
      second,
      third,
      last,
      rangeCitation: safePageCount === 1 ? first : `${first} – ${last}`,
    };
  }, [prefix, suffix, safeStartNumber, padding, safePageCount]);

  const activeAlignmentOption =
    ALIGNMENT_OPTIONS.find((opt) => opt.value === alignment) || ALIGNMENT_OPTIONS[5];

  const handleSelectPreset = (preset: BatesFormatPreset) => {
    setActivePresetId(preset.id);
    setPrefix(preset.prefix);
    setSuffix(preset.suffix);
    setStartNumber(preset.startNumber);
    setPadding(preset.padding);
    setAlignment(preset.alignment);
    setWhiteBacking(preset.whiteBacking);
  };

  const handleReset = () => {
    handleSelectPreset(BATES_FORMAT_PRESETS[0]);
    setPageCount(25);
  };

  const handleCopyRange = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(sequencePreview.rangeCitation).then(() => {
        setCopiedRange(true);
        window.setTimeout(() => setCopiedRange(false), 1800);
      }).catch(() => {
        // Ignore clipboard denial in restricted iframe contexts
      });
    }
  };

  return (
    <section
      data-testid="bates-format-previewer"
      aria-labelledby="bates-format-previewer-heading"
      className="max-w-4xl mx-auto bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-2xs"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            Interactive Formatting Simulator · US Letter 32pt Safe Margin
          </p>
          <h2
            id="bates-format-previewer-heading"
            className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight mt-1"
          >
            Live Bates Format Previewer
          </h2>
          <p className="text-sm text-[#475569] mt-1.5 leading-relaxed">
            Test litigation prefixes, zero-padding widths, confidentiality suffixes, and corner margins before stamping your production PDFs locally in the browser.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-[#F9F9F8] text-xs font-semibold text-[#334155] hover:border-[#0F172A] hover:text-[#0F172A] transition-colors self-start sm:self-auto shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset Default</span>
        </button>
      </div>

      {/* Litigation Preset Tabs */}
      <div className="mt-5">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-2">
          Quick Litigation Presets
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {BATES_FORMAT_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-[#F9F9F8] text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                }`}
              >
                <div className="text-xs font-semibold leading-snug">{preset.label}</div>
                <div
                  className={`font-mono text-[11px] tabular-nums mt-0.5 truncate ${
                    isSelected ? 'text-slate-200' : 'text-[#475569]'
                  }`}
                >
                  {formatBatesLabel(
                    {
                      prefix: preset.prefix,
                      suffix: preset.suffix,
                      startNumber: preset.startNumber,
                      padding: preset.padding,
                    },
                    0
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Controls + Live Document Canvas */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Controls (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="bates-preview-prefix"
                className="block text-xs font-semibold text-[#0F172A] mb-1.5"
              >
                Prefix (Party / Matter Code)
              </label>
              <input
                id="bates-preview-prefix"
                type="text"
                value={prefix}
                onChange={(e) => {
                  setActivePresetId('custom');
                  setPrefix(e.target.value);
                }}
                placeholder="PLTF-"
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white font-mono text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <div>
              <label
                htmlFor="bates-preview-suffix"
                className="block text-xs font-semibold text-[#0F172A] mb-1.5"
              >
                Optional Suffix (Confidentiality)
              </label>
              <input
                id="bates-preview-suffix"
                type="text"
                value={suffix}
                onChange={(e) => {
                  setActivePresetId('custom');
                  setSuffix(e.target.value);
                }}
                placeholder="-CONFIDENTIAL"
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white font-mono text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="bates-preview-start"
                className="block text-xs font-semibold text-[#0F172A] mb-1.5"
              >
                Start Number
              </label>
              <input
                id="bates-preview-start"
                type="number"
                min={0}
                max={99999999}
                value={startNumber}
                onChange={(e) => {
                  setActivePresetId('custom');
                  setStartNumber(Math.max(0, parseInt(e.target.value || '0', 10) || 0));
                }}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white font-mono text-sm tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <div>
              <label
                htmlFor="bates-preview-padding"
                className="block text-xs font-semibold text-[#0F172A] mb-1.5"
              >
                Zero-Padding
              </label>
              <select
                id="bates-preview-padding"
                value={padding}
                onChange={(e) => {
                  setActivePresetId('custom');
                  setPadding(Number(e.target.value));
                }}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white font-mono text-sm tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                {[3, 4, 5, 6, 7, 8].map((digits) => (
                  <option key={digits} value={digits}>
                    {digits} digits
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="bates-preview-pages"
                className="block text-xs font-semibold text-[#0F172A] mb-1.5"
              >
                Batch Pages
              </label>
              <input
                id="bates-preview-pages"
                type="number"
                min={1}
                max={99999}
                value={pageCount}
                onChange={(e) => {
                  setPageCount(Math.max(1, parseInt(e.target.value || '1', 10) || 1));
                }}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white font-mono text-sm tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          {/* Alignment + White Backing Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <span className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Margin Position (32pt Safe Zone)
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {ALIGNMENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setActivePresetId('custom');
                      setAlignment(opt.value);
                    }}
                    className={`px-2 py-1.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                      alignment === opt.value
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-[#F9F9F8] text-[#334155] border-[#E2E8F0] hover:border-[#2563EB]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-between p-3.5 rounded-xl bg-[#F9F9F8] border border-[#E2E8F0]">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={whiteBacking}
                  onChange={(e) => setWhiteBacking(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB]"
                />
                <span>
                  <span className="block text-xs font-semibold text-[#0F172A]">
                    Opaque White Backing Box
                  </span>
                  <span className="block text-[11px] text-[#475569] mt-0.5 leading-snug">
                    Prevents dense fax footers or scanned dark edges from obscuring Bates text.
                  </span>
                </span>
              </label>
            </div>
          </div>

          {/* Live Output Range Table */}
          <div className="p-4 rounded-xl bg-[#F9F9F8] border border-[#E2E8F0] space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                <Layers className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                <span>Generated Production Sequence ({safePageCount} pages)</span>
              </div>
              <button
                type="button"
                onClick={handleCopyRange}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
              >
                {copiedRange ? (
                  <>
                    <Check className="w-3 h-3" aria-hidden="true" />
                    <span>Copied Range</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    <span>Copy Range Citation</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                <div className="text-[10px] uppercase tracking-wider text-[#475569] font-semibold">
                  Page 1
                </div>
                <div className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums mt-0.5 break-all">
                  {sequencePreview.first}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                <div className="text-[10px] uppercase tracking-wider text-[#475569] font-semibold">
                  Page 2
                </div>
                <div className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums mt-0.5 break-all">
                  {sequencePreview.second}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                <div className="text-[10px] uppercase tracking-wider text-[#475569] font-semibold">
                  Page 3
                </div>
                <div className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums mt-0.5 break-all">
                  {sequencePreview.third}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-[#2563EB]/40">
                <div className="text-[10px] uppercase tracking-wider text-[#2563EB] font-semibold">
                  Final (P.{safePageCount})
                </div>
                <div className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums mt-0.5 break-all">
                  {sequencePreview.last}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Live Mock Legal Page Preview (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="p-4 rounded-xl bg-[#F9F9F8] border border-[#E2E8F0]">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#475569] mb-2.5">
              <span>US Letter (8.5&quot; × 11&quot;)</span>
              <span className="font-mono tabular-nums">32pt Margin</span>
            </div>

            {/* Simulated Legal Document Sheet */}
            <div
              aria-label="Live Bates number placement preview on a US Letter legal exhibit"
              className="relative aspect-[8.5/11] w-full bg-white border border-[#CBD5E1] rounded-md shadow-xs overflow-hidden select-none"
            >
              {/* Subtle 32pt safe margin boundary guide */}
              <div className="absolute inset-3 border border-dashed border-slate-200 pointer-events-none" />

              {/* Simulated Legal Filing Copy */}
              <div className="px-7 py-11 space-y-3 text-slate-300 pointer-events-none">
                <div className="text-center space-y-1 pb-2 border-b border-slate-100">
                  <div className="h-2 w-3/4 mx-auto bg-slate-200 rounded-xs" />
                  <div className="h-1.5 w-1/2 mx-auto bg-slate-100 rounded-xs" />
                </div>
                <div className="space-y-1.5">
                  <div className="h-1.5 w-full bg-slate-200/80 rounded-xs" />
                  <div className="h-1.5 w-11/12 bg-slate-200/80 rounded-xs" />
                  <div className="h-1.5 w-full bg-slate-200/80 rounded-xs" />
                  <div className="h-1.5 w-4/5 bg-slate-200/80 rounded-xs" />
                </div>
                <div className="space-y-1.5 pt-2">
                  <div className="h-1.5 w-full bg-slate-200/70 rounded-xs" />
                  <div className="h-1.5 w-10/12 bg-slate-200/70 rounded-xs" />
                  <div className="h-1.5 w-full bg-slate-200/70 rounded-xs" />
                  <div className="h-1.5 w-9/12 bg-slate-200/70 rounded-xs" />
                </div>
                <div className="pt-3 grid grid-cols-2 gap-3">
                  <div className="h-10 rounded-xs bg-slate-100 border border-slate-200/70" />
                  <div className="h-10 rounded-xs bg-slate-100 border border-slate-200/70" />
                </div>
                {/* Simulated faint scanned footer noise to illustrate white-backing value */}
                <div className="pt-6 space-y-1">
                  <div className="h-1.5 w-full bg-slate-200/60 rounded-xs" />
                  <div className="h-1.5 w-2/3 bg-slate-200/60 rounded-xs" />
                </div>
              </div>

              {/* Active Bates Stamp Overlay */}
              <div
                data-testid="bates-preview-live-stamp"
                className={`absolute max-w-[88%] ${activeAlignmentOption.positionClass}`}
              >
                <span
                  className={`inline-block font-mono text-[11px] sm:text-xs font-semibold tracking-tight tabular-nums text-[#0F172A] break-all ${
                    whiteBacking
                      ? 'bg-white px-1.5 py-0.5 border border-slate-300 shadow-2xs'
                      : 'px-1 py-0.5'
                  }`}
                >
                  {sequencePreview.first}
                </span>
              </div>
            </div>
          </div>

          {/* Direct CTA into /bates-numbering */}
          <a
            href="/bates-numbering"
            title="Free Bates Numbering Tool"
            onClick={(e) => {
              e.preventDefault();
              onNavigateToRoute('/bates-numbering');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 transition-colors shadow-2xs"
          >
            <span>Stamp PDFs with This Format Free</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
};
