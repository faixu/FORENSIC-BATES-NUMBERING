/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PDFDocument, PDFName, StandardFonts, rgb } from 'pdf-lib';
import { buildStoreZipArchive, type ZipArchiveEntry } from './evidencePhotoPrep';

export type PdfImageToolRoute =
  | '/resize-pdf'
  | '/split-pdf'
  | '/add-page-numbers-pdf'
  | '/merge-pdf'
  | '/image-resizer'
  | '/png-to-jpg'
  | '/images-to-pdf';

export const PDF_IMAGE_TOOL_ROUTES: PdfImageToolRoute[] = [
  '/resize-pdf',
  '/split-pdf',
  '/add-page-numbers-pdf',
  '/merge-pdf',
  '/image-resizer',
  '/png-to-jpg',
  '/images-to-pdf',
];

export interface PdfImageToolSeoConfig {
  route: PdfImageToolRoute;
  category: 'PDF UTILITIES' | 'IMAGE UTILITIES';
  dropdownTitle: string;
  dropdownSubtext: string;
  heroBadge: string;
  h1: string;
  subtitle: string;
  metaTitle: string;
  metaDescription: string;
  howItWorks: Array<{ step: string; title: string; description: string }>;
  faqs: Array<{ question: string; answer: string }>;
}

export const PDF_IMAGE_TOOLS_SEO_REGISTRY: Record<PdfImageToolRoute, PdfImageToolSeoConfig> = {
  '/resize-pdf': {
    route: '/resize-pdf',
    category: 'PDF UTILITIES',
    dropdownTitle: 'PDF Resizer & Compressor',
    dropdownSubtext: 'Resize to Letter/A4, add margins, or reduce file size',
    heroBadge: 'Client-Side PDF Page Standardizer & DPI Compressor',
    h1: 'PDF Resizer & Compressor',
    subtitle:
      'Standardize PDF pages to US Letter, A4, US Legal, or custom scale with safe margin padding and optional DPI compression—100% locally in your browser.',
    metaTitle: 'PDF Resizer & Compressor — Resize to US Letter/A4 & Shrink File Size | LegalBates',
    metaDescription:
      'Resize PDF pages to US Letter, A4, or US Legal, add safe margin padding, and compress scanned PDFs with 150–300 DPI downsampling in your browser with zero server uploads.',
    howItWorks: [
      {
        step: 'Step 01',
        title: 'Drop Your PDF Locally',
        description:
          'Load any PDF up to 50MB directly into browser memory. Your document never leaves your device.',
      },
      {
        step: 'Step 02',
        title: 'Choose Page Size, Margin & Compression',
        description:
          'Select US Letter, A4, US Legal, or Custom Scale %, add 0.25"–1.0" margin padding, and optionally enable 150/200/300 DPI compression.',
      },
      {
        step: 'Step 03',
        title: 'Compare Size & Download',
        description:
          'Inspect the before-and-after byte size comparison and download your standardized, compressed PDF immediately.',
      },
    ],
    faqs: [
      {
        question: 'Does resizing a PDF clip any text or signatures near the page edge?',
        answer:
          'No. The resizer embeds each source page proportionally inside the target paper dimensions and applies your chosen safe margin padding (0.25 in to 1.0 in) so nothing is cropped.',
      },
      {
        question: 'How does the optional DPI compression reduce PDF file size?',
        answer:
          'When compression is enabled (150, 200, or 300 DPI), each page is rendered locally onto an HTML5 canvas at the target DPI and re-encoded as an optimized JPEG stream inside a fresh PDF container.',
      },
    ],
  },
  '/split-pdf': {
    route: '/split-pdf',
    category: 'PDF UTILITIES',
    dropdownTitle: 'Split PDF',
    dropdownSubtext: 'Split by page ranges, extract pages, or split every N pages',
    heroBadge: 'Browser-Native PDF Page Extractor & Range Splitter',
    h1: 'Split PDF & Extract Pages',
    subtitle:
      'Inspect every page in your PDF and split by custom page ranges, extract selected pages into a single PDF, or break into fixed N-page files.',
    metaTitle: 'Split PDF by Page Ranges or Extract Pages Locally | LegalBates',
    metaDescription:
      'Split PDF files by custom page ranges, extract specific pages into one PDF, or split every N pages in your browser with zero server uploads. Export as a single PDF or ZIP bundle.',
    howItWorks: [
      {
        step: 'Step 01',
        title: 'Load PDF & Inspect Pages',
        description:
          'Drop a PDF file to view the interactive page grid and select or deselect individual pages.',
      },
      {
        step: 'Step 02',
        title: 'Pick Your Split Mode',
        description:
          'Choose Custom Ranges (e.g., 1-3, 4-8), Extract Selected Pages into One PDF, or Split Every N Pages.',
      },
      {
        step: 'Step 03',
        title: 'Download Single PDF or .ZIP',
        description:
          'Export a single extracted PDF or download a single .ZIP archive containing all split PDF segments.',
      },
    ],
    faqs: [
      {
        question: 'Can I extract non-consecutive pages into a single PDF?',
        answer:
          'Yes. Switch to "Extract Selected Pages into One PDF" and click any combination of pages in the page grid (or type ranges like 1, 3, 5-7) to combine them into a single clean PDF.',
      },
      {
        question: 'How are multiple split files downloaded?',
        answer:
          'When your split configuration produces multiple PDF files, LegalBates packages them into a single .ZIP archive directly in your browser so you do not have to approve multiple downloads.',
      },
    ],
  },
  '/add-page-numbers-pdf': {
    route: '/add-page-numbers-pdf',
    category: 'PDF UTILITIES',
    dropdownTitle: 'Add Page Numbers to PDF',
    dropdownSubtext: 'Custom footer/header numbering (1 of N, Page 1)',
    heroBadge: 'Custom Header & Footer PDF Page Numbering',
    h1: 'Add Page Numbers to PDF',
    subtitle:
      'Stamp clean header or footer page numbers (1, Page 1, 1 of N, Page 1 of N) with live Page 1 placement preview, custom starting numbers, and cover-page skipping.',
    metaTitle: 'Add Page Numbers to PDF — Custom Header & Footer Numbering | LegalBates',
    metaDescription:
      'Add page numbers to any PDF in your browser with zero server uploads. Choose header or footer position, "Page 1 of N" formatting, font size, margin distance, and cover page skipping.',
    howItWorks: [
      {
        step: 'Step 01',
        title: 'Upload PDF & Preview Page 1',
        description:
          'Select your PDF to see a live placement diagram showing exact page number coordinates.',
      },
      {
        step: 'Step 02',
        title: 'Customize Format & Position',
        description:
          'Select Bottom/Top alignment, format (Page 1 of N), start number, font size (9pt–14pt), margin offset, and optional cover-page skip.',
      },
      {
        step: 'Step 03',
        title: 'Stamp & Download PDF',
        description:
          'Embed crisp vector page numbers across all target pages and download your numbered PDF immediately.',
      },
    ],
    faqs: [
      {
        question: 'Can I skip numbering on the cover page and start with 1 on Page 2?',
        answer:
          'Yes. Enable "Skip Cover Page (Start numbering on Page 2)" and set Start Number to 1. Page 1 will remain unnumbered while Page 2 begins at your chosen starting number.',
      },
      {
        question: 'Are page numbers added as crisp vector text?',
        answer:
          'Yes. Page numbers are embedded using standard PDF vector fonts so they remain razor-sharp at any zoom level or print resolution.',
      },
    ],
  },
  '/merge-pdf': {
    route: '/merge-pdf',
    category: 'PDF UTILITIES',
    dropdownTitle: 'Merge PDFs',
    dropdownSubtext: 'Combine multiple PDF files in drag-and-drop order',
    heroBadge: 'Zero-Upload Multi-PDF Document Combiner',
    h1: 'Merge PDFs in Browser',
    subtitle:
      'Combine multiple PDF files in your exact drag-and-drop order with instant page count inspection and 100% local browser execution.',
    metaTitle: 'Merge PDFs Free in Browser — Zero Server Upload PDF Combiner | LegalBates',
    metaDescription:
      'Combine multiple PDF files in your browser with zero server uploads. Reorder files, inspect page counts per document, and merge up to 50MB into a single PDF instantly.',
    howItWorks: [
      {
        step: 'Step 01',
        title: 'Drop Multiple PDF Files',
        description:
          'Drag and drop two or more PDF documents into the browser queue (up to 50MB combined).',
      },
      {
        step: 'Step 02',
        title: 'Reorder Your Queue',
        description:
          'Use drag-and-drop or the Move Up / Move Down buttons to arrange the exact file sequence.',
      },
      {
        step: 'Step 03',
        title: 'Merge & Download PDF',
        description:
          'Click "Merge & Download PDF" to combine all pages into a single sanitized PDF file.',
      },
    ],
    faqs: [
      {
        question: 'Does merging PDFs alter the quality or resolution of my original pages?',
        answer:
          'No. Pages are copied directly at their native vector and image resolution without re-compression.',
      },
      {
        question: 'Is there a limit on the number of PDFs I can merge?',
        answer:
          'You can merge as many PDF files as you like up to a combined session size of 50MB inside your browser.',
      },
    ],
  },
  '/image-resizer': {
    route: '/image-resizer',
    category: 'IMAGE UTILITIES',
    dropdownTitle: 'Image Resizer & Compressor',
    dropdownSubtext: 'Batch resize by px, %, or target KB file size',
    heroBadge: 'Batch Image Dimension Resizer & KB Compressor',
    h1: 'Image Resizer & Compressor',
    subtitle:
      'Batch resize JPG, PNG, and WebP images by exact pixel dimensions, percentage, or presets, control compression quality, and strip EXIF/GPS metadata locally.',
    metaTitle: 'Batch Image Resizer & Compressor — Resize by Pixels, % or Target KB | LegalBates',
    metaDescription:
      'Batch resize and compress JPG, PNG, and WebP images in your browser with zero server uploads. Resize by exact px, percentage, or presets, adjust quality, and strip EXIF metadata.',
    howItWorks: [
      {
        step: 'Step 01',
        title: 'Upload Batch of Images',
        description:
          'Drop JPG, PNG, or WebP files to inspect original pixel dimensions and file sizes.',
      },
      {
        step: 'Step 02',
        title: 'Set Resize Mode & Quality',
        description:
          'Choose Exact Width/Height (with aspect lock), Percentage (25%–200%), or Document Presets, and set the quality slider.',
      },
      {
        step: 'Step 03',
        title: 'Download Image or .ZIP Bundle',
        description:
          'Compare before/after dimensions and file sizes, then download a single image or a .ZIP archive of all resized photos.',
      },
    ],
    faqs: [
      {
        question: 'Does resizing strip hidden camera EXIF and GPS location data?',
        answer:
          'Yes. When "Strip EXIF/GPS Metadata" is checked, each image is redrawn onto a clean HTML5 canvas, removing all embedded GPS coordinates and device metadata.',
      },
      {
        question: 'Can I lock the aspect ratio when entering an exact pixel width?',
        answer:
          'Yes. With "Lock Aspect Ratio" enabled, changing the target width automatically calculates the proportional height for each image so photos never look stretched.',
      },
    ],
  },
  '/png-to-jpg': {
    route: '/png-to-jpg',
    category: 'IMAGE UTILITIES',
    dropdownTitle: 'PNG to JPG / WebP Converter',
    dropdownSubtext: 'Batch convert PNG, JPG, and WebP locally',
    heroBadge: 'Zero-Upload Batch Image Format Converter',
    h1: 'PNG to JPG / WebP Converter',
    subtitle:
      'Batch convert images between JPG, PNG, and WebP in your browser with customizable transparent background fill color and quality controls.',
    metaTitle: 'PNG to JPG & WebP Converter — Batch Convert Images in Browser | LegalBates',
    metaDescription:
      'Batch convert PNG, JPG, and WebP images locally in your browser with zero server uploads. Customize transparent background fill color (#FFFFFF) and download single files or a ZIP archive.',
    howItWorks: [
      {
        step: 'Step 01',
        title: 'Drop PNG, JPG, or WebP Files',
        description:
          'Add one or more images to the local conversion queue.',
      },
      {
        step: 'Step 02',
        title: 'Choose Output Format & Background Fill',
        description:
          'Select JPG, PNG, or WebP output, pick a background fill color for transparent PNGs, and set encoding quality.',
      },
      {
        step: 'Step 03',
        title: 'Convert & Download (.JPG / .PNG / .WEBP / .ZIP)',
        description:
          'Download a single converted image immediately or export a .ZIP bundle when converting multiple images.',
      },
    ],
    faqs: [
      {
        question: 'What happens to transparent areas when converting a PNG to JPG?',
        answer:
          'Because the JPEG format does not support transparency, our converter fills transparent pixels with your chosen background color (pure white #FFFFFF by default) before encoding.',
      },
      {
        question: 'Can I also convert JPG or WebP files back to PNG?',
        answer:
          'Yes. Simply choose PNG or WebP as the target output format in the Processing Options panel to convert in any direction.',
      },
    ],
  },
  '/images-to-pdf': {
    route: '/images-to-pdf',
    category: 'IMAGE UTILITIES',
    dropdownTitle: 'Images to PDF Converter',
    dropdownSubtext: 'Convert JPG/PNG images into a formatted PDF',
    heroBadge: 'Multi-Image to Formatted PDF Document Builder',
    h1: 'Images to PDF Converter',
    subtitle:
      'Combine JPG, PNG, and WebP images into a clean, multi-page PDF document with selectable paper size (US Letter, A4, or Fit to Image), orientation, and margins.',
    metaTitle: 'Images to PDF Converter — Combine JPG, PNG & WebP into PDF | LegalBates',
    metaDescription:
      'Convert JPG, PNG, and WebP images into a formatted multi-page PDF in your browser with zero server uploads. Reorder images and choose US Letter, A4, or Fit-to-Image layout.',
    howItWorks: [
      {
        step: 'Step 01',
        title: 'Add & Reorder Your Images',
        description:
          'Upload JPG, PNG, or WebP files and arrange their page order using drag-and-drop or up/down arrows.',
      },
      {
        step: 'Step 02',
        title: 'Configure Page Size, Orientation & Margin',
        description:
          'Choose US Letter, A4, or Fit to Image, Portrait or Landscape orientation, and None, Small, or Standard margins.',
      },
      {
        step: 'Step 03',
        title: 'Export Combined PDF',
        description:
          'Generate and download your combined multi-page PDF with zero EXIF metadata or server uploads.',
      },
    ],
    faqs: [
      {
        question: 'What is the difference between US Letter/A4 and "Fit to Image" page size?',
        answer:
          'US Letter and A4 place every image onto uniform standard-sized pages for printing or court filing, whereas "Fit to Image" sizes each PDF page to match the exact aspect ratio of each photo.',
      },
      {
        question: 'Are WebP and PNG images supported alongside JPGs?',
        answer:
          'Yes. Every uploaded JPG, PNG, or WebP image is normalized locally via HTML5 Canvas and embedded cleanly into your combined PDF.',
      },
    ],
  },
};

function sanitizePdfCatalog(pdfDoc: PDFDocument): void {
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

// ============================================================================
// 1. /resize-pdf — PDF Resizer & Compressor
// ============================================================================

export type PdfResizeTargetPaper = 'letter' | 'a4' | 'legal' | 'custom_scale';
export type PdfCompressionDpi = 'none' | 150 | 200 | 300;

export interface PdfResizeOptions {
  targetPaper: PdfResizeTargetPaper;
  customScalePercent: number; // e.g. 50..150
  marginInches: 0 | 0.25 | 0.5 | 0.75 | 1.0;
  compressionDpi: PdfCompressionDpi;
}

export function getPdfResizePaperDimensions(
  targetPaper: PdfResizeTargetPaper,
  sourceWidthPt: number,
  sourceHeightPt: number,
  customScalePercent: number
): { widthPt: number; heightPt: number; label: string } {
  if (targetPaper === 'a4') {
    return { widthPt: 595.28, heightPt: 841.89, label: 'A4 (210 × 297 mm)' };
  }
  if (targetPaper === 'legal') {
    return { widthPt: 612, heightPt: 1008, label: 'US Legal (8.5 × 14 in)' };
  }
  if (targetPaper === 'custom_scale') {
    const safePct = Math.max(20, Math.min(200, Number(customScalePercent) || 100));
    const factor = safePct / 100;
    return {
      widthPt: Math.max(72, Math.round(sourceWidthPt * factor * 100) / 100),
      heightPt: Math.max(72, Math.round(sourceHeightPt * factor * 100) / 100),
      label: `Custom Scale (${safePct}%)`,
    };
  }
  return { widthPt: 612, heightPt: 792, label: 'US Letter (8.5 × 11 in)' };
}

/**
 * Vector-preserving PDF page resizer with safe margin padding.
 */
export async function resizePdfVectorPages(
  sourceBytes: Uint8Array,
  options: Omit<PdfResizeOptions, 'compressionDpi'>
): Promise<{ pdfBytes: Uint8Array; pageCount: number; targetPaperLabel: string }> {
  const srcDoc = await PDFDocument.load(sourceBytes);
  const outDoc = await PDFDocument.create();
  const srcPages = srcDoc.getPages();
  const marginPt = Math.max(0, Math.min(72, Number(options.marginInches) * 72));
  let targetPaperLabel = 'US Letter (8.5 × 11 in)';

  for (let i = 0; i < srcPages.length; i++) {
    const srcPage = srcPages[i];
    const { width: srcW, height: srcH } = srcPage.getSize();
    const target = getPdfResizePaperDimensions(
      options.targetPaper,
      srcW,
      srcH,
      options.customScalePercent
    );
    targetPaperLabel = target.label;

    const isLandscape = srcW > srcH && options.targetPaper !== 'custom_scale';
    const pageW = isLandscape ? target.heightPt : target.widthPt;
    const pageH = isLandscape ? target.widthPt : target.heightPt;

    const availW = Math.max(36, pageW - marginPt * 2);
    const availH = Math.max(36, pageH - marginPt * 2);
    const scale = Math.min(availW / Math.max(1, srcW), availH / Math.max(1, srcH));
    const drawW = srcW * scale;
    const drawH = srcH * scale;
    const drawX = (pageW - drawW) / 2;
    const drawY = (pageH - drawH) / 2;

    const embedded = await outDoc.embedPage(srcPage);
    const newPage = outDoc.addPage([pageW, pageH]);
    newPage.drawPage(embedded, {
      x: drawX,
      y: drawY,
      width: drawW,
      height: drawH,
    });
  }

  sanitizePdfCatalog(outDoc);
  const pdfBytes = await outDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: srcPages.length,
    targetPaperLabel,
  };
}

// ============================================================================
// 2. /split-pdf — Split PDF (Custom Ranges, Extract Selected into 1 PDF, Every N)
// ============================================================================

export type SplitPdfToolMode = 'custom_ranges' | 'extract_single' | 'every_n';

export interface SplitPdfOutputFile {
  fileName: string;
  pageNumbers: number[]; // 1-based page numbers included
  pageCount: number;
  pdfBytes: Uint8Array;
}

/**
 * Parses a page selection string like "1-3, 5, 7-8" into sorted unique 1-based page numbers.
 */
export function parseSelectedPageNumbers(input: string, totalPages: number): number[] {
  const safeTotal = Math.max(1, Math.floor(totalPages));
  const selected = new Set<number>();
  const tokens = input
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const token of tokens) {
    const rangeMatch = token.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const a = Math.max(1, Math.min(safeTotal, parseInt(rangeMatch[1], 10)));
      const b = Math.max(1, Math.min(safeTotal, parseInt(rangeMatch[2], 10)));
      const low = Math.min(a, b);
      const high = Math.max(a, b);
      for (let p = low; p <= high; p++) {
        selected.add(p);
      }
    } else if (/^\d+$/.test(token)) {
      const p = Math.max(1, Math.min(safeTotal, parseInt(token, 10)));
      selected.add(p);
    }
  }

  const list = Array.from(selected).sort((a, b) => a - b);
  return list.length > 0 ? list : [1];
}

/**
 * Splits or extracts pages from a PDF according to the selected mode.
 */
export async function executeSplitPdfTool(
  sourceBytes: Uint8Array,
  baseFileName: string,
  mode: SplitPdfToolMode,
  options: {
    customRangesInput: string;
    selectedPages: number[];
    everyNPages: number;
  }
): Promise<SplitPdfOutputFile[]> {
  const srcDoc = await PDFDocument.load(sourceBytes);
  const totalPages = srcDoc.getPageCount();
  const cleanBase = baseFileName.replace(/\.pdf$/i, '') || 'document';

  if (mode === 'extract_single') {
    const pages = (options.selectedPages || [])
      .filter((p) => p >= 1 && p <= totalPages)
      .sort((a, b) => a - b);
    const validPages = pages.length > 0 ? pages : [1];
    const subDoc = await PDFDocument.create();
    const indices = validPages.map((p) => p - 1);
    const copied = await subDoc.copyPages(srcDoc, indices);
    copied.forEach((p) => subDoc.addPage(p));
    sanitizePdfCatalog(subDoc);
    const pdfBytes = await subDoc.save({ useObjectStreams: true });
    return [
      {
        fileName: `${cleanBase}_extracted_${validPages.length}_pages.pdf`,
        pageNumbers: validPages,
        pageCount: validPages.length,
        pdfBytes,
      },
    ];
  }

  const groups: number[][] = [];
  if (mode === 'every_n') {
    const step = Math.max(1, Math.min(totalPages, Math.floor(options.everyNPages || 1)));
    for (let start = 1; start <= totalPages; start += step) {
      const end = Math.min(totalPages, start + step - 1);
      const pages: number[] = [];
      for (let p = start; p <= end; p++) pages.push(p);
      groups.push(pages);
    }
  } else {
    const tokens = (options.customRangesInput || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const token of tokens) {
      const rangeMatch = token.match(/^(\d+)\s*-\s*(\d+)$/);
      if (rangeMatch) {
        const a = Math.max(1, Math.min(totalPages, parseInt(rangeMatch[1], 10)));
        const b = Math.max(1, Math.min(totalPages, parseInt(rangeMatch[2], 10)));
        const low = Math.min(a, b);
        const high = Math.max(a, b);
        const pages: number[] = [];
        for (let p = low; p <= high; p++) pages.push(p);
        groups.push(pages);
      } else if (/^\d+$/.test(token)) {
        const p = Math.max(1, Math.min(totalPages, parseInt(token, 10)));
        groups.push([p]);
      }
    }
    if (groups.length === 0) {
      for (let p = 1; p <= totalPages; p++) groups.push([p]);
    }
  }

  const outputs: SplitPdfOutputFile[] = [];
  for (let i = 0; i < groups.length; i++) {
    const pageList = groups[i];
    const subDoc = await PDFDocument.create();
    const copied = await subDoc.copyPages(
      srcDoc,
      pageList.map((p) => p - 1)
    );
    copied.forEach((p) => subDoc.addPage(p));
    sanitizePdfCatalog(subDoc);
    const pdfBytes = await subDoc.save({ useObjectStreams: true });
    const firstP = pageList[0];
    const lastP = pageList[pageList.length - 1];
    const rangeTag = firstP === lastP ? `p${firstP}` : `p${firstP}-${lastP}`;
    outputs.push({
      fileName: `${cleanBase}_part_${String(i + 1).padStart(2, '0')}_${rangeTag}.pdf`,
      pageNumbers: pageList,
      pageCount: pageList.length,
      pdfBytes,
    });
  }

  return outputs;
}

export function bundleSplitPdfsIntoZip(files: SplitPdfOutputFile[]): Uint8Array {
  const entries: ZipArchiveEntry[] = files.map((f) => ({
    fileName: f.fileName,
    data: f.pdfBytes,
  }));
  return buildStoreZipArchive(entries);
}

// ============================================================================
// 3. /add-page-numbers-pdf — Add Page Numbers to PDF
// ============================================================================

export type PageNumberPosition =
  | 'bottom-center'
  | 'bottom-right'
  | 'bottom-left'
  | 'top-right'
  | 'top-center';

export type PageNumberFormat = 'n' | 'page_n' | 'n_of_total' | 'page_n_of_total';

export interface AddPageNumbersConfig {
  position: PageNumberPosition;
  format: PageNumberFormat;
  startNumber: number;
  skipCoverPage: boolean;
  fontSize: number; // 9..14
  marginPt: number; // 20..72
}

export function formatPageNumberLabel(
  format: PageNumberFormat,
  displayNumber: number,
  totalNumberedPages: number
): string {
  if (format === 'page_n') return `Page ${displayNumber}`;
  if (format === 'n_of_total') return `${displayNumber} of ${totalNumberedPages}`;
  if (format === 'page_n_of_total') return `Page ${displayNumber} of ${totalNumberedPages}`;
  return `${displayNumber}`;
}

export function computePageNumberCoordinates(
  pageWidth: number,
  pageHeight: number,
  textWidth: number,
  fontSize: number,
  position: PageNumberPosition,
  marginPt: number
): { x: number; y: number } {
  const safeMargin = Math.max(16, Math.min(96, marginPt));
  const isTop = position === 'top-right' || position === 'top-center';
  const y = isTop ? pageHeight - safeMargin - fontSize : safeMargin;

  if (position === 'bottom-left') {
    return { x: safeMargin, y };
  }
  if (position === 'bottom-right' || position === 'top-right') {
    return { x: Math.max(safeMargin, pageWidth - safeMargin - textWidth), y };
  }
  // Center
  return { x: Math.max(safeMargin, (pageWidth - textWidth) / 2), y };
}

export async function applyPageNumbersToPdf(
  sourceBytes: Uint8Array,
  config: AddPageNumbersConfig
): Promise<{ pdfBytes: Uint8Array; numberedCount: number; firstLabel: string; lastLabel: string }> {
  const pdfDoc = await PDFDocument.load(sourceBytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();

  const safeStart = Math.max(1, Math.floor(config.startNumber || 1));
  const safeSize = Math.max(9, Math.min(14, Number(config.fontSize) || 11));
  const safeMargin = Math.max(18, Math.min(72, Number(config.marginPt) || 32));

  const startIndex = config.skipCoverPage && pages.length > 1 ? 1 : 0;
  const totalNumbered = Math.max(1, pages.length - startIndex);
  const displayTotal = safeStart + totalNumbered - 1;

  let numberedCount = 0;
  let firstLabel = '';
  let lastLabel = '';

  for (let i = startIndex; i < pages.length; i++) {
    const page = pages[i];
    const displayNum = safeStart + (i - startIndex);
    const label = formatPageNumberLabel(config.format, displayNum, displayTotal);
    if (!firstLabel) firstLabel = label;
    lastLabel = label;

    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(label, safeSize);
    const coords = computePageNumberCoordinates(
      width,
      height,
      textWidth,
      safeSize,
      config.position,
      safeMargin
    );

    page.drawText(label, {
      x: coords.x,
      y: coords.y,
      size: safeSize,
      font,
      color: rgb(0.06, 0.09, 0.16),
    });
    numberedCount++;
  }

  sanitizePdfCatalog(pdfDoc);
  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    numberedCount,
    firstLabel,
    lastLabel,
  };
}

// ============================================================================
// 4. /merge-pdf — Merge PDFs
// ============================================================================

export interface MergePdfQueueInput {
  fileName: string;
  bytes: Uint8Array;
}

export async function mergeMultiplePdfs(
  inputs: MergePdfQueueInput[]
): Promise<{ pdfBytes: Uint8Array; totalPages: number }> {
  if (inputs.length === 0) {
    throw new Error('At least one PDF file is required to merge.');
  }

  const outDoc = await PDFDocument.create();
  for (const item of inputs) {
    const srcDoc = await PDFDocument.load(item.bytes);
    const copied = await outDoc.copyPages(srcDoc, srcDoc.getPageIndices());
    copied.forEach((p) => outDoc.addPage(p));
  }

  sanitizePdfCatalog(outDoc);
  const pdfBytes = await outDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    totalPages: outDoc.getPageCount(),
  };
}

// ============================================================================
// 5. /image-resizer — Image Resizer & Compressor Dimension Calculator
// ============================================================================

export type ImageResizeMode = 'exact_px' | 'percentage' | 'preset';
export type ImageResizePresetId = 'passport_600' | 'web_hd_1920' | 'thumbnail_800' | 'document_1200';

export interface ImageResizeConfig {
  mode: ImageResizeMode;
  targetWidthPx: number;
  targetHeightPx: number;
  lockAspectRatio: boolean;
  percentage: number; // 25..200
  presetId: ImageResizePresetId;
  qualityPercent: number; // 10..100
  stripExifAndGps: boolean;
}

export function computeResizedImageDimensions(
  originalWidth: number,
  originalHeight: number,
  config: ImageResizeConfig
): { width: number; height: number } {
  const origW = Math.max(1, Math.round(originalWidth));
  const origH = Math.max(1, Math.round(originalHeight));
  const aspect = origW / origH;

  if (config.mode === 'percentage') {
    const pct = Math.max(25, Math.min(200, Number(config.percentage) || 100)) / 100;
    return {
      width: Math.max(1, Math.round(origW * pct)),
      height: Math.max(1, Math.round(origH * pct)),
    };
  }

  if (config.mode === 'preset') {
    if (config.presetId === 'passport_600') {
      return { width: 600, height: 600 };
    }
    const maxW =
      config.presetId === 'web_hd_1920'
        ? 1920
        : config.presetId === 'document_1200'
        ? 1200
        : 800;
    const ratio = origW > maxW ? maxW / origW : 1;
    return {
      width: Math.max(1, Math.round(origW * ratio)),
      height: Math.max(1, Math.round(origH * ratio)),
    };
  }

  // exact_px
  const reqW = Math.max(16, Math.min(8000, Math.round(Number(config.targetWidthPx) || origW)));
  if (config.lockAspectRatio) {
    return {
      width: reqW,
      height: Math.max(1, Math.round(reqW / aspect)),
    };
  }
  const reqH = Math.max(16, Math.min(8000, Math.round(Number(config.targetHeightPx) || origH)));
  return { width: reqW, height: reqH };
}

// ============================================================================
// 7. /images-to-pdf — Images to PDF Converter
// ============================================================================

export type ImagesToPdfPageSize = 'letter' | 'a4' | 'fit_image';
export type ImagesToPdfOrientation = 'portrait' | 'landscape';
export type ImagesToPdfMargin = 'none' | 'small' | 'standard';

export interface ImagesToPdfConfig {
  pageSize: ImagesToPdfPageSize;
  orientation: ImagesToPdfOrientation;
  margin: ImagesToPdfMargin;
}

export interface EmbeddedImagePdfItem {
  fileName: string;
  jpegBytes: Uint8Array;
  widthPx: number;
  heightPx: number;
}

export async function convertImagesToFormattedPdf(
  images: EmbeddedImagePdfItem[],
  config: ImagesToPdfConfig
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  if (images.length === 0) {
    throw new Error('At least one image is required to convert to PDF.');
  }

  const pdfDoc = await PDFDocument.create();
  const marginPt =
    config.margin === 'none' ? 0 : config.margin === 'small' ? 24 : 48;

  for (const item of images) {
    const embedded = await pdfDoc.embedJpg(item.jpegBytes);
    const imgW = Math.max(1, item.widthPx || embedded.width);
    const imgH = Math.max(1, item.heightPx || embedded.height);

    if (config.pageSize === 'fit_image') {
      const pageW = imgW + marginPt * 2;
      const pageH = imgH + marginPt * 2;
      const page = pdfDoc.addPage([pageW, pageH]);
      page.drawImage(embedded, {
        x: marginPt,
        y: marginPt,
        width: imgW,
        height: imgH,
      });
    } else {
      const baseW = config.pageSize === 'a4' ? 595.28 : 612;
      const baseH = config.pageSize === 'a4' ? 841.89 : 792;
      const pageW = config.orientation === 'landscape' ? baseH : baseW;
      const pageH = config.orientation === 'landscape' ? baseW : baseH;

      const availW = Math.max(36, pageW - marginPt * 2);
      const availH = Math.max(36, pageH - marginPt * 2);
      const scale = Math.min(availW / imgW, availH / imgH);
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      const drawX = (pageW - drawW) / 2;
      const drawY = (pageH - drawH) / 2;

      const page = pdfDoc.addPage([pageW, pageH]);
      page.drawImage(embedded, {
        x: drawX,
        y: drawY,
        width: drawW,
        height: drawH,
      });
    }
  }

  sanitizePdfCatalog(pdfDoc);
  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: pdfDoc.getPageCount(),
  };
}
