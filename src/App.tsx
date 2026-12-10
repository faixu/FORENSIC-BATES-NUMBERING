/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronDown,
  Download,
  Eye,
  FileBadge,
  FileCheck2,
  FileImage,
  FilePlus2,
  FileText,
  FolderKanban,
  Hash,
  Layers,
  Maximize2,
  Menu,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Scale,
  ScanSearch,
  Scissors,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  X,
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
} from './utils/pdfEngine';
import { PdfPreviewCanvas } from './components/PdfPreviewCanvas';
import { CommonWorkflowsSection } from './components/CommonWorkflowsSection';
import { LegalGuidesAndFaqSection } from './components/LegalGuidesAndFaqSection';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  EXHIBIT_MERGER_FAQ_ITEMS,
  ExhibitMergerWorkspace,
} from './components/ExhibitMergerWorkspace';
import {
  CourtFilingToolWorkspace,
  type SpecializedToolRoute,
} from './components/CourtFilingToolWorkspace';
import { EvidencePhotoPrepWorkspace } from './components/EvidencePhotoPrepWorkspace';
import { PdfImageToolsWorkspace } from './components/PdfImageToolsWorkspace';
import {
  filterMegaMenuCategories,
  MEGA_MENU_CATEGORIES,
  PDF_IMAGE_TOOL_ROUTES,
  PDF_IMAGE_TOOLS_SEO_REGISTRY,
  type MegaMenuCategoryTitle,
  type PdfImageToolRoute,
} from './utils/pdfImageUtilities';
import {
  getGuideArticleByRoute,
  getRouteSeoPageDefinition,
} from './data/seoRoutesRegistry';
import {
  GuideArticlePageView,
  GuidesTopicalHubView,
  ServiceRouteSeoSection,
} from './components/ServiceSeoAndGuidesHub';
import { ToolBreadcrumbs } from './components/InternalLinkingSection';
import {
  IMAGE_TOOL_ROUTES,
  isImageToolRoute,
  type ImageToolRoute,
} from './data/imageToolsRegistry';
import { ImageToolsWorkspaceRouter } from './components/image-tools/ImageToolsWorkspaceRouter';
import { SEOHead } from './components/SEOHead';
import { HtmlSitemapPage } from './components/HtmlSitemapPage';
import { ZeroUploadProofBadge } from './components/ZeroUploadProofBadge';
import { ComparisonLandingPage } from './components/ComparisonLandingPage';
import { BatesBestPracticesGuidePage } from './components/BatesBestPracticesGuidePage';
import {
  MedicalRecordsRedactionHero,
  MedicalRecordsRedactionLandingSection,
} from './components/MedicalRecordsRedactionSection';
import {
  HighIntentPresetWorkflowSection,
  RelatedLegalWorkflowsHub,
} from './components/RelatedLegalWorkflowsHub';
import {
  HighIntentToolLandingSection,
  isHighIntentToolRoute,
  type HighIntentToolRoute,
} from './components/HighIntentToolLandingSection';
import {
  HIGH_INTENT_PRESETS,
  isComparisonRoute,
  isHighIntentPresetRoute,
  type ComparisonRoute,
  type HighIntentPresetRoute,
} from './data/asymmetricSeoData';

interface LoadedDocumentItem {
  id: string;
  name: string;
  sizeBytes: number;
  bytes: Uint8Array;
  pageCount: number;
}

const INITIAL_SCREENSHOT_BATES_CONFIG: BatesConfig = {
  ...DEFAULT_BATES_CONFIG,
  prefix: 'EXH-',
  suffix: '',
  startNumber: 1,
  padding: 5,
  fontFamily: 'Times-Roman',
  fontSize: 11,
  alignment: 'top-right',
};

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
  const toolsDropdownRef = useRef<HTMLDivElement | null>(null);
  const pdfImageDropdownRef = useRef<HTMLDivElement | null>(null);

  const [toolMode, setToolMode] = useState<WorkspaceToolMode>('bates');
  const [enableBatesNumbering, setEnableBatesNumbering] = useState<boolean>(true);
  const [enableRedactionMode, setEnableRedactionMode] = useState<boolean>(false);
  const [activePresetId, setActivePresetId] = useState<WorkflowPresetId | null>(null);
  const [batesConfig, setBatesConfig] = useState<BatesConfig>(INITIAL_SCREENSHOT_BATES_CONFIG);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState<boolean>(false);
  const [pdfImageMenuOpen, setPdfImageMenuOpen] = useState<boolean>(false);
  const [megaMenuSearchQuery, setMegaMenuSearchQuery] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [mobileToolsAccordionOpen, setMobileToolsAccordionOpen] = useState<boolean>(true);
  const [mobilePdfImageAccordionOpen, setMobilePdfImageAccordionOpen] = useState<boolean>(false);
  const [mobileExpandedCategory, setMobileExpandedCategory] =
    useState<MegaMenuCategoryTitle | 'ALL'>('ALL');
  const [infoModal, setInfoModal] = useState<'privacy' | 'terms' | 'about' | 'contact' | null>(null);
  const [currentRoutePath, setCurrentRoutePath] = useState<string>(() => {
    if (typeof window === 'undefined') return '/';
    return window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
  });
  const activeGuideArticle = getGuideArticleByRoute(currentRoutePath);
  const isBatesBestPracticesRoute =
    currentRoutePath === '/guides/bates-numbering-best-practices';
  const isMedicalRedactionToolRoute =
    currentRoutePath === '/tools/redact-medical-records-pdf';
  const isGuidesNavActive =
    currentRoutePath === '/guides' || Boolean(activeGuideArticle) || isBatesBestPracticesRoute;
  const isExhibitMergerRoute = currentRoutePath === '/merge-court-exhibits';
  const isEvidencePhotoPrepRoute = currentRoutePath === '/evidence-photo-prep';
  const specializedToolRoute: SpecializedToolRoute | null =
    currentRoutePath === '/privilege-watermark-pdf' ||
    currentRoutePath === '/split-discovery-pdf' ||
    currentRoutePath === '/normalize-pdf-margins'
      ? (currentRoutePath as SpecializedToolRoute)
      : null;
  const pdfImageToolRoute: PdfImageToolRoute | null = PDF_IMAGE_TOOL_ROUTES.includes(
    currentRoutePath as PdfImageToolRoute
  )
    ? (currentRoutePath as PdfImageToolRoute)
    : null;
  const imageToolRoute: ImageToolRoute | null = isImageToolRoute(currentRoutePath)
    ? (currentRoutePath as ImageToolRoute)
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
    // Audit log UI panel removed per user request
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
          batesRange: `${formatBatesLabel(batesConfig, 0)}..${formatBatesLabel(
            batesConfig,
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
    [appendAuditLog, batesConfig, hydrateActiveDocument]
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
        `Added "${vol2Doc.name}" (${vol2Doc.pageCount} pages) to Discovery Batch Queue with continuous Bates sequence numbering.`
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
        setEnableBatesNumbering(preset.enableBatesNumbering);
        setEnableRedactionMode(preset.enableRedactionMode);
        setRedactionCategory(preset.redactionCategory);
        setBatesConfig({
          ...INITIAL_SCREENSHOT_BATES_CONFIG,
          ...preset.batesOverrides,
        });
        setStatusMessage(preset.presetBanner);
      } else if (cleanPath === '/tools/redact-medical-records-pdf') {
        setActivePresetId(null);
        setToolMode('redact');
        setEnableBatesNumbering(false);
        setEnableRedactionMode(true);
        setRedactionCategory('hipaa');
        setStatusMessage(
          'HIPAA Safe Harbor Medical Redaction mode active — 300-DPI burn-in flattening & metadata stripping run 100% locally in your browser.'
        );
      } else if (cleanPath === '/redact-pdf') {
        setActivePresetId(null);
        setToolMode('redact');
        setEnableBatesNumbering(false);
        setEnableRedactionMode(true);
        setBatesConfig((prev) => ({ ...prev, sanitizeMetadataOnExport: true }));
        setStatusMessage(
          'Permanent PDF Redaction & Metadata Sanitization mode active — pages flatten to burn-in raster PDFs 100% locally in your browser.'
        );
      } else if (cleanPath === '/redact-text-in-pdf') {
        setActivePresetId(null);
        setToolMode('redact');
        setEnableBatesNumbering(false);
        setEnableRedactionMode(true);
        setRedactionCategory('ssn_pii');
        setBatesConfig((prev) => ({ ...prev, sanitizeMetadataOnExport: true }));
        setStatusMessage(
          'SSN & Sensitive Text Blackout mode active — run one-click PII detection or draw manual blackout boxes with permanent burn-in flattening.'
        );
      } else if (cleanPath === '/bates-numbering') {
        setActivePresetId(null);
        setToolMode('bates');
        setEnableBatesNumbering(true);
        setEnableRedactionMode(false);
        setBatesConfig({
          ...INITIAL_SCREENSHOT_BATES_CONFIG,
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
          'Sequential Bates Numbering ready — PLTF-000001 preset (6-digit zero-padding, bottom-right 32pt safe margin, metadata stripping enabled).'
        );
      } else if (cleanPath === '/exhibit-sticker-pdf') {
        setActivePresetId(null);
        setToolMode('bates');
        setEnableBatesNumbering(true);
        setEnableRedactionMode(false);
        setBatesConfig({
          ...INITIAL_SCREENSHOT_BATES_CONFIG,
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
          'Digital Court Exhibit Sticker preset ready — EXHIBIT A-0001 (top-right 32pt safe margin, Times-Roman 11pt, metadata stripping enabled).'
        );
      } else if (cleanPath === '/strip-pdf-metadata' || cleanPath === '/sanitize-pdf-metadata') {
        setActivePresetId(null);
        setToolMode('metadata');
        setEnableBatesNumbering(false);
        setEnableRedactionMode(false);
        setBatesConfig((prev) => ({ ...prev, sanitizeMetadataOnExport: true }));
        setStatusMessage(
          'Local PDF Metadata & XMP Scrubber active — clears /Author, /Creator, /Producer, timestamps, /Metadata XML, and /PieceInfo inside your browser.'
        );
      } else if (cleanPath === '/bates-stamp-pdf' || cleanPath === '/') {
        setActivePresetId(null);
        setToolMode('bates');
        setEnableBatesNumbering(true);
      } else if (presetMap[cleanPath]) {
        const activation = applyWorkflowPreset(presetMap[cleanPath], currentBates);
        setToolMode(activation.mode);
        setEnableBatesNumbering(activation.mode === 'bates');
        setEnableRedactionMode(activation.mode === 'redact');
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
        setEnableBatesNumbering(true);
        await hydrateActiveDocument(handoffDoc);
        navigateToPath('/');
        setStatusMessage(
          `Loaded "${fileName}" (${proxy.numPages} US Letter page${
            proxy.numPages === 1 ? '' : 's'
          }, EXIF & GPS stripped) into the Bates Stamper workspace.`
        );
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to load generated Evidence Photo PDF into Bates Stamper.'
        );
      } finally {
        setIsProcessing(false);
      }
    },
    [hydrateActiveDocument, navigateToPath]
  );

  // Escape-key closing and click-outside dismissal for Unified Tools & PDF/Image Tools Dropdowns
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setToolsMenuOpen(false);
        setPdfImageMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const handleMouseDown = (e: MouseEvent) => {
      if (
        toolsDropdownRef.current &&
        !toolsDropdownRef.current.contains(e.target as Node)
      ) {
        setToolsMenuOpen(false);
      }
      if (
        pdfImageDropdownRef.current &&
        !pdfImageDropdownRef.current.contains(e.target as Node)
      ) {
        setPdfImageMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, []);

  useEffect(() => {
    const rawInitialPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    const path = rawInitialPath === '/index.html' || !rawInitialPath ? '/' : rawInitialPath;
    if (window.location.pathname !== path && window.history?.replaceState) {
      window.history.replaceState({}, '', path + window.location.hash);
    }
    applyRouteSeoMetadata(path);

    const presetMap: Record<string, WorkflowPresetId> = {
      '/court-exhibits': 'court-exhibits',
      '/discovery-productions': 'discovery-productions',
      '/redact-ssn-pii': 'redact-ssn-pii',
      '/confidential-stamps': 'confidential-stamps',
      '/financial-redaction': 'financial-redaction',
      '/hipaa-medical-records': 'hipaa-medical',
    };

    applyRouteWorkspaceConfig(path, batesConfig);

    const initialRedactionCategory: RedactionCategory = isHighIntentPresetRoute(path)
      ? HIGH_INTENT_PRESETS[path].redactionCategory
      : presetMap[path]
      ? applyWorkflowPreset(presetMap[path], batesConfig).redactionCategory
      : 'ssn_pii';

    handleLoadSamplePdf(initialRedactionCategory);

    const handlePopState = () => {
      const nextPath = window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
      applyRouteSeoMetadata(nextPath);
      applyRouteWorkspaceConfig(nextPath, INITIAL_SCREENSHOT_BATES_CONFIG);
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
          `Loaded ${loadedItems.length} PDF ${
            loadedItems.length === 1 ? 'document' : 'documents'
          } (${loadedItems[0].name}) locally in browser.`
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
    setStatusMessage('Cleared active PDF and revoked object URLs. Ready for another file.');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleActivateWorkflowPreset = async (presetId: WorkflowPresetId) => {
    setErrorMessage(null);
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

    const activation = applyWorkflowPreset(presetId, batesConfig);
    setToolMode(activation.mode);
    setEnableBatesNumbering(activation.mode === 'bates');
    setEnableRedactionMode(activation.mode === 'redact');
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
        executionMode: 'Zero-Upload Browser (WASM)',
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
        executionMode: 'Zero-Upload Browser (WASM)',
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
        executionMode: 'Zero-Upload Browser (WASM)',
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
      setErrorMessage('Please load or drop a PDF document before exporting.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      if (toolMode === 'bates') {
        setProgressText('Applying Bates stamps and sanitizing metadata streams...');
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
          `Exported Bates-stamped PDF (${result.firstStamp} to ${result.lastStamp}) with ${
            batesConfig.sanitizeMetadataOnExport ? 'forensic metadata stripped' : 'metadata preserved'
          }.`
        );

        appendAuditLog({
          operation: 'Bates Stamping',
          fileName: activeDoc.name,
          pageCount: result.pageCount,
          summary: `Stamped ${batesConfig.fontFamily} ${batesConfig.fontSize}pt at ${batesConfig.alignment}.`,
          batesRange: `${result.firstStamp}..${result.lastStamp}`,
          metadataStripped: batesConfig.sanitizeMetadataOnExport,
          executionMode: 'Zero-Upload Browser (WASM)',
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
          executionMode: 'Zero-Upload Browser (WASM)',
        });
      } else {
        setProgressText('Purging PDF Document Info Dictionary and XMP metadata streams...');
        const sanitizedBytes = await exportSanitizedMetadataOnlyPdf(activeDoc.bytes);
        const outName = `sanitized_${activeDoc.name}`;
        triggerBrowserDownload(sanitizedBytes, outName);

        const refreshedMeta = await extractPdfMetadata(sanitizedBytes);
        setMetadataSnapshot(refreshedMeta);
        setStatusMessage(
          `Exported sanitized PDF ("${outName}") with 0 exposed metadata fields remaining.`
        );

        appendAuditLog({
          operation: 'Metadata Sanitization',
          fileName: activeDoc.name,
          pageCount: activeDoc.pageCount,
          summary: 'Purged Document Info fields (Author, Creator, Producer, Dates) and XMP XML catalog stream.',
          metadataStripped: true,
          executionMode: 'Zero-Upload Browser (WASM)',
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
      className="min-h-screen flex flex-col bg-[#F9F9F8] text-[#0F172A]"
      onDragOver={(e) => {
        if (imageToolRoute) return;
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) {
          setIsDragOver(false);
        }
      }}
      onDrop={(e) => {
        if (imageToolRoute) return;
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

      {/* Top Navigation Bar — Nordic Editorial Design System */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-100">
        <div className="max-w-[1380px] mx-auto flex items-center justify-between gap-8 px-6 py-3.5">
          {/* Left Brand: Blue Scales Icon + LegalPDFTools */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setToolsMenuOpen(false);
              setMobileMenuOpen(false);
              navigateToPath('/');
              setToolMode('bates');
              setEnableBatesNumbering(true);
            }}
            className="inline-flex items-center gap-2.5 text-xl font-bold tracking-tight whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-lg bg-[#2563EB] text-white flex items-center justify-center shadow-2xs">
              <Scale className="w-4 h-4 stroke-[2.2]" />
            </span>
            <span>
              <span className="text-[#0F172A]">LegalPDF</span>
              <span className="text-[#2563EB]">Tools</span>
            </span>
          </a>

          {/* Center Navigation: Legal Tools ▾, PDF Tools ▾, Image Tools ▾, and Guides */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-[#0F172A]"
          >
            <div ref={toolsDropdownRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setToolsMenuOpen((v) => !v);
                  setPdfImageMenuOpen(false);
                }}
                aria-expanded={toolsMenuOpen}
                aria-controls="unified-tools-dropdown"
                className="inline-flex items-center gap-1 hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-md transition-colors whitespace-nowrap shrink-0 py-1 px-1.5"
              >
                <span>Legal Tools</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-500 transition-transform ${
                    toolsMenuOpen ? 'rotate-180 text-[#2563EB]' : ''
                  }`}
                />
              </button>

              {toolsMenuOpen && (
                <div
                  id="unified-tools-dropdown"
                  role="menu"
                  aria-label="Legal Tools Menu"
                  className="absolute left-0 mt-2 w-[560px] max-w-[92vw] grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-white rounded-xl border border-slate-200 shadow-lg z-40"
                >
                  {/* LEFT COLUMN: DISCOVERY & REDACTION */}
                  <div className="space-y-1">
                    <div className="px-2.5 pb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      DISCOVERY &amp; REDACTION
                    </div>

                    {/* 1. Bates Numbering & Stamping */}
                    {(() => {
                      const isActive =
                        (currentRoutePath === '/' || currentRoutePath === '/bates-stamp-pdf') &&
                        toolMode === 'bates' &&
                        !activePresetId;
                      return (
                        <a
                          href="/bates-stamp-pdf"
                          role="menuitem"
                          onClick={(e) => {
                            e.preventDefault();
                            setToolsMenuOpen(false);
                            setActivePresetId(null);
                            navigateToPath('/bates-stamp-pdf');
                            setToolMode('bates');
                            setEnableBatesNumbering(true);
                          }}
                          className={`group flex items-start gap-3 p-2.5 rounded-lg transition-colors ${
                            isActive
                              ? 'bg-blue-50/70 ring-1 ring-[#2563EB]/25'
                              : 'hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                            <Hash className="w-4 h-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                                Bates Numbering &amp; Stamping
                              </span>
                              {isActive && (
                                <span
                                  aria-label="Active tool"
                                  className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0"
                                />
                              )}
                            </span>
                            <span className="block text-[11px] text-[#64748B] mt-0.5">
                              Sequential Bates prefixes &amp; page stamps
                            </span>
                          </span>
                        </a>
                      );
                    })()}

                    {/* 2. Permanent PDF Redaction (300 DPI) */}
                    {(() => {
                      const isActive =
                        currentRoutePath === '/redact-pdf' ||
                        (currentRoutePath === '/' && toolMode === 'redact');
                      return (
                        <a
                          href="/redact-pdf"
                          role="menuitem"
                          onClick={(e) => {
                            e.preventDefault();
                            setToolsMenuOpen(false);
                            navigateToPath('/redact-pdf');
                            setToolMode('redact');
                            setEnableRedactionMode(true);
                          }}
                          className={`group flex items-start gap-3 p-2.5 rounded-lg transition-colors ${
                            isActive
                              ? 'bg-blue-50/70 ring-1 ring-[#2563EB]/25'
                              : 'hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                            <ScanSearch className="w-4 h-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                                Permanent PDF Redaction (300 DPI)
                              </span>
                              {isActive && (
                                <span
                                  aria-label="Active tool"
                                  className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0"
                                />
                              )}
                            </span>
                            <span className="block text-[11px] text-[#64748B] mt-0.5">
                              High-DPI flattened PII &amp; HIPAA redaction
                            </span>
                          </span>
                        </a>
                      );
                    })()}

                    {/* 3. Metadata & XMP Sanitization */}
                    {(() => {
                      const isActive =
                        currentRoutePath === '/sanitize-pdf-metadata' ||
                        (currentRoutePath === '/' && toolMode === 'metadata');
                      return (
                        <a
                          href="/sanitize-pdf-metadata"
                          role="menuitem"
                          onClick={(e) => {
                            e.preventDefault();
                            setToolsMenuOpen(false);
                            navigateToPath('/sanitize-pdf-metadata');
                            setToolMode('metadata');
                          }}
                          className={`group flex items-start gap-3 p-2.5 rounded-lg transition-colors ${
                            isActive
                              ? 'bg-blue-50/70 ring-1 ring-[#2563EB]/25'
                              : 'hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                            <FileCheck2 className="w-4 h-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                                Metadata &amp; XMP Sanitization
                              </span>
                              {isActive && (
                                <span
                                  aria-label="Active tool"
                                  className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0"
                                />
                              )}
                            </span>
                            <span className="block text-[11px] text-[#64748B] mt-0.5">
                              Strip hidden author, XMP &amp; form layers
                            </span>
                          </span>
                        </a>
                      );
                    })()}

                    {/* 4. Privilege & Confidentiality Stamps */}
                    {(() => {
                      const isActive = currentRoutePath === '/privilege-watermark-pdf';
                      return (
                        <a
                          href="/privilege-watermark-pdf"
                          role="menuitem"
                          onClick={(e) => {
                            e.preventDefault();
                            setToolsMenuOpen(false);
                            navigateToPath('/privilege-watermark-pdf');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`group flex items-start gap-3 p-2.5 rounded-lg transition-colors ${
                            isActive
                              ? 'bg-blue-50/70 ring-1 ring-[#2563EB]/25'
                              : 'hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                            <ShieldAlert className="w-4 h-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                                Privilege &amp; Confidentiality Stamps
                              </span>
                              {isActive && (
                                <span
                                  aria-label="Active tool"
                                  className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0"
                                />
                              )}
                            </span>
                            <span className="block text-[11px] text-[#64748B] mt-0.5">
                              Batch protective order &amp; privilege banners
                            </span>
                          </span>
                        </a>
                      );
                    })()}
                  </div>

                  {/* RIGHT COLUMN: COURT FILING & EXHIBITS */}
                  <div className="space-y-1">
                    <div className="px-2.5 pb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      COURT FILING &amp; EXHIBITS
                    </div>

                    {/* 5. Exhibit Merger & Slip-Sheets */}
                    {(() => {
                      const isActive = currentRoutePath === '/merge-court-exhibits';
                      return (
                        <a
                          href="/merge-court-exhibits"
                          role="menuitem"
                          onClick={(e) => {
                            e.preventDefault();
                            setToolsMenuOpen(false);
                            navigateToPath('/merge-court-exhibits');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`group flex items-start gap-3 p-2.5 rounded-lg transition-colors ${
                            isActive
                              ? 'bg-blue-50/70 ring-1 ring-[#2563EB]/25'
                              : 'hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                            <FolderKanban className="w-4 h-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                                Exhibit Merger &amp; Slip-Sheets
                              </span>
                              {isActive && (
                                <span
                                  aria-label="Active tool"
                                  className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0"
                                />
                              )}
                            </span>
                            <span className="block text-[11px] text-[#64748B] mt-0.5">
                              Combine exhibits with divider pages &amp; TOC
                            </span>
                          </span>
                        </a>
                      );
                    })()}

                    {/* 6. Split Production by Bates & Bookmarks */}
                    {(() => {
                      const isActive = currentRoutePath === '/split-discovery-pdf';
                      return (
                        <a
                          href="/split-discovery-pdf"
                          role="menuitem"
                          onClick={(e) => {
                            e.preventDefault();
                            setToolsMenuOpen(false);
                            navigateToPath('/split-discovery-pdf');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`group flex items-start gap-3 p-2.5 rounded-lg transition-colors ${
                            isActive
                              ? 'bg-blue-50/70 ring-1 ring-[#2563EB]/25'
                              : 'hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                            <Scissors className="w-4 h-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                                Split Production by Bates &amp; Bookmarks
                              </span>
                              {isActive && (
                                <span
                                  aria-label="Active tool"
                                  className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0"
                                />
                              )}
                            </span>
                            <span className="block text-[11px] text-[#64748B] mt-0.5">
                              Break large productions into single files
                            </span>
                          </span>
                        </a>
                      );
                    })()}

                    {/* 7. Page Size & Margin Normalizer */}
                    {(() => {
                      const isActive = currentRoutePath === '/normalize-pdf-margins';
                      return (
                        <a
                          href="/normalize-pdf-margins"
                          role="menuitem"
                          onClick={(e) => {
                            e.preventDefault();
                            setToolsMenuOpen(false);
                            navigateToPath('/normalize-pdf-margins');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`group flex items-start gap-3 p-2.5 rounded-lg transition-colors ${
                            isActive
                              ? 'bg-blue-50/70 ring-1 ring-[#2563EB]/25'
                              : 'hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                            <Maximize2 className="w-4 h-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                                Page Size &amp; Margin Normalizer
                              </span>
                              {isActive && (
                                <span
                                  aria-label="Active tool"
                                  className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0"
                                />
                              )}
                            </span>
                            <span className="block text-[11px] text-[#64748B] mt-0.5">
                              Resize mixed scans to US Letter safely
                            </span>
                          </span>
                        </a>
                      );
                    })()}

                    {/* 8. Evidence Photo Prep & EXIF Stripper */}
                    {(() => {
                      const isActive = currentRoutePath === '/evidence-photo-prep';
                      return (
                        <a
                          href="/evidence-photo-prep"
                          role="menuitem"
                          onClick={(e) => {
                            e.preventDefault();
                            setToolsMenuOpen(false);
                            navigateToPath('/evidence-photo-prep');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`group flex items-start gap-3 p-2.5 rounded-lg transition-colors ${
                            isActive
                              ? 'bg-blue-50/70 ring-1 ring-[#2563EB]/25'
                              : 'hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                            <Camera className="w-4 h-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                                Evidence Photo Prep &amp; EXIF Stripper
                              </span>
                              {isActive && (
                                <span
                                  aria-label="Active tool"
                                  className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0"
                                />
                              )}
                            </span>
                            <span className="block text-[11px] text-[#64748B] mt-0.5">
                              Strip GPS/EXIF &amp; build court photo exhibits
                            </span>
                          </span>
                        </a>
                      );
                    })()}

                    {/* 9. Common Legal Practice Presets */}
                    {(() => {
                      const isActive =
                        Boolean(activePresetId) &&
                        !isExhibitMergerRoute &&
                        !isEvidencePhotoPrepRoute &&
                        !specializedToolRoute;
                      return (
                        <a
                          href="/#workflows"
                          role="menuitem"
                          onClick={(e) => {
                            e.preventDefault();
                            setToolsMenuOpen(false);
                            if (
                              isExhibitMergerRoute ||
                              isEvidencePhotoPrepRoute ||
                              specializedToolRoute
                            ) {
                              navigateToPath('/');
                              setTimeout(() => {
                                document
                                  .getElementById('workflows')
                                  ?.scrollIntoView({ behavior: 'smooth' });
                              }, 50);
                            } else {
                              document
                                .getElementById('workflows')
                                ?.scrollIntoView({ behavior: 'smooth' });
                            }
                          }}
                          className={`group flex items-start gap-3 p-2.5 rounded-lg transition-colors ${
                            isActive
                              ? 'bg-blue-50/70 ring-1 ring-[#2563EB]/25'
                              : 'hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                            <Sparkles className="w-4 h-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                                Common Legal Practice Presets
                              </span>
                              {isActive && (
                                <span
                                  aria-label="Active tool"
                                  className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0"
                                />
                              )}
                            </span>
                            <span className="block text-[11px] text-[#64748B] mt-0.5">
                              Ready-to-run discovery &amp; court presets
                            </span>
                          </span>
                        </a>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>

            {/* Second Top-Level Header Dropdown: Categorized PDF Tools ▾ Mega-Dropdown */}
            <div ref={pdfImageDropdownRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setPdfImageMenuOpen((v) => !v);
                  setToolsMenuOpen(false);
                }}
                aria-expanded={pdfImageMenuOpen}
                aria-controls="pdf-image-tools-dropdown"
                className="inline-flex items-center gap-1 hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-md transition-colors whitespace-nowrap shrink-0 py-1 px-1.5"
              >
                <span>PDF Tools</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-500 transition-transform ${
                    pdfImageMenuOpen ? 'rotate-180 text-[#2563EB]' : ''
                  }`}
                />
              </button>

              {pdfImageMenuOpen && (
                <div
                  id="pdf-image-tools-dropdown"
                  role="menu"
                  aria-label="PDF Tools Mega-Menu"
                  className="fixed left-1/2 -translate-x-1/2 top-[62px] w-[920px] max-w-[95vw] max-h-[82vh] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 p-5 bg-white rounded-xl border border-slate-200 shadow-xl z-50"
                >
                  {/* Top Quick-Filter Search Bar */}
                  <div className="col-span-1 sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="relative flex-1 min-w-[240px]">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={megaMenuSearchQuery}
                        onChange={(e) => setMegaMenuSearchQuery(e.target.value)}
                        placeholder="Filter 30+ PDF tools (e.g., Merge, Compress, OCR, Word, Sign, Compare)..."
                        aria-label="Filter 30+ PDF tools"
                        data-testid="mega-menu-search-input"
                        className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500">
                      100% Client-Side Browser Engine • Zero Server Uploads
                    </span>
                  </div>

                  {/* 6 Categorized Groups */}
                  {filterMegaMenuCategories(megaMenuSearchQuery).map((group) => (
                    <div key={group.category} className="space-y-1">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 px-2.5">
                        {group.category}
                      </div>
                      {group.items.map((item) => {
                        const isActive = currentRoutePath === item.route;
                        return (
                          <a
                            key={item.route}
                            href={item.route}
                            role="menuitem"
                            onClick={(e) => {
                              e.preventDefault();
                              setPdfImageMenuOpen(false);
                              setMegaMenuSearchQuery('');
                              navigateToPath(item.route);
                              if (item.route === '/redact-pdf') {
                                setToolMode('redact');
                                setEnableRedactionMode(true);
                              }
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                              isActive
                                ? 'bg-blue-50/80 text-[#2563EB] ring-1 ring-[#2563EB]/25'
                                : 'text-[#0F172A] hover:bg-[#F8FAFC] hover:text-[#2563EB]'
                            }`}
                          >
                            <span className="w-6 h-6 rounded-md bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0">
                              <FileText className="w-3.5 h-3.5" />
                            </span>
                            <span className="min-w-0 flex-1 truncate">{item.label}</span>
                            {isActive && (
                              <span
                                aria-label="Active tool"
                                className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0"
                              />
                            )}
                          </a>
                        );
                      })}
                    </div>
                  ))}

                  {filterMegaMenuCategories(megaMenuSearchQuery).length === 0 && (
                    <div className="col-span-1 sm:col-span-2 lg:col-span-3 py-6 text-center text-xs text-slate-500">
                      No PDF or Image tools matched &ldquo;{megaMenuSearchQuery}&rdquo;.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 3. Image Tools (/evidence-photo-prep) */}
            <a
              href="/evidence-photo-prep"
              onClick={(e) => {
                e.preventDefault();
                setToolsMenuOpen(false);
                setPdfImageMenuOpen(false);
                navigateToPath('/evidence-photo-prep');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={isEvidencePhotoPrepRoute ? 'page' : undefined}
              className={`transition-colors whitespace-nowrap shrink-0 py-1 ${
                isEvidencePhotoPrepRoute
                  ? 'text-[#2563EB] font-semibold underline decoration-[#2563EB] decoration-2 underline-offset-8'
                  : 'text-[#0F172A] hover:text-blue-600'
              }`}
            >
              Image Tools
            </a>

            {/* 4. Guides Topical Hub (/guides) */}
            <a
              href="/guides"
              onClick={(e) => {
                e.preventDefault();
                setToolsMenuOpen(false);
                setPdfImageMenuOpen(false);
                navigateToPath('/guides');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              data-testid="header-nav-guides"
              aria-current={isGuidesNavActive ? 'page' : undefined}
              className={`transition-colors whitespace-nowrap shrink-0 py-1 ${
                isGuidesNavActive
                  ? 'text-[#2563EB] font-semibold underline decoration-[#2563EB] decoration-2 underline-offset-8'
                  : 'text-[#0F172A] hover:text-blue-600'
              }`}
            >
              Guides
            </a>
          </nav>

          {/* Right Links: Privacy, Terms, About + Blue Contact CTA Link + Mobile Drawer Toggle */}
          <div className="flex items-center gap-4 sm:gap-6 shrink-0">
            <div className="hidden sm:flex items-center gap-5 text-sm font-medium text-slate-600">
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  setInfoModal(null);
                  navigateToPath('/privacy');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#0F172A] transition-colors whitespace-nowrap"
              >
                Privacy
              </a>
              <a
                href="/terms"
                onClick={(e) => {
                  e.preventDefault();
                  setInfoModal(null);
                  navigateToPath('/terms');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#0F172A] transition-colors whitespace-nowrap"
              >
                Terms
              </a>
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  setInfoModal(null);
                  navigateToPath('/about');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#0F172A] transition-colors whitespace-nowrap"
              >
                About
              </a>
              <a
                href="/sitemap"
                onClick={(e) => {
                  e.preventDefault();
                  setInfoModal(null);
                  navigateToPath('/sitemap');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#0F172A] transition-colors whitespace-nowrap"
              >
                Sitemap
              </a>
            </div>

            <PWAInstallButton />

            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                setInfoModal(null);
                navigateToPath('/contact');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hidden sm:inline-flex px-5 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </a>

            {/* Mobile Hamburger Menu Button (< 768px) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center p-2 rounded-lg text-slate-700 hover:bg-[#F8FAFC] border border-slate-200"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer (< 768px) with Single Scrollable Tools Accordion */}
        {mobileMenuOpen && (
          <div
            id="mobile-navigation-drawer"
            className="md:hidden border-t border-slate-200 bg-white px-4 py-4 max-h-[82vh] overflow-y-auto space-y-4 shadow-lg"
          >
            <div>
              <button
                type="button"
                onClick={() => setMobileToolsAccordionOpen((v) => !v)}
                aria-expanded={mobileToolsAccordionOpen}
                aria-controls="mobile-tools-accordion-list"
                className="w-full flex items-center justify-between px-2 py-2 text-sm font-bold text-[#0F172A] rounded-lg hover:bg-[#F8FAFC]"
              >
                <span>Legal Tools</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-500 transition-transform ${
                    mobileToolsAccordionOpen ? 'rotate-180 text-[#2563EB]' : ''
                  }`}
                />
              </button>

              {mobileToolsAccordionOpen && (
                <div
                  id="mobile-tools-accordion-list"
                  className="mt-2 space-y-4 pl-1"
                >
                  {/* Mobile Group 1: DISCOVERY & REDACTION */}
                  <div className="space-y-1">
                    <div className="px-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      DISCOVERY &amp; REDACTION
                    </div>
                    <a
                      href="/bates-stamp-pdf"
                      onClick={(e) => {
                        e.preventDefault();
                        setMobileMenuOpen(false);
                        setActivePresetId(null);
                        navigateToPath('/bates-stamp-pdf');
                        setToolMode('bates');
                        setEnableBatesNumbering(true);
                      }}
                      className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-[#F8FAFC]"
                    >
                      <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0">
                        <Hash className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#0F172A]">
                          Bates Numbering &amp; Stamping
                        </span>
                        <span className="block text-[11px] text-[#64748B]">
                          Sequential Bates prefixes &amp; page stamps
                        </span>
                      </span>
                    </a>

                    <a
                      href="/redact-pdf"
                      onClick={(e) => {
                        e.preventDefault();
                        setMobileMenuOpen(false);
                        navigateToPath('/redact-pdf');
                        setToolMode('redact');
                        setEnableRedactionMode(true);
                      }}
                      className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-[#F8FAFC]"
                    >
                      <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0">
                        <ScanSearch className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#0F172A]">
                          Permanent PDF Redaction (300 DPI)
                        </span>
                        <span className="block text-[11px] text-[#64748B]">
                          High-DPI flattened PII &amp; HIPAA redaction
                        </span>
                      </span>
                    </a>

                    <a
                      href="/sanitize-pdf-metadata"
                      onClick={(e) => {
                        e.preventDefault();
                        setMobileMenuOpen(false);
                        navigateToPath('/sanitize-pdf-metadata');
                        setToolMode('metadata');
                      }}
                      className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-[#F8FAFC]"
                    >
                      <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0">
                        <FileCheck2 className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#0F172A]">
                          Metadata &amp; XMP Sanitization
                        </span>
                        <span className="block text-[11px] text-[#64748B]">
                          Strip hidden author, XMP &amp; form layers
                        </span>
                      </span>
                    </a>

                    <a
                      href="/privilege-watermark-pdf"
                      onClick={(e) => {
                        e.preventDefault();
                        setMobileMenuOpen(false);
                        navigateToPath('/privilege-watermark-pdf');
                      }}
                      className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-[#F8FAFC]"
                    >
                      <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0">
                        <ShieldAlert className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#0F172A]">
                          Privilege &amp; Confidentiality Stamps
                        </span>
                        <span className="block text-[11px] text-[#64748B]">
                          Batch protective order &amp; privilege banners
                        </span>
                      </span>
                    </a>
                  </div>

                  {/* Mobile Group 2: COURT FILING & EXHIBITS */}
                  <div className="space-y-1">
                    <div className="px-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      COURT FILING &amp; EXHIBITS
                    </div>

                    <a
                      href="/merge-court-exhibits"
                      onClick={(e) => {
                        e.preventDefault();
                        setMobileMenuOpen(false);
                        navigateToPath('/merge-court-exhibits');
                      }}
                      className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-[#F8FAFC]"
                    >
                      <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0">
                        <FolderKanban className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#0F172A]">
                          Exhibit Merger &amp; Slip-Sheets
                        </span>
                        <span className="block text-[11px] text-[#64748B]">
                          Combine exhibits with divider pages &amp; TOC
                        </span>
                      </span>
                    </a>

                    <a
                      href="/split-discovery-pdf"
                      onClick={(e) => {
                        e.preventDefault();
                        setMobileMenuOpen(false);
                        navigateToPath('/split-discovery-pdf');
                      }}
                      className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-[#F8FAFC]"
                    >
                      <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0">
                        <Scissors className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#0F172A]">
                          Split Production by Bates &amp; Bookmarks
                        </span>
                        <span className="block text-[11px] text-[#64748B]">
                          Break large productions into single files
                        </span>
                      </span>
                    </a>

                    <a
                      href="/normalize-pdf-margins"
                      onClick={(e) => {
                        e.preventDefault();
                        setMobileMenuOpen(false);
                        navigateToPath('/normalize-pdf-margins');
                      }}
                      className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-[#F8FAFC]"
                    >
                      <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0">
                        <Maximize2 className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#0F172A]">
                          Page Size &amp; Margin Normalizer
                        </span>
                        <span className="block text-[11px] text-[#64748B]">
                          Resize mixed scans to US Letter safely
                        </span>
                      </span>
                    </a>

                    <a
                      href="/evidence-photo-prep"
                      onClick={(e) => {
                        e.preventDefault();
                        setMobileMenuOpen(false);
                        navigateToPath('/evidence-photo-prep');
                      }}
                      className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-[#F8FAFC]"
                    >
                      <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0">
                        <Camera className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#0F172A]">
                          Evidence Photo Prep &amp; EXIF Stripper
                        </span>
                        <span className="block text-[11px] text-[#64748B]">
                          Strip GPS/EXIF &amp; build court photo exhibits
                        </span>
                      </span>
                    </a>

                    <a
                      href="/#workflows"
                      onClick={(e) => {
                        e.preventDefault();
                        setMobileMenuOpen(false);
                        navigateToPath('/');
                        setTimeout(() => {
                          document
                            .getElementById('workflows')
                            ?.scrollIntoView({ behavior: 'smooth' });
                        }, 50);
                      }}
                      className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-[#F8FAFC]"
                    >
                      <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#0F172A]">
                          Common Legal Practice Presets
                        </span>
                        <span className="block text-[11px] text-[#64748B]">
                          Ready-to-run discovery &amp; court presets
                        </span>
                      </span>
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Collapsible Section: PDF Tools */}
            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setMobilePdfImageAccordionOpen((v) => !v)}
                aria-expanded={mobilePdfImageAccordionOpen}
                aria-controls="mobile-pdf-image-accordion-list"
                className="w-full flex items-center justify-between px-2 py-2 text-sm font-bold text-[#0F172A] rounded-lg hover:bg-[#F8FAFC]"
              >
                <span>PDF Tools</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-500 transition-transform ${
                    mobilePdfImageAccordionOpen ? 'rotate-180 text-[#2563EB]' : ''
                  }`}
                />
              </button>

              {mobilePdfImageAccordionOpen && (
                <div
                  id="mobile-pdf-image-accordion-list"
                  className="mt-2 space-y-3 pl-1"
                >
                  <div className="px-2">
                    <input
                      type="search"
                      value={megaMenuSearchQuery}
                      onChange={(e) => setMegaMenuSearchQuery(e.target.value)}
                      placeholder="Filter 30+ PDF tools..."
                      aria-label="Filter PDF tools on mobile"
                      className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs text-[#0F172A]"
                    />
                  </div>

                  {filterMegaMenuCategories(megaMenuSearchQuery).map((group) => {
                    const isCatOpen =
                      mobileExpandedCategory === 'ALL' ||
                      mobileExpandedCategory === group.category ||
                      Boolean(megaMenuSearchQuery.trim());
                    return (
                      <div key={group.category} className="space-y-1">
                        <button
                          type="button"
                          onClick={() =>
                            setMobileExpandedCategory((prev) =>
                              prev === group.category ? 'ALL' : group.category
                            )
                          }
                          className="w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-[#0F172A]"
                        >
                          <span>{group.category}</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${
                              isCatOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isCatOpen && (
                          <div className="space-y-0.5">
                            {group.items.map((item) => (
                              <a
                                key={item.route}
                                href={item.route}
                                onClick={(e) => {
                                  e.preventDefault();
                                  setMobileMenuOpen(false);
                                  setMegaMenuSearchQuery('');
                                  navigateToPath(item.route);
                                  if (item.route === '/redact-pdf') {
                                    setToolMode('redact');
                                    setEnableRedactionMode(true);
                                  }
                                }}
                                className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] hover:text-[#2563EB]"
                              >
                                <span className="w-6 h-6 rounded-md bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0">
                                  <FileText className="w-3.5 h-3.5" />
                                </span>
                                <span className="truncate">{item.label}</span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-slate-700 px-2">
              <a
                href="/guides"
                onClick={(e) => {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  navigateToPath('/guides');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={isGuidesNavActive ? 'text-[#2563EB]' : ''}
              >
                Guides
              </a>
              <a
                href="/sitemap"
                onClick={(e) => {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  navigateToPath('/sitemap');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Sitemap
              </a>
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  setInfoModal(null);
                  navigateToPath('/privacy');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Privacy
              </a>
              <a
                href="/terms"
                onClick={(e) => {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  setInfoModal(null);
                  navigateToPath('/terms');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Terms
              </a>
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  setInfoModal(null);
                  navigateToPath('/about');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                About
              </a>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  setInfoModal(null);
                  navigateToPath('/contact');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-[#2563EB]"
              >
                Contact
              </a>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1320px] mx-auto px-6 pt-12 pb-16">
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
        ) : currentRoutePath === '/sitemap' ? (
          <HtmlSitemapPage onNavigateToRoute={navigateToPath} />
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
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-semibold mb-3">
                    <span>{policySeo.heroBadge}</span>
                  </div>
                  <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-slate-900 tracking-tight">
                    {policySeo.h1}
                  </h1>
                  <p className="text-base sm:text-lg text-slate-600 mt-4 leading-relaxed">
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
        ) : imageToolRoute ? (
          <>
            <ImageToolsWorkspaceRouter
              route={imageToolRoute}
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
        ) : pdfImageToolRoute ? (
          <>
            <PdfImageToolsWorkspace
              route={pdfImageToolRoute}
              onAppendAuditLog={appendAuditLog}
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
        ) : (
          <>
            {currentRoutePath !== '/' && (
              <ToolBreadcrumbs route={currentRoutePath} onNavigate={navigateToPath} />
            )}

            {/* Route-Specific Hero Section — Every Route Has Its Own Unique H1 & Subtitle */}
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
            <section className="text-center max-w-5xl mx-auto mb-11">
              {(() => {
                const activeRouteSeo = getRouteSeoPageDefinition(currentRoutePath);
                return (
                  <>
                    {currentRoutePath !== '/' && (
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-semibold mb-3">
                        <span>{activeRouteSeo.heroBadge}</span>
                      </div>
                    )}
                    <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-slate-900 tracking-tight">
                      {activeRouteSeo.h1}
                    </h1>
                    <p className="text-base sm:text-lg text-slate-600 mt-4 leading-relaxed">
                      {currentRoutePath === '/' ? (
                        <>
                          Bates stamping adds sequential identifiers to every page of a legal PDF. Core PDF tools (Bates Stamping, Permanent Redaction, Metadata Removal, Merge &amp; Exhibit Stickers) run locally in your browser—files never leave your device.
                        </>
                      ) : (
                        activeRouteSeo.subtitle
                      )}
                    </p>
                    {currentRoutePath === '/' && (
                      <div
                        data-testid="homepage-priority-tool-links"
                        className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs sm:text-sm"
                      >
                        <a
                          href="/redact-pdf"
                          onClick={(e) => {
                            e.preventDefault();
                            navigateToPath('/redact-pdf');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="font-semibold text-[#1D4ED8] hover:underline underline-offset-2"
                        >
                          Permanent PDF redaction
                        </a>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <a
                          href="/merge-court-exhibits"
                          onClick={(e) => {
                            e.preventDefault();
                            navigateToPath('/merge-court-exhibits');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="font-semibold text-[#1D4ED8] hover:underline underline-offset-2"
                        >
                          Merge court exhibits
                        </a>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <a
                          href="/privilege-watermark-pdf"
                          onClick={(e) => {
                            e.preventDefault();
                            navigateToPath('/privilege-watermark-pdf');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="font-semibold text-[#1D4ED8] hover:underline underline-offset-2"
                        >
                          Privilege watermark PDF
                        </a>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <a
                          href="/bates-stamp-pdf"
                          onClick={(e) => {
                            e.preventDefault();
                            navigateToPath('/bates-stamp-pdf');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="font-semibold text-[#1D4ED8] hover:underline underline-offset-2"
                        >
                          Bates stamp PDF
                        </a>
                      </div>
                    )}
                    {(currentRoutePath === '/' ||
                      currentRoutePath === '/bates-stamp-pdf' ||
                      currentRoutePath === '/redact-pdf' ||
                      currentRoutePath === '/hipaa-compliant-pdf-redaction' ||
                      currentRoutePath === '/hipaa-medical-records') && (
                      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-slate-500">
                        <a
                          href="/guides/bates-numbering-best-practices"
                          onClick={(e) => {
                            e.preventDefault();
                            navigateToPath('/guides/bates-numbering-best-practices');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="font-medium text-[#1D4ED8] hover:underline underline-offset-2"
                        >
                          Bates numbering best practices
                        </a>
                        <span aria-hidden="true">·</span>
                        <a
                          href="/tools/redact-medical-records-pdf"
                          onClick={(e) => {
                            e.preventDefault();
                            navigateToPath('/tools/redact-medical-records-pdf');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="font-medium text-[#1D4ED8] hover:underline underline-offset-2"
                        >
                          Redact medical records in PDF
                        </a>
                      </div>
                    )}
                  </>
                );
              })()}

          {/* Status, Progress & Error Notification Banner (when active) */}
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
                    <span data-testid="workspace-status-banner" className="font-medium text-slate-800">
                      {statusMessage}
                    </span>
                  </div>

                  {lastDownloadUrl && lastDownloadFilename && (
                    <a
                      href={lastDownloadUrl}
                      download={lastDownloadFilename}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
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

        {/* Two-Column Front-Page Workspace Grid — Matches Screenshot */}
        <section id="workspace" aria-label="PDF Processing Workspace" className="pb-12 scroll-mt-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT COLUMN: Dashed Drag & Drop Box + Live Bates Stamp Preview Card */}
            <div className="lg:col-span-6 space-y-6">
              {/* Dashed Drag & Drop Upload Box */}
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
                aria-label="Drag and drop a PDF file here or click to browse"
                className={`flex flex-col items-center justify-center text-center bg-white border-2 border-dashed rounded-2xl px-8 py-14 transition-colors cursor-pointer ${
                  isDragOver
                    ? 'border-[#1D4ED8] bg-blue-50/40'
                    : 'border-slate-300 hover:border-[#1D4ED8]'
                }`}
              >
                <Upload className="w-11 h-11 text-slate-400 stroke-[1.75] mb-4" />
                <p className="text-lg font-medium text-slate-900">
                  Drag &amp; drop a PDF file here
                </p>
                <p className="text-sm text-slate-500 mt-1.5">
                  Up to 50MB • No server upload • Processed locally
                </p>
              </div>

              {/* Zero-Upload Privacy Verification Trust Badge with Expandable Drawer */}
              <ZeroUploadProofBadge onNavigateToRoute={navigateToPath} />

              {/* Live Bates Stamp Preview Card (Bottom-Left in Screenshot) */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Eye className="w-5 h-5 text-[#1D4ED8]" />
                    <h2 className="text-lg font-bold text-slate-900">
                      Live Bates Stamp Preview
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      data-testid="active-bates-output"
                      className="text-xs font-mono font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md tabular-nums"
                    >
                      {formatBatesLabel(
                        batesConfig,
                        currentDocBatchOffset + (currentPage - 1)
                      )}
                    </span>
                    {!activeDoc && (
                      <button
                        type="button"
                        onClick={() => handleLoadSamplePdf('ssn_pii')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Load Sample PDF</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Live Interactive PDF Preview Canvas */}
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

            {/* RIGHT COLUMN: Processing Options Card — Matches Screenshot */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-7 shadow-2xs space-y-6">
              {/* Card Title with Blue Gear Icon */}
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <Settings className="w-5 h-5 text-[#1D4ED8]" />
                  <h2 className="text-xl font-bold text-slate-900">
                    Processing Options
                  </h2>
                </div>

                {/* Quick Tool Mode Pills */}
                <div
                  role="tablist"
                  aria-label="Workspace Tool Mode"
                  className="inline-flex items-center p-1 bg-slate-100 rounded-lg text-xs font-semibold"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={toolMode === 'bates'}
                    onClick={() => {
                      setToolMode('bates');
                      setEnableBatesNumbering(true);
                    }}
                    className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                      toolMode === 'bates'
                        ? 'bg-white text-[#1D4ED8] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Bates
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={toolMode === 'redact'}
                    onClick={() => {
                      setToolMode('redact');
                      setEnableRedactionMode(true);
                    }}
                    className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                      toolMode === 'redact'
                        ? 'bg-white text-[#1D4ED8] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Redact ({enabledRedactionCount})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={toolMode === 'metadata'}
                    onClick={() => setToolMode('metadata')}
                    className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                      toolMode === 'metadata'
                        ? 'bg-white text-[#1D4ED8] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Metadata
                  </button>
                </div>
              </div>

              {/* Checkbox: Enable Bates Numbering */}
              <div>
                <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={enableBatesNumbering}
                    onChange={(e) => {
                      setEnableBatesNumbering(e.target.checked);
                      if (e.target.checked) {
                        setToolMode('bates');
                      } else if (enableRedactionMode) {
                        setToolMode('redact');
                      }
                    }}
                    className="w-4 h-4 rounded border-slate-300 accent-[#1D4ED8] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                  />
                  <span className="text-base font-medium text-slate-900">
                    Enable Bates Numbering
                  </span>
                </label>

                {/* Indented Vertical Guide Line for Bates Controls (Exact match to screenshot) */}
                {enableBatesNumbering && (
                  <div className="mt-4 ml-2 pl-5 border-l-2 border-slate-200 space-y-5">
                    {/* Row 1: Prefix & Suffix (optional) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="bates-prefix-input"
                          className="block text-sm font-medium text-slate-700 mb-1.5"
                        >
                          Prefix
                        </label>
                        <input
                          id="bates-prefix-input"
                          type="text"
                          value={batesConfig.prefix}
                          onChange={(e) => {
                            setToolMode('bates');
                            setBatesConfig((prev) => ({ ...prev, prefix: e.target.value }));
                          }}
                          placeholder="EXH-"
                          className="w-full px-4 py-2.5 text-base bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="bates-suffix-input"
                          className="block text-sm font-medium text-slate-700 mb-1.5"
                        >
                          Suffix (optional)
                        </label>
                        <input
                          id="bates-suffix-input"
                          type="text"
                          value={batesConfig.suffix}
                          onChange={(e) => {
                            setToolMode('bates');
                            setBatesConfig((prev) => ({ ...prev, suffix: e.target.value }));
                          }}
                          placeholder=""
                          className="w-full px-4 py-2.5 text-base bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                        />
                      </div>
                    </div>

                    {/* Row 2: Start Number & Zero Padding (3-8) with [ − ] [ value ] [ + ] Steppers */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="bates-start-number"
                          className="block text-sm font-medium text-slate-700 mb-1.5"
                        >
                          Start Number
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label="Decrease Start Number"
                            onClick={() => {
                              setToolMode('bates');
                              setBatesConfig((prev) => ({
                                ...prev,
                                startNumber: Math.max(1, prev.startNumber - 1),
                              }));
                            }}
                            className="w-11 h-11 flex items-center justify-center border border-slate-200 rounded-xl bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <input
                            id="bates-start-number"
                            type="number"
                            min={0}
                            max={99999999}
                            value={batesConfig.startNumber}
                            onChange={(e) => {
                              setToolMode('bates');
                              setBatesConfig((prev) => ({
                                ...prev,
                                startNumber: Math.max(0, parseInt(e.target.value || '1', 10)),
                              }));
                            }}
                            className="w-16 h-11 text-center text-base font-medium tabular-nums bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                          />
                          <button
                            type="button"
                            aria-label="Increase Start Number"
                            onClick={() => {
                              setToolMode('bates');
                              setBatesConfig((prev) => ({
                                ...prev,
                                startNumber: prev.startNumber + 1,
                              }));
                            }}
                            className="w-11 h-11 flex items-center justify-center border border-slate-200 rounded-xl bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="bates-padding-input"
                          className="block text-sm font-medium text-slate-700 mb-1.5"
                        >
                          Zero Padding (3-8)
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label="Decrease Zero Padding"
                            onClick={() => {
                              setToolMode('bates');
                              setBatesConfig((prev) => ({
                                ...prev,
                                padding: clampPaddingDigits(prev.padding - 1),
                              }));
                            }}
                            className="w-11 h-11 flex items-center justify-center border border-slate-200 rounded-xl bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <input
                            id="bates-padding-input"
                            type="number"
                            min={3}
                            max={8}
                            value={batesConfig.padding}
                            onChange={(e) => {
                              setToolMode('bates');
                              setBatesConfig((prev) => ({
                                ...prev,
                                padding: clampPaddingDigits(parseInt(e.target.value || '5', 10)),
                              }));
                            }}
                            className="w-16 h-11 text-center text-base font-medium tabular-nums bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                          />
                          <button
                            type="button"
                            aria-label="Increase Zero Padding"
                            onClick={() => {
                              setToolMode('bates');
                              setBatesConfig((prev) => ({
                                ...prev,
                                padding: clampPaddingDigits(prev.padding + 1),
                              }));
                            }}
                            className="w-11 h-11 flex items-center justify-center border border-slate-200 rounded-xl bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Row 3: Position (Alignment), Font Family & Font Size */}
                    <div>
                      <span className="block text-sm font-medium text-slate-700 mb-2">
                        Position
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {ALIGNMENT_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setToolMode('bates');
                              setBatesConfig((prev) => ({ ...prev, alignment: opt.value }));
                            }}
                            className={`px-3 py-2 text-xs font-semibold border rounded-xl transition-colors whitespace-nowrap ${
                              batesConfig.alignment === opt.value
                                ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="bates-font-family"
                          className="block text-sm font-medium text-slate-700 mb-1.5"
                        >
                          Font Family
                        </label>
                        <select
                          id="bates-font-family"
                          value={batesConfig.fontFamily}
                          onChange={(e) => {
                            setToolMode('bates');
                            setBatesConfig((prev) => ({
                              ...prev,
                              fontFamily: e.target.value as StampFontFamily,
                            }));
                          }}
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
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
                          className="block text-sm font-medium text-slate-700 mb-1.5"
                        >
                          Font Size ({batesConfig.fontSize}pt)
                        </label>
                        <input
                          id="bates-font-size"
                          type="number"
                          min={8}
                          max={24}
                          value={batesConfig.fontSize}
                          onChange={(e) => {
                            setToolMode('bates');
                            setBatesConfig((prev) => ({
                              ...prev,
                              fontSize: Math.max(8, Math.min(24, parseInt(e.target.value || '11', 10))),
                            }));
                          }}
                          className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                        />
                      </div>
                    </div>

                    {/* Multi-File Batch Queue (when batchMode is active) */}
                    {(batesConfig.batchMode || documents.length > 1) && (
                      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-[#1D4ED8]" />
                            <span>Discovery Batch Sequence ({documents.length} files)</span>
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleAddSupplementalBatchVolume}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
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
                              className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded-lg border text-left transition-colors ${
                                idx === activeDocIndex
                                  ? 'bg-white border-[#1D4ED8] font-semibold text-slate-900'
                                  : 'bg-white/60 border-slate-200 text-slate-600 hover:bg-white'
                              }`}
                            >
                              <span className="truncate max-w-[175px]">{range.fileName}</span>
                              <span className="font-mono tabular-nums text-[11px] text-[#1D4ED8] shrink-0">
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
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
                          >
                            <FileBadge className="w-3.5 h-3.5" />
                            <span>Export All {documents.length} Batch PDFs + Certificate</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Checkbox 2: Enable Permanent Redaction & Pattern Auto-Detection */}
              <div className="pt-3 border-t border-slate-100">
                <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={enableRedactionMode || toolMode === 'redact'}
                    onChange={(e) => {
                      setEnableRedactionMode(e.target.checked);
                      if (e.target.checked) {
                        setToolMode('redact');
                      } else {
                        setToolMode('bates');
                      }
                    }}
                    className="w-4 h-4 rounded border-slate-300 accent-[#1D4ED8] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                  />
                  <span className="text-base font-medium text-slate-900">
                    Enable Permanent Redaction &amp; High-DPI Flattening
                  </span>
                </label>

                {(enableRedactionMode || toolMode === 'redact') && (
                  <div className="mt-4 ml-2 pl-5 border-l-2 border-slate-200 space-y-4">
                    <div>
                      <label
                        htmlFor="redaction-category-select"
                        className="block text-sm font-medium text-slate-700 mb-1.5"
                      >
                        Automated Pattern Detection Profile
                      </label>
                      <div className="flex gap-2">
                        <select
                          id="redaction-category-select"
                          value={redactionCategory}
                          onChange={(e) => {
                            setToolMode('redact');
                            handleRunRedactionPatternScan(e.target.value as RedactionCategory);
                          }}
                          className="flex-1 px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                        >
                          <option value="ssn_pii">
                            SSN &amp; PII (US SSN, 12-Digit Aadhaar, Emails, Phones)
                          </option>
                          <option value="financial">
                            Financial Redaction (Account, Routing, SWIFT, IBAN)
                          </option>
                          <option value="hipaa">
                            HIPAA Medical Records (PHI Safe Harbor 18 Identifiers)
                          </option>
                          <option value="custom">Custom Regular Expression &amp; Keywords</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => {
                            setToolMode('redact');
                            handleRunRedactionPatternScan();
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                        >
                          <ScanSearch className="w-3.5 h-3.5" />
                          <span>Scan PDF</span>
                        </button>
                      </div>
                    </div>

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
                          className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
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
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                        />
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 text-xs text-slate-600 leading-relaxed">
                      <span className="font-semibold text-[#0F172A]">Raster Redaction Note: </span>
                      Because pages are flattened into high-DPI images to permanently destroy underlying text streams, redacted PDFs become non-searchable. Need selectable text after redaction? Re-run OCR on your redacted file using our{' '}
                      <a
                        href="/ocr-pdf"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToPath('/ocr-pdf');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="font-semibold text-[#1D4ED8] hover:underline underline-offset-2"
                      >
                        OCR PDF tool
                      </a>
                      . Always verify redacted files before filing.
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

                      <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 max-h-44 overflow-y-auto bg-slate-50">
                        {redactionBoxes.length === 0 ? (
                          <div className="p-3.5 text-center text-xs text-slate-500">
                            Click &ldquo;Scan PDF&rdquo; or drag across the preview canvas to draw a manual redaction box.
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
                                  className="rounded border-slate-300 accent-[#1D4ED8]"
                                />
                                <div className="truncate">
                                  <span className="font-semibold text-slate-900">{box.label}: </span>
                                  <span className="font-mono text-[#1D4ED8]">{box.matchedText}</span>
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
                  </div>
                )}
              </div>

              {/* Checkbox 3: Metadata Sanitization */}
              <div className="pt-3 border-t border-slate-100">
                <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={batesConfig.sanitizeMetadataOnExport}
                    onChange={(e) =>
                      setBatesConfig((prev) => ({
                        ...prev,
                        sanitizeMetadataOnExport: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 rounded border-slate-300 accent-[#1D4ED8] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                  />
                  <span className="text-base font-medium text-slate-900">
                    Strip Document Info &amp; XMP Metadata on Export
                  </span>
                </label>

                {toolMode === 'metadata' && metadataSnapshot && (
                  <div className="mt-4 ml-2 pl-5 border-l-2 border-slate-200 space-y-3">
                    {forensicReport && (
                      <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl text-xs text-slate-800">
                        <p className="font-semibold text-[#1D4ED8]">
                          {forensicReport.isClean
                            ? 'Verified Clean Metadata Profile'
                            : 'Hidden Document Metadata Detected'}
                        </p>
                        <p className="mt-0.5">{forensicReport.summary}</p>
                      </div>
                    )}
                    <dl className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-slate-50 text-xs">
                      <div className="py-2 px-3 flex justify-between gap-4">
                        <dt className="font-medium text-slate-600">Title</dt>
                        <dd className="font-mono text-slate-900 text-right truncate max-w-[220px]">
                          {metadataSnapshot.title}
                        </dd>
                      </div>
                      <div className="py-2 px-3 flex justify-between gap-4">
                        <dt className="font-medium text-slate-600">Author</dt>
                        <dd className="font-mono text-slate-900 text-right truncate max-w-[220px]">
                          {metadataSnapshot.author}
                        </dd>
                      </div>
                      <div className="py-2 px-3 flex justify-between gap-4">
                        <dt className="font-medium text-slate-600">Producer</dt>
                        <dd className="font-mono text-slate-900 text-right truncate max-w-[220px]">
                          {metadataSnapshot.producer}
                        </dd>
                      </div>
                    </dl>
                  </div>
                )}
              </div>

              {/* Primary Export Action Row */}
              <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleExportCurrentWorkflow}
                  disabled={!activeDoc || isProcessing}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-blue-800 disabled:opacity-40 transition-colors whitespace-nowrap"
                >
                  {toolMode === 'metadata' ? (
                    <>
                      <FileCheck2 className="w-4 h-4" />
                      <span>Sanitize Metadata &amp; Export PDF</span>
                    </>
                  ) : toolMode === 'redact' ? (
                    <>
                      <Download className="w-4 h-4" />
                      <span>Apply Permanent Redaction &amp; Export PDF</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>Stamp &amp; Download PDF</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleTryAnotherFile}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Try Another File</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Dedicated Medical Records Redaction Comparison, PHI Workflow & FAQs */}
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

        {/* Dedicated High-Intent Editorial Documentation for /redact-pdf, /redact-text-in-pdf & /bates-numbering */}
        {highIntentToolRoute && (
          <HighIntentToolLandingSection
            route={highIntentToolRoute}
            onNavigateToRoute={navigateToPath}
          />
        )}

        {/* High-Intent Workflow Preset Editorial Guide & FAQs (below the fold) */}
        {highIntentPresetRoute && (
          <HighIntentPresetWorkflowSection route={highIntentPresetRoute} />
        )}

        {/* Route-Specific Service Overview, Examples, Contextual Internal Links & FAQs */}
        {!isMedicalRedactionToolRoute && !highIntentToolRoute && (
          <ServiceRouteSeoSection
            route={currentRoutePath}
            onNavigateToRoute={navigateToPath}
          />
        )}

        {/* Section 2: Common Legal Workflows (All 6 Working Presets) */}
        {!isMedicalRedactionToolRoute && !highIntentToolRoute && (
          <CommonWorkflowsSection
            activePresetId={activePresetId}
            onActivatePreset={handleActivateWorkflowPreset}
          />
        )}

        {/* Hub-and-Spoke Related Legal Workflows & Privacy Comparisons */}
        {!highIntentToolRoute && (
          <RelatedLegalWorkflowsHub
            currentRoute={currentRoutePath}
            onNavigateToRoute={navigateToPath}
          />
        )}

        {/* Section 3: Practice Guides & Frequently Asked Questions (SEO HowTo + FAQPage + Internal Links) */}
        {!isMedicalRedactionToolRoute && !highIntentToolRoute && (
          <LegalGuidesAndFaqSection
            currentRoute={currentRoutePath}
            onNavigateToRoute={navigateToPath}
          />
        )}
          </>
        )}
      </main>

      {/* Info Modal for Privacy / Terms / About / Contact */}
      {infoModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-6"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {infoModal === 'privacy' && 'Privacy Policy & Zero-Upload Security Guarantee'}
                {infoModal === 'terms' && 'Terms of Use & Practitioner Verification Standards'}
                {infoModal === 'about' && 'About LegalPDFTools / LegalBates'}
                {infoModal === 'contact' && 'Contact LegalBates Support & Engineering'}
              </h3>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                aria-label="Close modal"
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-sm text-slate-600 leading-relaxed space-y-3 max-h-[65vh] overflow-y-auto pr-1">
              {infoModal === 'privacy' && (
                <>
                  <p>
                    <strong className="text-slate-900">Local Browser Execution:</strong> Every PDF Bates stamping, 300-DPI HTML5 Canvas raster redaction, exhibit merging, and Document Info/XMP metadata scrubbing operation runs strictly inside your browser tab’s local ArrayBuffer memory via pdf-lib and pdfjs-dist. Source files and exported PDFs are never uploaded to LegalBates servers, cloud buckets, or AI training pipelines.
                  </p>
                  <p>
                    <strong className="text-slate-900">GDPR, CCPA &amp; Verification:</strong> Because document contents never leave your workstation, LegalBates does not store or process your PDFs remotely. You can independently verify zero outbound file uploads in Chrome DevTools’ Network tab or by running the workspace offline after initial page load.
                  </p>
                  <p>
                    <strong className="text-slate-900">Analytics &amp; Advertising:</strong> The static site loads deferred Google Tag Manager, Microsoft Clarity (with text masking), and Google AdSense after first paint to measure aggregate traffic and fund free access. These third-party scripts have zero access to local File objects or document buffers.
                  </p>
                </>
              )}
              {infoModal === 'terms' && (
                <>
                  <p>
                    <strong className="text-slate-900">Permitted Use &amp; Scope:</strong> LegalBates is free for personal, academic, government, and commercial litigation or eDiscovery workflows with no account signup required. Individual inputs are capped at 50 MB to maintain browser memory stability.
                  </p>
                  <p>
                    <strong className="text-slate-900">Practitioner Verification Responsibility:</strong> LegalBates provides automated technical utilities—not legal advice or compliance certification. Filing attorneys, paralegals, and privacy officers remain solely responsible for archiving original backups and verifying Bates sequences, manual and regex redaction coverage (via visual and Ctrl+F/Ctrl+A checks), and metadata cleanliness before court filing or production.
                  </p>
                  <p>
                    <strong className="text-slate-900">Disclaimer &amp; Liability:</strong> Tools are provided “AS IS” without express or implied warranties. LegalBates is not liable for indirect or consequential damages arising from unverified filings or device-level data loss.
                  </p>
                </>
              )}
              {infoModal === 'about' && (
                <p>
                  LegalPDFTools (LegalBates) is an attorney-grade browser-native PDF utility built for court exhibits, discovery productions, HIPAA Safe Harbor de-identification, and permanent 300-DPI flattened redaction with open-source transparency at{' '}
                  <a
                    href="https://github.com/faixu/legal-pdf-tools"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#1D4ED8] underline"
                  >
                    github.com/faixu/legal-pdf-tools
                  </a>
                  .
                </p>
              )}
              {infoModal === 'contact' && (
                <>
                  <p>
                    <strong className="text-slate-900">Direct Support:</strong> Email our engineering team at{' '}
                    <a
                      href="mailto:contact@legalbates.com"
                      className="font-semibold text-[#1D4ED8] underline"
                    >
                      contact@legalbates.com
                    </a>{' '}
                    or call{' '}
                    <a
                      href="tel:+916006580370"
                      className="font-semibold text-[#1D4ED8] underline"
                    >
                      +91 6006580370
                    </a>{' '}
                    (Office: Srinagar, Jammu and Kashmir, India). We respond to general inquiries Monday–Friday within 1–2 business days.
                  </p>
                  <p>
                    <strong className="text-slate-900">Confidentiality Reminder:</strong> Never email privileged case filings, unredacted SSNs, or patient medical records. Reproduce rendering edge cases with a blank or placeholder dummy PDF and include your browser version and page dimensions.
                  </p>
                </>
              )}
            </div>

            <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-100">
              <a
                href={`/${infoModal}`}
                onClick={(e) => {
                  e.preventDefault();
                  const target = `/${infoModal}`;
                  setInfoModal(null);
                  navigateToPath(target);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                Read full {infoModal} page →
              </a>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-blue-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Workbox Offline Status Banner */}
      <OfflineIndicator />

      {/* Structured 3-Column Site Directory / Legal Tools & Guides Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white pt-10 pb-8 px-6">
        <div className="max-w-[1380px] mx-auto text-xs text-slate-600">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-8">
            {/* Column 1: Core PDF Tools */}
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#0F172A] mb-3">
                Core PDF Tools
              </h2>
              <ul className="space-y-2">
                {[
                  { label: 'Free Bates Numbering & Bates Stamping Tool', route: '/bates-numbering' },
                  { label: 'Bates Stamp PDF Online', route: '/bates-stamp-pdf' },
                  { label: 'Redact PDF Free Online (Permanent Burn-In)', route: '/redact-pdf' },
                  { label: 'Redact Text in PDF Permanently (SSNs & PII)', route: '/redact-text-in-pdf' },
                  { label: 'OCR PDF (Restore Searchable Text After Redaction)', route: '/ocr-pdf' },
                  { label: 'Strip PDF Metadata & XMP Data', route: '/strip-pdf-metadata' },
                  { label: 'PDF Metadata & XMP Sanitizer', route: '/sanitize-pdf-metadata' },
                  { label: 'Redact medical records in PDF', route: '/tools/redact-medical-records-pdf' },
                  { label: 'Permanent SSN & PII Redaction Preset', route: '/redact-ssn-pii-pdf' },
                  { label: 'HIPAA Safe Harbor PDF Redaction', route: '/hipaa-compliant-pdf-redaction' },
                  { label: 'Remove PDF Metadata Before Filing', route: '/remove-pdf-metadata-before-filing' },
                ].map((item) => (
                  <li key={item.route}>
                    <a
                      href={item.route}
                      onClick={(e) => {
                        e.preventDefault();
                        navigateToPath(item.route);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-[#334155] hover:text-[#2563EB] transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 2: Court & Discovery Tools */}
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#0F172A] mb-3">
                Court &amp; Discovery Tools
              </h2>
              <ul className="space-y-2">
                {[
                  { label: 'PDF Exhibit Sticker & Court Stamp Tool', route: '/exhibit-sticker-pdf' },
                  { label: 'Court Exhibit Merger & Slip-Sheets', route: '/merge-court-exhibits' },
                  { label: 'Privilege & Confidentiality Stamps', route: '/privilege-watermark-pdf' },
                  { label: 'Split Discovery Production PDF', route: '/split-discovery-pdf' },
                  { label: 'Page Size & Margin Normalizer', route: '/normalize-pdf-margins' },
                  { label: 'Evidence Photo Prep & EXIF Scrub', route: '/evidence-photo-prep' },
                  { label: 'Bates Stamp Court Exhibits Preset', route: '/bates-stamp-court-exhibits' },
                  { label: 'Court Exhibits Workflow', route: '/court-exhibits' },
                  { label: 'Discovery Productions Batch', route: '/discovery-productions' },
                  { label: 'Confidential Stamps & Protective Orders', route: '/confidential-stamps' },
                  { label: 'Redact SSN & PII Workflow', route: '/redact-ssn-pii' },
                  { label: 'Financial Redaction', route: '/financial-redaction' },
                  { label: 'HIPAA Medical Records', route: '/hipaa-medical-records' },
                ].map((item) => (
                  <li key={item.route}>
                    <a
                      href={item.route}
                      onClick={(e) => {
                        e.preventDefault();
                        navigateToPath(item.route);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-[#334155] hover:text-[#2563EB] transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Litigation Guides */}
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#0F172A] mb-3">
                Litigation Guides
              </h2>
              <ul className="space-y-2">
                {[
                  { label: 'All Legal PDF Practice Guides', route: '/guides' },
                  { label: 'Bates Numbering Examples & Format Previewer', route: '/guides/bates-number-examples' },
                  { label: 'History of the Bates Numbering Machine', route: '/guides/bates-numbering-machine-history' },
                  { label: 'Bates numbering best practices', route: '/guides/bates-numbering-best-practices' },
                  { label: 'Free Browser Alternative to Adobe Acrobat Pro', route: '/guides/adobe-acrobat-redaction-bates-alternative' },
                  { label: 'How to Verify a PDF Is Permanently Redacted', route: '/guides/how-to-check-if-pdf-is-properly-redacted' },
                  { label: 'How to Add Bates Numbers to a PDF', route: '/guides/how-to-add-bates-numbers-to-pdf' },
                  { label: 'Bates Numbering Without Adobe Acrobat', route: '/guides/bates-numbering-without-adobe-acrobat' },
                  { label: 'Why Black Boxes Fail in PDF Redaction', route: '/guides/why-black-boxes-fail-pdf-redaction' },
                  { label: 'Client-Side vs. Cloud eDiscovery Software', route: '/guides/client-side-bates-stamping-vs-cloud-ediscovery' },
                  { label: 'How to Bates Stamp Court Exhibits', route: '/guides/how-to-bates-stamp-a-pdf-for-court-exhibits' },
                  { label: 'How to Permanently Redact SSNs & PHI', route: '/guides/how-to-permanently-redact-ssns-and-phi-in-a-pdf' },
                  { label: 'PDF Metadata Removal Before Discovery', route: '/guides/pdf-metadata-removal-before-discovery-production' },
                  { label: 'How Client-Side PDF Redaction Works', route: '/guides/how-client-side-redaction-works' },
                  { label: 'Malformed PDF Structure: Causes & Safe Repair', route: '/guides/malformed-pdf-structure' },
                  { label: 'LegalBates vs. Smallpdf & Sejda', route: '/compare/legalbates-vs-smallpdf-sejda' },
                  { label: 'Adobe Acrobat Bates Stamping Alternative', route: '/compare/adobe-acrobat-bates-stamping-alternative' },
                  { label: 'LegalBates vs. Xodo PDF Redaction', route: '/compare/legalbates-vs-xodo-pdf-redaction' },
                ].map((item) => (
                  <li key={item.route}>
                    <a
                      href={item.route}
                      onClick={(e) => {
                        e.preventDefault();
                        navigateToPath(item.route);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-[#334155] hover:text-[#2563EB] transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Quiet Secondary PDF Utilities Strip */}
          <div className="pt-5 pb-5 border-t border-[#E2E8F0] text-[11px] text-[#64748B] leading-relaxed">
            <span className="font-semibold uppercase tracking-wider text-[#0F172A] mr-2">
              Additional PDF Utilities:
            </span>
            {[
              { label: 'Redact SSN & PII', route: '/redact-ssn-pii' },
              { label: 'Financial Redaction', route: '/financial-redaction' },
              { label: 'HIPAA Medical Records', route: '/hipaa-medical-records' },
              { label: 'LegalBates vs. Xodo PDF', route: '/compare/legalbates-vs-xodo-pdf-redaction' },
              ...PDF_IMAGE_TOOL_ROUTES.filter(
                (r) => r !== '/image-resizer' && r !== '/png-to-jpg'
              ).map((r) => ({
                label: PDF_IMAGE_TOOLS_SEO_REGISTRY[r].dropdownTitle,
                route: r,
              })),
            ]
              .filter(
                (item, index, list) =>
                  list.findIndex((candidate) => candidate.route === item.route) === index
              )
              .map((item, idx, arr) => (
              <React.Fragment key={item.route}>
                <a
                  href={item.route}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToPath(item.route);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#2563EB] transition-colors"
                >
                  {item.label}
                </a>
                {idx < arr.length - 1 && (
                  <span className="mx-1.5 text-slate-300" aria-hidden="true">
                    ·
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Bottom Brand & Company Bar */}
          <div className="pt-6 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="text-[#475569]">
              <span className="font-semibold text-[#0F172A]">LegalBates</span>
              <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
              <span>Core PDF tools run locally in your browser (pdfjs-dist + pdf-lib)</span>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <a
                href="/sitemap"
                onClick={(e) => {
                  e.preventDefault();
                  navigateToPath('/sitemap');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-[#2563EB] font-semibold hover:underline transition-colors"
              >
                HTML Sitemap
              </a>
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  setInfoModal(null);
                  navigateToPath('/about');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-slate-600 hover:text-[#2563EB] transition-colors"
              >
                About
              </a>
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  setInfoModal(null);
                  navigateToPath('/privacy');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-slate-600 hover:text-[#2563EB] transition-colors"
              >
                Privacy Policy
              </a>
              <a
                href="/terms"
                onClick={(e) => {
                  e.preventDefault();
                  setInfoModal(null);
                  navigateToPath('/terms');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-slate-600 hover:text-[#2563EB] transition-colors"
              >
                Terms of Use
              </a>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  setInfoModal(null);
                  navigateToPath('/contact');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-slate-600 hover:text-[#2563EB] transition-colors"
              >
                Contact
              </a>
              <a
                href="mailto:contact@legalbates.com"
                className="text-[#2563EB] font-medium hover:underline"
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
