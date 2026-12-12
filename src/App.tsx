/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Download,
  FileBadge,
  FileCheck2,
  FilePlus2,
  Layers,
  Minus,
  Plus,
  Scale,
  ScanSearch,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type * as pdfjsLib from 'pdfjs-dist';
import {
  DEFAULT_BATES_CONFIG,
  DEFAULT_METADATA_STRIP_OPTIONS,
  DEFAULT_REDACTION_EXPORT_OPTIONS,
  applyWorkflowPreset,
  clampPaddingDigits,
  computeBatchBatesRanges,
  evaluateForensicCompliance,
  formatBatesLabel,
  getStampColorHex,
  scanTextItemsForRedactions,
  validatePdfFile,
  type AuditLogEntry,
  type BatesConfig,
  type ExtractedTextItem,
  type MetadataStripOptions,
  type PdfMetadataSnapshot,
  type RedactionBox,
  type RedactionCategory,
  type RedactionCodeLabel,
  type RedactionDpi,
  type RedactionExportOptions,
  type RedactionFillColor,
  type StampAlignment,
  type StampFontFamily,
  type StampTextColor,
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
} from './utils/pdfEngine';
import { PdfPreviewCanvas } from './components/PdfPreviewCanvas';
import { LegalHeader, renderMegaMenuIcon } from './components/LegalHeader';
import { NordicEditorialHomeSections } from './components/NordicEditorialHomeSections';
import { CommonWorkflowsSection } from './components/CommonWorkflowsSection';
import { LegalGuidesAndFaqSection } from './components/LegalGuidesAndFaqSection';
import { OfflineIndicator } from './components/OfflineIndicator';
import { WORKSPACE_DEDICATED_TOOL_LINKS } from './data/legalToolsMenu';
import { getDescriptiveLinkTitle } from './data/linkTitles';
import type { SpecializedToolRoute } from './components/CourtFilingToolWorkspace';
import {
  ALL_PUBLISHED_SITEMAP_ROUTES,
  getGuideArticleByRoute,
  getRouteSeoPageDefinition,
} from './data/seoRoutesRegistry';
import {
  GuideArticlePageView,
  GuidesTopicalHubView,
  ProofAndTrustSection,
  ServiceRouteSeoSection,
} from './components/ServiceSeoAndGuidesHub';
import { ToolBreadcrumbs } from './components/InternalLinkingSection';
import { SEOHead } from './components/SEOHead';
import { ZeroUploadProofBadge } from './components/ZeroUploadProofBadge';
import {
  HighIntentPresetWorkflowSection,
  RelatedLegalWorkflowsHub,
} from './components/RelatedLegalWorkflowsHub';
import type { HighIntentToolRoute } from './components/HighIntentToolLandingSection';
import {
  HIGH_INTENT_PRESETS,
  isComparisonRoute,
  isHighIntentPresetRoute,
  type ComparisonRoute,
  type HighIntentPresetRoute,
} from './data/asymmetricSeoData';

const ExhibitMergerWorkspace = lazy(() =>
  import('./components/ExhibitMergerWorkspace').then((m) => ({
    default: m.ExhibitMergerWorkspace,
  }))
);
const CourtFilingToolWorkspace = lazy(() =>
  import('./components/CourtFilingToolWorkspace').then((m) => ({
    default: m.CourtFilingToolWorkspace,
  }))
);
const EvidencePhotoPrepWorkspace = lazy(() =>
  import('./components/EvidencePhotoPrepWorkspace').then((m) => ({
    default: m.EvidencePhotoPrepWorkspace,
  }))
);
const HtmlSitemapPage = lazy(() =>
  import('./components/HtmlSitemapPage').then((m) => ({
    default: m.HtmlSitemapPage,
  }))
);
const ComparisonLandingPage = lazy(() =>
  import('./components/ComparisonLandingPage').then((m) => ({
    default: m.ComparisonLandingPage,
  }))
);
const BatesBestPracticesGuidePage = lazy(() =>
  import('./components/BatesBestPracticesGuidePage').then((m) => ({
    default: m.BatesBestPracticesGuidePage,
  }))
);
const MedicalRecordsRedactionHero = lazy(() =>
  import('./components/MedicalRecordsRedactionSection').then((m) => ({
    default: m.MedicalRecordsRedactionHero,
  }))
);
const MedicalRecordsRedactionLandingSection = lazy(() =>
  import('./components/MedicalRecordsRedactionSection').then((m) => ({
    default: m.MedicalRecordsRedactionLandingSection,
  }))
);
const HighIntentToolLandingSection = lazy(() =>
  import('./components/HighIntentToolLandingSection').then((m) => ({
    default: m.HighIntentToolLandingSection,
  }))
);

const HIGH_INTENT_TOOL_ROUTES: readonly HighIntentToolRoute[] = [
  '/redact-pdf',
  '/redact-text-in-pdf',
  '/bates-numbering',
  '/strip-pdf-metadata',
  '/exhibit-sticker-pdf',
  '/merge-court-exhibits',
  '/privilege-watermark-pdf',
];

function isHighIntentToolRoute(route: string): route is HighIntentToolRoute {
  return (HIGH_INTENT_TOOL_ROUTES as readonly string[]).includes(route);
}

function isSupportedAppRoute(route: string): boolean {
  return route === '/tools' || ALL_PUBLISHED_SITEMAP_ROUTES.includes(route);
}

interface LoadedDocumentItem {
  id: string;
  name: string;
  sizeBytes: number;
  bytes: Uint8Array;
  pageCount: number;
}

const INITIAL_NORDIC_BATES_CONFIG: BatesConfig = {
  ...DEFAULT_BATES_CONFIG,
  prefix: 'EXH-',
  suffix: '',
  startNumber: 1,
  padding: 4,
  fontFamily: 'Helvetica',
  fontSize: 11,
  alignment: 'bottom-right',
  textColor: 'black',
  sanitizeMetadataOnExport: true,
};

const ALIGNMENT_OPTIONS: Array<{ value: StampAlignment; label: string }> = [
  { value: 'top-left', label: 'Top-Left' },
  { value: 'top-center', label: 'Top-Center' },
  { value: 'top-right', label: 'Top-Right' },
  { value: 'bottom-left', label: 'Bottom-Left' },
  { value: 'bottom-center', label: 'Bottom-Center' },
  { value: 'bottom-right', label: 'Bottom-Right' },
];

const FONT_FAMILY_OPTIONS: Array<{ value: StampFontFamily; label: string }> = [
  { value: 'Helvetica', label: 'Helvetica' },
  { value: 'Courier', label: 'Courier' },
  { value: 'Times-Roman', label: 'Times Roman' },
];

const STAMP_COLOR_OPTIONS: Array<{ value: StampTextColor; label: string; swatch: string }> = [
  { value: 'black', label: 'Black', swatch: '#09090B' },
  { value: 'navy', label: 'Navy', swatch: '#1E3A8A' },
  { value: 'crimson', label: 'Crimson', swatch: '#991B1B' },
];

const DPI_OPTIONS: Array<{ value: RedactionDpi; label: string }> = [
  { value: 150, label: '150 DPI' },
  { value: 300, label: '300 DPI Recommended' },
  { value: 600, label: '600 DPI' },
];

const REDACTION_CODE_OPTIONS: RedactionCodeLabel[] = [
  'None',
  'FOIA (b)(6)',
  'PRIVILEGED',
  'PII',
];

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlsRef = useRef<string[]>([]);

  // Shared parent workspace state (preserved across tab switches)
  const [toolMode, setToolMode] = useState<WorkspaceToolMode>('bates');
  const [activePresetId, setActivePresetId] = useState<WorkflowPresetId | null>(null);
  const [batesConfig, setBatesConfig] = useState<BatesConfig>(INITIAL_NORDIC_BATES_CONFIG);
  const [redactionOptions, setRedactionOptions] = useState<RedactionExportOptions>(
    DEFAULT_REDACTION_EXPORT_OPTIONS
  );
  const [metadataOptions, setMetadataOptions] = useState<MetadataStripOptions>(
    DEFAULT_METADATA_STRIP_OPTIONS
  );
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [infoModal, setInfoModal] = useState<'privacy' | 'terms' | 'about' | 'contact' | null>(null);

  const [currentRoutePath, setCurrentRoutePath] = useState<string>(() => {
    if (typeof window === 'undefined') return '/';
    const clean = window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
    return isSupportedAppRoute(clean) ? clean : '/';
  });

  const activeGuideArticle = getGuideArticleByRoute(currentRoutePath);
  const isBatesBestPracticesRoute =
    currentRoutePath === '/guides/bates-numbering-best-practices';
  const isMedicalRedactionToolRoute =
    currentRoutePath === '/tools/redact-medical-records-pdf';
  const isExhibitMergerRoute = currentRoutePath === '/merge-court-exhibits';
  const isEvidencePhotoPrepRoute = currentRoutePath === '/evidence-photo-prep';
  const isAllUtilitiesRoute = currentRoutePath === '/tools' || currentRoutePath === '/sitemap';
  const specializedToolRoute: SpecializedToolRoute | null =
    currentRoutePath === '/privilege-watermark-pdf' ||
    currentRoutePath === '/split-discovery-pdf' ||
    currentRoutePath === '/normalize-pdf-margins'
      ? (currentRoutePath as SpecializedToolRoute)
      : null;
  const comparisonRoute: ComparisonRoute | null = isComparisonRoute(currentRoutePath)
    ? currentRoutePath
    : null;
  const highIntentPresetRoute: HighIntentPresetRoute | null = isHighIntentPresetRoute(
    currentRoutePath
  )
    ? currentRoutePath
    : null;
  const highIntentToolRoute: HighIntentToolRoute | null = isHighIntentToolRoute(
    currentRoutePath
  )
    ? currentRoutePath
    : null;

  // Loaded PDF documents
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
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [lastDownloadUrl, setLastDownloadUrl] = useState<string | null>(null);
  const [lastDownloadFilename, setLastDownloadFilename] = useState<string | null>(null);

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

  const appendAuditLog = useCallback((_entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => {
    // Audit log UI panel omitted for clean Nordic Editorial interface
  }, []);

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

        const targetCat = autoScanCategory || redactionCategory;
        const detected = scanTextItemsForRedactions(
          textItems,
          targetCat,
          customRegex,
          keywordsCsv
        );
        setRedactionBoxes(detected);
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
          name: 'Apex_Litigation_Bundle_4_Pages.pdf',
          sizeBytes: sampleBytes.byteLength,
          bytes: sampleBytes,
          pageCount: proxy.numPages,
        };
        setDocuments([sampleDoc]);
        setActiveDocIndex(0);
        await hydrateActiveDocument(sampleDoc, autoScanCat);
        setStatusMessage(
          `Loaded ${proxy.numPages}-page Sample Litigation Bundle locally in browser memory.`
        );
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Failed to generate sample PDF.');
      } finally {
        setIsProcessing(false);
      }
    },
    [hydrateActiveDocument]
  );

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
        `Added "${vol2Doc.name}" (${vol2Doc.pageCount} pages) to Discovery Batch Queue.`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to add supplemental batch volume.');
    } finally {
      setIsProcessing(false);
    }
  };

  const applyRouteSeoMetadata = useCallback((rawPathname: string) => {
    const cleanPath = rawPathname.replace(/\/+$/, '').toLowerCase() || '/';
    setCurrentRoutePath(cleanPath);
  }, []);

  const applyRouteWorkspaceConfig = useCallback(
    (cleanPath: string, currentBates: BatesConfig) => {
      const presetMap: Record<string, WorkflowPresetId> = {
        '/court-exhibits': 'court-exhibits',
        '/discovery-productions': 'discovery-productions',
        '/redact-ssn-pii': 'redact-ssn-pii',
        '/confidential-stamps': 'confidential-stamps',
        '/financial-redaction': 'financial-redaction',
        '/hipaa-medical-records': 'hipaa-medical',
      };

      if (isHighIntentPresetRoute(cleanPath)) {
        const preset = HIGH_INTENT_PRESETS[cleanPath];
        setActivePresetId(null);
        setToolMode(preset.toolMode);
        setRedactionCategory(preset.redactionCategory);
        setBatesConfig({
          ...INITIAL_NORDIC_BATES_CONFIG,
          ...preset.batesOverrides,
        });
        setStatusMessage(preset.presetBanner);
      } else if (cleanPath === '/tools/redact-medical-records-pdf') {
        setActivePresetId(null);
        setToolMode('redact');
        setRedactionCategory('hipaa');
        setStatusMessage(
          'HIPAA Safe Harbor Medical Redaction active — 300-DPI burn-in flattening runs locally in your browser.'
        );
      } else if (cleanPath === '/redact-pdf') {
        setActivePresetId(null);
        setToolMode('redact');
        setBatesConfig((prev) => ({ ...prev, sanitizeMetadataOnExport: true }));
        setStatusMessage(
          'Permanent PDF Redaction mode active — pages flatten to burn-in raster PDFs locally in your browser.'
        );
      } else if (cleanPath === '/redact-text-in-pdf') {
        setActivePresetId(null);
        setToolMode('redact');
        setRedactionCategory('ssn_pii');
        setBatesConfig((prev) => ({ ...prev, sanitizeMetadataOnExport: true }));
        setStatusMessage(
          'SSN & Sensitive Text Blackout active — auto-scan PII or draw manual redaction boxes.'
        );
      } else if (cleanPath === '/bates-numbering') {
        setActivePresetId(null);
        setToolMode('bates');
        setBatesConfig({
          ...INITIAL_NORDIC_BATES_CONFIG,
          prefix: 'PLTF-',
          suffix: '',
          startNumber: 1,
          padding: 6,
          alignment: 'bottom-right',
          fontFamily: 'Helvetica',
          fontSize: 10,
          sanitizeMetadataOnExport: true,
        });
        setStatusMessage(
          'Sequential Bates Numbering ready — PLTF-000001 preset (6-digit padding, bottom-right).'
        );
      } else if (cleanPath === '/exhibit-sticker-pdf') {
        setActivePresetId(null);
        setToolMode('bates');
        setBatesConfig({
          ...INITIAL_NORDIC_BATES_CONFIG,
          prefix: 'EXHIBIT A-',
          suffix: '',
          startNumber: 1,
          padding: 4,
          alignment: 'top-right',
          fontFamily: 'Times-Roman',
          fontSize: 11,
          sanitizeMetadataOnExport: true,
        });
        setStatusMessage(
          'Court Exhibit Sticker preset ready — EXHIBIT A-0001 (top-right, Times Roman).'
        );
      } else if (cleanPath === '/strip-pdf-metadata' || cleanPath === '/sanitize-pdf-metadata') {
        setActivePresetId(null);
        setToolMode('metadata');
        setBatesConfig((prev) => ({ ...prev, sanitizeMetadataOnExport: true }));
        setStatusMessage(
          'Strip Metadata mode active — inspect and purge Document Info, XMP XML, annotations, and attachments.'
        );
      } else if (cleanPath === '/bates-stamp-pdf' || cleanPath === '/') {
        setActivePresetId(null);
        setToolMode('bates');
      } else if (presetMap[cleanPath]) {
        const activation = applyWorkflowPreset(presetMap[cleanPath], currentBates);
        setToolMode(activation.mode);
        setBatesConfig(activation.batesConfig);
        setRedactionCategory(activation.redactionCategory);
        setActivePresetId(activation.activePresetId);
        setStatusMessage(activation.statusBanner);
      }
    },
    []
  );

  const navigateToPath = useCallback(
    (targetPath: string) => {
      const rawPath = (targetPath.split(/[?#]/)[0] || '/').replace(/\/+$/, '').toLowerCase();
      const cleanPath = rawPath === '/index.html' || !rawPath ? '/' : rawPath;
      if (window.location.pathname !== cleanPath || window.location.search) {
        window.history.pushState({}, '', cleanPath);
      }
      applyRouteSeoMetadata(cleanPath);
      applyRouteWorkspaceConfig(cleanPath, batesConfig);
    },
    [applyRouteSeoMetadata, applyRouteWorkspaceConfig, batesConfig]
  );

  const handleReceivePdfFromEvidencePhotoPrep = useCallback(
    async (pdfBytes: Uint8Array, fileName: string) => {
      setIsProcessing(true);
      setErrorMessage(null);
      try {
        const proxy = await loadPdfJsDocument(pdfBytes);
        const handoffDoc: LoadedDocumentItem = {
          id: `evidence-photo-${Date.now()}`,
          name: fileName,
          sizeBytes: pdfBytes.byteLength,
          bytes: pdfBytes,
          pageCount: proxy.numPages,
        };
        setDocuments([handoffDoc]);
        setActiveDocIndex(0);
        setActivePresetId(null);
        setToolMode('bates');
        await hydrateActiveDocument(handoffDoc);
        navigateToPath('/');
        setStatusMessage(
          `Loaded "${fileName}" (${proxy.numPages} US Letter ${
            proxy.numPages === 1 ? 'page' : 'pages'
          }, EXIF & GPS stripped) into the workspace.`
        );
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to load generated Evidence Photo PDF into workspace.'
        );
      } finally {
        setIsProcessing(false);
      }
    },
    [hydrateActiveDocument, navigateToPath]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInfoModal(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const rawInitialPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    const candidatePath = rawInitialPath === '/index.html' || !rawInitialPath ? '/' : rawInitialPath;
    const path = isSupportedAppRoute(candidatePath) ? candidatePath : '/';
    if (window.location.pathname !== path && window.history?.replaceState) {
      window.history.replaceState({}, '', path + window.location.hash);
    }
    applyRouteSeoMetadata(path);
    applyRouteWorkspaceConfig(path, batesConfig);

    const handlePopState = () => {
      const rawNext = window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
      const nextPath = isSupportedAppRoute(rawNext) ? rawNext : '/';
      if (nextPath !== rawNext && window.history?.replaceState) {
        window.history.replaceState({}, '', nextPath);
      }
      applyRouteSeoMetadata(nextPath);
      applyRouteWorkspaceConfig(nextPath, INITIAL_NORDIC_BATES_CONFIG);
    };
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      revokeAllObjectUrls();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
          `Loaded "${loadedItems[0].name}" (${loadedItems[0].pageCount} ${
            loadedItems[0].pageCount === 1 ? 'page' : 'pages'
          }) locally in browser memory.`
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
    setStatusMessage('Cleared active PDF from memory. Select or drop another file.');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleActivateWorkspacePreset = async (
    presetId: WorkflowPresetId,
    options?: { keepCurrentRoute?: boolean }
  ) => {
    setErrorMessage(null);
    if (!options?.keepCurrentRoute) {
      const presetRouteById: Record<WorkflowPresetId, string> = {
        'court-exhibits': '/court-exhibits',
        'discovery-productions': '/discovery-productions',
        'redact-ssn-pii': '/redact-ssn-pii',
        'confidential-stamps': '/confidential-stamps',
        'financial-redaction': '/financial-redaction',
        'hipaa-medical': '/hipaa-medical-records',
      };
      const targetRoute = presetRouteById[presetId];
      if (targetRoute && window.location.pathname !== targetRoute) {
        window.history.pushState({}, '', targetRoute);
        applyRouteSeoMetadata(targetRoute);
      }
    }

    const activation = applyWorkflowPreset(presetId, batesConfig);
    setToolMode(activation.mode);
    setBatesConfig(activation.batesConfig);
    setRedactionCategory(activation.redactionCategory);
    setActivePresetId(activation.activePresetId);
    setStatusMessage(activation.statusBanner);

    let activeItems = extractedTextItems;
    let activeDoc = documents[activeDocIndex];

    if (!pdfProxy || !activeDoc) {
      setIsProcessing(true);
      try {
        const sampleBytes = await generateSampleLegalPdf();
        const proxy = await loadPdfJsDocument(sampleBytes);
        const [meta, items] = await Promise.all([
          extractPdfMetadata(sampleBytes),
          extractPdfTextItems(proxy),
        ]);
        activeDoc = {
          id: `sample-${Date.now()}`,
          name: 'Apex_Litigation_Bundle_4_Pages.pdf',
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
      } finally {
        setIsProcessing(false);
      }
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
    } else {
      setCurrentPage(1);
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
      `Pattern scan complete: ${autoMatches.length} matches staged (${combined.length} total redaction boxes).`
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
    setProgressText('Stamping multi-file discovery batch & generating certificate...');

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
        `Exported ${documents.length} batch PDFs (${totalBatchPages} pages, ${fullRange}) + Chain-of-Custody Certificate.`
      );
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
      setErrorMessage('Please select a PDF file or load the sample litigation bundle first.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      if (toolMode === 'bates') {
        setProgressText('Applying sequential Bates stamps locally...');
        const batchRanges = computeBatchBatesRanges(
          documents.map((d) => ({ name: d.name, pageCount: d.pageCount })),
          batesConfig
        );
        const startOffset =
          batchRanges[activeDocIndex]
            ? batchRanges[activeDocIndex].startSequence - batesConfig.startNumber
            : 0;

        const result = await exportBatesStampedPdf(activeDoc.bytes, batesConfig, startOffset);
        const outName = `bates_${result.firstStamp}_${activeDoc.name}`;
        triggerBrowserDownload(result.bytes, outName);

        if (batesConfig.sanitizeMetadataOnExport) {
          const postMeta = await extractPdfMetadata(result.bytes);
          setMetadataSnapshot(postMeta);
        }

        setStatusMessage(
          `Downloaded Bates-stamped PDF (${result.firstStamp} to ${result.lastStamp}).`
        );
      } else if (toolMode === 'redact') {
        const enabledBoxes = redactionBoxes.filter((b) => b.enabled);
        setProgressText(
          `Raster-flattening pages at ${redactionOptions.dpi} DPI and burning ${enabledBoxes.length} redactions...`
        );
        const result = await exportPermanentlyRedactedPdf(
          activeDoc.bytes,
          enabledBoxes,
          (page, total) => {
            setProgressText(
              `Burning redactions on page ${page} of ${total} (${redactionOptions.dpi} DPI)...`
            );
          },
          redactionOptions
        );

        const outName = `redacted_${redactionOptions.dpi}dpi_${activeDoc.name}`;
        triggerBrowserDownload(result.bytes, outName);

        const postMeta = await extractPdfMetadata(result.bytes);
        setMetadataSnapshot(postMeta);

        setStatusMessage(
          `Downloaded permanently redacted PDF (${result.appliedCount} boxes burned at ${redactionOptions.dpi} DPI; text layer & XMP stripped).`
        );
      } else {
        setProgressText('Sanitizing selected PDF metadata streams...');
        const sanitizedBytes = await exportSanitizedMetadataOnlyPdf(
          activeDoc.bytes,
          metadataOptions
        );
        const outName = `sanitized_${activeDoc.name}`;
        triggerBrowserDownload(sanitizedBytes, outName);

        const refreshedMeta = await extractPdfMetadata(sanitizedBytes);
        setMetadataSnapshot(refreshedMeta);
        setStatusMessage(`Downloaded sanitized PDF ("${outName}") with selected metadata purged.`);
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
  const liveFormattedBates = formatBatesLabel(
    batesConfig,
    currentDocBatchOffset + (currentPage - 1)
  );
  const liveStampColorHex = getStampColorHex(batesConfig.textColor);

  const isHomepage = currentRoutePath === '/';

  return (
    <div
      className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#09090B]"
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
      {/* Dynamic Route SEO Metadata, Canonical & Schema.org JSON-LD */}
      <SEOHead route={currentRoutePath} />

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

      {/* Top Navigation & Two-Column Legal Tools Mega-Menu */}
      <LegalHeader
        currentRoutePath={currentRoutePath}
        toolMode={toolMode}
        onNavigateToRoute={navigateToPath}
        onSelectHome={() => {
          navigateToPath('/');
          setToolMode('bates');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-16">
        <Suspense
          fallback={
            <div className="min-h-[420px] flex items-center justify-center text-sm text-zinc-600">
              Loading LegalBates workspace…
            </div>
          }
        >
          {isBatesBestPracticesRoute ? (
            <>
              <BatesBestPracticesGuidePage onNavigateToRoute={navigateToPath} />
              <RelatedLegalWorkflowsHub
                currentRoute={currentRoutePath}
                onNavigateToRoute={navigateToPath}
              />
            </>
          ) : activeGuideArticle ? (
            <>
              <GuideArticlePageView
                article={activeGuideArticle}
                onNavigateToRoute={navigateToPath}
              />
              <RelatedLegalWorkflowsHub
                currentRoute={currentRoutePath}
                onNavigateToRoute={navigateToPath}
              />
            </>
          ) : isAllUtilitiesRoute ? (
            <HtmlSitemapPage route={currentRoutePath} onNavigateToRoute={navigateToPath} />
          ) : currentRoutePath === '/about' ||
            currentRoutePath === '/privacy' ||
            currentRoutePath === '/terms' ||
            currentRoutePath === '/contact' ? (
            <>
              <ToolBreadcrumbs route={currentRoutePath} onNavigate={navigateToPath} />
              {(() => {
                const policySeo = getRouteSeoPageDefinition(currentRoutePath);
                return (
                  <section className="text-center max-w-4xl mx-auto mb-8">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium mb-3">
                      <span>{policySeo.heroBadge}</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-semibold text-zinc-950 tracking-tight">
                      {policySeo.h1}
                    </h1>
                    <p className="text-base text-zinc-600 mt-3 leading-relaxed">
                      {policySeo.subtitle}
                    </p>
                  </section>
                );
              })()}
              <ServiceRouteSeoSection
                route={currentRoutePath}
                onNavigateToRoute={navigateToPath}
              />
              <RelatedLegalWorkflowsHub
                currentRoute={currentRoutePath}
                onNavigateToRoute={navigateToPath}
              />
            </>
          ) : currentRoutePath === '/guides' ? (
            <>
              <GuidesTopicalHubView onNavigateToRoute={navigateToPath} />
              <RelatedLegalWorkflowsHub
                currentRoute={currentRoutePath}
                onNavigateToRoute={navigateToPath}
              />
            </>
          ) : comparisonRoute ? (
            <ComparisonLandingPage
              route={comparisonRoute}
              onNavigateToRoute={navigateToPath}
            />
          ) : isExhibitMergerRoute ? (
            <>
              <ExhibitMergerWorkspace
                onAppendAuditLog={appendAuditLog}
                onNavigateToRoute={navigateToPath}
              />
              <div className="mt-6">
                <ZeroUploadProofBadge compact onNavigateToRoute={navigateToPath} />
              </div>
              <HighIntentToolLandingSection
                route="/merge-court-exhibits"
                onNavigateToRoute={navigateToPath}
                proofAndTrustSlot={
                  <ProofAndTrustSection
                    route="/merge-court-exhibits"
                    onNavigateToRoute={navigateToPath}
                    hideComparisonImage
                  />
                }
              />
            </>
          ) : isEvidencePhotoPrepRoute ? (
            <>
              <EvidencePhotoPrepWorkspace
                onAppendAuditLog={appendAuditLog}
                onSendPdfToBatesStamper={handleReceivePdfFromEvidencePhotoPrep}
                onNavigateToRoute={navigateToPath}
              />
              <div className="mt-6">
                <ZeroUploadProofBadge compact onNavigateToRoute={navigateToPath} />
              </div>
              <ServiceRouteSeoSection
                route={currentRoutePath}
                onNavigateToRoute={navigateToPath}
              />
              <RelatedLegalWorkflowsHub
                currentRoute={currentRoutePath}
                onNavigateToRoute={navigateToPath}
              />
            </>
          ) : specializedToolRoute ? (
            <>
              <CourtFilingToolWorkspace
                route={specializedToolRoute}
                onAppendAuditLog={appendAuditLog}
                onNavigateToRoute={navigateToPath}
              />
              <div className="mt-6">
                <ZeroUploadProofBadge compact onNavigateToRoute={navigateToPath} />
              </div>
              {highIntentToolRoute ? (
                <HighIntentToolLandingSection
                  route={highIntentToolRoute}
                  onNavigateToRoute={navigateToPath}
                  proofAndTrustSlot={
                    <ProofAndTrustSection
                      route={highIntentToolRoute}
                      onNavigateToRoute={navigateToPath}
                      hideComparisonImage
                    />
                  }
                />
              ) : (
                <>
                  <ServiceRouteSeoSection
                    route={currentRoutePath}
                    onNavigateToRoute={navigateToPath}
                  />
                  <RelatedLegalWorkflowsHub
                    currentRoute={currentRoutePath}
                    onNavigateToRoute={navigateToPath}
                  />
                </>
              )}
            </>
          ) : (
            <>
              {!isHomepage && (
                <ToolBreadcrumbs route={currentRoutePath} onNavigate={navigateToPath} />
              )}

              {/* Compact Editorial Header */}
              {isMedicalRedactionToolRoute ? (
                <MedicalRecordsRedactionHero
                  onScrollToWorkspace={() => {
                    document
                      .getElementById('workspace')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  onNavigateToRoute={navigateToPath}
                />
              ) : (
                <section className="max-w-4xl mx-auto text-center mb-7">
                  {isHomepage ? (
                    <>
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-medium mb-4">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                        <span>100% Client-Side Execution · No Files Leave Your Device</span>
                      </div>
                      <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold text-zinc-950 tracking-tight leading-[1.12]">
                        Bates Stamp, Redact &amp; Sanitize Legal PDFs in Your Browser.
                      </h1>
                      <p className="text-sm sm:text-base text-zinc-600 mt-3 max-w-3xl mx-auto leading-relaxed">
                        Court-ready Bates numbering, permanent 300-DPI burn-in redaction, and deep metadata removal powered locally via pdf-lib and HTML5 Canvas.
                      </p>
                    </>
                  ) : (
                    (() => {
                      const activeRouteSeo = getRouteSeoPageDefinition(currentRoutePath);
                      return (
                        <>
                          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium mb-3">
                            <span>{activeRouteSeo.heroBadge}</span>
                          </div>
                          <h1 className="text-3xl sm:text-4xl font-semibold text-zinc-950 tracking-tight">
                            {activeRouteSeo.h1}
                          </h1>
                          <p className="text-sm sm:text-base text-zinc-600 mt-3 leading-relaxed">
                            {activeRouteSeo.subtitle}
                          </p>
                        </>
                      );
                    })()
                  )}

                  {/* Status, Progress & Error Notification Banner */}
                  {(errorMessage || progressText || statusMessage) && (
                    <div className="mt-5 max-w-3xl mx-auto space-y-2 text-left">
                      {errorMessage && (
                        <div
                          role="alert"
                          className="flex items-center justify-between gap-3 px-4 py-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-900"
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
                          className="flex items-center gap-2.5 px-4 py-2.5 bg-zinc-100 border border-zinc-300 rounded-xl text-xs text-zinc-900 font-medium"
                        >
                          <span className="font-mono uppercase tracking-wider text-zinc-950">
                            Processing:
                          </span>
                          <span>{progressText}</span>
                        </div>
                      )}

                      {statusMessage && (
                        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-xs text-zinc-700 shadow-2xs">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                            <span
                              data-testid="workspace-status-banner"
                              className="font-medium text-zinc-900"
                            >
                              {statusMessage}
                            </span>
                          </div>

                          {lastDownloadUrl && lastDownloadFilename && (
                            <a
                              href={lastDownloadUrl}
                              download={lastDownloadFilename}
                              title={`Download ${lastDownloadFilename}`}
                              className="inline-flex items-center gap-1.5 font-semibold text-zinc-950 underline underline-offset-2 whitespace-nowrap"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download {lastDownloadFilename}</span>
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              )}

              {/* Unified Two-Column Interactive Workspace Container */}
              <section
                id="workspace"
                aria-label="PDF Processing Workspace"
                className="scroll-mt-20"
              >
                <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                  {/* LEFT COLUMN (7/12): Document Stage & Dropzone */}
                  <div className="lg:col-span-7 flex flex-col min-w-0">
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
                      redactionOptions={redactionOptions}
                      metadataSnapshot={metadataSnapshot}
                      isDragOver={isDragOver}
                      isProcessing={isProcessing}
                      onAddManualRedactionBox={(newBox) => {
                        const boxWithId: RedactionBox = {
                          ...newBox,
                          id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                        };
                        setRedactionBoxes((prev) => [...prev, boxWithId]);
                        setStatusMessage(
                          `Added redaction box on Page ${newBox.page}.`
                        );
                      }}
                      onRemoveRedactionBox={(id) =>
                        setRedactionBoxes((prev) => prev.filter((b) => b.id !== id))
                      }
                      onUndoRedactionBox={() =>
                        setRedactionBoxes((prev) => prev.slice(0, -1))
                      }
                      onClearPageRedactionBoxes={(page) =>
                        setRedactionBoxes((prev) => prev.filter((b) => b.page !== page))
                      }
                      onResetFile={handleTryAnotherFile}
                      onTriggerFileUpload={() => fileInputRef.current?.click()}
                      onLoadSamplePdf={() => handleLoadSamplePdf('ssn_pii')}
                    />
                  </div>

                  {/* RIGHT COLUMN (5/12): Segmented Mode Panel */}
                  <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-zinc-200 bg-zinc-50/50 flex flex-col justify-between min-w-0">
                    <div className="p-5 sm:p-6 space-y-5 flex-1">
                      {/* Top Segmented Tabs */}
                      <div
                        role="tablist"
                        aria-label="Legal PDF Processing Mode"
                        className="grid grid-cols-3 p-1 bg-zinc-200/70 rounded-xl gap-1"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={toolMode === 'bates'}
                          onClick={() => setToolMode('bates')}
                          className={`px-2.5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                            toolMode === 'bates'
                              ? 'bg-white text-zinc-950 shadow-2xs'
                              : 'text-zinc-700 hover:text-zinc-950'
                          }`}
                        >
                          Bates Stamp
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={toolMode === 'redact'}
                          onClick={() => setToolMode('redact')}
                          className={`px-2.5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                            toolMode === 'redact'
                              ? 'bg-white text-zinc-950 shadow-2xs'
                              : 'text-zinc-700 hover:text-zinc-950'
                          }`}
                        >
                          Permanent Redact
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={toolMode === 'metadata'}
                          onClick={() => setToolMode('metadata')}
                          className={`px-2.5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                            toolMode === 'metadata'
                              ? 'bg-white text-zinc-950 shadow-2xs'
                              : 'text-zinc-700 hover:text-zinc-950'
                          }`}
                        >
                          Strip Metadata
                        </button>
                      </div>

                      {/* TAB 1: BATES STAMP CONTROLS ONLY */}
                      {toolMode === 'bates' && (
                        <div className="space-y-5" role="tabpanel" aria-label="Bates Stamp Controls">
                          {/* Quick Preset Selector Pills */}
                          <div>
                            <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 mb-2">
                              Quick Presets
                            </span>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setActivePresetId('court-exhibits');
                                  setBatesConfig((prev) => ({
                                    ...prev,
                                    prefix: 'EXHIBIT-A-',
                                    suffix: '',
                                    startNumber: 1,
                                    padding: 4,
                                    alignment: 'top-right',
                                    fontFamily: 'Times-Roman',
                                    textColor: 'black',
                                    batchMode: false,
                                  }));
                                  setStatusMessage('Applied Court Exhibit preset (EXHIBIT-A-0001).');
                                }}
                                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                                  activePresetId === 'court-exhibits'
                                    ? 'bg-zinc-950 text-white border-zinc-950'
                                    : 'bg-white text-zinc-800 border-zinc-200 hover:border-zinc-400'
                                }`}
                              >
                                Court Exhibit
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActivePresetId('discovery-productions');
                                  setBatesConfig((prev) => ({
                                    ...prev,
                                    prefix: 'PROD-',
                                    suffix: '',
                                    startNumber: 1,
                                    padding: 7,
                                    alignment: 'bottom-right',
                                    fontFamily: 'Helvetica',
                                    textColor: 'black',
                                    batchMode: true,
                                  }));
                                  setStatusMessage('Applied Discovery Production preset (PROD-0000001).');
                                }}
                                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                                  activePresetId === 'discovery-productions'
                                    ? 'bg-zinc-950 text-white border-zinc-950'
                                    : 'bg-white text-zinc-800 border-zinc-200 hover:border-zinc-400'
                                }`}
                              >
                                Discovery Production
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleActivateWorkspacePreset('hipaa-medical', {
                                    keepCurrentRoute: true,
                                  })
                                }
                                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                                  activePresetId === 'hipaa-medical'
                                    ? 'bg-zinc-950 text-white border-zinc-950'
                                    : 'bg-white text-zinc-800 border-zinc-200 hover:border-zinc-400'
                                }`}
                              >
                                HIPAA PHI
                              </button>
                            </div>
                          </div>

                          {/* Prefix & Suffix */}
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label
                                htmlFor="bates-prefix-input"
                                className="block text-xs font-medium text-zinc-700 mb-1.5"
                              >
                                Prefix
                              </label>
                              <input
                                id="bates-prefix-input"
                                type="text"
                                value={batesConfig.prefix}
                                onChange={(e) =>
                                  setBatesConfig((prev) => ({ ...prev, prefix: e.target.value }))
                                }
                                placeholder="EXH-"
                                className="w-full px-3 py-2 text-sm font-mono bg-white border border-zinc-200 rounded-xl text-zinc-950 focus:outline-none focus:border-zinc-950"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="bates-suffix-input"
                                className="block text-xs font-medium text-zinc-700 mb-1.5"
                              >
                                Suffix
                              </label>
                              <input
                                id="bates-suffix-input"
                                type="text"
                                value={batesConfig.suffix}
                                onChange={(e) =>
                                  setBatesConfig((prev) => ({ ...prev, suffix: e.target.value }))
                                }
                                placeholder="-CONF"
                                className="w-full px-3 py-2 text-sm font-mono bg-white border border-zinc-200 rounded-xl text-zinc-950 focus:outline-none focus:border-zinc-950"
                              />
                            </div>
                          </div>

                          {/* Start Number & Zero-Padding (3-8) + Live Formatted Preview */}
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label
                                htmlFor="bates-start-number"
                                className="block text-xs font-medium text-zinc-700 mb-1.5"
                              >
                                Start Number
                              </label>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  aria-label="Decrease Start Number"
                                  onClick={() =>
                                    setBatesConfig((prev) => ({
                                      ...prev,
                                      startNumber: Math.max(1, prev.startNumber - 1),
                                    }))
                                  }
                                  className="w-9 h-9 flex items-center justify-center border border-zinc-200 rounded-xl bg-white text-zinc-800 hover:bg-zinc-100 transition-colors shrink-0"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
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
                                  className="w-full h-9 text-center text-sm font-mono tabular-nums bg-white border border-zinc-200 rounded-xl text-zinc-950 focus:outline-none focus:border-zinc-950"
                                />
                                <button
                                  type="button"
                                  aria-label="Increase Start Number"
                                  onClick={() =>
                                    setBatesConfig((prev) => ({
                                      ...prev,
                                      startNumber: prev.startNumber + 1,
                                    }))
                                  }
                                  className="w-9 h-9 flex items-center justify-center border border-zinc-200 rounded-xl bg-white text-zinc-800 hover:bg-zinc-100 transition-colors shrink-0"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div>
                              <label
                                htmlFor="bates-padding-select"
                                className="block text-xs font-medium text-zinc-700 mb-1.5"
                              >
                                Zero-Padding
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
                                className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-white border border-zinc-200 rounded-xl text-zinc-950 focus:outline-none focus:border-zinc-950"
                              >
                                {[3, 4, 5, 6, 7, 8].map((digits) => (
                                  <option key={digits} value={digits}>
                                    {digits} digits
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {/* Live Formatted Preview Strip */}
                          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white border border-zinc-200">
                            <span className="text-xs font-medium text-zinc-600">
                              Live Formatted Preview
                            </span>
                            <span
                              data-testid="panel-bates-preview"
                              className="font-mono text-sm font-semibold tabular-nums"
                              style={{ color: liveStampColorHex }}
                            >
                              {liveFormattedBates}
                            </span>
                          </div>

                          {/* Position 6-Point Grid */}
                          <div>
                            <span className="block text-xs font-medium text-zinc-700 mb-2">
                              Stamp Position
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {ALIGNMENT_OPTIONS.map((opt) => (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() =>
                                    setBatesConfig((prev) => ({ ...prev, alignment: opt.value }))
                                  }
                                  className={`px-2 py-2 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap ${
                                    batesConfig.alignment === opt.value
                                      ? 'bg-zinc-950 text-white border-zinc-950'
                                      : 'bg-white text-zinc-800 border-zinc-200 hover:bg-zinc-100'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Font & Text Color */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label
                                htmlFor="bates-font-family"
                                className="block text-xs font-medium text-zinc-700 mb-1.5"
                              >
                                Font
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
                                className="w-full h-9 px-3 text-xs font-medium bg-white border border-zinc-200 rounded-xl text-zinc-950 focus:outline-none focus:border-zinc-950"
                              >
                                {FONT_FAMILY_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <span className="block text-xs font-medium text-zinc-700 mb-1.5">
                                Text Color
                              </span>
                              <div className="grid grid-cols-3 gap-1.5">
                                {STAMP_COLOR_OPTIONS.map((opt) => {
                                  const isSelected = (batesConfig.textColor || 'black') === opt.value;
                                  return (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      onClick={() =>
                                        setBatesConfig((prev) => ({ ...prev, textColor: opt.value }))
                                      }
                                      className={`inline-flex items-center justify-center gap-1.5 h-9 px-2 text-xs font-medium rounded-xl border transition-colors ${
                                        isSelected
                                          ? 'bg-zinc-950 text-white border-zinc-950'
                                          : 'bg-white text-zinc-800 border-zinc-200 hover:bg-zinc-100'
                                      }`}
                                    >
                                      <span
                                        className="w-2.5 h-2.5 rounded-full border border-white/60 shrink-0"
                                        style={{ backgroundColor: opt.swatch }}
                                        aria-hidden="true"
                                      />
                                      <span>{opt.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>

                          {/* Multi-File Batch Queue (when batch mode or multiple files loaded) */}
                          {(batesConfig.batchMode || documents.length > 1) && (
                            <div className="p-3.5 bg-white border border-zinc-200 rounded-xl space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                                  <Layers className="w-3.5 h-3.5 text-zinc-700" />
                                  <span>Discovery Batch ({documents.length})</span>
                                </span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={handleAddSupplementalBatchVolume}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-800 hover:underline whitespace-nowrap"
                                  >
                                    <FilePlus2 className="w-3.5 h-3.5" />
                                    <span>+ Vol. II</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-950 hover:underline whitespace-nowrap"
                                  >
                                    <Upload className="w-3.5 h-3.5" />
                                    <span>Add PDF</span>
                                  </button>
                                </div>
                              </div>

                              {batchRanges.length > 0 && (
                                <div className="space-y-1.5 max-h-28 overflow-y-auto">
                                  {batchRanges.map((range, idx) => (
                                    <button
                                      key={documents[idx]?.id || idx}
                                      type="button"
                                      onClick={() => {
                                        setActiveDocIndex(idx);
                                        hydrateActiveDocument(documents[idx]);
                                      }}
                                      className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded-lg border text-left transition-colors ${
                                        idx === activeDocIndex
                                          ? 'bg-zinc-100 border-zinc-900 font-semibold text-zinc-950'
                                          : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                                      }`}
                                    >
                                      <span className="truncate max-w-[155px]">{range.fileName}</span>
                                      <span className="font-mono tabular-nums text-[11px] text-zinc-900 shrink-0">
                                        {range.firstStamp} → {range.lastStamp}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              )}

                              {documents.length > 1 && (
                                <button
                                  type="button"
                                  onClick={handleExportBatchProductionWithCertificate}
                                  disabled={isProcessing}
                                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-950 bg-zinc-100 hover:bg-zinc-200 border border-zinc-300 rounded-lg transition-colors whitespace-nowrap"
                                >
                                  <FileBadge className="w-3.5 h-3.5" />
                                  <span>Export All {documents.length} Batch PDFs + Certificate</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* TAB 2: PERMANENT REDACT CONTROLS ONLY */}
                      {toolMode === 'redact' && (
                        <div className="space-y-5" role="tabpanel" aria-label="Permanent Redact Controls">
                          {/* Instruction Helper */}
                          <div className="rounded-xl bg-white border border-zinc-200 px-3.5 py-3 text-xs text-zinc-700 leading-relaxed">
                            <span className="font-semibold text-zinc-950">Interactive Canvas: </span>
                            Click &amp; drag on the document preview to draw permanent burn-in redaction boxes, or run an automated PII scan below.
                          </div>

                          {/* Rasterization DPI Selector */}
                          <div>
                            <span className="block text-xs font-medium text-zinc-700 mb-2">
                              Rasterization DPI
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {DPI_OPTIONS.map((opt) => (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() =>
                                    setRedactionOptions((prev) => ({ ...prev, dpi: opt.value }))
                                  }
                                  className={`px-2 py-2 text-xs font-medium border rounded-xl transition-colors text-center leading-tight ${
                                    redactionOptions.dpi === opt.value
                                      ? 'bg-zinc-950 text-white border-zinc-950'
                                      : 'bg-white text-zinc-800 border-zinc-200 hover:bg-zinc-100'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Redaction Fill Color & Code Label */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <span className="block text-xs font-medium text-zinc-700 mb-1.5">
                                Redaction Fill Color
                              </span>
                              <div className="grid grid-cols-2 gap-1.5">
                                {(
                                  [
                                    { value: '#000000' as RedactionFillColor, label: 'Blackout' },
                                    { value: '#FFFFFF' as RedactionFillColor, label: 'Whiteout' },
                                  ]
                                ).map((opt) => (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() =>
                                      setRedactionOptions((prev) => ({
                                        ...prev,
                                        fillColor: opt.value,
                                      }))
                                    }
                                    className={`inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-medium border rounded-xl transition-colors ${
                                      redactionOptions.fillColor === opt.value
                                        ? 'bg-zinc-950 text-white border-zinc-950'
                                        : 'bg-white text-zinc-800 border-zinc-200 hover:bg-zinc-100'
                                    }`}
                                  >
                                    <span
                                      className="w-3 h-3 rounded-xs border border-zinc-400 shrink-0"
                                      style={{ backgroundColor: opt.value }}
                                      aria-hidden="true"
                                    />
                                    <span>{opt.label}</span>
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div>
                              <label
                                htmlFor="redaction-code-select"
                                className="block text-xs font-medium text-zinc-700 mb-1.5"
                              >
                                Redaction Code Label
                              </label>
                              <select
                                id="redaction-code-select"
                                value={redactionOptions.codeLabel}
                                onChange={(e) =>
                                  setRedactionOptions((prev) => ({
                                    ...prev,
                                    codeLabel: e.target.value as RedactionCodeLabel,
                                  }))
                                }
                                className="w-full h-9 px-3 text-xs font-mono bg-white border border-zinc-200 rounded-xl text-zinc-950 focus:outline-none focus:border-zinc-950"
                              >
                                {REDACTION_CODE_OPTIONS.map((code) => (
                                  <option key={code} value={code}>
                                    {code}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {/* Automated Pattern Scan Bar */}
                          <div>
                            <label
                              htmlFor="redaction-category-select"
                              className="block text-xs font-medium text-zinc-700 mb-1.5"
                            >
                              Auto-Detect Sensitive Patterns
                            </label>
                            <div className="flex gap-2">
                              <select
                                id="redaction-category-select"
                                value={redactionCategory}
                                onChange={(e) => {
                                  const nextCat = e.target.value as RedactionCategory;
                                  setRedactionCategory(nextCat);
                                  if (extractedTextItems.length > 0) {
                                    handleRunRedactionPatternScan(nextCat);
                                  }
                                }}
                                className="flex-1 h-9 px-3 text-xs bg-white border border-zinc-200 rounded-xl text-zinc-950 focus:outline-none focus:border-zinc-950"
                              >
                                <option value="ssn_pii">SSN, Aadhaar, Emails &amp; Phones</option>
                                <option value="financial">Financial (Account, ABA, SWIFT, IBAN)</option>
                                <option value="hipaa">HIPAA Safe Harbor 18 PHI</option>
                                <option value="custom">Custom Keywords / Regex</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => handleRunRedactionPatternScan()}
                                disabled={!activeDoc}
                                className="inline-flex items-center gap-1.5 px-3 h-9 text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-900 disabled:bg-zinc-300 disabled:text-zinc-600 rounded-xl transition-colors whitespace-nowrap shrink-0"
                              >
                                <ScanSearch className="w-3.5 h-3.5" />
                                <span>Scan</span>
                              </button>
                            </div>
                            {redactionCategory === 'custom' && (
                              <div className="grid grid-cols-2 gap-2 mt-2">
                                <input
                                  type="text"
                                  value={keywordsCsv}
                                  onChange={(e) => setKeywordsCsv(e.target.value)}
                                  placeholder="Keywords (CSV)"
                                  aria-label="Redaction Keywords CSV"
                                  className="px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg text-zinc-950"
                                />
                                <input
                                  type="text"
                                  value={customRegex}
                                  onChange={(e) => setCustomRegex(e.target.value)}
                                  placeholder="Regex e.g. \bCASE-\d+\b"
                                  aria-label="Custom Redaction Regex"
                                  className="px-2.5 py-1.5 text-xs font-mono bg-white border border-zinc-200 rounded-lg text-zinc-950"
                                />
                              </div>
                            )}
                          </div>

                          {/* Active Redaction List */}
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-semibold text-zinc-900 font-mono tabular-nums">
                                Active Redactions ({enabledRedactionCount}/{redactionBoxes.length})
                              </span>
                              {redactionBoxes.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setRedactionBoxes([])}
                                  className="text-xs font-medium text-zinc-700 hover:text-red-700 underline underline-offset-2"
                                >
                                  Clear All
                                </button>
                              )}
                            </div>

                            <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-200 max-h-48 overflow-y-auto bg-white">
                              {redactionBoxes.length === 0 ? (
                                <div className="p-4 text-center text-xs text-zinc-600">
                                  No redaction boxes staged yet. Draw on the preview canvas or click Scan.
                                </div>
                              ) : (
                                redactionBoxes.map((box) => (
                                  <div
                                    key={box.id}
                                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-zinc-50 transition-colors"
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
                                        className="rounded border-zinc-300 accent-zinc-950"
                                      />
                                      <div className="truncate">
                                        <span className="font-medium text-zinc-900">{box.label}: </span>
                                        <span className="font-mono text-zinc-700">{box.matchedText}</span>
                                      </div>
                                    </label>

                                    <div className="flex items-center gap-2 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => setCurrentPage(box.page)}
                                        className="font-mono text-[11px] text-zinc-700 hover:text-zinc-950 underline tabular-nums"
                                      >
                                        P.{box.page}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setRedactionBoxes((prev) =>
                                            prev.filter((i) => i.id !== box.id)
                                          )
                                        }
                                        aria-label={`Remove redaction ${box.matchedText}`}
                                        className="text-zinc-600 hover:text-red-700"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 3: STRIP METADATA CONTROLS ONLY */}
                      {toolMode === 'metadata' && (
                        <div className="space-y-5" role="tabpanel" aria-label="Strip Metadata Controls">
                          {/* Checklist Toggles */}
                          <div className="space-y-2.5">
                            <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                              Sanitization Checklist
                            </span>

                            {(
                              [
                                {
                                  key: 'stripDocumentInfo' as const,
                                  title: 'Document Info Dictionary (Author, Title, Creator, Producer)',
                                  detail: 'Clears /Author, /Title, /Subject, /Keywords, /Creator, /Producer & dates.',
                                },
                                {
                                  key: 'stripXmp' as const,
                                  title: 'XMP XML Metadata Streams',
                                  detail: 'Deletes embedded /Metadata XML & /PieceInfo application trees.',
                                },
                                {
                                  key: 'stripAnnotations' as const,
                                  title: 'Hidden Annotations & Comments',
                                  detail: 'Purges page /Annots review notes, sticky comments & markup.',
                                },
                                {
                                  key: 'stripAttachments' as const,
                                  title: 'Embedded File Attachments',
                                  detail: 'Removes /EmbeddedFiles payloads attached inside the PDF catalog.',
                                },
                              ]
                            ).map((item) => (
                              <label
                                key={item.key}
                                className="flex items-start gap-3 p-3 rounded-xl bg-white border border-zinc-200 cursor-pointer hover:border-zinc-400 transition-colors"
                              >
                                <input
                                  type="checkbox"
                                  checked={metadataOptions[item.key]}
                                  onChange={(e) =>
                                    setMetadataOptions((prev) => ({
                                      ...prev,
                                      [item.key]: e.target.checked,
                                    }))
                                  }
                                  className="mt-0.5 w-4 h-4 rounded border-zinc-300 accent-zinc-950 shrink-0"
                                />
                                <span className="min-w-0">
                                  <span className="block text-xs font-semibold text-zinc-950">
                                    {item.title}
                                  </span>
                                  <span className="block text-[11px] text-zinc-600 mt-0.5">
                                    {item.detail}
                                  </span>
                                </span>
                              </label>
                            ))}
                          </div>

                          {/* Live Detected Metadata Preview Table */}
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-600">
                                Detected PDF Metadata
                              </span>
                              {forensicReport && (
                                <span
                                  className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full border ${
                                    forensicReport.isClean
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : 'bg-zinc-100 text-zinc-800 border-zinc-300'
                                  }`}
                                >
                                  {forensicReport.isClean
                                    ? 'Clean'
                                    : `${forensicReport.exposedFields.length} exposed`}
                                </span>
                              )}
                            </div>

                            {metadataSnapshot ? (
                              <div className="border border-zinc-200 rounded-xl bg-white overflow-hidden">
                                <table className="w-full text-xs">
                                  <tbody className="divide-y divide-zinc-200">
                                    {[
                                      { label: 'Title', value: metadataSnapshot.title },
                                      { label: 'Author', value: metadataSnapshot.author },
                                      { label: 'Creator', value: metadataSnapshot.creator },
                                      { label: 'Producer', value: metadataSnapshot.producer },
                                      { label: 'Created', value: metadataSnapshot.creationDate },
                                      {
                                        label: 'XMP Stream',
                                        value: metadataSnapshot.hasXmpStream ? 'Present' : 'None',
                                      },
                                      {
                                        label: 'Annotations',
                                        value: String(metadataSnapshot.annotationCount ?? 0),
                                      },
                                      {
                                        label: 'Attachments',
                                        value: String(metadataSnapshot.attachmentCount ?? 0),
                                      },
                                    ].map((row) => (
                                      <tr key={row.label}>
                                        <th
                                          scope="row"
                                          className="py-2 px-3 text-left font-medium text-zinc-600 bg-zinc-50/70 w-28"
                                        >
                                          {row.label}
                                        </th>
                                        <td className="py-2 px-3 font-mono text-zinc-900 truncate max-w-[210px]">
                                          {row.value}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            ) : (
                              <div className="p-4 rounded-xl border border-zinc-200 bg-white text-center text-xs text-zinc-600">
                                Load a PDF or click &ldquo;Load Sample Litigation Bundle&rdquo; to inspect embedded metadata fields.
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Quick Links to Dedicated Legal Tool Routes */}
                      <div className="pt-4 border-t border-zinc-200">
                        <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-600 mb-2.5">
                          Dedicated Legal Tool Workspaces
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                          {WORKSPACE_DEDICATED_TOOL_LINKS.map((link) => (
                            <a
                              key={link.route}
                              href={link.route}
                              title={link.title}
                              onClick={(e) => {
                                e.preventDefault();
                                navigateToPath(link.route);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="group flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 hover:border-blue-300 hover:bg-blue-50/40 hover:text-blue-700 transition-colors"
                            >
                              <span className="inline-flex items-center gap-1.5 min-w-0">
                                <span className="text-blue-700 shrink-0">
                                  {renderMegaMenuIcon(link.icon, 'w-3.5 h-3.5')}
                                </span>
                                <span className="truncate">{link.label}</span>
                              </span>
                              <ArrowUpRight
                                className="w-3 h-3 text-zinc-500 group-hover:text-blue-700 shrink-0"
                                aria-hidden="true"
                              />
                            </a>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Sticky Bottom Action Area inside Right Panel */}
                    <div className="sticky bottom-0 bg-white/95 backdrop-blur border-t border-zinc-200 p-5 space-y-2.5">
                      <button
                        type="button"
                        onClick={handleExportCurrentWorkflow}
                        disabled={!activeDoc || isProcessing}
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-zinc-950 hover:bg-zinc-900 disabled:bg-zinc-200 disabled:text-zinc-600 disabled:cursor-not-allowed rounded-xl transition-colors whitespace-nowrap"
                      >
                        {isProcessing ? (
                          <span>Processing locally…</span>
                        ) : toolMode === 'metadata' ? (
                          <>
                            <FileCheck2 className="w-4 h-4" />
                            <span>Sanitize Metadata &amp; Download PDF</span>
                          </>
                        ) : toolMode === 'redact' ? (
                          <>
                            <Download className="w-4 h-4" />
                            <span>Burn-In Redactions &amp; Download PDF</span>
                          </>
                        ) : (
                          <>
                            <Download className="w-4 h-4" />
                            <span>Apply Bates Stamp &amp; Download PDF</span>
                          </>
                        )}
                      </button>

                      <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-600">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>Processed 100% in browser RAM · Zero watermarks</span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* BELOW-THE-FOLD EDITORIAL SECTIONS */}
              {isHomepage ? (
                <NordicEditorialHomeSections onNavigateToRoute={navigateToPath} />
              ) : (
                <>
                  {isMedicalRedactionToolRoute && (
                    <MedicalRecordsRedactionLandingSection
                      onScrollToWorkspace={() => {
                        document
                          .getElementById('workspace')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      onNavigateToRoute={navigateToPath}
                    />
                  )}

                  {highIntentToolRoute && (
                    <HighIntentToolLandingSection
                      route={highIntentToolRoute}
                      onNavigateToRoute={navigateToPath}
                      proofAndTrustSlot={
                        <ProofAndTrustSection
                          route={highIntentToolRoute}
                          onNavigateToRoute={navigateToPath}
                          hideComparisonImage
                        />
                      }
                    />
                  )}

                  {highIntentPresetRoute && (
                    <HighIntentPresetWorkflowSection route={highIntentPresetRoute} />
                  )}

                  {!isMedicalRedactionToolRoute && !highIntentToolRoute && (
                    <ServiceRouteSeoSection
                      route={currentRoutePath}
                      onNavigateToRoute={navigateToPath}
                    />
                  )}

                  {!isMedicalRedactionToolRoute && !highIntentToolRoute && (
                    <CommonWorkflowsSection
                      activePresetId={activePresetId}
                      onActivatePreset={(presetId) => handleActivateWorkspacePreset(presetId)}
                    />
                  )}

                  {!highIntentToolRoute && (
                    <RelatedLegalWorkflowsHub
                      currentRoute={currentRoutePath}
                      onNavigateToRoute={navigateToPath}
                    />
                  )}

                  {!isMedicalRedactionToolRoute && !highIntentToolRoute && (
                    <LegalGuidesAndFaqSection
                      currentRoute={currentRoutePath}
                      onNavigateToRoute={navigateToPath}
                    />
                  )}
                </>
              )}
            </>
          )}
        </Suspense>
      </main>

      {/* Info Modal for Privacy / Terms / About / Contact */}
      {infoModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-2xs flex items-center justify-center p-6"
        >
          <div className="bg-white border border-zinc-200 rounded-2xl max-w-2xl w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <h3 className="text-lg font-semibold text-zinc-950">
                {infoModal === 'privacy' && 'Privacy Policy & Zero-Upload Security Guarantee'}
                {infoModal === 'terms' && 'Terms of Use & Practitioner Verification Standards'}
                {infoModal === 'about' && 'About LegalBates'}
                {infoModal === 'contact' && 'Contact LegalBates'}
              </h3>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                aria-label="Close modal"
                className="p-1 text-zinc-600 hover:text-zinc-950 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-sm text-zinc-600 leading-relaxed space-y-3 max-h-[60vh] overflow-y-auto">
              <p>
                Every LegalBates Bates stamping, 300-DPI HTML5 Canvas redaction, and metadata scrubbing operation runs strictly inside your local browser memory via pdf-lib and pdfjs-dist with zero server uploads.
              </p>
            </div>
            <div className="pt-2 flex items-center justify-between border-t border-zinc-200">
              <a
                href={`/${infoModal}`}
                title={getDescriptiveLinkTitle(`/${infoModal}`)}
                onClick={(e) => {
                  e.preventDefault();
                  const target = `/${infoModal}`;
                  setInfoModal(null);
                  navigateToPath(target);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-xs font-semibold text-zinc-950 underline"
              >
                Read full {infoModal} page →
              </a>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="px-4 py-2 text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-900 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Workbox Offline Status Banner */}
      <OfflineIndicator />

      {/* Focused 4-Column Minimalist Legal Footer */}
      <footer className="border-t border-zinc-200 bg-white pt-12 pb-8 px-4 sm:px-6">
        <div className="max-w-[1360px] mx-auto text-xs text-zinc-600">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-10">
            {/* Column 1: LegalBates Brand Summary */}
            <div className="space-y-3.5">
              <a
                href="/"
                title="LegalBates Home"
                aria-label="LegalBates Home"
                onClick={(e) => {
                  e.preventDefault();
                  navigateToPath('/');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-950 tracking-tight"
              >
                <span className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                  <Scale className="w-3.5 h-3.5 stroke-[2]" />
                </span>
                <span>LegalBates</span>
              </a>
              <p className="text-xs text-zinc-600 leading-relaxed max-w-xs">
                Client-side legal PDF Bates stamping, permanent 300-DPI burn-in redaction, and metadata sanitization built for zero-upload litigation workflows.
              </p>
              <div
                aria-label="LegalBates Social Media Profiles"
                className="flex items-center gap-2 pt-1"
              >
                <a
                  href="https://www.instagram.com/legalpdftools/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LegalBates on Instagram"
                  title="LegalBates on Instagram"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 hover:text-zinc-950 hover:border-zinc-400 hover:bg-white transition-colors"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </a>
                <a
                  href="https://www.linkedin.com/company/legal-pdf-tools"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LegalBates on LinkedIn"
                  title="LegalBates on LinkedIn"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 hover:text-zinc-950 hover:border-zinc-400 hover:bg-white transition-colors"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                  </svg>
                </a>
                <a
                  href="https://www.facebook.com/profile.php?id=61597376314108"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LegalBates on Facebook"
                  title="LegalBates on Facebook"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 hover:text-zinc-950 hover:border-zinc-400 hover:bg-white transition-colors"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </a>
                <a
                  href="https://youtube.com/shorts/How2JmGHaRA?feature=share"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LegalBates on YouTube"
                  title="LegalBates on YouTube"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 hover:text-zinc-950 hover:border-zinc-400 hover:bg-white transition-colors"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </a>
              </div>
              <div className="pt-1">
                <a
                  href="https://postyourstartup.com/startup/legalbates?ref=badge"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="LegalBates Featured on PostYourStartup"
                  aria-label="LegalBates Featured on PostYourStartup"
                >
                  <img src="https://postyourstartup.com/api/badge/legalbates?theme=light" alt="Featured on PostYourStartup" width="212" height="55" />
                </a>
              </div>
            </div>

            {/* Column 2: Core Legal Tools */}
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-950 mb-3">
                Core Legal Tools
              </h2>
              <ul className="space-y-2.5">
                {[
                  { label: 'Bates Stamping', route: '/bates-stamp-pdf', title: 'Bates Stamp PDF Tool' },
                  { label: 'Sequential Bates Numbering', route: '/bates-numbering', title: 'Free Bates Numbering Tool' },
                  { label: 'Permanent PDF Redact (300 DPI)', route: '/redact-pdf', title: 'Redact PDF Client-Side' },
                  { label: 'Strip PDF Metadata & XMP', route: '/sanitize-pdf-metadata', title: 'Sanitize PDF Metadata' },
                  { label: 'Court Exhibit Merger', route: '/merge-court-exhibits', title: 'Merge Court Exhibits' },
                  { label: 'Evidence Photo EXIF Stripper', route: '/evidence-photo-prep', title: 'Evidence Photo Prep Tool' },
                ].map((item) => (
                  <li key={item.route}>
                    <a
                      href={item.route}
                      title={item.title}
                      onClick={(e) => {
                        e.preventDefault();
                        navigateToPath(item.route);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-zinc-600 hover:text-zinc-950 transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Practice Workflows & Utilities */}
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-950 mb-3">
                Practice Workflows &amp; Utilities
              </h2>
              <ul className="space-y-2.5">
                {[
                  { label: 'All Utilities Directory', route: '/tools', title: 'All Legal PDF Tools' },
                  { label: 'Court Exhibits Preset', route: '/court-exhibits', title: 'Court Exhibits Preparation' },
                  { label: 'Discovery Productions Batch', route: '/discovery-productions', title: 'Discovery Productions' },
                  { label: 'HIPAA PHI Redaction', route: '/hipaa-medical-records', title: 'HIPAA Medical Records Redaction' },
                  { label: 'Privilege & Confidentiality Stamps', route: '/privilege-watermark-pdf', title: 'Privilege Watermark PDF' },
                  { label: 'Legal PDF Practice Guides', route: '/guides', title: 'Legal PDF Guides' },
                ].map((item) => (
                  <li key={item.route}>
                    <a
                      href={item.route}
                      title={item.title}
                      onClick={(e) => {
                        e.preventDefault();
                        navigateToPath(item.route);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-zinc-600 hover:text-zinc-950 transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 4: Trust & Compliance */}
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-950 mb-3">
                Trust &amp; Compliance
              </h2>
              <ul className="space-y-2.5">
                {[
                  { label: 'Privacy Policy', route: '/privacy', title: 'Privacy Policy' },
                  { label: 'Terms of Use', route: '/terms', title: 'Terms of Service' },
                  { label: 'Security Architecture', route: '/guides/how-client-side-redaction-works', title: 'How Client-Side Redaction Works' },
                  { label: 'About LegalBates', route: '/about', title: 'About LegalBates' },
                  { label: 'Contact', route: '/contact', title: 'Contact LegalBates' },
                  { label: 'HTML Sitemap', route: '/sitemap', title: 'HTML Sitemap' },
                ].map((item) => (
                  <li key={item.route}>
                    <a
                      href={item.route}
                      title={item.title}
                      onClick={(e) => {
                        e.preventDefault();
                        navigateToPath(item.route);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-zinc-600 hover:text-zinc-950 transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Bottom Legal Brand Bar */}
          <div className="pt-6 border-t border-zinc-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="text-zinc-600">
              <span className="font-semibold text-zinc-950">LegalBates</span>
              <span className="mx-2 text-zinc-500" aria-hidden="true">·</span>
              <span>2026</span>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <span className="font-mono text-[11px] text-zinc-600">legalbates.com</span>
              <a
                href="mailto:contact@legalbates.com"
                title="Email LegalBates Support"
                aria-label="Email LegalBates Support"
                className="text-zinc-800 font-medium hover:text-zinc-950 hover:underline"
              >
                contact@legalbates.com
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
