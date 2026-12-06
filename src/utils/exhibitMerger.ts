import {
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFString,
  StandardFonts,
  rgb,
  type PDFDict,
  type PDFFont,
  type PDFPage,
  type PDFRef,
} from 'pdf-lib';
import { clampPaddingDigits, formatBatesLabel } from './legalWorkflows';

function sanitizeMergedDocumentMetadata(pdfDoc: PDFDocument): void {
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

export type ExhibitNumberingStyle = 'alphabetical' | 'numeric' | 'custom-prefix';

export type SlipSheetLayout = 'classic-centered' | 'bottom-right-tab';

export interface ExhibitQueueItem {
  id: string;
  fileName: string;
  sizeBytes: number;
  pageCount: number;
  bytes: Uint8Array;
  exhibitId: string;
  description: string;
  insertSlipSheet: boolean;
}

export interface ExhibitMergerOptions {
  enableSlipSheets: boolean;
  numberingStyle: ExhibitNumberingStyle;
  customPrefix: string;
  slipSheetLayout: SlipSheetLayout;
  caseCaptionHeader: string;
  prependExhibitIndex: boolean;
  applyContinuousBates: boolean;
  batesPrefix: string;
  batesStartNumber: number;
  batesPadding: number;
  skipBatesOnSlipSheets: boolean;
  generatePdfBookmarks: boolean;
  sanitizeMetadata: boolean;
}

export const DEFAULT_EXHIBIT_MERGER_OPTIONS: ExhibitMergerOptions = {
  enableSlipSheets: true,
  numberingStyle: 'alphabetical',
  customPrefix: 'EXH-',
  slipSheetLayout: 'classic-centered',
  caseCaptionHeader: '',
  prependExhibitIndex: true,
  applyContinuousBates: false,
  batesPrefix: 'EXH-',
  batesStartNumber: 1,
  batesPadding: 4,
  skipBatesOnSlipSheets: true,
  generatePdfBookmarks: true,
  sanitizeMetadata: true,
};

export interface PlannedExhibitEntry {
  id: string;
  exhibitId: string;
  description: string;
  fileName: string;
  sourcePageCount: number;
  hasSlipSheet: boolean;
  slipSheetPage: number | null; // 1-indexed in final packet
  contentStartPage: number; // 1-indexed in final packet
  contentEndPage: number; // 1-indexed in final packet
  packetStartPage: number; // 1-indexed (slipSheetPage ?? contentStartPage)
  packetEndPage: number; // 1-indexed
  batesStart: string;
  batesEnd: string;
}

export interface ExhibitPacketPlan {
  indexPageCount: number;
  totalPacketPages: number;
  entries: PlannedExhibitEntry[];
  /** Map from 1-indexed packet page number to Bates label (if stamped on that page) */
  pageBatesLabels: Record<number, string>;
  firstBatesLabel: string | null;
  lastBatesLabel: string | null;
}

/**
 * Converts a 0-based index into an alphabetical label:
 * 0 -> A, 1 -> B, ..., 25 -> Z, 26 -> AA, 27 -> AB
 */
export function indexToAlphabeticalCode(index: number): string {
  let n = Math.max(0, Math.floor(index));
  let result = '';
  while (n >= 0) {
    result = String.fromCharCode(65 + (n % 26)) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

/**
 * Formats an auto-assigned Exhibit ID based on 0-based index and selected numbering style.
 */
export function formatExhibitIdentifier(
  index: number,
  style: ExhibitNumberingStyle,
  customPrefix = 'EXH-'
): string {
  const safeIndex = Math.max(0, Math.floor(index));
  if (style === 'numeric') {
    return `Exhibit ${safeIndex + 1}`;
  }
  if (style === 'custom-prefix') {
    const cleanPrefix = (customPrefix || 'EXH-').trim() || 'EXH-';
    return `${cleanPrefix}${String(safeIndex + 1).padStart(3, '0')}`;
  }
  return `Exhibit ${indexToAlphabeticalCode(safeIndex)}`;
}

/**
 * Derives a clean human-readable Exhibit Title / Description from a PDF filename.
 */
export function inferDefaultExhibitDescription(fileName: string): string {
  const withoutExt = fileName.replace(/\.pdf$/i, '').trim();
  const strippedPrefix = withoutExt.replace(/^(?:exhibit|exh)?[\s_-]*[0-9a-z]{1,3}[\s_.-]+/i, '');
  const base = strippedPrefix || withoutExt || 'Court Exhibit Document';
  return base
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const MAX_EXHIBITS_PER_INDEX_PAGE = 18;

/**
 * Deterministically computes page numbers, slip-sheet positions, and continuous Bates ranges
 * across the entire merged exhibit packet.
 */
export function calculateExhibitPacketPlan(
  items: Array<
    Pick<
      ExhibitQueueItem,
      'id' | 'fileName' | 'pageCount' | 'exhibitId' | 'description' | 'insertSlipSheet'
    >
  >,
  options: ExhibitMergerOptions
): ExhibitPacketPlan {
  if (items.length === 0) {
    return {
      indexPageCount: 0,
      totalPacketPages: 0,
      entries: [],
      pageBatesLabels: {},
      firstBatesLabel: null,
      lastBatesLabel: null,
    };
  }

  const indexPageCount = options.prependExhibitIndex
    ? Math.max(1, Math.ceil(items.length / MAX_EXHIBITS_PER_INDEX_PAGE))
    : 0;

  let currentPageCursor = indexPageCount + 1;
  let batesSequenceOffset = 0;
  const pageBatesLabels: Record<number, string> = {};
  let firstBatesLabel: string | null = null;
  let lastBatesLabel: string | null = null;

  const batesConfigSlice = {
    prefix: options.batesPrefix,
    suffix: '',
    startNumber: Math.max(1, Math.floor(options.batesStartNumber || 1)),
    padding: clampPaddingDigits(options.batesPadding),
  };

  // If continuous Bates is active and user did NOT check skipBatesOnSlipSheets,
  // stamp the index cover page(s) as well.
  if (options.applyContinuousBates && !options.skipBatesOnSlipSheets && indexPageCount > 0) {
    for (let p = 1; p <= indexPageCount; p++) {
      const label = formatBatesLabel(batesConfigSlice, batesSequenceOffset++);
      pageBatesLabels[p] = label;
      if (!firstBatesLabel) firstBatesLabel = label;
      lastBatesLabel = label;
    }
  }

  const entries: PlannedExhibitEntry[] = items.map((item, idx) => {
    const safePages = Math.max(1, item.pageCount);
    const hasSlipSheet = Boolean(options.enableSlipSheets && item.insertSlipSheet);
    let slipSheetPage: number | null = null;

    if (hasSlipSheet) {
      slipSheetPage = currentPageCursor;
      currentPageCursor += 1;
    }

    const contentStartPage = currentPageCursor;
    const contentEndPage = contentStartPage + safePages - 1;
    currentPageCursor = contentEndPage + 1;

    const packetStartPage = slipSheetPage ?? contentStartPage;
    const packetEndPage = contentEndPage;

    let exhibitFirstBates: string | null = null;
    let exhibitLastBates: string | null = null;

    if (options.applyContinuousBates) {
      if (hasSlipSheet && slipSheetPage !== null && !options.skipBatesOnSlipSheets) {
        const label = formatBatesLabel(batesConfigSlice, batesSequenceOffset++);
        pageBatesLabels[slipSheetPage] = label;
        exhibitFirstBates = label;
        exhibitLastBates = label;
        if (!firstBatesLabel) firstBatesLabel = label;
        lastBatesLabel = label;
      }

      for (let p = contentStartPage; p <= contentEndPage; p++) {
        const label = formatBatesLabel(batesConfigSlice, batesSequenceOffset++);
        pageBatesLabels[p] = label;
        if (!exhibitFirstBates) exhibitFirstBates = label;
        exhibitLastBates = label;
        if (!firstBatesLabel) firstBatesLabel = label;
        lastBatesLabel = label;
      }
    }

    return {
      id: item.id,
      exhibitId: item.exhibitId.trim() || formatExhibitIdentifier(idx, options.numberingStyle, options.customPrefix),
      description: item.description.trim() || inferDefaultExhibitDescription(item.fileName),
      fileName: item.fileName,
      sourcePageCount: safePages,
      hasSlipSheet,
      slipSheetPage,
      contentStartPage,
      contentEndPage,
      packetStartPage,
      packetEndPage,
      batesStart: exhibitFirstBates || '—',
      batesEnd: exhibitLastBates || '—',
    };
  });

  return {
    indexPageCount,
    totalPacketPages: currentPageCursor - 1,
    entries,
    pageBatesLabels,
    firstBatesLabel,
    lastBatesLabel,
  };
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates an attorney-ready CSV Exhibit Index matching the assembled packet.
 */
export function generateExhibitIndexCsv(
  plan: ExhibitPacketPlan,
  caseCaptionHeader = ''
): string {
  const rows: string[][] = [];
  if (caseCaptionHeader.trim()) {
    rows.push(['Case Caption', caseCaptionHeader.trim()]);
    rows.push([]);
  }
  rows.push([
    'Exhibit ID',
    'Exhibit Title / Description',
    'Source Filename',
    'Exhibit Pages',
    'Slip-Sheet Inserted',
    'Packet Page Range',
    'Bates Range',
  ]);

  for (const entry of plan.entries) {
    const pageRange =
      entry.packetStartPage === entry.packetEndPage
        ? `Page ${entry.packetStartPage}`
        : `Pages ${entry.packetStartPage}-${entry.packetEndPage}`;
    const batesRange =
      entry.batesStart === '—'
        ? 'Not Stamped'
        : entry.batesStart === entry.batesEnd
        ? entry.batesStart
        : `${entry.batesStart} to ${entry.batesEnd}`;

    rows.push([
      entry.exhibitId,
      entry.description,
      entry.fileName,
      String(entry.sourcePageCount),
      entry.hasSlipSheet ? 'Yes' : 'No',
      pageRange,
      batesRange,
    ]);
  }

  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n') + '\r\n';
}

function truncateTextToWidth(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string {
  const clean = text.trim();
  if (font.widthOfTextAtSize(clean, fontSize) <= maxWidth) {
    return clean;
  }
  let sliced = clean;
  while (sliced.length > 1 && font.widthOfTextAtSize(`${sliced}...`, fontSize) > maxWidth) {
    sliced = sliced.slice(0, -1);
  }
  return `${sliced}...`;
}

function drawExhibitIndexCoverPages(
  outDoc: PDFDocument,
  plan: ExhibitPacketPlan,
  options: ExhibitMergerOptions,
  helvetica: PDFFont,
  helveticaBold: PDFFont
): PDFPage[] {
  const createdPages: PDFPage[] = [];
  const totalIndexPages = plan.indexPageCount;

  for (let pageIdx = 0; pageIdx < totalIndexPages; pageIdx++) {
    const page = outDoc.addPage([612, 792]);
    createdPages.push(page);

    const chunk = plan.entries.slice(
      pageIdx * MAX_EXHIBITS_PER_INDEX_PAGE,
      (pageIdx + 1) * MAX_EXHIBITS_PER_INDEX_PAGE
    );

    let y = 726;

    if (options.caseCaptionHeader.trim()) {
      const caption = truncateTextToWidth(
        options.caseCaptionHeader.trim().toUpperCase(),
        helveticaBold,
        10,
        504
      );
      page.drawText(caption, {
        x: 54,
        y,
        size: 10,
        font: helveticaBold,
        color: rgb(0.11, 0.31, 0.85),
      });
      y -= 22;
    }

    page.drawText('EXHIBIT INDEX & TABLE OF CONTENTS', {
      x: 54,
      y,
      size: 16,
      font: helveticaBold,
      color: rgb(0.06, 0.09, 0.16),
    });

    y -= 18;
    const totalExhibits = plan.entries.length;
    const batesSummary =
      options.applyContinuousBates && plan.firstBatesLabel && plan.lastBatesLabel
        ? `   |   Bates Range: ${plan.firstBatesLabel} – ${plan.lastBatesLabel}`
        : '';
    page.drawText(
      `Total Exhibits: ${totalExhibits}   |   Total Packet Pages: ${plan.totalPacketPages}${batesSummary}`,
      {
        x: 54,
        y,
        size: 9.5,
        font: helvetica,
        color: rgb(0.32, 0.36, 0.44),
      }
    );

    y -= 14;
    page.drawLine({
      start: { x: 54, y },
      end: { x: 558, y },
      thickness: 1.2,
      color: rgb(0.11, 0.31, 0.85),
    });

    // Table Header Row
    y -= 22;
    page.drawRectangle({
      x: 54,
      y: y - 5,
      width: 504,
      height: 20,
      color: rgb(0.96, 0.97, 0.99),
    });

    page.drawText('EXHIBIT ID', {
      x: 60,
      y,
      size: 8.5,
      font: helveticaBold,
      color: rgb(0.2, 0.24, 0.32),
    });
    page.drawText('EXHIBIT TITLE / DESCRIPTION', {
      x: 150,
      y,
      size: 8.5,
      font: helveticaBold,
      color: rgb(0.2, 0.24, 0.32),
    });
    page.drawText('PAGES', {
      x: 365,
      y,
      size: 8.5,
      font: helveticaBold,
      color: rgb(0.2, 0.24, 0.32),
    });
    page.drawText('PACKET PGS', {
      x: 412,
      y,
      size: 8.5,
      font: helveticaBold,
      color: rgb(0.2, 0.24, 0.32),
    });
    page.drawText('BATES RANGE', {
      x: 480,
      y,
      size: 8.5,
      font: helveticaBold,
      color: rgb(0.2, 0.24, 0.32),
    });

    y -= 10;
    page.drawLine({
      start: { x: 54, y },
      end: { x: 558, y },
      thickness: 0.6,
      color: rgb(0.82, 0.85, 0.9),
    });

    // Table Body Rows
    for (const entry of chunk) {
      y -= 24;
      const exhLabel = truncateTextToWidth(entry.exhibitId, helveticaBold, 9.5, 84);
      const descLabel = truncateTextToWidth(entry.description, helvetica, 9.5, 205);
      const pagesLabel = `${entry.sourcePageCount}`;
      const packetRangeLabel =
        entry.packetStartPage === entry.packetEndPage
          ? `p. ${entry.packetStartPage}`
          : `pp. ${entry.packetStartPage}–${entry.packetEndPage}`;
      const batesRangeLabel =
        entry.batesStart === '—'
          ? '—'
          : entry.batesStart === entry.batesEnd
          ? entry.batesStart
          : `${entry.batesStart}..${entry.batesEnd}`;

      page.drawText(exhLabel, {
        x: 60,
        y,
        size: 9.5,
        font: helveticaBold,
        color: rgb(0.06, 0.09, 0.16),
      });
      page.drawText(descLabel, {
        x: 150,
        y,
        size: 9.5,
        font: helvetica,
        color: rgb(0.15, 0.18, 0.24),
      });
      page.drawText(pagesLabel, {
        x: 372,
        y,
        size: 9,
        font: helvetica,
        color: rgb(0.28, 0.32, 0.4),
      });
      page.drawText(packetRangeLabel, {
        x: 412,
        y,
        size: 9,
        font: helvetica,
        color: rgb(0.11, 0.31, 0.85),
      });
      page.drawText(truncateTextToWidth(batesRangeLabel, helvetica, 8.5, 76), {
        x: 480,
        y,
        size: 8.5,
        font: helvetica,
        color: rgb(0.28, 0.32, 0.4),
      });

      page.drawLine({
        start: { x: 54, y: y - 7 },
        end: { x: 558, y: y - 7 },
        thickness: 0.4,
        color: rgb(0.9, 0.92, 0.95),
      });
    }

    // Footer note
    page.drawText(
      `Generated Locally in Browser by LegalBates (LegalPDFTools) • Zero Server Retention • Index Page ${
        pageIdx + 1
      } of ${totalIndexPages}`,
      {
        x: 54,
        y: 36,
        size: 8,
        font: helvetica,
        color: rgb(0.45, 0.5, 0.58),
      }
    );
  }

  return createdPages;
}

function drawExhibitSlipSheetPage(
  outDoc: PDFDocument,
  entry: PlannedExhibitEntry,
  options: ExhibitMergerOptions,
  helvetica: PDFFont,
  helveticaBold: PDFFont
): PDFPage {
  const page = outDoc.addPage([612, 792]);
  const width = 612;

  if (options.slipSheetLayout === 'bottom-right-tab') {
    // Top-left caption & header block
    if (options.caseCaptionHeader.trim()) {
      const cap = truncateTextToWidth(
        options.caseCaptionHeader.trim().toUpperCase(),
        helveticaBold,
        10,
        504
      );
      page.drawText(cap, {
        x: 54,
        y: 720,
        size: 10,
        font: helveticaBold,
        color: rgb(0.25, 0.3, 0.38),
      });
      page.drawLine({
        start: { x: 54, y: 708 },
        end: { x: 558, y: 708 },
        thickness: 0.75,
        color: rgb(0.82, 0.85, 0.9),
      });
    }

    page.drawText('COURT EXHIBIT SEPARATOR SLIP-SHEET', {
      x: 54,
      y: 676,
      size: 9,
      font: helveticaBold,
      color: rgb(0.11, 0.31, 0.85),
    });

    const descLine = truncateTextToWidth(entry.description, helveticaBold, 16, 504);
    page.drawText(descLine, {
      x: 54,
      y: 648,
      size: 16,
      font: helveticaBold,
      color: rgb(0.06, 0.09, 0.16),
    });

    page.drawText(
      `Source Document: ${entry.fileName} (${entry.sourcePageCount} ${
        entry.sourcePageCount === 1 ? 'page' : 'pages'
      })`,
      {
        x: 54,
        y: 624,
        size: 10,
        font: helvetica,
        color: rgb(0.35, 0.4, 0.48),
      }
    );

    // Boxed Bottom-Right Tab for physical/digital binder indexing
    const boxX = 336;
    const boxY = 64;
    const boxW = 222;
    const boxH = 96;

    page.drawRectangle({
      x: boxX,
      y: boxY,
      width: boxW,
      height: boxH,
      color: rgb(0.97, 0.98, 1),
      borderColor: rgb(0.11, 0.31, 0.85),
      borderWidth: 1.75,
    });

    const exhTitle = truncateTextToWidth(entry.exhibitId.toUpperCase(), helveticaBold, 22, boxW - 24);
    const exhW = helveticaBold.widthOfTextAtSize(exhTitle, 22);
    page.drawText(exhTitle, {
      x: boxX + (boxW - exhW) / 2,
      y: boxY + 52,
      size: 22,
      font: helveticaBold,
      color: rgb(0.06, 0.09, 0.16),
    });

    const subDesc = truncateTextToWidth(entry.description, helvetica, 9.5, boxW - 24);
    const subW = helvetica.widthOfTextAtSize(subDesc, 9.5);
    page.drawText(subDesc, {
      x: boxX + (boxW - subW) / 2,
      y: boxY + 26,
      size: 9.5,
      font: helvetica,
      color: rgb(0.28, 0.33, 0.42),
    });

    return page;
  }

  // Default: Classic Centered Layout on US Letter (612 x 792 pt)
  if (options.caseCaptionHeader.trim()) {
    const cap = truncateTextToWidth(
      options.caseCaptionHeader.trim().toUpperCase(),
      helveticaBold,
      10.5,
      504
    );
    const capWidth = helveticaBold.widthOfTextAtSize(cap, 10.5);
    page.drawText(cap, {
      x: (width - capWidth) / 2,
      y: 696,
      size: 10.5,
      font: helveticaBold,
      color: rgb(0.28, 0.32, 0.4),
    });
  }

  const exhIdText = truncateTextToWidth(entry.exhibitId.toUpperCase(), helveticaBold, 34, 504);
  const exhIdWidth = helveticaBold.widthOfTextAtSize(exhIdText, 34);
  page.drawText(exhIdText, {
    x: (width - exhIdWidth) / 2,
    y: 432,
    size: 34,
    font: helveticaBold,
    color: rgb(0.06, 0.09, 0.16),
  });

  // Crisp centered horizontal rule
  page.drawLine({
    start: { x: 186, y: 404 },
    end: { x: 426, y: 404 },
    thickness: 1.5,
    color: rgb(0.11, 0.31, 0.85),
  });

  const descText = truncateTextToWidth(entry.description, helvetica, 14, 480);
  const descWidth = helvetica.widthOfTextAtSize(descText, 14);
  page.drawText(descText, {
    x: (width - descWidth) / 2,
    y: 372,
    size: 14,
    font: helvetica,
    color: rgb(0.2, 0.24, 0.32),
  });

  const metaLine = `${entry.sourcePageCount} ${
    entry.sourcePageCount === 1 ? 'Page' : 'Pages'
  } • Packet Pages ${entry.packetStartPage}–${entry.packetEndPage}`;
  const metaWidth = helvetica.widthOfTextAtSize(metaLine, 9.5);
  page.drawText(metaLine, {
    x: (width - metaWidth) / 2,
    y: 344,
    size: 9.5,
    font: helvetica,
    color: rgb(0.45, 0.5, 0.58),
  });

  return page;
}

interface BookmarkTarget {
  title: string;
  pageIndex0: number; // 0-indexed page in outDoc
}

/**
 * Attaches low-level PDF Outlines (clickable bookmarks in Adobe Acrobat, Preview, Chrome PDF Viewer)
 * pointing directly to each exhibit's starting page.
 */
function attachPdfBookmarks(outDoc: PDFDocument, bookmarks: BookmarkTarget[]): void {
  const pages = outDoc.getPages();
  const validBookmarks = bookmarks.filter(
    (b) => b.pageIndex0 >= 0 && b.pageIndex0 < pages.length
  );
  if (validBookmarks.length === 0) return;

  const context = outDoc.context;
  const outlinesDictRef = context.nextRef();

  const itemRefs: PDFRef[] = validBookmarks.map(() => context.nextRef());

  validBookmarks.forEach((bm, idx) => {
    const targetPage = pages[bm.pageIndex0];
    const destArray = context.obj([
      targetPage.ref,
      PDFName.of('XYZ'),
      null,
      null,
      null,
    ]);

    const itemDict: PDFDict = context.obj({
      Title: PDFString.of(bm.title),
      Parent: outlinesDictRef,
      Dest: destArray,
    });

    if (idx > 0) {
      itemDict.set(PDFName.of('Prev'), itemRefs[idx - 1]);
    }
    if (idx < validBookmarks.length - 1) {
      itemDict.set(PDFName.of('Next'), itemRefs[idx + 1]);
    }

    context.assign(itemRefs[idx], itemDict);
  });

  const outlinesDict: PDFDict = context.obj({
    Type: PDFName.of('Outlines'),
    First: itemRefs[0],
    Last: itemRefs[itemRefs.length - 1],
    Count: PDFNumber.of(validBookmarks.length),
  });

  context.assign(outlinesDictRef, outlinesDict);
  outDoc.catalog.set(PDFName.of('Outlines'), outlinesDictRef);
  outDoc.catalog.set(PDFName.of('PageMode'), PDFName.of('UseOutlines'));
}

/**
 * Assembles the complete Court Exhibit Packet PDF in browser memory:
 * 1. Optional Exhibit Index / Table of Contents cover page
 * 2. Optional US Letter (612x792 pt) slip-sheet before each exhibit
 * 3. All copied pages from each exhibit PDF
 * 4. Optional continuous sequential Bates stamps across the packet
 * 5. Clickable PDF Outlines / Bookmarks pointing to each exhibit
 */
export async function mergeCourtExhibitsPdf(
  items: ExhibitQueueItem[],
  options: ExhibitMergerOptions,
  onProgress?: (message: string) => void
): Promise<{ bytes: Uint8Array; plan: ExhibitPacketPlan; totalPages: number }> {
  if (items.length === 0) {
    throw new Error('Please add at least one PDF to the Exhibit Queue before merging.');
  }

  const plan = calculateExhibitPacketPlan(items, options);
  const outDoc = await PDFDocument.create();
  const helvetica = await outDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await outDoc.embedFont(StandardFonts.HelveticaBold);

  // 1. Optional Exhibit Index Cover Page(s)
  if (options.prependExhibitIndex && plan.indexPageCount > 0) {
    onProgress?.('Generating Exhibit Index & Table of Contents cover page...');
    drawExhibitIndexCoverPages(outDoc, plan, options, helvetica, helveticaBold);
  }

  // 2. Slip-Sheets + Exhibit Pages
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const entry = plan.entries[i];

    onProgress?.(
      `Assembling ${entry.exhibitId}: ${entry.description} (${item.pageCount} ${
        item.pageCount === 1 ? 'page' : 'pages'
      })...`
    );

    if (entry.hasSlipSheet) {
      drawExhibitSlipSheetPage(outDoc, entry, options, helvetica, helveticaBold);
    }

    const sourcePdf = await PDFDocument.load(item.bytes);
    const pageIndices = sourcePdf.getPageIndices();
    const copiedPages = await outDoc.copyPages(sourcePdf, pageIndices);
    for (const copiedPage of copiedPages) {
      outDoc.addPage(copiedPage);
    }
  }

  // 3. Optional Continuous Bates Numbering Across Packet
  const allPages = outDoc.getPages();
  if (options.applyContinuousBates) {
    onProgress?.('Stamping continuous Bates numbers across assembled court packet...');
    allPages.forEach((page, pageIdx0) => {
      const pageNum1 = pageIdx0 + 1;
      const batesLabel = plan.pageBatesLabels[pageNum1];
      if (!batesLabel) return;

      const { width } = page.getSize();
      const fontSize = 10.5;
      const textWidth = helveticaBold.widthOfTextAtSize(batesLabel, fontSize);
      const x = Math.max(24, width - 36 - textWidth);
      const y = 24;

      page.drawText(batesLabel, {
        x,
        y,
        size: fontSize,
        font: helveticaBold,
        color: rgb(0.07, 0.09, 0.15),
      });
    });
  }

  // 4. Optional Clickable PDF Outmarks / Bookmarks
  if (options.generatePdfBookmarks) {
    onProgress?.('Embedding clickable PDF Outlines (Bookmarks)...');
    const bookmarks: BookmarkTarget[] = [];
    if (options.prependExhibitIndex && plan.indexPageCount > 0) {
      bookmarks.push({
        title: 'Exhibit Index & Table of Contents',
        pageIndex0: 0,
      });
    }
    for (const entry of plan.entries) {
      bookmarks.push({
        title: `${entry.exhibitId} — ${entry.description}`,
        pageIndex0: entry.packetStartPage - 1,
      });
    }
    attachPdfBookmarks(outDoc, bookmarks);
  }

  // 5. Metadata sanitization or clean court packet title
  if (options.sanitizeMetadata) {
    sanitizeMergedDocumentMetadata(outDoc);
  } else {
    outDoc.setTitle(
      options.caseCaptionHeader.trim()
        ? `${options.caseCaptionHeader.trim()} — Court Exhibit Packet`
        : 'Merged Court Exhibit Packet'
    );
  }

  const bytes = await outDoc.save({ useObjectStreams: true });
  return {
    bytes,
    plan,
    totalPages: allPages.length,
  };
}

/**
 * Generates 3 realistic sample court exhibit PDFs in browser memory so users can test
 * sorting, slip-sheets, table of contents generation, and Bates numbering immediately.
 */
export async function generateSampleCourtExhibitsQueue(): Promise<ExhibitQueueItem[]> {
  const samples: Array<{
    fileName: string;
    exhibitId: string;
    description: string;
    heading: string;
    pages: string[][];
  }> = [
    {
      fileName: '01_Signed_Executive_Employment_Agreement.pdf',
      exhibitId: 'Exhibit A',
      description: 'Signed Executive Employment Agreement',
      heading: 'EXECUTIVE EMPLOYMENT & NON-COMPETE AGREEMENT',
      pages: [
        [
          'THIS EXECUTIVE EMPLOYMENT AGREEMENT ("Agreement") is entered into as of January 15, 2026,',
          'by and between Acme Holdings Corp. ("Company") and Julian Mercer ("Executive").',
          '',
          '1. POSITION AND DUTIES: Executive shall serve as Senior Managing Director of Corporate',
          '   Strategy and shall report directly to the Board of Directors.',
          '2. BASE COMPENSATION: Company shall pay Executive an annual base salary of $425,000,',
          '   payable in accordance with standard bi-weekly payroll practices.',
          '3. CONFIDENTIALITY & PROPRIETARY INFORMATION: Executive acknowledges access to trade',
          '   secrets and covenants not to disclose proprietary schedules outside litigation.',
        ],
        [
          '4. SEVERANCE AND TERMINATION PROVISIONS:',
          '   In the event of termination without Cause, Executive shall receive twelve (12) months',
          '   of continuation salary and accelerated vesting of Tranche I equity awards.',
          '',
          'IN WITNESS WHEREOF, the parties have executed this Agreement as of the date first written.',
          '',
          'SIGNED: /s/ Julian Mercer (Executive)          DATE: 01/15/2026',
          'SIGNED: /s/ Eleanor Vance (General Counsel)    DATE: 01/15/2026',
        ],
      ],
    },
    {
      fileName: '02_Q1_Escrow_Wire_Transfer_Ledger.pdf',
      exhibitId: 'Exhibit B',
      description: 'Q1 Escrow Wire Transfer & Settlement Ledger',
      heading: 'CONFIDENTIAL ESCROW WIRE DISBURSEMENT SCHEDULE — Q1 2026',
      pages: [
        [
          'Clearing Institution: JPMorgan Chase Private Bank, N.A.',
          'Escrow Reference: ESC-2026-0142-ACME',
          '',
          'Tranche 01 Disbursement Date: 02/03/2026   |   Amount: $1,250,000.00 USD',
          'Tranche 02 Disbursement Date: 02/19/2026   |   Amount: $840,500.00 USD',
          '',
          'Certified true and correct extract from the corporate treasury ledger produced',
          'pursuant to Rule 34 of the Federal Rules of Civil Procedure.',
        ],
      ],
    },
    {
      fileName: '03_Board_Audit_Committee_Minutes.pdf',
      exhibitId: 'Exhibit C',
      description: 'Board Audit Committee Resolution & Minutes',
      heading: 'MINUTES OF SPECIAL MEETING OF THE AUDIT COMMITTEE',
      pages: [
        [
          'Date of Meeting: March 04, 2026   |   Location: San Francisco Corporate Headquarters',
          'Present: E. Vance (Chair), H. Lindqvist, M. Chen',
          '',
          'RESOLVED, that the Audit Committee ratifies the Q1 Escrow Settlement Schedule and',
          'authorizes outside litigation counsel to assemble all supporting exhibits with',
          'indexed slip-sheets and sequential Bates numbering for court filing.',
        ],
      ],
    },
  ];

  const queue: ExhibitQueueItem[] = [];

  for (let i = 0; i < samples.length; i++) {
    const spec = samples[i];
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);

    for (let p = 0; p < spec.pages.length; p++) {
      const page = doc.addPage([612, 792]);
      page.drawText(spec.heading, {
        x: 54,
        y: 720,
        size: 12,
        font: bold,
        color: rgb(0.07, 0.09, 0.15),
      });
      page.drawLine({
        start: { x: 54, y: 706 },
        end: { x: 558, y: 706 },
        thickness: 0.75,
        color: rgb(0.78, 0.82, 0.88),
      });

      let y = 674;
      for (const line of spec.pages[p]) {
        if (line) {
          page.drawText(line, {
            x: 54,
            y,
            size: 10.5,
            font,
            color: rgb(0.12, 0.15, 0.22),
          });
        }
        y -= line === '' ? 14 : 20;
      }
    }

    const bytes = await doc.save();
    queue.push({
      id: `sample-exhibit-${i + 1}`,
      fileName: spec.fileName,
      sizeBytes: bytes.byteLength,
      pageCount: spec.pages.length,
      bytes,
      exhibitId: spec.exhibitId,
      description: spec.description,
      insertSlipSheet: true,
    });
  }

  return queue;
}
