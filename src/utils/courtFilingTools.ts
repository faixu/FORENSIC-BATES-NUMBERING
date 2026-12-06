import {
  PDFDocument,
  PDFName,
  StandardFonts,
  degrees,
  rgb,
} from 'pdf-lib';
import { clampPaddingDigits, formatBatesLabel } from './legalWorkflows';

function sanitizePdfCatalogMetadata(pdfDoc: PDFDocument): void {
  pdfDoc.setTitle('');
  pdfDoc.setAuthor('');
  pdfDoc.setSubject('');
  pdfDoc.setKeywords([]);
  pdfDoc.setCreator('');
  pdfDoc.setProducer('');
  pdfDoc.setCreationDate(new Date(0));
  pdfDoc.setModificationDate(new Date(0));
  try {
    pdfDoc.catalog.delete(PDFName.of('Metadata'));
    pdfDoc.catalog.delete(PDFName.of('PieceInfo'));
  } catch {
    // Ignore if absent
  }
}

/* ============================================================================
 * 1. Privilege & Confidentiality Stamps (/privilege-watermark-pdf)
 * ========================================================================== */

export type PrivilegeDesignationPreset =
  | 'confidential-protective-order'
  | 'attorneys-eyes-only'
  | 'attorney-client-privileged'
  | 'work-product-doctrine'
  | 'custom';

export type PrivilegePlacement = 'bottom-banner' | 'top-and-bottom-banner' | 'diagonal-watermark';

export interface PrivilegeStampOptions {
  preset: PrivilegeDesignationPreset;
  customBannerText: string;
  placement: PrivilegePlacement;
  includeBatesNumber: boolean;
  batesPrefix: string;
  batesStartNumber: number;
  batesPadding: number;
  sanitizeMetadata: boolean;
}

export const DEFAULT_PRIVILEGE_STAMP_OPTIONS: PrivilegeStampOptions = {
  preset: 'confidential-protective-order',
  customBannerText: 'CONFIDENTIAL — SUBJECT TO PROTECTIVE ORDER',
  placement: 'bottom-banner',
  includeBatesNumber: true,
  batesPrefix: 'CONF-PROD-',
  batesStartNumber: 1,
  batesPadding: 5,
  sanitizeMetadata: true,
};

export function resolvePrivilegeBannerText(options: Pick<PrivilegeStampOptions, 'preset' | 'customBannerText'>): string {
  switch (options.preset) {
    case 'confidential-protective-order':
      return 'CONFIDENTIAL — SUBJECT TO PROTECTIVE ORDER';
    case 'attorneys-eyes-only':
      return "HIGHLY CONFIDENTIAL — ATTORNEYS' EYES ONLY";
    case 'attorney-client-privileged':
      return 'PRIVILEGED & CONFIDENTIAL — ATTORNEY-CLIENT COMMUNICATION';
    case 'work-product-doctrine':
      return 'PROTECTED ATTORNEY WORK PRODUCT — DO NOT DISCLOSE';
    case 'custom':
    default:
      return options.customBannerText.trim() || 'CONFIDENTIAL — SUBJECT TO PROTECTIVE ORDER';
  }
}

export async function applyPrivilegeAndConfidentialityStampsPdf(
  sourceBytes: Uint8Array,
  options: PrivilegeStampOptions
): Promise<{
  bytes: Uint8Array;
  pageCount: number;
  bannerText: string;
  firstBates: string | null;
  lastBates: string | null;
}> {
  const pdfDoc = await PDFDocument.load(sourceBytes);
  const courierBold = await pdfDoc.embedFont(StandardFonts.CourierBold);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();
  const bannerText = resolvePrivilegeBannerText(options);

  let firstBates: string | null = null;
  let lastBates: string | null = null;

  const batesConfig = {
    prefix: options.batesPrefix,
    suffix: '',
    startNumber: Math.max(1, Math.floor(options.batesStartNumber || 1)),
    padding: clampPaddingDigits(options.batesPadding),
  };

  pages.forEach((page, idx) => {
    const { width, height } = page.getSize();

    if (options.placement === 'diagonal-watermark') {
      const wmSize = 22;
      const textW = helveticaBold.widthOfTextAtSize(bannerText, wmSize);
      page.drawText(bannerText, {
        x: Math.max(48, (width - textW * 0.7) / 2),
        y: height * 0.35,
        size: wmSize,
        font: helveticaBold,
        color: rgb(0.15, 0.38, 0.92),
        opacity: 0.22,
        rotate: degrees(34),
      });
    } else {
      const fontSize = 10.5;
      const textW = courierBold.widthOfTextAtSize(bannerText, fontSize);
      const centerX = Math.max(24, (width - textW) / 2);

      // Bottom banner
      page.drawText(bannerText, {
        x: centerX,
        y: 22,
        size: fontSize,
        font: courierBold,
        color: rgb(0.06, 0.09, 0.16),
      });

      if (options.placement === 'top-and-bottom-banner') {
        page.drawText(bannerText, {
          x: centerX,
          y: height - 30,
          size: fontSize,
          font: courierBold,
          color: rgb(0.06, 0.09, 0.16),
        });
      }
    }

    if (options.includeBatesNumber) {
      const label = formatBatesLabel(batesConfig, idx);
      if (idx === 0) firstBates = label;
      if (idx === pages.length - 1) lastBates = label;

      const batesSize = 10;
      const batesW = courierBold.widthOfTextAtSize(label, batesSize);
      page.drawText(label, {
        x: Math.max(24, width - 32 - batesW),
        y: options.placement === 'bottom-banner' ? height - 30 : 22,
        size: batesSize,
        font: courierBold,
        color: rgb(0.11, 0.31, 0.85),
      });
    }
  });

  if (options.sanitizeMetadata) {
    sanitizePdfCatalogMetadata(pdfDoc);
  }

  const bytes = await pdfDoc.save({ useObjectStreams: true });
  return {
    bytes,
    pageCount: pages.length,
    bannerText,
    firstBates,
    lastBates,
  };
}

/* ============================================================================
 * 2. Split Production by Bates & Bookmarks (/split-discovery-pdf)
 * ========================================================================== */

export type SplitDiscoveryMode = 'fixed-interval' | 'custom-ranges' | 'single-pages';

export interface SplitDiscoveryOptions {
  mode: SplitDiscoveryMode;
  pagesPerFile: number; // for 'fixed-interval'
  customRangesInput: string; // e.g. "1-2, 3-4"
  outputPrefix: string; // e.g. "PROD-VOL-"
  startVolumeNumber: number;
  sanitizeMetadata: boolean;
}

export const DEFAULT_SPLIT_DISCOVERY_OPTIONS: SplitDiscoveryOptions = {
  mode: 'fixed-interval',
  pagesPerFile: 1,
  customRangesInput: '1-2, 3',
  outputPrefix: 'PROD-',
  startVolumeNumber: 1,
  sanitizeMetadata: true,
};

export interface SplitRangeSegment {
  volumeLabel: string;
  fileName: string;
  startPage: number; // 1-indexed inclusive
  endPage: number; // 1-indexed inclusive
  pageCount: number;
}

export function computeSplitRangeSegments(
  totalPages: number,
  options: SplitDiscoveryOptions
): SplitRangeSegment[] {
  const safeTotal = Math.max(1, Math.floor(totalPages));
  const cleanPrefix = (options.outputPrefix || 'PROD-').trim() || 'PROD-';
  const startNum = Math.max(1, Math.floor(options.startVolumeNumber || 1));
  const rawPairs: Array<{ startPage: number; endPage: number }> = [];

  if (options.mode === 'single-pages') {
    for (let p = 1; p <= safeTotal; p++) {
      rawPairs.push({ startPage: p, endPage: p });
    }
  } else if (options.mode === 'custom-ranges') {
    const tokens = options.customRangesInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    for (const token of tokens) {
      const match = token.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!match) continue;
      const a = Math.max(1, Math.min(safeTotal, parseInt(match[1], 10)));
      const b = match[2]
        ? Math.max(a, Math.min(safeTotal, parseInt(match[2], 10)))
        : a;
      rawPairs.push({ startPage: a, endPage: b });
    }

    if (rawPairs.length === 0) {
      rawPairs.push({ startPage: 1, endPage: safeTotal });
    }
  } else {
    // fixed-interval
    const step = Math.max(1, Math.floor(options.pagesPerFile || 1));
    for (let p = 1; p <= safeTotal; p += step) {
      rawPairs.push({
        startPage: p,
        endPage: Math.min(safeTotal, p + step - 1),
      });
    }
  }

  return rawPairs.map((pair, idx) => {
    const volNum = String(startNum + idx).padStart(4, '0');
    const volumeLabel = `${cleanPrefix}${volNum}`;
    const pageSuffix =
      pair.startPage === pair.endPage
        ? `p${pair.startPage}`
        : `pp${pair.startPage}-${pair.endPage}`;
    return {
      volumeLabel,
      fileName: `${volumeLabel}_${pageSuffix}.pdf`,
      startPage: pair.startPage,
      endPage: pair.endPage,
      pageCount: pair.endPage - pair.startPage + 1,
    };
  });
}

export interface SplitPdfOutputFile {
  segment: SplitRangeSegment;
  bytes: Uint8Array;
}

export async function splitDiscoveryPdf(
  sourceBytes: Uint8Array,
  options: SplitDiscoveryOptions
): Promise<SplitPdfOutputFile[]> {
  const sourceDoc = await PDFDocument.load(sourceBytes);
  const totalPages = sourceDoc.getPageCount();
  const segments = computeSplitRangeSegments(totalPages, options);
  const outputs: SplitPdfOutputFile[] = [];

  for (const seg of segments) {
    const partDoc = await PDFDocument.create();
    const indices0: number[] = [];
    for (let p = seg.startPage; p <= seg.endPage; p++) {
      indices0.push(p - 1);
    }
    const copied = await partDoc.copyPages(sourceDoc, indices0);
    for (const page of copied) {
      partDoc.addPage(page);
    }
    if (options.sanitizeMetadata) {
      sanitizePdfCatalogMetadata(partDoc);
    }
    const bytes = await partDoc.save({ useObjectStreams: true });
    outputs.push({ segment: seg, bytes });
  }

  return outputs;
}

/* ============================================================================
 * 3. Page Size & Margin Normalizer (/normalize-pdf-margins)
 * ========================================================================== */

export type TargetCourtPaperSize = 'us-letter' | 'us-legal' | 'iso-a4';

export interface NormalizeMarginsOptions {
  targetPaperSize: TargetCourtPaperSize;
  safeMarginPt: number; // e.g., 36 (0.5 in), 54 (0.75 in), 72 (1.0 in)
  preserveAspectRatio: boolean;
  drawSubtleBatesMarginGuide: boolean;
  sanitizeMetadata: boolean;
}

export const DEFAULT_NORMALIZE_MARGINS_OPTIONS: NormalizeMarginsOptions = {
  targetPaperSize: 'us-letter',
  safeMarginPt: 48,
  preserveAspectRatio: true,
  drawSubtleBatesMarginGuide: false,
  sanitizeMetadata: true,
};

export function getTargetPaperDimensions(size: TargetCourtPaperSize): {
  width: number;
  height: number;
  label: string;
} {
  switch (size) {
    case 'us-legal':
      return { width: 612, height: 1008, label: 'US Legal (8.5 × 14 in / 612 × 1008 pt)' };
    case 'iso-a4':
      return { width: 595.28, height: 841.89, label: 'ISO A4 (210 × 297 mm / 595 × 842 pt)' };
    case 'us-letter':
    default:
      return { width: 612, height: 792, label: 'US Letter (8.5 × 11 in / 612 × 792 pt)' };
  }
}

export function calculateNormalizedPlacement(
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
  safeMarginPt: number,
  preserveAspectRatio = true
): { x: number; y: number; width: number; height: number; scaleFactor: number } {
  const safeMargin = Math.max(18, Math.min(108, safeMarginPt));
  const availWidth = Math.max(100, targetWidth - safeMargin * 2);
  const availHeight = Math.max(100, targetHeight - safeMargin * 2);

  if (!preserveAspectRatio) {
    return {
      x: safeMargin,
      y: safeMargin,
      width: availWidth,
      height: availHeight,
      scaleFactor: Number((availWidth / Math.max(1, sourceWidth)).toFixed(4)),
    };
  }

  const scaleX = availWidth / Math.max(1, sourceWidth);
  const scaleY = availHeight / Math.max(1, sourceHeight);
  const scaleFactor = Math.min(scaleX, scaleY);

  const drawnWidth = sourceWidth * scaleFactor;
  const drawnHeight = sourceHeight * scaleFactor;
  const x = (targetWidth - drawnWidth) / 2;
  const y = (targetHeight - drawnHeight) / 2;

  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    width: Number(drawnWidth.toFixed(2)),
    height: Number(drawnHeight.toFixed(2)),
    scaleFactor: Number(scaleFactor.toFixed(4)),
  };
}

export async function normalizePdfPageSizeAndMargins(
  sourceBytes: Uint8Array,
  options: NormalizeMarginsOptions
): Promise<{
  bytes: Uint8Array;
  pageCount: number;
  targetDimensions: { width: number; height: number; label: string };
}> {
  const sourceDoc = await PDFDocument.load(sourceBytes);
  const outDoc = await PDFDocument.create();
  const targetDimensions = getTargetPaperDimensions(options.targetPaperSize);
  const sourcePages = sourceDoc.getPages();

  for (const srcPage of sourcePages) {
    const { width: srcW, height: srcH } = srcPage.getSize();
    const embeddedPage = await outDoc.embedPage(srcPage);
    const placement = calculateNormalizedPlacement(
      srcW,
      srcH,
      targetDimensions.width,
      targetDimensions.height,
      options.safeMarginPt,
      options.preserveAspectRatio
    );

    const newPage = outDoc.addPage([targetDimensions.width, targetDimensions.height]);

    newPage.drawPage(embeddedPage, {
      x: placement.x,
      y: placement.y,
      width: placement.width,
      height: placement.height,
    });

    if (options.drawSubtleBatesMarginGuide) {
      newPage.drawRectangle({
        x: options.safeMarginPt,
        y: options.safeMarginPt,
        width: targetDimensions.width - options.safeMarginPt * 2,
        height: targetDimensions.height - options.safeMarginPt * 2,
        borderColor: rgb(0.84, 0.88, 0.94),
        borderWidth: 0.5,
      });
    }
  }

  if (options.sanitizeMetadata) {
    sanitizePdfCatalogMetadata(outDoc);
  }

  const bytes = await outDoc.save({ useObjectStreams: true });
  return {
    bytes,
    pageCount: sourcePages.length,
    targetDimensions,
  };
}
