/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Reusable E-E-A-T "Verify Offline" trust component displayed below the PDF dropzone
 * on all tool and preset routes. Includes an expandable verification drawer instructing
 * attorneys and compliance reviewers how to confirm zero bytes leave their device via
 * Chrome DevTools (Network tab) or Airplane Mode / Wi-Fi disconnect.
 */

import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Lock,
  ShieldCheck,
  Terminal,
  WifiOff,
} from 'lucide-react';

interface ZeroUploadProofBadgeProps {
  onNavigateToRoute?: (route: string) => void;
  compact?: boolean;
}

export const ZeroUploadProofBadge: React.FC<ZeroUploadProofBadgeProps> = ({
  onNavigateToRoute,
  compact = false,
}) => {
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);

  const handleGuideClick = (e: React.MouseEvent<HTMLAnchorElement>, targetRoute: string) => {
    if (onNavigateToRoute) {
      e.preventDefault();
      onNavigateToRoute(targetRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div
      data-testid="zero-upload-proof-badge"
      className={`bg-[#F8FAFC] border border-slate-200 rounded-2xl ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-[#0F172A] leading-snug">
              100% Client-Side Execution — Zero Bytes Leave Your Device
            </p>
            <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">
              Processed locally via HTML5 Canvas &amp; pdf-lib · Works offline in Airplane Mode · No login or daily caps
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen((prev) => !prev)}
          aria-expanded={drawerOpen}
          aria-controls="verify-zero-upload-drawer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-[#2563EB] text-xs font-semibold text-[#0F172A] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0"
        >
          <Lock className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
          <span>How to Verify Zero-Upload Privacy</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-500 transition-transform ${
              drawerOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      {drawerOpen && (
        <div
          id="verify-zero-upload-drawer"
          className="mt-4 pt-4 border-t border-slate-200 space-y-4 text-left"
        >
          <p className="text-xs text-slate-700 leading-relaxed">
            Do not take a privacy claim on faith—especially when handling attorney-client privileged exhibits, FRCP 5.2 SSNs, or HIPAA medical records. Verify LegalBates’ local execution independently in under 30 seconds using either method below:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Method 1: Chrome DevTools Network Tab */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
                <Terminal className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
                <span>Method 1: Inspect Chrome DevTools (Network Tab)</span>
              </div>
              <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-600 leading-relaxed">
                <li>
                  Press <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded font-mono text-[11px] text-slate-800">F12</kbd> (or <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded font-mono text-[11px] text-slate-800">Cmd+Option+I</kbd> on Mac) and select the <strong>Network</strong> tab.
                </li>
                <li>
                  Click the <strong>Fetch/XHR</strong> filter and clear the log (<span className="font-mono text-[11px]">⊘</span>).
                </li>
                <li>
                  Drop any confidential PDF into LegalBates, apply Bates stamps or permanent redactions, and click Export.
                </li>
                <li>
                  Confirm <strong>0 requests and 0 bytes</strong> are uploaded to any external server.
                </li>
              </ol>
            </div>

            {/* Method 2: Offline / Disconnect Wi-Fi */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
                <WifiOff className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
                <span>Method 2: Disconnect Wi-Fi / Airplane Mode Test</span>
              </div>
              <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-600 leading-relaxed">
                <li>
                  Keep this LegalBates page open in your browser tab.
                </li>
                <li>
                  Disconnect your Wi-Fi, unplug Ethernet, or switch your device into <strong>Airplane Mode</strong>.
                </li>
                <li>
                  Drop your PDF into the workspace, run SSN/HIPAA auto-detection or Bates stamping, and export your final flattened PDF.
                </li>
                <li>
                  Every feature completes cleanly offline because the entire engine executes inside local browser memory.
                </li>
              </ol>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            <div className="flex items-center gap-1.5 text-slate-600">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>Supports ABA Model Rule 1.6(c), FRCP 5.2 &amp; HIPAA Zero-Upload Workflows</span>
            </div>
            <a
              href="/guides/how-client-side-redaction-works"
              title="How Client-Side Redaction Works"
              onClick={(e) => handleGuideClick(e, '/guides/how-client-side-redaction-works')}
              className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
            >
              <span>Read Technical Guide: How Client-Side Redaction Works</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
