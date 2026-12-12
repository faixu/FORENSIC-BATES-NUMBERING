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

const PRESET_ROUTE_BY_ID: Record<WorkflowPresetId, string> = {
  'court-exhibits': '/court-exhibits',
  'discovery-productions': '/discovery-productions',
  'redact-ssn-pii': '/redact-ssn-pii',
  'confidential-stamps': '/confidential-stamps',
  'financial-redaction': '/financial-redaction',
  'hipaa-medical': '/hipaa-medical-records',
};

export const CommonWorkflowsSection: React.FC<CommonWorkflowsSectionProps> = ({
  activePresetId,
  onActivatePreset,
}) => {
  return (
    <section
      id="workflows"
      aria-labelledby="common-workflows-heading"
      className="py-12 border-t border-slate-200 scroll-mt-20"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h2
            id="common-workflows-heading"
            className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight"
          >
            Common Legal Workflows
          </h2>
          <p className="text-base text-slate-600 mt-1">
            Pre-configured tools for your specific practice area
          </p>
        </div>
        <p className="text-xs text-slate-600 max-w-md">
          Select any workflow below to open its dedicated service page and configure Bates numbering typography or automated PII, financial, and HIPAA Safe Harbor bounding-box detection.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {COMMON_LEGAL_WORKFLOWS.map((preset, index) => {
          const isActive = activePresetId === preset.id;
          const presetRoute = PRESET_ROUTE_BY_ID[preset.id];
          return (
            <article
              key={preset.id}
              className={`flex flex-col justify-between p-6 bg-white border rounded-2xl transition-colors ${
                isActive
                  ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8]'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-600 mb-3">
                  <span className="font-mono tabular-nums">
                    0{index + 1} · {preset.practiceArea}
                  </span>
                  <span className="font-medium text-[#1D4ED8]">
                    {isActive ? 'Active in Workspace' : preset.badgeText}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 mb-1.5">
                  <a
                    href={presetRoute}
                    title={preset.linkTitle}
                    onClick={(e) => {
                      e.preventDefault();
                      onActivatePreset(preset.id);
                    }}
                    className="hover:text-[#1D4ED8] transition-colors"
                  >
                    {preset.title}
                  </a>
                </h3>

                <p className="text-xs font-mono text-[#1D4ED8] mb-3">
                  {preset.details}
                </p>

                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  {preset.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-600">
                  {preset.mode === 'bates' ? 'Bates Stamping Engine' : 'Permanent Redaction Engine'}
                </span>
                <a
                  href={presetRoute}
                  title={preset.linkTitle}
                  onClick={(e) => {
                    e.preventDefault();
                    onActivatePreset(preset.id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#1D4ED8] text-white hover:bg-blue-800'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  <span>Open {preset.title}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
