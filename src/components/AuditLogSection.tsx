import React, { useState } from 'react';
import { Download, FileSpreadsheet, Trash2 } from 'lucide-react';
import type { AuditLogEntry } from '../utils/legalWorkflows';

interface AuditLogSectionProps {
  entries: AuditLogEntry[];
  onClearLogs: () => void;
}

export const AuditLogSection: React.FC<AuditLogSectionProps> = ({
  entries,
  onClearLogs,
}) => {
  const [filterText, setFilterText] = useState('');

  const filteredEntries = entries.filter((entry) => {
    if (!filterText.trim()) return true;
    const q = filterText.toLowerCase();
    return (
      entry.operation.toLowerCase().includes(q) ||
      entry.fileName.toLowerCase().includes(q) ||
      entry.summary.toLowerCase().includes(q) ||
      (entry.batesRange && entry.batesRange.toLowerCase().includes(q))
    );
  });

  const handleExportCsv = () => {
    const headers = [
      'Timestamp',
      'Operation',
      'File Name',
      'Pages',
      'Bates Range',
      'Redactions',
      'Metadata Stripped',
      'Summary',
    ];
    const rows = entries.map((e) => [
      e.timestamp,
      e.operation,
      `"${e.fileName.replace(/"/g, '""')}"`,
      String(e.pageCount),
      e.batesRange || 'N/A',
      e.redactionCount !== undefined ? String(e.redactionCount) : '0',
      e.metadataStripped ? 'Yes' : 'No',
      `"${e.summary.replace(/"/g, '""')}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `legalbates-audit-log-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(entries, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `legalbates-audit-log-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="audit-log"
      aria-labelledby="audit-log-heading"
      className="py-12 border-t border-slate-200"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-slate-600 mb-2">
            03. Chain of Custody & Verification Ledger
          </p>
          <h2
            id="audit-log-heading"
            className="text-2xl md:text-3xl font-semibold text-slate-900 tracking-tight"
          >
            Production Audit Log
          </h2>
          <p className="text-base text-slate-600 mt-1">
            Chronological record of Bates ranges, flattened redactions, and forensic metadata stripping
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="audit-search-input" className="sr-only">
            Filter audit log entries
          </label>
          <input
            id="audit-search-input"
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter by filename or Bates range..."
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-600 focus:outline-none focus:border-slate-900"
          />

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-800 hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-800 hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          {entries.length > 0 && (
            <button
              type="button"
              onClick={onClearLogs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-600 hover:text-red-700 hover:bg-red-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Log</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filteredEntries.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-600">
            No audit log records match the current filter. Execute a Bates stamp, redaction scan, or workflow preset to populate the chain-of-custody ledger.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#FBFBF9] text-xs font-semibold text-slate-700">
                  <th className="py-3 px-4">Timestamp (UTC)</th>
                  <th className="py-3 px-4">Operation</th>
                  <th className="py-3 px-4">Document</th>
                  <th className="py-3 px-4 text-right">Pages</th>
                  <th className="py-3 px-4">Bates Range / Redactions</th>
                  <th className="py-3 px-4">Metadata Sanitized</th>
                  <th className="py-3 px-4">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                {filteredEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {entry.timestamp}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                      {entry.operation}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800 whitespace-nowrap">
                      {entry.fileName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {entry.pageCount}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-amber-900 whitespace-nowrap">
                      {entry.batesRange
                        ? entry.batesRange
                        : entry.redactionCount !== undefined
                        ? `${entry.redactionCount} boxes flattened`
                        : '—'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {entry.metadataStripped ? 'Purged (Info + XMP)' : 'Preserved'}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {entry.summary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
