import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Download,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  GripVertical,
  HelpCircle,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import {
  clampPaddingDigits,
  MAX_PDF_FILE_SIZE_BYTES,
  validatePdfFile,
  type AuditLogEntry,
} from '../utils/legalWorkflows';
import {
  DEFAULT_EXHIBIT_MERGER_OPTIONS,
  calculateExhibitPacketPlan,
  formatExhibitIdentifier,
  generateExhibitIndexCsv,
  generateSampleCourtExhibitsQueue,
  inferDefaultExhibitDescription,
  mergeCourtExhibitsPdf,
  type ExhibitMergerOptions,
  type ExhibitNumberingStyle,
  type ExhibitQueueItem,
  type SlipSheetLayout,
} from '../utils/exhibitMerger';
import {
  RelatedToolsInternalLinks,
  ToolBreadcrumbs,
} from './InternalLinkingSection';

export const EXHIBIT_MERGER_FAQ_ITEMS = [
  {
    question: 'How does the Exhibit Merger insert separator slip-sheets and calculate page ranges?',
    answer:
      'LegalBates reads each uploaded exhibit PDF directly in your browser using pdf-lib, inserts a crisp US Letter (612×792 pt) slip-sheet before each exhibit, and pre-calculates every exhibit’s exact starting and ending packet page numbers for the prepended Exhibit Index cover page.',
  },
  {
    question: 'Are clickable PDF Bookmarks (Outlines) included for e-filing compliance?',
    answer:
      'Yes. When "Generate Clickable PDF Bookmarks (Outlines)" is enabled, LegalBates writes native PDF Outline dictionary entries into the merged document catalog so judges, clerks, and opposing counsel can jump directly to Exhibit A, Exhibit B, or the Table of Contents in Adobe Acrobat, Preview, or browser PDF viewers.',
  },
  {
    question: 'Can I apply continuous Bates numbering across all merged exhibits while skipping slip-sheets?',
    answer:
      'Yes. In the "Bates & Index" tab, enable "Apply Continuous Bates Numbering Across Packet" and keep "Skip stamping on slip-sheets" checked. Sequential Bates stamps (e.g., EXH-0001 through EXH-0150) are stamped onto exhibit content pages while keeping separator slip-sheets and the index cover sheet clean.',
  },
  {
    question: 'Do my confidential court exhibits ever get uploaded to a server during merging?',
    answer:
      'Never. All PDF parsing, slip-sheet generation, table-of-contents rendering, Bates stamping, and CSV index creation execute 100% locally in your browser memory with zero server uploads and zero retention.',
  },
];

interface ExhibitMergerWorkspaceProps {
  onAppendAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
  onNavigateToRoute?: (route: string) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export const ExhibitMergerWorkspace: React.FC<ExhibitMergerWorkspaceProps> = ({
  onAppendAuditLog,
  onNavigateToRoute,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlsRef = useRef<string[]>([]);

  const [queue, setQueue] = useState<ExhibitQueueItem[]>([]);
  const [options, setOptions] = useState<ExhibitMergerOptions>(DEFAULT_EXHIBIT_MERGER_OPTIONS);
  const [activeOptionsTab, setActiveOptionsTab] = useState<'slip-sheets' | 'bates-index'>('slip-sheets');
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastPdfDownloadUrl, setLastPdfDownloadUrl] = useState<string | null>(null);
  const [lastCsvDownloadUrl, setLastCsvDownloadUrl] = useState<string | null>(null);

  const registerUrl = (url: string) => {
    objectUrlsRef.current.push(url);
    return url;
  };

  const revokeUrls = useCallback(() => {
    for (const url of objectUrlsRef.current) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore already revoked
      }
    }
    objectUrlsRef.current = [];
    setLastPdfDownloadUrl(null);
    setLastCsvDownloadUrl(null);
  }, []);

  const loadSampleQueue = useCallback(async () => {
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const sampleItems = await generateSampleCourtExhibitsQueue();
      const relabeled = sampleItems.map((item, idx) => ({
        ...item,
        exhibitId: formatExhibitIdentifier(idx, options.numberingStyle, options.customPrefix),
      }));
      setQueue(relabeled);
      setStatusMessage(
        'Loaded 3 sample court exhibits (Employment Agreement, Escrow Wire Ledger, Audit Minutes) locally in browser.'
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to generate sample court exhibits.'
      );
    } finally {
      setIsProcessing(false);
    }
  }, [options.customPrefix, options.numberingStyle]);

  useEffect(() => {
    loadSampleQueue();
    return () => {
      revokeUrls();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalQueueBytes = useMemo(
    () => queue.reduce((sum, item) => sum + item.sizeBytes, 0),
    [queue]
  );

  const packetPlan = useMemo(
    () => calculateExhibitPacketPlan(queue, options),
    [queue, options]
  );

  const handleApplyNumberingStyle = (
    nextStyle: ExhibitNumberingStyle,
    nextPrefix = options.customPrefix
  ) => {
    setOptions((prev) => ({
      ...prev,
      numberingStyle: nextStyle,
      customPrefix: nextPrefix,
    }));
    setQueue((prev) =>
      prev.map((item, idx) => ({
        ...item,
        exhibitId: formatExhibitIdentifier(idx, nextStyle, nextPrefix),
      }))
    );
  };

  const handleFilesAdded = async (fileList: FileList | null, replaceExisting = false) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMessage(null);
    setIsProcessing(true);
    setProgressText('Inspecting PDF magic bytes and counting pages via pdf-lib...');

    try {
      const incomingItems: ExhibitQueueItem[] = [];
      let runningTotalBytes = replaceExisting ? 0 : totalQueueBytes;
      const baseIndex = replaceExisting ? 0 : queue.length;

      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        runningTotalBytes += file.size;

        if (runningTotalBytes > MAX_PDF_FILE_SIZE_BYTES) {
          const totalMb = (runningTotalBytes / (1024 * 1024)).toFixed(1);
          setErrorMessage(
            `Total exhibit packet size (${totalMb} MB) exceeds the 50 MB local browser limit.`
          );
          setIsProcessing(false);
          setProgressText(null);
          return;
        }

        const arrayBuf = await file.arrayBuffer();
        const bytes = new Uint8Array(arrayBuf);
        const validation = validatePdfFile(file.name, file.size, bytes.slice(0, 8));
        if (!validation.valid) {
          setErrorMessage(validation.error || `Invalid PDF file: ${file.name}`);
          setIsProcessing(false);
          setProgressText(null);
          return;
        }

        const loadedPdf = await PDFDocument.load(bytes);
        const pageCount = loadedPdf.getPageCount();
        const seqIndex = baseIndex + i;

        incomingItems.push({
          id: `exh-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          fileName: file.name,
          sizeBytes: file.size,
          pageCount,
          bytes,
          exhibitId: formatExhibitIdentifier(
            seqIndex,
            options.numberingStyle,
            options.customPrefix
          ),
          description: inferDefaultExhibitDescription(file.name),
          insertSlipSheet: true,
        });
      }

      if (incomingItems.length > 0) {
        const nextQueue = replaceExisting ? incomingItems : [...queue, ...incomingItems];
        setQueue(nextQueue);
        setStatusMessage(
          `Added ${incomingItems.length} PDF ${
            incomingItems.length === 1 ? 'exhibit' : 'exhibits'
          } to queue (${nextQueue.length} exhibits, ${
            calculateExhibitPacketPlan(nextQueue, options).totalPacketPages
          } total packet pages).`
        );
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to parse one or more uploaded PDF files.'
      );
    } finally {
      setIsProcessing(false);
      setProgressText(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleMoveExhibit = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= queue.length) return;
    setQueue((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, moved);
      // Re-assign sequential exhibit IDs when reordered so Exhibit A, B, C stays in order
      return copy.map((item, idx) => ({
        ...item,
        exhibitId: formatExhibitIdentifier(idx, options.numberingStyle, options.customPrefix),
      }));
    });
  };

  const handleDropReorder = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    setQueue((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy.map((item, idx) => ({
        ...item,
        exhibitId: formatExhibitIdentifier(idx, options.numberingStyle, options.customPrefix),
      }));
    });
  };

  const handleRemoveExhibit = (id: string) => {
    setQueue((prev) => {
      const filtered = prev.filter((item) => item.id !== id);
      return filtered.map((item, idx) => ({
        ...item,
        exhibitId: formatExhibitIdentifier(idx, options.numberingStyle, options.customPrefix),
      }));
    });
  };

  const handleMergeAndDownloadPdf = async () => {
    if (queue.length === 0) {
      setErrorMessage('Please add at least one PDF file to the exhibit queue before merging.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    setProgressText('Assembling court exhibit packet with slip-sheets and bookmarks...');

    try {
      const result = await mergeCourtExhibitsPdf(queue, options, (msg) => {
        setProgressText(msg);
      });

      const blob = new Blob([new Uint8Array(result.bytes)], { type: 'application/pdf' });
      const url = registerUrl(URL.createObjectURL(blob));
      setLastPdfDownloadUrl(url);

      const a = document.createElement('a');
      a.href = url;
      a.download = 'Court-Exhibit-Packet.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      const batesNote =
        options.applyContinuousBates && result.plan.firstBatesLabel && result.plan.lastBatesLabel
          ? ` • Bates Range: ${result.plan.firstBatesLabel}..${result.plan.lastBatesLabel}`
          : '';

      setStatusMessage(
        `Merged ${queue.length} exhibits into Court-Exhibit-Packet.pdf (${result.totalPages} pages${batesNote}).`
      );

      onAppendAuditLog({
        operation: 'Exhibit Merger',
        fileName: `Court-Exhibit-Packet.pdf (${queue.length} Exhibits)`,
        pageCount: result.totalPages,
        summary: `Merged ${queue.length} exhibits with ${
          options.enableSlipSheets ? `${options.slipSheetLayout} slip-sheets` : 'no slip-sheets'
        }${options.prependExhibitIndex ? ', Exhibit Index cover page' : ''}${
          options.generatePdfBookmarks ? ', and clickable PDF Outlines' : ''
        }.`,
        batesRange:
          options.applyContinuousBates &&
          result.plan.firstBatesLabel &&
          result.plan.lastBatesLabel
            ? `${result.plan.firstBatesLabel}..${result.plan.lastBatesLabel}`
            : undefined,
        metadataStripped: options.sanitizeMetadata,
        executionMode: 'Zero-Upload Browser (WASM)',
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to merge exhibit packet PDF.'
      );
    } finally {
      setIsProcessing(false);
      setProgressText(null);
    }
  };

  const handleDownloadCsvIndex = () => {
    if (queue.length === 0) {
      setErrorMessage('Please add at least one PDF file to export the Exhibit Index CSV.');
      return;
    }

    setErrorMessage(null);
    const csvContent = generateExhibitIndexCsv(packetPlan, options.caseCaptionHeader);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = registerUrl(URL.createObjectURL(blob));
    setLastCsvDownloadUrl(url);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'Exhibit-Index.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setStatusMessage(
      `Exported Exhibit-Index.csv listing ${queue.length} exhibits and calculated packet page ranges.`
    );
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) {
          setIsDragOver(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        handleFilesAdded(e.dataTransfer.files);
      }}
    >
      {/* Hidden Multi-PDF File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        onChange={(e) => handleFilesAdded(e.target.files)}
        className="sr-only"
        aria-label="Upload Multiple Exhibit PDFs"
      />

      <div className="mb-6">
        <ToolBreadcrumbs route="/merge-court-exhibits" onNavigate={onNavigateToRoute} />
      </div>

      {/* Centered Hero Section */}
      <section className="text-center max-w-5xl mx-auto mb-11">
        <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-widest text-[#1D4ED8] bg-blue-50 border border-blue-200 px-3 py-1 rounded-md mb-3">
          <FolderKanban className="w-3.5 h-3.5" />
          <span>Exhibit Merger &amp; Slip-Sheet Inserter</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-slate-900 tracking-tight">
          Merge Court Exhibits &amp; Insert PDF Slip-Sheets Locally
        </h1>
        <p className="text-base sm:text-lg text-slate-600 mt-4 leading-relaxed">
          Combine multiple exhibit PDFs, insert separator slip-sheets, prepend an Exhibit Index cover
          page, and attach clickable PDF bookmarks in your browser. Zero server retention.
        </p>

        {/* Status, Progress & Error Notification Banner */}
        {(errorMessage || progressText || statusMessage) && (
          <div className="mt-6 max-w-3xl mx-auto space-y-2 text-left">
            {errorMessage && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-900"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                  <span className="font-medium">{errorMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorMessage(null)}
                  className="text-xs font-semibold underline hover:text-red-700 whitespace-nowrap"
                >
                  Dismiss
                </button>
              </div>
            )}

            {progressText && (
              <div
                role="status"
                className="flex items-center gap-2.5 px-4 py-2.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 font-medium"
              >
                <span className="font-mono uppercase tracking-wider text-[#1D4ED8]">Processing:</span>
                <span>{progressText}</span>
              </div>
            )}

            {statusMessage && (
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 shadow-2xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  <span data-testid="exhibit-merger-status" className="font-medium text-slate-800">
                    {statusMessage}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  {lastPdfDownloadUrl && (
                    <a
                      href={lastPdfDownloadUrl}
                      download="Court-Exhibit-Packet.pdf"
                      title="Download Court Exhibit Packet PDF"
                      className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Court-Exhibit-Packet.pdf</span>
                    </a>
                  )}
                  {lastCsvDownloadUrl && (
                    <a
                      href={lastCsvDownloadUrl}
                      download="Exhibit-Index.csv"
                      title="Download Exhibit Index CSV"
                      className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-[#1D4ED8] hover:underline whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Download Exhibit-Index.csv</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Two-Column Tool Workspace (/merge-court-exhibits) */}
      <section
        id="workspace"
        aria-label="Exhibit Merger & Slip-Sheets Workspace"
        className="pb-12 scroll-mt-20"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT PANEL: Multi-PDF Exhibit Queue */}
          <div className="lg:col-span-6 space-y-6">
            {/* Dashed Drag & Drop Zone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label="Drag and drop multiple PDFs here or click to browse"
              className={`flex flex-col items-center justify-center text-center bg-white border-2 border-dashed rounded-2xl px-8 py-11 transition-colors cursor-pointer ${
                isDragOver
                  ? 'border-[#1D4ED8] bg-blue-50/40'
                  : 'border-slate-300 hover:border-[#1D4ED8]'
              }`}
            >
              <Upload className="w-10 h-10 text-slate-400 stroke-[1.75] mb-3" />
              <p className="text-lg font-medium text-slate-900">
                Drag &amp; drop multiple PDFs here
              </p>
              <p className="text-sm text-slate-600 mt-1.5">
                Up to 50MB total • No server upload • Processed locally
              </p>
            </div>

            {/* Sortable Multi-PDF Exhibit Queue Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <FolderKanban className="w-5 h-5 text-[#1D4ED8]" />
                  <h2 className="text-lg font-bold text-slate-900">
                    Multi-PDF Exhibit Queue ({queue.length})
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md tabular-nums">
                    {packetPlan.totalPacketPages} Packet Pages • {formatFileSize(totalQueueBytes)}
                  </span>
                  {queue.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        revokeUrls();
                        setQueue([]);
                        setStatusMessage('Cleared exhibit queue.');
                      }}
                      className="text-xs font-medium text-slate-600 hover:text-red-700 px-2 py-1"
                    >
                      Clear All
                    </button>
                  )}
                </div>
              </div>

              {queue.length === 0 ? (
                <div className="border border-dashed border-slate-200 rounded-xl p-8 text-center bg-[#F8FAFC] space-y-3">
                  <p className="text-sm font-medium text-slate-700">
                    No exhibit PDFs in queue yet.
                  </p>
                  <p className="text-xs text-slate-600">
                    Drop multiple PDF files above or load our 3-exhibit litigation sample packet to
                    preview slip-sheets and index generation.
                  </p>
                  <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-blue-800 rounded-lg transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Select Exhibit PDFs</span>
                    </button>
                    <button
                      type="button"
                      onClick={loadSampleQueue}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Load Sample Exhibits (A–C)</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3" data-testid="exhibit-queue-list">
                  {queue.map((item, idx) => {
                    const planned = packetPlan.entries[idx];
                    return (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={() => setDraggedIndex(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (draggedIndex !== null) {
                            handleDropReorder(draggedIndex, idx);
                            setDraggedIndex(null);
                          }
                        }}
                        onDragEnd={() => setDraggedIndex(null)}
                        className={`p-4 rounded-xl border transition-colors bg-[#F8FAFC] ${
                          draggedIndex === idx
                            ? 'border-[#1D4ED8] bg-blue-50/40'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {/* Top Row: Drag Handle, Filename & Metadata Badges, Move Up/Down/Remove */}
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              title="Drag to reorder exhibit"
                              className="cursor-grab text-slate-400 hover:text-slate-600 shrink-0"
                            >
                              <GripVertical className="w-4 h-4" />
                            </span>
                            <FileText className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                            <span
                              className="text-xs font-semibold text-slate-900 truncate"
                              title={item.fileName}
                            >
                              {item.fileName}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[11px] font-mono text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-md tabular-nums">
                              {item.pageCount} {item.pageCount === 1 ? 'pg' : 'pgs'} •{' '}
                              {formatFileSize(item.sizeBytes)}
                            </span>

                            <button
                              type="button"
                              onClick={() => handleMoveExhibit(idx, -1)}
                              disabled={idx === 0}
                              aria-label={`Move ${item.exhibitId} up`}
                              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-lg disabled:opacity-30 transition-colors"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveExhibit(idx, 1)}
                              disabled={idx === queue.length - 1}
                              aria-label={`Move ${item.exhibitId} down`}
                              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-lg disabled:opacity-30 transition-colors"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveExhibit(item.id)}
                              aria-label={`Remove ${item.exhibitId}`}
                              className="p-1.5 text-slate-600 hover:text-red-700 hover:bg-white rounded-lg transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Middle Row: Editable Exhibit ID + Editable Exhibit Title / Description */}
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                          <div className="sm:col-span-4">
                            <label
                              htmlFor={`exhibit-id-${item.id}`}
                              className="block text-[11px] font-medium text-slate-600 mb-1"
                            >
                              Exhibit ID
                            </label>
                            <input
                              id={`exhibit-id-${item.id}`}
                              type="text"
                              value={item.exhibitId}
                              onChange={(e) => {
                                const val = e.target.value;
                                setQueue((prev) =>
                                  prev.map((q) =>
                                    q.id === item.id ? { ...q, exhibitId: val } : q
                                  )
                                );
                              }}
                              className="w-full px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                            />
                          </div>

                          <div className="sm:col-span-8">
                            <label
                              htmlFor={`exhibit-desc-${item.id}`}
                              className="block text-[11px] font-medium text-slate-600 mb-1"
                            >
                              Exhibit Title / Description
                            </label>
                            <input
                              id={`exhibit-desc-${item.id}`}
                              type="text"
                              value={item.description}
                              onChange={(e) => {
                                const val = e.target.value;
                                setQueue((prev) =>
                                  prev.map((q) =>
                                    q.id === item.id ? { ...q, description: val } : q
                                  )
                                );
                              }}
                              placeholder="e.g., Signed Employment Agreement"
                              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                            />
                          </div>
                        </div>

                        {/* Bottom Row: Slip-Sheet Toggle + Calculated Packet Page Range */}
                        <div className="mt-3 pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={item.insertSlipSheet}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setQueue((prev) =>
                                  prev.map((q) =>
                                    q.id === item.id ? { ...q, insertSlipSheet: checked } : q
                                  )
                                );
                              }}
                              className="w-3.5 h-3.5 rounded border-slate-300 accent-[#1D4ED8]"
                            />
                            <span className="text-xs font-medium text-slate-700">
                              Insert slip-sheet before this exhibit
                            </span>
                          </label>

                          {planned && (
                            <span className="text-[11px] font-mono text-[#1D4ED8] tabular-nums">
                              Packet pp. {planned.packetStartPage}–{planned.packetEndPage}
                              {options.applyContinuousBates && planned.batesStart !== '—'
                                ? ` • ${planned.batesStart}..${planned.batesEnd}`
                                : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Bottom Queue Footer: + Add More PDFs */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#1D4ED8] bg-blue-50 hover:bg-blue-100/80 border border-blue-200 rounded-xl transition-colors"
                >
                  <FilePlus2 className="w-4 h-4" />
                  <span>+ Add More PDFs</span>
                </button>

                <button
                  type="button"
                  onClick={loadSampleQueue}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Sample Packet</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: Processing Options Card */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-7 shadow-2xs space-y-6">
            {/* Header + Segmented Pill Switcher: Slip-Sheets | Bates & Index */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Settings className="w-5 h-5 text-[#1D4ED8]" />
                <h2 className="text-xl font-bold text-slate-900">Processing Options</h2>
              </div>

              <div
                role="tablist"
                aria-label="Exhibit Merger Processing Tabs"
                className="inline-flex items-center p-1 bg-slate-100 rounded-lg text-xs font-semibold"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeOptionsTab === 'slip-sheets'}
                  onClick={() => setActiveOptionsTab('slip-sheets')}
                  className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                    activeOptionsTab === 'slip-sheets'
                      ? 'bg-white text-[#1D4ED8] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Slip-Sheets
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeOptionsTab === 'bates-index'}
                  onClick={() => setActiveOptionsTab('bates-index')}
                  className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                    activeOptionsTab === 'bates-index'
                      ? 'bg-white text-[#1D4ED8] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Bates &amp; Index
                </button>
              </div>
            </div>

            {/* TAB 1: SLIP-SHEETS */}
            {activeOptionsTab === 'slip-sheets' ? (
              <div className="space-y-5">
                {/* Enable Exhibit Slip-Sheets Checkbox */}
                <div>
                  <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={options.enableSlipSheets}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          enableSlipSheets: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded border-slate-300 accent-[#1D4ED8] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                    />
                    <span className="text-base font-medium text-slate-900">
                      Enable Exhibit Slip-Sheets
                    </span>
                  </label>
                  <p className="text-xs text-slate-600 mt-1 ml-7">
                    Inserts a formatted US Letter (612×792 pt) separator cover sheet before each
                    exhibit in the merged packet.
                  </p>
                </div>

                <div className="ml-2 pl-5 border-l-2 border-slate-200 space-y-5">
                  {/* Numbering Style Dropdown */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                    <div
                      className={
                        options.numberingStyle === 'custom-prefix'
                          ? 'sm:col-span-8'
                          : 'sm:col-span-12'
                      }
                    >
                      <label
                        htmlFor="exhibit-numbering-style"
                        className="block text-sm font-medium text-slate-700 mb-1.5"
                      >
                        Numbering Style
                      </label>
                      <select
                        id="exhibit-numbering-style"
                        value={options.numberingStyle}
                        onChange={(e) =>
                          handleApplyNumberingStyle(e.target.value as ExhibitNumberingStyle)
                        }
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                      >
                        <option value="alphabetical">Alphabetical (Exhibit A, B, C...)</option>
                        <option value="numeric">Numeric (Exhibit 1, 2, 3...)</option>
                        <option value="custom-prefix">Custom Prefix (EXH-001...)</option>
                      </select>
                    </div>

                    {options.numberingStyle === 'custom-prefix' && (
                      <div className="sm:col-span-4">
                        <label
                          htmlFor="custom-exhibit-prefix"
                          className="block text-sm font-medium text-slate-700 mb-1.5"
                        >
                          Custom Prefix
                        </label>
                        <input
                          id="custom-exhibit-prefix"
                          type="text"
                          value={options.customPrefix}
                          onChange={(e) =>
                            handleApplyNumberingStyle('custom-prefix', e.target.value)
                          }
                          placeholder="EXH-"
                          className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                        />
                      </div>
                    )}
                  </div>

                  {/* Slip-Sheet Layout Selector */}
                  <div>
                    <span className="block text-sm font-medium text-slate-700 mb-2">
                      Slip-Sheet Layout
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(
                        [
                          {
                            value: 'classic-centered' as SlipSheetLayout,
                            title: 'Classic Centered',
                            desc: 'Bold centered Exhibit ID + horizontal rule + description on US Letter 612×792 pt.',
                          },
                          {
                            value: 'bottom-right-tab' as SlipSheetLayout,
                            title: 'Bottom-Right Tab',
                            desc: 'Clean cover page with boxed Exhibit ID at bottom-right for binder tabs.',
                          },
                        ] as const
                      ).map((layoutOpt) => {
                        const isSelected = options.slipSheetLayout === layoutOpt.value;
                        return (
                          <button
                            key={layoutOpt.value}
                            type="button"
                            onClick={() =>
                              setOptions((prev) => ({
                                ...prev,
                                slipSheetLayout: layoutOpt.value,
                              }))
                            }
                            className={`p-3.5 rounded-xl border text-left transition-colors ${
                              isSelected
                                ? 'bg-blue-50/60 border-[#1D4ED8] text-slate-900'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-xs font-bold text-slate-900">
                                {layoutOpt.title}
                              </span>
                              <span
                                className={`w-2.5 h-2.5 rounded-full ${
                                  isSelected ? 'bg-[#1D4ED8]' : 'bg-slate-300'
                                }`}
                              />
                            </div>
                            <p className="text-[11px] text-slate-600 leading-relaxed">
                              {layoutOpt.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Optional Case Caption Header */}
                  <div>
                    <label
                      htmlFor="case-caption-header"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Optional Case Caption Header
                    </label>
                    <input
                      id="case-caption-header"
                      type="text"
                      value={options.caseCaptionHeader}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          caseCaptionHeader: e.target.value,
                        }))
                      }
                      placeholder="Smith v. Acme Corp | Case No. 2026-CV-0142"
                      className="w-full px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* TAB 2: BATES & INDEX */
              <div className="space-y-5">
                {/* Checkbox 1: Prepend Exhibit Index / Table of Contents Cover Page */}
                <div>
                  <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={options.prependExhibitIndex}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          prependExhibitIndex: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded border-slate-300 accent-[#1D4ED8] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                    />
                    <span className="text-base font-medium text-slate-900">
                      Prepend Exhibit Index / Table of Contents Cover Page
                    </span>
                  </label>
                  <p className="text-xs text-slate-600 mt-1 ml-7">
                    Generates a formatted cover sheet at Page 1 listing Exhibit ID, Description,
                    Page Range, and Bates Range.
                  </p>
                </div>

                {/* Checkbox 2: Apply Continuous Bates Numbering Across Packet */}
                <div className="pt-3 border-t border-slate-100">
                  <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={options.applyContinuousBates}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          applyContinuousBates: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded border-slate-300 accent-[#1D4ED8] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                    />
                    <span className="text-base font-medium text-slate-900">
                      Apply Continuous Bates Numbering Across Packet
                    </span>
                  </label>

                  {options.applyContinuousBates && (
                    <div className="mt-4 ml-2 pl-5 border-l-2 border-slate-200 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label
                            htmlFor="packet-bates-prefix"
                            className="block text-xs font-medium text-slate-700 mb-1"
                          >
                            Prefix
                          </label>
                          <input
                            id="packet-bates-prefix"
                            type="text"
                            value={options.batesPrefix}
                            onChange={(e) =>
                              setOptions((prev) => ({ ...prev, batesPrefix: e.target.value }))
                            }
                            placeholder="EXH-"
                            className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="packet-bates-start"
                            className="block text-xs font-medium text-slate-700 mb-1"
                          >
                            Start Number
                          </label>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label="Decrease Bates Start Number"
                              onClick={() =>
                                setOptions((prev) => ({
                                  ...prev,
                                  batesStartNumber: Math.max(1, prev.batesStartNumber - 1),
                                }))
                              }
                              className="w-9 h-9 flex items-center justify-center border border-slate-200 rounded-lg bg-white text-slate-700 hover:bg-slate-50"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              id="packet-bates-start"
                              type="number"
                              min={1}
                              value={options.batesStartNumber}
                              onChange={(e) =>
                                setOptions((prev) => ({
                                  ...prev,
                                  batesStartNumber: Math.max(
                                    1,
                                    parseInt(e.target.value || '1', 10)
                                  ),
                                }))
                              }
                              className="w-14 h-9 text-center text-sm font-medium tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                            />
                            <button
                              type="button"
                              aria-label="Increase Bates Start Number"
                              onClick={() =>
                                setOptions((prev) => ({
                                  ...prev,
                                  batesStartNumber: prev.batesStartNumber + 1,
                                }))
                              }
                              className="w-9 h-9 flex items-center justify-center border border-slate-200 rounded-lg bg-white text-slate-700 hover:bg-slate-50"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="packet-bates-padding"
                            className="block text-xs font-medium text-slate-700 mb-1"
                          >
                            Zero Padding (3–8)
                          </label>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label="Decrease Zero Padding"
                              onClick={() =>
                                setOptions((prev) => ({
                                  ...prev,
                                  batesPadding: clampPaddingDigits(prev.batesPadding - 1),
                                }))
                              }
                              className="w-9 h-9 flex items-center justify-center border border-slate-200 rounded-lg bg-white text-slate-700 hover:bg-slate-50"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              id="packet-bates-padding"
                              type="number"
                              min={3}
                              max={8}
                              value={options.batesPadding}
                              onChange={(e) =>
                                setOptions((prev) => ({
                                  ...prev,
                                  batesPadding: clampPaddingDigits(
                                    parseInt(e.target.value || '4', 10)
                                  ),
                                }))
                              }
                              className="w-14 h-9 text-center text-sm font-medium tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                            />
                            <button
                              type="button"
                              aria-label="Increase Zero Padding"
                              onClick={() =>
                                setOptions((prev) => ({
                                  ...prev,
                                  batesPadding: clampPaddingDigits(prev.batesPadding + 1),
                                }))
                              }
                              className="w-9 h-9 flex items-center justify-center border border-slate-200 rounded-lg bg-white text-slate-700 hover:bg-slate-50"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={options.skipBatesOnSlipSheets}
                          onChange={(e) =>
                            setOptions((prev) => ({
                              ...prev,
                              skipBatesOnSlipSheets: e.target.checked,
                            }))
                          }
                          className="w-4 h-4 rounded border-slate-300 accent-[#1D4ED8]"
                        />
                        <span className="text-xs font-medium text-slate-800">
                          Skip stamping on slip-sheets
                        </span>
                      </label>
                    </div>
                  )}
                </div>

                {/* Checkbox 3: Generate Clickable PDF Bookmarks (Outlines) */}
                <div className="pt-3 border-t border-slate-100">
                  <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={options.generatePdfBookmarks}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          generatePdfBookmarks: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded border-slate-300 accent-[#1D4ED8] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                    />
                    <span className="text-base font-medium text-slate-900">
                      Generate Clickable PDF Bookmarks (Outlines)
                    </span>
                  </label>
                  <p className="text-xs text-slate-600 mt-1 ml-7">
                    Embeds a hierarchical PDF Outline tree pointing directly to each exhibit’s
                    starting page for court e-filing compliance.
                  </p>
                </div>
              </div>
            )}

            {/* Live Packet Assembly Summary Table */}
            <div className="p-4 bg-[#F8FAFC] border border-slate-200 rounded-xl space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 whitespace-nowrap">
                  Live Assembled Packet Preview
                </span>
                <span className="text-[11px] font-mono text-slate-600 tabular-nums whitespace-nowrap">
                  {options.prependExhibitIndex && packetPlan.indexPageCount > 0
                    ? `1 Index + `
                    : ''}
                  {packetPlan.entries.filter((e) => e.hasSlipSheet).length} Slip-Sheets +{' '}
                  {packetPlan.entries.reduce((s, e) => s + e.sourcePageCount, 0)} Content Pgs ={' '}
                  <strong className="text-[#1D4ED8]">{packetPlan.totalPacketPages} Pages</strong>
                </span>
              </div>

              {packetPlan.entries.length > 0 && (
                <div className="border border-slate-200 rounded-lg bg-white divide-y divide-slate-100 max-h-36 overflow-y-auto text-xs">
                  {options.prependExhibitIndex && (
                    <div className="px-3 py-1.5 flex items-center justify-between text-slate-600 bg-slate-50/70">
                      <span className="font-semibold text-slate-800">
                        Exhibit Index &amp; Table of Contents
                      </span>
                      <span className="font-mono text-[11px] tabular-nums">
                        Page 1
                        {packetPlan.indexPageCount > 1 ? `–${packetPlan.indexPageCount}` : ''}
                      </span>
                    </div>
                  )}
                  {packetPlan.entries.map((entry) => (
                    <div
                      key={entry.id}
                      className="px-3 py-1.5 flex items-center justify-between gap-2"
                    >
                      <div className="truncate">
                        <span className="font-bold text-slate-900">{entry.exhibitId}: </span>
                        <span className="text-slate-600">{entry.description}</span>
                      </div>
                      <span className="font-mono text-[11px] text-[#1D4ED8] shrink-0 tabular-nums">
                        pp. {entry.packetStartPage}–{entry.packetEndPage}
                        {options.applyContinuousBates && entry.batesStart !== '—'
                          ? ` (${entry.batesStart}..${entry.batesEnd})`
                          : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Dual Download Action Buttons */}
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={handleMergeAndDownloadPdf}
                disabled={queue.length === 0 || isProcessing}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-600 disabled:border disabled:border-slate-300 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Merge &amp; Download Court PDF</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadCsvIndex}
                disabled={queue.length === 0 || isProcessing}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-600 disabled:border-slate-300 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#1D4ED8]" />
                <span>Download Exhibit Index (.CSV)</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Below-the-Fold SEO Content: 3-Card "How It Works" & Paralegal FAQ */}
      <section
        aria-labelledby="exhibit-merger-how-it-works"
        className="py-12 border-t border-slate-200 space-y-12"
      >
        <div>
          <div className="max-w-3xl mb-8">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#1D4ED8] mb-2">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Litigation &amp; Paralegal Packet Assembly</span>
            </div>
            <h2
              id="exhibit-merger-how-it-works"
              className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
            >
              How Court Exhibit Merging &amp; Slip-Sheet Insertion Works
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1.5">
              Assemble bookmarked, indexed court filings in three client-side steps without
              uploading confidential discovery files.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <article className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs">
              <span className="inline-block text-xs font-mono font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md mb-3">
                Step 01
              </span>
              <h3 className="text-base font-bold text-slate-900 mb-1.5">
                Queue &amp; Order Exhibit PDFs
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Drag and drop multiple PDF exhibits up to 50MB total. Reorder rows with drag-and-drop
                or arrow controls, customize Exhibit IDs (<code className="font-mono">Exhibit A</code>,{' '}
                <code className="font-mono">Exhibit 1</code>, <code className="font-mono">EXH-001</code>),
                and enter descriptive titles.
              </p>
            </article>

            <article className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs">
              <span className="inline-block text-xs font-mono font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md mb-3">
                Step 02
              </span>
              <h3 className="text-base font-bold text-slate-900 mb-1.5">
                Configure Slip-Sheets &amp; Cover Index
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Choose between Classic Centered or Bottom-Right Binder Tab slip-sheets on US Letter
                (612×792 pt) pages, add an optional case caption header, and automatically prepend a
                formatted Table of Contents cover page.
              </p>
            </article>

            <article className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs">
              <span className="inline-block text-xs font-mono font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md mb-3">
                Step 03
              </span>
              <h3 className="text-base font-bold text-slate-900 mb-1.5">
                Export Bookmarked PDF &amp; CSV Index
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Download your unified <code className="font-mono">Court-Exhibit-Packet.pdf</code>{' '}
                with clickable PDF Outlines and optional continuous Bates numbering, plus a matching{' '}
                <code className="font-mono">Exhibit-Index.csv</code> log for trial binders.
              </p>
            </article>
          </div>
        </div>

        {/* Paralegal FAQ Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-4">
          <div className="lg:col-span-4 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#1D4ED8]">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Paralegal &amp; E-Filing FAQ</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Court Exhibit Packet Standards
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Answers for litigation paralegals and trial attorneys preparing summary judgment
              appendices, motion exhibits, and e-filed court packets.
            </p>
            <div className="pt-2 space-y-2 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                <span>100% client-side assembly with zero server uploads</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                <span>Native PDF Outlines &amp; sanitized metadata</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-3">
            {EXHIBIT_MERGER_FAQ_ITEMS.map((item, idx) => (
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

        <RelatedToolsInternalLinks
          route="/merge-court-exhibits"
          onNavigate={onNavigateToRoute}
          heading="Related Court Filing & Discovery Tools"
        />
      </section>
    </div>
  );
};
