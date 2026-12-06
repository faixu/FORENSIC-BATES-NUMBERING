import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  COMMON_LEGAL_WORKFLOWS,
  type WorkflowPresetId,
} from '../utils/legalWorkflows';

interface CommonWorkflowsSectionProps {
  activePresetId: WorkflowPresetId | null;
  onActivatePreset: (presetId: WorkflowPresetId) => void;
}

export const CommonWorkflowsSection: React.FC<CommonWorkflowsSectionProps> = ({
  activePresetId,
  onActivatePreset,
}) => {
  return (
    <section
      id="workflows"
      aria-labelledby="common-workflows-heading"
      className="py-12 border-t border-slate-200"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-slate-500 mb-2">
            02. Practice-Specific Presets
          </p>
          <h2
            id="common-workflows-heading"
            className="text-2xl md:text-3xl font-semibold text-slate-900 tracking-tight"
          >
            Common Legal Workflows
          </h2>
          <p className="text-base text-slate-600 mt-1">
            Pre-configured tools for your specific practice area
          </p>
        </div>
        <p className="text-xs text-slate-500 max-w-md">
          Select any workflow below to immediately configure Bates numbering typography or trigger automated PII, financial, and HIPAA Safe Harbor bounding-box detection on the live document.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {COMMON_LEGAL_WORKFLOWS.map((preset, index) => {
          const isActive = activePresetId === preset.id;
          return (
            <article
              key={preset.id}
              className={`flex flex-col justify-between p-6 bg-white border rounded-lg transition-colors ${
                isActive
                  ? 'border-slate-900 ring-1 ring-slate-900'
                  : 'border-slate-200 hover:border-slate-400'
              }`}
            >
              <div>
                {/* Unboxed metadata header */}
                <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                  <span className="font-mono tabular-nums">
                    0{index + 1} · {preset.practiceArea}
                  </span>
                  <span className="font-medium text-slate-700">
                    {isActive ? 'Active in Workspace' : preset.badgeText}
                  </span>
                </div>

                <h3 className="text-lg font-semibold text-slate-900 mb-1.5">
                  {preset.title}
                </h3>

                <p className="text-xs font-mono text-amber-800 mb-3">
                  {preset.details}
                </p>

                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  {preset.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  {preset.mode === 'bates' ? 'Bates Stamping Engine' : 'Permanent Redaction Engine'}
                </span>
                <button
                  type="button"
                  onClick={() => onActivatePreset(preset.id)}
                  aria-label={`Open Tool for ${preset.title}`}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-amber-700 text-white hover:bg-amber-800'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  <span>Open Tool</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
