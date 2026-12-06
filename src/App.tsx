/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Download,
  FileBadge,
  FileCheck2,
  FilePlus2,
  FileText,
  Layers,
  Lock,
  RotateCcw,
  ScanSearch,
  Server,
  ShieldAlert,
  Stamp,
  Trash2,
  Upload,
} from 'lucide-react';
import type * as pdfjsLib from 'pdfjs-dist';
import {
  DEFAULT_BATES_CONFIG,
  applyWorkflowPreset,
  clampPaddingDigits,
  computeBatchBatesRanges,
  evaluateForensicCompliance,
  formatBatesLabel,
  scanTextItemsForRedactions,
  validatePdfFile,
  type AuditLogEntry,
  type BatesConfig,
  type ExtractedTextItem,
  type PdfMetadataSnapshot,
  type RedactionBox,
  type RedactionCategory,
  type StampAlignment,
  type StampFontFamily,
  type WorkflowPresetId,
  type WorkspaceToolMode,
} from './utils/legalWorkflows';
import {
  exportBatesStampedPdf,
  exportPermanentlyRedactedPdf,
  exportSanitizedMetadataOnlyPdf,
  extractPdfMetadata,
  extractPdfTextItems,
  generateBatchProductionCertificatePdf,
  generateSampleLegalPdf,
  generateSecondaryDiscoveryPdf,
  loadPdfJsDocument,
  uint8ArrayToBase64,
} from './utils/pdfEngine';
import { PdfPreviewCanvas } from './components/PdfPreviewCanvas';
import { CommonWorkflowsSection } from './components/CommonWorkflowsSection';
import { AuditLogSection } from './components/AuditLogSection';

interface LoadedDocumentItem {
  id: string;
  name: string;
  sizeBytes: number;
  bytes: Uint8Array;
  pageCount: number;
}

type ExecutionEngineMode = 'browser_wasm' | 'server_api';

const ALIGNMENT_OPTIONS: Array<{ value: StampAlignment; label: string }> = [
  { value: 'top-left', label: 'Top Left' },
  { value: 'top-center', label: 'Top Center' },
  { value: 'top-right', label: 'Top Right' },
  { value: 'bottom-left', label: 'Bottom Left' },
  { value: 'bottom-center', label: 'Bottom Center' },
  { value: 'bottom-right', label: 'Bottom Right' },
];

const FONT_FAMILY_OPTIONS: Array<{ value: StampFontFamily; label: string }> = [
  { value: 'Times-Roman', label: 'Times-Roman (Serif)' },
  { value: 'Helvetica', label: 'Helvetica (Sans)' },
  { value: 'Courier', label: 'Courier (Monospace)' },
];

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlsRef = useRef<string[]>([]);

  const [toolMode, setToolMode] = useState<WorkspaceToolMode>('bates');
  const [executionEngine, setExecutionEngine] = useState<ExecutionEngineMode>('browser_wasm');
  const [activePresetId, setActivePresetId] = useState<WorkflowPresetId | null>('court-exhibits');
  const [batesConfig, setBatesConfig] = useState<BatesConfig>(DEFAULT_BATES_CONFIG);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  // Loaded PDF documents (supports single document & multi-file discovery batch queue)
  const [documents, setDocuments] = useState<LoadedDocumentItem[]>([]);
  const [activeDocIndex, setActiveDocIndex] = useState<number>(0);
  const [pdfProxy, setPdfProxy] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [extractedTextItems, setExtractedTextItems] = useState<ExtractedTextItem[]>([]);
  const [metadataSnapshot, setMetadataSnapshot] = useState<PdfMetadataSnapshot | null>(null);

  // Redaction state
  const [redactionCategory, setRedactionCategory] = useState<RedactionCategory>('ssn_pii');
  const [customRegex, setCustomRegex] = useState<string>('');
  const [keywordsCsv, setKeywordsCsv] = useState<string>('');
  const [redactionBoxes, setRedactionBoxes] = useState<RedactionBox[]>([]);

  // Status, progress & error banners
  const [statusMessage, setStatusMessage] = useState<string>(
    'Sample 3-page Legal Discovery, Financial Escrow & HIPAA Exhibit loaded with local PDF.js worker.'
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [lastDownloadUrl, setLastDownloadUrl] = useState<string | null>(null);
  const [lastDownloadFilename, setLastDownloadFilename] = useState<string | null>(null);

  // Chain-of-custody Audit Log
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const registerObjectUrl = (url: string) => {
    objectUrlsRef.current.push(url);
    return url;
  };

  const revokeAllObjectUrls = useCallback(() => {
    for (const url of objectUrlsRef.current) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore already-revoked URL
      }
    }
    objectUrlsRef.current = [];
    setLastDownloadUrl(null);
    setLastDownloadFilename(null);
  }, []);

  const appendAuditLog = useCallback(
    (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => {
      const nowIso = new Date().toISOString().slice(0, 19).replace('T', ' ');
      setAuditLogs((prev) => [
        {
          ...entry,
          id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: nowIso,
        },
        ...prev,
      ]);
    },
    []
  );

  const hydrateActiveDocument = useCallback(
    async (
      docItem: LoadedDocumentItem,
      autoScanCategory?: RedactionCategory | null
    ) => {
      setIsProcessing(true);
      setErrorMessage(null);
      try {
        const proxy = await loadPdfJsDocument(docItem.bytes);
        const [meta, textItems] = await Promise.all([
          extractPdfMetadata(docItem.bytes),
          extractPdfTextItems(proxy),
        ]);
        setPdfProxy(proxy);
        setCurrentPage(1);
        setMetadataSnapshot(meta);
        setExtractedTextItems(textItems);

        if (autoScanCategory) {
          const detected = scanTextItemsForRedactions(
            textItems,
            autoScanCategory,
            '',
            ''
          );
          setRedactionBoxes(detected);
        } else {
          const detected = scanTextItemsForRedactions(
            textItems,
            redactionCategory,
            customRegex,
            keywordsCsv
          );
          setRedactionBoxes(detected);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to parse PDF file.';
        setErrorMessage(msg);
      } finally {
        setIsProcessing(false);
      }
    },
    [customRegex, keywordsCsv, redactionCategory]
  );

  const handleLoadSamplePdf = useCallback(
    async (autoScanCat?: RedactionCategory | null) => {
      setIsProcessing(true);
      setErrorMessage(null);
      try {
        const sampleBytes = await generateSampleLegalPdf();
        const proxy = await loadPdfJsDocument(sampleBytes);
        const sampleDoc: LoadedDocumentItem = {
          id: `sample-${Date.now()}`,
          name: '01_Apex_Litigation_Discovery_and_HIPAA_Bundle.pdf',
          sizeBytes: sampleBytes.byteLength,
          bytes: sampleBytes,
          pageCount: proxy.numPages,
        };
        setDocuments([sampleDoc]);
        setActiveDocIndex(0);
        await hydrateActiveDocument(sampleDoc, autoScanCat);
        appendAuditLog({
          operation: 'Preset Activated',
          fileName: sampleDoc.name,
          pageCount: sampleDoc.pageCount,
          summary: 'Loaded 3-page sample Court Exhibit, Financial Wire Schedule, and HIPAA PHI bundle.',
          batesRange: `${formatBatesLabel(DEFAULT_BATES_CONFIG, 0)}..${formatBatesLabel(
            DEFAULT_BATES_CONFIG,
            sampleDoc.pageCount - 1
          )}`,
          metadataStripped: false,
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Failed to generate sample PDF.');
      } finally {
        setIsProcessing(false);
      }
    },
    [appendAuditLog, hydrateActiveDocument]
  );

  // Add a 2nd built-in discovery PDF volume to the batch queue
  const handleAddSupplementalBatchVolume = async () => {
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const vol2Bytes = await generateSecondaryDiscoveryPdf();
      const proxy = await loadPdfJsDocument(vol2Bytes);
      const vol2Doc: LoadedDocumentItem = {
        id: `sample-vol2-${Date.now()}`,
        name: `0${documents.length + 1}_Supplemental_Custodial_Production_Vol_${documents.length + 1}.pdf`,
        sizeBytes: vol2Bytes.byteLength,
        bytes: vol2Bytes,
        pageCount: proxy.numPages,
      };
      const nextDocs = [...documents, vol2Doc];
      setDocuments(nextDocs);
      setBatesConfig((prev) => ({ ...prev, batchMode: true }));
      setStatusMessage(
        `Added "${vol2Doc.name}" (${vol2Doc.pageCount} pages) to Discovery Batch Queue with continuous Bates sequence numbering.`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to add supplemental batch volume.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Automatically load the sample legal PDF on initial mount so live preview is immediately interactive
  useEffect(() => {
    handleLoadSamplePdf('ssn_pii');
    return () => {
      revokeAllObjectUrls();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard navigation shortcuts (ArrowLeft / ArrowRight to turn pages when not focused on form input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const activeDoc = documents[activeDocIndex];
      if (!activeDoc) return;
      if (e.key === 'ArrowLeft') {
        setCurrentPage((p) => Math.max(1, p - 1));
      } else if (e.key === 'ArrowRight') {
        setCurrentPage((p) => Math.min(activeDoc.pageCount, p + 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDocIndex, documents]);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMessage(null);
    setIsProcessing(true);
    setProgressText('Validating PDF magic bytes and size limit (<= 50 MB)...');

    try {
      const loadedItems: LoadedDocumentItem[] = [];
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        const validation = validatePdfFile(file.name, file.size, bytes.slice(0, 8));
        if (!validation.valid) {
          setErrorMessage(validation.error || 'Invalid PDF file.');
          setIsProcessing(false);
          setProgressText(null);
          return;
        }
        const proxy = await loadPdfJsDocument(bytes);
        loadedItems.push({
          id: `file-${Date.now()}-${i}`,
          name: file.name,
          sizeBytes: file.size,
          bytes,
          pageCount: proxy.numPages,
        });
      }

      if (loadedItems.length > 0) {
        const nextDocs =
          batesConfig.batchMode || loadedItems.length > 1
            ? [...documents, ...loadedItems]
            : [loadedItems[0]];
        if (loadedItems.length > 1) {
          setBatesConfig((prev) => ({ ...prev, batchMode: true }));
        }
        setDocuments(nextDocs);
        const targetIdx =
          batesConfig.batchMode || loadedItems.length > 1
            ? nextDocs.length - loadedItems.length
            : 0;
        setActiveDocIndex(targetIdx);
        await hydrateActiveDocument(nextDocs[targetIdx]);
        setStatusMessage(
          `Loaded ${loadedItems.length} PDF ${
            loadedItems.length === 1 ? 'document' : 'documents'
          } (${loadedItems[0].name}) into workspace memory.`
        );
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'File failed PDF structural validation.'
      );
    } finally {
      setIsProcessing(false);
      setProgressText(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleTryAnotherFile = () => {
    revokeAllObjectUrls();
    setDocuments([]);
    setActiveDocIndex(0);
    setPdfProxy(null);
    setCurrentPage(1);
    setExtractedTextItems([]);
    setMetadataSnapshot(null);
    setRedactionBoxes([]);
    setErrorMessage(null);
    setProgressText(null);
    setStatusMessage(
      'Workspace state and object URLs cleared. Upload or drag-and-drop a new PDF up to 50 MB, or reload the sample legal exhibit.'
    );
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleActivateWorkflowPreset = async (presetId: WorkflowPresetId) => {
    setErrorMessage(null);
    const activation = applyWorkflowPreset(presetId, batesConfig);
    setToolMode(activation.mode);
    setBatesConfig(activation.batesConfig);
    setRedactionCategory(activation.redactionCategory);
    setActivePresetId(activation.activePresetId);
    setStatusMessage(activation.statusBanner);

    let activeItems = extractedTextItems;
    let activeDoc = documents[activeDocIndex];

    if (!pdfProxy || !activeDoc) {
      const sampleBytes = await generateSampleLegalPdf();
      const proxy = await loadPdfJsDocument(sampleBytes);
      const [meta, items] = await Promise.all([
        extractPdfMetadata(sampleBytes),
        extractPdfTextItems(proxy),
      ]);
      activeDoc = {
        id: `sample-${Date.now()}`,
        name: '01_Apex_Litigation_Discovery_and_HIPAA_Bundle.pdf',
        sizeBytes: sampleBytes.byteLength,
        bytes: sampleBytes,
        pageCount: proxy.numPages,
      };
      setDocuments([activeDoc]);
      setActiveDocIndex(0);
      setPdfProxy(proxy);
      setMetadataSnapshot(meta);
      setExtractedTextItems(items);
      activeItems = items;
    }

    // When Discovery Productions is activated and only 1 document is present, automatically stage Vol. II so multi-file batch numbering is immediately visible
    if (presetId === 'discovery-productions' && documents.length <= 1 && activeDoc) {
      const vol2Bytes = await generateSecondaryDiscoveryPdf();
      const vol2Proxy = await loadPdfJsDocument(vol2Bytes);
      const vol2Doc: LoadedDocumentItem = {
        id: `sample-vol2-${Date.now()}`,
        name: '02_Supplemental_Custodial_Production_Vol_2.pdf',
        sizeBytes: vol2Bytes.byteLength,
        bytes: vol2Bytes,
        pageCount: vol2Proxy.numPages,
      };
      setDocuments([activeDoc, vol2Doc]);
    }

    if (activation.autoScanRedactions) {
      const matches = scanTextItemsForRedactions(
        activeItems,
        activation.redactionCategory,
        customRegex,
        keywordsCsv
      );
      setRedactionBoxes(matches);
      if (matches.length > 0) {
        setCurrentPage(matches[0].page);
      }
      appendAuditLog({
        operation: 'Preset Activated',
        fileName: activeDoc.name,
        pageCount: activeDoc.pageCount,
        summary: `${activation.statusBanner} (${matches.length} pattern matches staged).`,
        redactionCount: matches.length,
        metadataStripped: false,
        executionMode:
          executionEngine === 'browser_wasm'
            ? 'Zero-Upload Browser (WASM)'
            : 'FastAPI + PyMuPDF Engine',
      });
    } else {
      setCurrentPage(1);
      const firstLabel = formatBatesLabel(activation.batesConfig, 0);
      const lastLabel = formatBatesLabel(activation.batesConfig, activeDoc.pageCount - 1);
      appendAuditLog({
        operation: 'Preset Activated',
        fileName: activeDoc.name,
        pageCount: activeDoc.pageCount,
        summary: activation.statusBanner,
        batesRange: `${firstLabel}..${lastLabel}`,
        metadataStripped: false,
        executionMode:
          executionEngine === 'browser_wasm'
            ? 'Zero-Upload Browser (WASM)'
            : 'FastAPI + PyMuPDF Engine',
      });
    }

    const workspaceEl = document.getElementById('workspace');
    if (workspaceEl) {
      workspaceEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleRunRedactionPatternScan = (categoryOverride?: RedactionCategory) => {
    const targetCategory = categoryOverride || redactionCategory;
    if (categoryOverride) {
      setRedactionCategory(categoryOverride);
    }
    const manualBoxes = redactionBoxes.filter((b) => b.category === 'manual');
    const autoMatches = scanTextItemsForRedactions(
      extractedTextItems,
      targetCategory,
      customRegex,
      keywordsCsv
    );
    const combined = [...manualBoxes, ...autoMatches];
    setRedactionBoxes(combined);
    if (autoMatches.length > 0) {
      setCurrentPage(autoMatches[0].page);
    }
    setStatusMessage(
      `Pattern scan complete: ${autoMatches.length} automated matches staged (${combined.length} total redaction boxes).`
    );
  };

  const triggerBrowserDownload = (bytes: Uint8Array, outName: string) => {
    const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
    const url = registerObjectUrl(URL.createObjectURL(blob));
    setLastDownloadUrl(url);
    setLastDownloadFilename(outName);

    const a = document.createElement('a');
    a.href = url;
    a.download = outName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleExportBatchProductionWithCertificate = async () => {
    if (documents.length === 0) return;
    setIsProcessing(true);
    setErrorMessage(null);
    setProgressText('Stamping multi-file discovery batch and generating Chain-of-Custody Certificate...');

    try {
      const ranges = computeBatchBatesRanges(
        documents.map((d) => ({ name: d.name, pageCount: d.pageCount })),
        batesConfig
      );

      for (let i = 0; i < documents.length; i++) {
        const doc = documents[i];
        const range = ranges[i];
        const offset = range.startSequence - batesConfig.startNumber;
        const stamped = await exportBatesStampedPdf(doc.bytes, batesConfig, offset);
        triggerBrowserDownload(stamped.bytes, `bates_${range.firstStamp}_${doc.name}`);
      }

      const certBytes = await generateBatchProductionCertificatePdf(ranges, batesConfig);
      const certFileName = `LegalBates_Production_Certificate_${ranges[0].firstStamp}_to_${
        ranges[ranges.length - 1].lastStamp
      }.pdf`;
      triggerBrowserDownload(certBytes, certFileName);

      const totalBatchPages = ranges.reduce((acc, r) => acc + r.pageCount, 0);
      const fullRange = `${ranges[0].firstStamp}..${ranges[ranges.length - 1].lastStamp}`;

      setStatusMessage(
        `Batch Production Exported: ${documents.length} documents (${totalBatchPages} pages, ${fullRange}) + Chain-of-Custody Certificate PDF.`
      );

      appendAuditLog({
        operation: 'Bates Stamping',
        fileName: `Batch Production (${documents.length} PDFs + Certificate)`,
        pageCount: totalBatchPages,
        summary: `Continuous batch numbering across ${documents.length} files with Chain-of-Custody Certificate.`,
        batesRange: fullRange,
        metadataStripped: batesConfig.sanitizeMetadataOnExport,
        executionMode:
          executionEngine === 'browser_wasm'
            ? 'Zero-Upload Browser (WASM)'
            : 'FastAPI + PyMuPDF Engine',
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Batch production export failed.');
    } finally {
      setIsProcessing(false);
      setProgressText(null);
    }
  };

  const handleExportCurrentWorkflow = async () => {
    const activeDoc = documents[activeDocIndex];
    if (!activeDoc) {
      setErrorMessage('Please load or upload a PDF document before exporting.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const execLabel =
        executionEngine === 'browser_wasm'
          ? 'Zero-Upload Browser (WASM)'
          : 'FastAPI + PyMuPDF Engine';

      if (toolMode === 'bates') {
        setProgressText(
          executionEngine === 'server_api'
            ? 'Dispatching PDF to /api/v1/bates-stamp backend...'
            : 'Applying Bates stamps and sanitizing metadata streams in browser WASM...'
        );
        const batchRanges = computeBatchBatesRanges(
          documents.map((d) => ({ name: d.name, pageCount: d.pageCount })),
          batesConfig
        );
        const startOffset =
          batchRanges[activeDocIndex]
            ? batchRanges[activeDocIndex].startSequence - batesConfig.startNumber
            : 0;

        let finalBytes: Uint8Array;
        let firstStamp = formatBatesLabel(batesConfig, startOffset);
        let lastStamp = formatBatesLabel(batesConfig, startOffset + activeDoc.pageCount - 1);
        let pageCount = activeDoc.pageCount;

        if (executionEngine === 'server_api') {
          const response = await fetch('/api/v1/bates-stamp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fileBase64: uint8ArrayToBase64(activeDoc.bytes),
              fileName: activeDoc.name,
              prefix: batesConfig.prefix,
              suffix: batesConfig.suffix,
              startNumber: batesConfig.startNumber,
              padding: batesConfig.padding,
              fontFamily: batesConfig.fontFamily,
              fontSize: batesConfig.fontSize,
              alignment: batesConfig.alignment,
              sanitizeMetadata: batesConfig.sanitizeMetadataOnExport,
              startOffset,
            }),
          });
          if (!response.ok) {
            const errJson = await response.json().catch(() => ({}));
            throw new Error(errJson.detail || `Server API returned HTTP ${response.status}`);
          }
          const arrayBuf = await response.arrayBuffer();
          finalBytes = new Uint8Array(arrayBuf);
        } else {
          const result = await exportBatesStampedPdf(activeDoc.bytes, batesConfig, startOffset);
          finalBytes = result.bytes;
          firstStamp = result.firstStamp;
          lastStamp = result.lastStamp;
          pageCount = result.pageCount;
        }

        const outName = `bates_${firstStamp}_${activeDoc.name}`;
        triggerBrowserDownload(finalBytes, outName);

        if (batesConfig.sanitizeMetadataOnExport) {
          const postMeta = await extractPdfMetadata(finalBytes);
          setMetadataSnapshot(postMeta);
        }

        setStatusMessage(
          `Exported Bates-stamped PDF (${firstStamp} to ${lastStamp}) via ${execLabel} with ${
            batesConfig.sanitizeMetadataOnExport ? 'forensic metadata stripped' : 'metadata preserved'
          }.`
        );

        appendAuditLog({
          operation: 'Bates Stamping',
          fileName: activeDoc.name,
          pageCount,
          summary: `Stamped ${batesConfig.fontFamily} ${batesConfig.fontSize}pt at ${batesConfig.alignment} (${execLabel}).`,
          batesRange: `${firstStamp}..${lastStamp}`,
          metadataStripped: batesConfig.sanitizeMetadataOnExport,
          executionMode: execLabel,
        });
      } else if (toolMode === 'redact') {
        const enabledBoxes = redactionBoxes.filter((b) => b.enabled);
        setProgressText('Raster-flattening pages at high DPI and burning opaque redactions...');
        const result = await exportPermanentlyRedactedPdf(
          activeDoc.bytes,
          enabledBoxes,
          (page, total) => {
            setProgressText(
              `Flattening page ${page} of ${total} at high DPI (burning ${enabledBoxes.length} redactions & stripping text layer)...`
            );
          }
        );

        const outName = `redacted_flattened_${activeDoc.name}`;
        triggerBrowserDownload(result.bytes, outName);

        const postMeta = await extractPdfMetadata(result.bytes);
        setMetadataSnapshot(postMeta);

        setStatusMessage(
          `Exported permanently redacted & flattened PDF (${result.appliedCount} boxes burned at high DPI; underlying text layer & XMP metadata stripped).`
        );

        appendAuditLog({
          operation: 'Permanent Redaction',
          fileName: activeDoc.name,
          pageCount: result.pageCount,
          summary: `Flattened ${result.appliedCount} redactions at high DPI with complete text-layer removal and metadata sanitization.`,
          redactionCount: result.appliedCount,
          metadataStripped: true,
          executionMode: execLabel,
        });
      } else {
        setProgressText('Purging PDF Document Info Dictionary and XMP metadata streams...');
        let sanitizedBytes: Uint8Array;

        if (executionEngine === 'server_api') {
          const response = await fetch('/api/v1/sanitize-metadata', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fileBase64: uint8ArrayToBase64(activeDoc.bytes),
              fileName: activeDoc.name,
            }),
          });
          if (!response.ok) {
            const errJson = await response.json().catch(() => ({}));
            throw new Error(errJson.detail || `Server API returned HTTP ${response.status}`);
          }
          sanitizedBytes = new Uint8Array(await response.arrayBuffer());
        } else {
          sanitizedBytes = await exportSanitizedMetadataOnlyPdf(activeDoc.bytes);
        }

        const outName = `sanitized_${activeDoc.name}`;
        triggerBrowserDownload(sanitizedBytes, outName);

        const refreshedMeta = await extractPdfMetadata(sanitizedBytes);
        setMetadataSnapshot(refreshedMeta);
        setStatusMessage(
          `Exported sanitized PDF ("${outName}") via ${execLabel} with 0 exposed metadata fields remaining.`
        );

        appendAuditLog({
          operation: 'Metadata Sanitization',
          fileName: activeDoc.name,
          pageCount: activeDoc.pageCount,
          summary: `Purged Document Info fields (Author, Creator, Producer, Dates) and XMP XML catalog stream (${execLabel}).`,
          metadataStripped: true,
          executionMode: execLabel,
        });
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'An unexpected error occurred during PDF export.'
      );
    } finally {
      setIsProcessing(false);
      setProgressText(null);
    }
  };

  const activeDoc = documents[activeDocIndex] || null;
  const batchRanges = computeBatchBatesRanges(
    documents.map((d) => ({ name: d.name, pageCount: d.pageCount })),
    batesConfig
  );
  const currentDocBatchOffset =
    batchRanges[activeDocIndex]
      ? batchRanges[activeDocIndex].startSequence - batesConfig.startNumber
      : 0;
  const enabledRedactionCount = redactionBoxes.filter((b) => b.enabled).length;
  const forensicReport = metadataSnapshot ? evaluateForensicCompliance(metadataSnapshot) : null;

  return (
    <div
      className="min-h-screen flex flex-col bg-[#FBFBF9] text-slate-900"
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
        handleFilesSelected(e.dataTransfer.files);
      }}
    >
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple={batesConfig.batchMode}
        onChange={(e) => handleFilesSelected(e.target.files)}
        className="sr-only"
        aria-label="Upload PDF File Input"
      />

      {/* Drag and Drop Overlay */}
      {isDragOver && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-6 pointer-events-none">
          <div className="bg-white border-2 border-dashed border-amber-600 rounded-lg p-10 text-center max-w-md shadow-lg">
            <Upload className="w-10 h-10 text-amber-700 mx-auto mb-3" />
            <p className="text-base font-semibold text-slate-900">
              Drop PDF Files to Load into LegalBates
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Validates %PDF- magic header and up to 50 MB per document
            </p>
          </div>
        </div>
      )}

      {/* Top Navigation Bar — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-6 py-4 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#workspace"
          className="text-xl font-bold tracking-tight text-slate-900 font-editorial whitespace-nowrap shrink-0"
        >
          LegalBates
        </a>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <a
            href="#workspace"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Workspace
          </a>
          <a
            href="#workflows"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Common Workflows
          </a>
          <a
            href="#audit-log"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Audit Log
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleExportCurrentWorkflow}
            disabled={!activeDoc || isProcessing}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
          >
            {toolMode === 'bates'
              ? 'Export Bates PDF'
              : toolMode === 'redact'
              ? 'Apply Redaction & Export'
              : 'Export Sanitized PDF'}
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1380px] mx-auto px-6 py-8">
        {/* Editorial Hero Header & Operational Trust Ribbon */}
        <section className="pb-8 border-b border-slate-200">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <p className="text-xs font-mono uppercase tracking-widest text-slate-500 mb-2">
                01. Zero-Upload Browser & PyMuPDF Legal Document Suite
              </p>
              <h1
                className="text-3xl sm:text-4xl lg:text-[42px] font-semibold text-slate-900 tracking-tight leading-[1.15]"
                style={{ textWrap: 'balance' }}
              >
                Forensic Bates Numbering, High-DPI Permanent Redaction, and Metadata Sanitization.
              </h1>
              <p className="text-base text-slate-600 mt-3 leading-relaxed max-w-2xl">
                Process sensitive litigation exhibits, discovery productions, financial schedules, and HIPAA medical records locally in browser memory or via our supply-chain pinned FastAPI and PyMuPDF backend.
              </p>
            </div>

            {/* Operational Utility Summary (Clean Unboxed Text) */}
            <div className="flex flex-col items-start lg:items-end justify-end text-xs text-slate-600 space-y-2 shrink-0">
              <div className="flex items-center gap-2 font-mono tabular-nums text-slate-800">
                <span>Max File Size: 50 MB</span>
                <span aria-hidden="true">·</span>
                <span>300 DPI Raster Flatten</span>
                <span aria-hidden="true">·</span>
                <span>XMP & Info Scrubbing</span>
              </div>

              {/* Execution Engine Selector & File Upload Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label="Execution Runtime Mode"
                  className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-md"
                >
                  <button
                    type="button"
                    onClick={() => setExecutionEngine('browser_wasm')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      executionEngine === 'browser_wasm'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    <span>Zero-Upload Browser</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExecutionEngine('server_api')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      executionEngine === 'server_api'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Server className="w-3.5 h-3.5" />
                    <span>Server API (/api/v1)</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload PDF (Up to 50 MB)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadSamplePdf('ssn_pii')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Reload 3-Page Legal Exhibit</span>
                </button>
              </div>
            </div>
          </div>

          {/* Status, Progress & Error Notification Bar */}
          <div className="mt-6 space-y-2">
            {errorMessage && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-900"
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
                className="flex items-center gap-2.5 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900 font-medium"
              >
                <span className="font-mono uppercase tracking-wider text-amber-800">Processing:</span>
                <span>{progressText}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-white border border-slate-200 rounded-md text-xs text-slate-700">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-700 shrink-0" />
                <span data-testid="workspace-status-banner" className="font-medium text-slate-800">
                  {statusMessage}
                </span>
              </div>

              {lastDownloadUrl && lastDownloadFilename && (
                <a
                  href={lastDownloadUrl}
                  download={lastDownloadFilename}
                  className="inline-flex items-center gap-1.5 font-semibold text-amber-800 hover:underline whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download {lastDownloadFilename}</span>
                </a>
              )}
            </div>
          </div>
        </section>

        {/* Primary Interactive Workspace (Left Controls Sidebar + Right Live PDF Preview Canvas) */}
        <section id="workspace" aria-label="PDF Processing Workspace" className="py-8 scroll-mt-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Configuration Panel (5 columns on desktop) */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-6">
              {/* Interactive Segmented Mode Switcher */}
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-slate-500 mb-2">
                  Active Legal Tool Mode
                </label>
                <div
                  role="tablist"
                  aria-label="Workspace Tool Mode"
                  className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={toolMode === 'bates'}
                    onClick={() => setToolMode('bates')}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                      toolMode === 'bates'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Stamp className="w-3.5 h-3.5" />
                    <span>Bates Stamp</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={toolMode === 'redact'}
                    onClick={() => setToolMode('redact')}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                      toolMode === 'redact'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Redaction ({enabledRedactionCount})</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={toolMode === 'metadata'}
                    onClick={() => setToolMode('metadata')}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                      toolMode === 'metadata'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Metadata</span>
                  </button>
                </div>
              </div>

              {/* MODE 1: BATES STAMPING CONFIGURATION */}
              {toolMode === 'bates' && (
                <div className="space-y-5">
                  <div className="pb-4 border-b border-slate-100">
                    <h2 className="text-base font-semibold text-slate-900">
                      Bates Numbering Configuration
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Changes update the live PDF stamp overlay immediately
                    </p>
                  </div>

                  {/* Prefix & Optional Suffix */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="bates-prefix-input"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Bates Prefix
                      </label>
                      <input
                        id="bates-prefix-input"
                        type="text"
                        value={batesConfig.prefix}
                        onChange={(e) =>
                          setBatesConfig((prev) => ({ ...prev, prefix: e.target.value }))
                        }
                        placeholder="EXHIBIT-A-"
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-slate-900"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="bates-suffix-input"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Optional Suffix
                      </label>
                      <input
                        id="bates-suffix-input"
                        type="text"
                        value={batesConfig.suffix}
                        onChange={(e) =>
                          setBatesConfig((prev) => ({ ...prev, suffix: e.target.value }))
                        }
                        placeholder="e.g. -CONF"
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>

                  {/* Starting Sequence Number & Zero-Padding Width (3 to 8 digits) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="bates-start-number"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Starting Sequence Number
                      </label>
                      <input
                        id="bates-start-number"
                        type="number"
                        min={0}
                        max={99999999}
                        value={batesConfig.startNumber}
                        onChange={(e) =>
                          setBatesConfig((prev) => ({
                            ...prev,
                            startNumber: Math.max(0, parseInt(e.target.value || '1', 10)),
                          }))
                        }
                        className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-slate-900"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="bates-padding-select"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Zero-Padding Width (3–8 Digits)
                      </label>
                      <select
                        id="bates-padding-select"
                        value={batesConfig.padding}
                        onChange={(e) =>
                          setBatesConfig((prev) => ({
                            ...prev,
                            padding: clampPaddingDigits(parseInt(e.target.value, 10)),
                          }))
                        }
                        className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-slate-900"
                      >
                        {[3, 4, 5, 6, 7, 8].map((digits) => (
                          <option key={digits} value={digits}>
                            {digits} digits ({String(batesConfig.startNumber).padStart(digits, '0')})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Font Family & Font Size */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="bates-font-family"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Font Family
                      </label>
                      <select
                        id="bates-font-family"
                        value={batesConfig.fontFamily}
                        onChange={(e) =>
                          setBatesConfig((prev) => ({
                            ...prev,
                            fontFamily: e.target.value as StampFontFamily,
                          }))
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-slate-900"
                      >
                        {FONT_FAMILY_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="bates-font-size"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Font Size ({batesConfig.fontSize}pt)
                      </label>
                      <input
                        id="bates-font-size"
                        type="number"
                        min={8}
                        max={24}
                        value={batesConfig.fontSize}
                        onChange={(e) =>
                          setBatesConfig((prev) => ({
                            ...prev,
                            fontSize: Math.max(8, Math.min(24, parseInt(e.target.value || '11', 10))),
                          }))
                        }
                        className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>

                  {/* Alignment Grid */}
                  <div>
                    <span className="block text-xs font-medium text-slate-700 mb-1.5">
                      Margin Alignment
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {ALIGNMENT_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setBatesConfig((prev) => ({ ...prev, alignment: opt.value }))
                          }
                          className={`px-2.5 py-2 text-xs font-medium border rounded-md transition-colors whitespace-nowrap ${
                            batesConfig.alignment === opt.value
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Live Formatted Sequence Preview Box */}
                  <div className="p-3.5 bg-[#FBFBF9] border border-slate-200 rounded-md flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                        Active Page Stamp Output
                      </p>
                      <p
                        data-testid="active-bates-output"
                        className="text-sm font-mono font-semibold text-slate-900 mt-0.5 tabular-nums"
                      >
                        {formatBatesLabel(
                          batesConfig,
                          currentDocBatchOffset + (currentPage - 1)
                        )}
                      </p>
                    </div>
                    <div className="text-right text-xs text-slate-500 font-mono tabular-nums">
                      <p>{batesConfig.fontFamily}</p>
                      <p>
                        {batesConfig.fontSize}pt · {batesConfig.alignment}
                      </p>
                    </div>
                  </div>

                  {/* Batch Mode & Metadata Stripping Checkboxes */}
                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={batesConfig.sanitizeMetadataOnExport}
                        onChange={(e) =>
                          setBatesConfig((prev) => ({
                            ...prev,
                            sanitizeMetadataOnExport: e.target.checked,
                          }))
                        }
                        className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                      />
                      <span>Strip PDF Info metadata & XMP stream automatically on export</span>
                    </label>

                    <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={batesConfig.batchMode}
                        onChange={(e) =>
                          setBatesConfig((prev) => ({
                            ...prev,
                            batchMode: e.target.checked,
                          }))
                        }
                        className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                      />
                      <span>Enable Multi-File Discovery Production Batch Queue</span>
                    </label>
                  </div>

                  {/* Multi-File Batch Queue List (when batchMode is active or multiple files loaded) */}
                  {(batesConfig.batchMode || documents.length > 1) && (
                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-amber-700" />
                          <span>Discovery Batch Sequence ({documents.length} files)</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleAddSupplementalBatchVolume}
                            className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 hover:underline whitespace-nowrap"
                          >
                            <FilePlus2 className="w-3.5 h-3.5" />
                            <span>+ Sample Vol. II</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:underline whitespace-nowrap"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload PDF</span>
                          </button>
                        </div>
                      </div>
                      <div className="space-y-1.5 max-h-36 overflow-y-auto">
                        {batchRanges.map((range, idx) => (
                          <button
                            key={documents[idx]?.id || idx}
                            type="button"
                            onClick={() => {
                              setActiveDocIndex(idx);
                              hydrateActiveDocument(documents[idx]);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded border text-left transition-colors ${
                              idx === activeDocIndex
                                ? 'bg-white border-slate-900 font-semibold text-slate-900'
                                : 'bg-white/60 border-slate-200 text-slate-600 hover:bg-white'
                            }`}
                          >
                            <span className="truncate max-w-[175px]">{range.fileName}</span>
                            <span className="font-mono tabular-nums text-[11px] text-amber-900 shrink-0">
                              {range.firstStamp} → {range.lastStamp}
                            </span>
                          </button>
                        ))}
                      </div>

                      {documents.length > 1 && (
                        <button
                          type="button"
                          onClick={handleExportBatchProductionWithCertificate}
                          disabled={isProcessing}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-amber-800 hover:bg-amber-900 rounded transition-colors whitespace-nowrap"
                        >
                          <FileBadge className="w-3.5 h-3.5" />
                          <span>Export All {documents.length} Batch PDFs + Certificate</span>
                        </button>
                      )}
                    </div>
                  )}

                  <div className="pt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleExportCurrentWorkflow}
                      disabled={!activeDoc || isProcessing}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap"
                    >
                      <Download className="w-4 h-4" />
                      <span>Stamp & Download PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleTryAnotherFile}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              )}

              {/* MODE 2: PERMANENT REDACTION & FLATTENING */}
              {toolMode === 'redact' && (
                <div className="space-y-5">
                  <div className="pb-4 border-b border-slate-100">
                    <h2 className="text-base font-semibold text-slate-900">
                      Permanent Redaction & High-DPI Flattening
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Auto-detect sensitive patterns or drag across the PDF canvas to draw redaction boxes
                    </p>
                  </div>

                  {/* Pattern Category Selector */}
                  <div>
                    <label
                      htmlFor="redaction-category-select"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Automated Pattern Detection Profile
                    </label>
                    <div className="flex gap-2">
                      <select
                        id="redaction-category-select"
                        value={redactionCategory}
                        onChange={(e) => {
                          const cat = e.target.value as RedactionCategory;
                          handleRunRedactionPatternScan(cat);
                        }}
                        className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-slate-900"
                      >
                        <option value="ssn_pii">
                          SSN & PII (US SSN, 12-Digit Aadhaar, Emails, Phones)
                        </option>
                        <option value="financial">
                          Financial Redaction (Account, Routing, SWIFT, IBAN)
                        </option>
                        <option value="hipaa">
                          HIPAA Medical Records (PHI Safe Harbor 18 Identifiers)
                        </option>
                        <option value="custom">Custom Regular Expression & Keywords</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => handleRunRedactionPatternScan()}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                      >
                        <ScanSearch className="w-3.5 h-3.5" />
                        <span>Scan PDF</span>
                      </button>
                    </div>
                  </div>

                  {/* Custom Regex & Keywords Input */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="custom-regex-input"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Custom Regex Pattern (Optional)
                      </label>
                      <input
                        id="custom-regex-input"
                        type="text"
                        value={customRegex}
                        onChange={(e) => setCustomRegex(e.target.value)}
                        placeholder="e.g. \bCASE-\d{4}\b"
                        className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-slate-900"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="keywords-csv-input"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Redaction Keywords (CSV)
                      </label>
                      <input
                        id="keywords-csv-input"
                        type="text"
                        value={keywordsCsv}
                        onChange={(e) => setKeywordsCsv(e.target.value)}
                        placeholder="e.g. Julian Mercer, Escrow"
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>

                  {/* Staged Redaction Matches List */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-800 tabular-nums">
                        Staged Redactions ({enabledRedactionCount} of {redactionBoxes.length} active)
                      </span>
                      {redactionBoxes.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setRedactionBoxes([])}
                          className="text-xs text-slate-500 hover:text-red-700 font-medium"
                        >
                          Clear All Boxes
                        </button>
                      )}
                    </div>

                    <div className="border border-slate-200 rounded-md divide-y divide-slate-200 max-h-56 overflow-y-auto bg-[#FBFBF9]">
                      {redactionBoxes.length === 0 ? (
                        <div className="p-4 text-center text-xs text-slate-500">
                          No redaction boxes staged. Click "Scan PDF" above or drag across any region on the PDF page preview to draw a manual redaction box.
                        </div>
                      ) : (
                        redactionBoxes.map((box) => (
                          <div
                            key={box.id}
                            className="flex items-center justify-between gap-2 px-3 py-2 text-xs bg-white hover:bg-slate-50 transition-colors"
                          >
                            <label className="flex items-center gap-2 min-w-0 cursor-pointer flex-1">
                              <input
                                type="checkbox"
                                checked={box.enabled}
                                onChange={(e) =>
                                  setRedactionBoxes((prev) =>
                                    prev.map((item) =>
                                      item.id === box.id
                                        ? { ...item, enabled: e.target.checked }
                                        : item
                                    )
                                  )
                                }
                                className="rounded border-slate-300 text-slate-900"
                              />
                              <div className="truncate">
                                <span className="font-semibold text-slate-900">{box.label}: </span>
                                <span className="font-mono text-amber-900">{box.matchedText}</span>
                              </div>
                            </label>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setCurrentPage(box.page)}
                                className="font-mono text-[11px] text-slate-500 hover:text-slate-900 underline tabular-nums"
                              >
                                Page {box.page}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setRedactionBoxes((prev) => prev.filter((i) => i.id !== box.id))
                                }
                                aria-label={`Delete staged redaction ${box.matchedText}`}
                                className="text-slate-400 hover:text-red-700"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-md text-xs text-amber-950 leading-relaxed">
                    <span className="font-semibold">Forensic Guarantee:</span> Exporting rasterizes each page at high DPI with opaque black redaction regions burned into the pixel matrix, removes the underlying PDF text layer, and strips all XMP/Document Info metadata.
                  </div>

                  <button
                    type="button"
                    onClick={handleExportCurrentWorkflow}
                    disabled={!activeDoc || isProcessing}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    <span>Apply Permanent Redaction & Export Flattened PDF</span>
                  </button>
                </div>
              )}

              {/* MODE 3: METADATA SANITIZATION INSPECTOR */}
              {toolMode === 'metadata' && (
                <div className="space-y-5">
                  <div className="pb-4 border-b border-slate-100">
                    <h2 className="text-base font-semibold text-slate-900">
                      Forensic Metadata Sanitization
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Inspect and purge hidden Document Info dictionaries and XMP XML packets
                    </p>
                  </div>

                  {forensicReport && (
                    <div
                      className={`p-3 border rounded-md text-xs ${
                        forensicReport.isClean
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                          : 'bg-amber-50/70 border-amber-200 text-amber-950'
                      }`}
                    >
                      <p className="font-semibold">
                        {forensicReport.isClean
                          ? 'Verified Clean Metadata Profile'
                          : 'Hidden Document Metadata Detected'}
                      </p>
                      <p className="mt-0.5">{forensicReport.summary}</p>
                    </div>
                  )}

                  {metadataSnapshot ? (
                    <dl className="divide-y divide-slate-200 border border-slate-200 rounded-md bg-[#FBFBF9] text-xs">
                      <div className="py-2.5 px-3 flex justify-between gap-4">
                        <dt className="font-medium text-slate-600">Title</dt>
                        <dd className="font-mono text-slate-900 text-right truncate max-w-[240px]">
                          {metadataSnapshot.title}
                        </dd>
                      </div>
                      <div className="py-2.5 px-3 flex justify-between gap-4">
                        <dt className="font-medium text-slate-600">Author</dt>
                        <dd className="font-mono text-slate-900 text-right truncate max-w-[240px]">
                          {metadataSnapshot.author}
                        </dd>
                      </div>
                      <div className="py-2.5 px-3 flex justify-between gap-4">
                        <dt className="font-medium text-slate-600">Creator Application</dt>
                        <dd className="font-mono text-slate-900 text-right truncate max-w-[240px]">
                          {metadataSnapshot.creator}
                        </dd>
                      </div>
                      <div className="py-2.5 px-3 flex justify-between gap-4">
                        <dt className="font-medium text-slate-600">PDF Producer</dt>
                        <dd className="font-mono text-slate-900 text-right truncate max-w-[240px]">
                          {metadataSnapshot.producer}
                        </dd>
                      </div>
                      <div className="py-2.5 px-3 flex justify-between gap-4">
                        <dt className="font-medium text-slate-600">Creation Timestamp</dt>
                        <dd className="font-mono tabular-nums text-slate-900 text-right">
                          {metadataSnapshot.creationDate}
                        </dd>
                      </div>
                      <div className="py-2.5 px-3 flex justify-between gap-4">
                        <dt className="font-medium text-slate-600">Modification Timestamp</dt>
                        <dd className="font-mono tabular-nums text-slate-900 text-right">
                          {metadataSnapshot.modificationDate}
                        </dd>
                      </div>
                      <div className="py-2.5 px-3 flex justify-between gap-4">
                        <dt className="font-medium text-slate-600">XMP Catalog Stream</dt>
                        <dd className="font-mono text-amber-800 text-right">
                          {metadataSnapshot.hasXmpStream
                            ? 'Present (Will Strip on Export)'
                            : 'None / Cleared'}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <div className="p-4 text-center text-xs text-slate-500 border border-slate-200 rounded-md">
                      Load a PDF file to inspect embedded metadata fields.
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleExportCurrentWorkflow}
                    disabled={!activeDoc || isProcessing}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap"
                  >
                    <FileCheck2 className="w-4 h-4" />
                    <span>Sanitize Metadata & Export Clean PDF</span>
                  </button>
                </div>
              )}
            </div>

            {/* Right Interactive Live PDF Preview Canvas (7 columns on desktop) */}
            <div className="lg:col-span-7">
              <PdfPreviewCanvas
                pdfProxy={pdfProxy}
                fileName={activeDoc?.name || ''}
                fileSizeBytes={activeDoc?.sizeBytes || 0}
                currentPage={currentPage}
                totalPages={activeDoc?.pageCount || 1}
                onPageChange={setCurrentPage}
                toolMode={toolMode}
                batesConfig={batesConfig}
                batchStartOffset={currentDocBatchOffset}
                redactionBoxes={redactionBoxes}
                onAddManualRedactionBox={(newBox) => {
                  const boxWithId: RedactionBox = {
                    ...newBox,
                    id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  };
                  setRedactionBoxes((prev) => [...prev, boxWithId]);
                  setStatusMessage(
                    `Added manual redaction bounding box on Page ${newBox.page}.`
                  );
                }}
                onRemoveRedactionBox={(id) =>
                  setRedactionBoxes((prev) => prev.filter((b) => b.id !== id))
                }
                onResetFile={handleTryAnotherFile}
                onTriggerFileUpload={() => fileInputRef.current?.click()}
              />
            </div>
          </div>
        </section>

        {/* Section 2: Common Legal Workflows (All 6 Working Presets) */}
        <CommonWorkflowsSection
          activePresetId={activePresetId}
          onActivatePreset={handleActivateWorkflowPreset}
        />

        {/* Section 3: Production Audit Log */}
        <AuditLogSection
          entries={auditLogs}
          onClearLogs={() => setAuditLogs([])}
        />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 px-6">
        <div className="max-w-[1380px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="font-semibold text-slate-900">LegalBates</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Zero-Upload Browser Bates Stamping & Permanent Redaction Suite</span>
          </div>
          <div className="flex items-center gap-4">
            <span>legalbates.com</span>
            <span aria-hidden="true">·</span>
            <span>contact@legalbates.com</span>
            <span aria-hidden="true">·</span>
            <span>50 MB Client & PyMuPDF Limit</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
