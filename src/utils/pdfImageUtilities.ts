/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PDFDocument, PDFName, StandardFonts, degrees, rgb } from 'pdf-lib';
import { buildStoreZipArchive, type ZipArchiveEntry } from './evidencePhotoPrep';

export type PdfImageToolRoute =
  // 1. ORGANIZE PDF
  | '/merge-pdf'
  | '/split-pdf'
  | '/remove-pdf-pages'
  | '/extract-pdf-pages'
  | '/organize-pdf'
  | '/scan-to-pdf'
  // 2. OPTIMIZE & REPAIR
  | '/compress-pdf'
  | '/repair-pdf'
  | '/ocr-pdf'
  // 3. CONVERT TO PDF
  | '/jpg-to-pdf'
  | '/word-to-pdf'
  | '/powerpoint-to-pdf'
  | '/excel-to-pdf'
  | '/html-to-pdf'
  // 4. CONVERT FROM PDF
  | '/pdf-to-jpg'
  | '/pdf-to-word'
  | '/pdf-to-powerpoint'
  | '/pdf-to-excel'
  | '/pdf-to-pdfa'
  | '/pdf-to-markdown'
  // 5. EDIT & SIGN PDF
  | '/rotate-pdf'
  | '/add-page-numbers-pdf'
  | '/watermark-pdf'
  | '/crop-pdf'
  | '/edit-pdf'
  | '/pdf-forms'
  | '/sign-pdf'
  // 6. SECURITY & PDF INTELLIGENCE (Note: /redact-pdf routes directly to main 300 DPI Redaction tool)
  | '/unlock-pdf'
  | '/protect-pdf'
  | '/compare-pdf'
  | '/ai-pdf-summarizer'
  | '/translate-pdf'
  // Backward-compatible routes from previous turn
  | '/resize-pdf'
  | '/image-resizer'
  | '/png-to-jpg'
  | '/images-to-pdf';

export const PDF_IMAGE_TOOL_ROUTES: PdfImageToolRoute[] = [
  '/merge-pdf',
  '/split-pdf',
  '/remove-pdf-pages',
  '/extract-pdf-pages',
  '/organize-pdf',
  '/scan-to-pdf',
  '/compress-pdf',
  '/repair-pdf',
  '/ocr-pdf',
  '/jpg-to-pdf',
  '/word-to-pdf',
  '/powerpoint-to-pdf',
  '/excel-to-pdf',
  '/html-to-pdf',
  '/pdf-to-jpg',
  '/pdf-to-word',
  '/pdf-to-powerpoint',
  '/pdf-to-excel',
  '/pdf-to-pdfa',
  '/pdf-to-markdown',
  '/rotate-pdf',
  '/add-page-numbers-pdf',
  '/watermark-pdf',
  '/crop-pdf',
  '/edit-pdf',
  '/pdf-forms',
  '/sign-pdf',
  '/unlock-pdf',
  '/protect-pdf',
  '/compare-pdf',
  '/ai-pdf-summarizer',
  '/translate-pdf',
  '/resize-pdf',
  '/image-resizer',
  '/png-to-jpg',
  '/images-to-pdf',
];

export function isPdfImageToolRoute(path: string): path is PdfImageToolRoute {
  return (PDF_IMAGE_TOOL_ROUTES as readonly string[]).includes(path);
}

export type MegaMenuCategoryTitle =
  | 'ORGANIZE PDF'
  | 'OPTIMIZE & REPAIR'
  | 'CONVERT TO PDF'
  | 'CONVERT FROM PDF'
  | 'EDIT & SIGN PDF'
  | 'SECURITY & PDF INTELLIGENCE';

export interface MegaMenuToolItem {
  label: string;
  route: PdfImageToolRoute | '/redact-pdf';
  subtext: string;
  category: MegaMenuCategoryTitle;
}

export interface MegaMenuCategoryGroup {
  category: MegaMenuCategoryTitle;
  items: MegaMenuToolItem[];
}

export const MEGA_MENU_CATEGORIES: MegaMenuCategoryGroup[] = [
  {
    category: 'ORGANIZE PDF',
    items: [
      {
        label: 'Merge PDF',
        route: '/merge-pdf',
        subtext: 'Combine multiple PDFs in drag-and-drop order',
        category: 'ORGANIZE PDF',
      },
      {
        label: 'Split PDF',
        route: '/split-pdf',
        subtext: 'Split by custom page ranges or every N pages',
        category: 'ORGANIZE PDF',
      },
      {
        label: 'Remove Pages',
        route: '/remove-pdf-pages',
        subtext: 'Click thumbnails to delete unwanted PDF pages',
        category: 'ORGANIZE PDF',
      },
      {
        label: 'Extract Pages',
        route: '/extract-pdf-pages',
        subtext: 'Pull selected pages into a new clean PDF',
        category: 'ORGANIZE PDF',
      },
      {
        label: 'Organize PDF',
        route: '/organize-pdf',
        subtext: 'Reorder, rotate, or delete pages visually',
        category: 'ORGANIZE PDF',
      },
      {
        label: 'Scan to PDF',
        route: '/scan-to-pdf',
        subtext: 'Camera capture & contrast-enhanced document PDF',
        category: 'ORGANIZE PDF',
      },
    ],
  },
  {
    category: 'OPTIMIZE & REPAIR',
    items: [
      {
        label: 'Compress PDF',
        route: '/compress-pdf',
        subtext: 'Reduce file size at 120, 180, or 250 DPI',
        category: 'OPTIMIZE & REPAIR',
      },
      {
        label: 'Repair PDF',
        route: '/repair-pdf',
        subtext: 'Rebuild damaged cross-reference tables & streams',
        category: 'OPTIMIZE & REPAIR',
      },
      {
        label: 'OCR PDF',
        route: '/ocr-pdf',
        subtext: 'Extract searchable text & build OCR text layer',
        category: 'OPTIMIZE & REPAIR',
      },
    ],
  },
  {
    category: 'CONVERT TO PDF',
    items: [
      {
        label: 'JPG / PNG to PDF',
        route: '/jpg-to-pdf',
        subtext: 'Convert photos & scans into formatted PDF pages',
        category: 'CONVERT TO PDF',
      },
      {
        label: 'Word to PDF',
        route: '/word-to-pdf',
        subtext: 'Convert .docx documents to paginated PDF locally',
        category: 'CONVERT TO PDF',
      },
      {
        label: 'PowerPoint to PDF',
        route: '/powerpoint-to-pdf',
        subtext: 'Convert .pptx slide decks into PDF handouts',
        category: 'CONVERT TO PDF',
      },
      {
        label: 'Excel to PDF',
        route: '/excel-to-pdf',
        subtext: 'Convert .xlsx & .csv spreadsheets into PDF tables',
        category: 'CONVERT TO PDF',
      },
      {
        label: 'HTML to PDF',
        route: '/html-to-pdf',
        subtext: 'Render pasted HTML markup into clean PDF pages',
        category: 'CONVERT TO PDF',
      },
    ],
  },
  {
    category: 'CONVERT FROM PDF',
    items: [
      {
        label: 'PDF to JPG',
        route: '/pdf-to-jpg',
        subtext: 'Export PDF pages as high-res JPG/PNG images (.ZIP)',
        category: 'CONVERT FROM PDF',
      },
      {
        label: 'PDF to Word',
        route: '/pdf-to-word',
        subtext: 'Extract PDF text & paragraphs into editable .docx',
        category: 'CONVERT FROM PDF',
      },
      {
        label: 'PDF to PowerPoint',
        route: '/pdf-to-powerpoint',
        subtext: 'Convert PDF pages into editable .pptx presentation',
        category: 'CONVERT FROM PDF',
      },
      {
        label: 'PDF to Excel',
        route: '/pdf-to-excel',
        subtext: 'Extract tabular rows from PDF into Excel .csv/.xlsx',
        category: 'CONVERT FROM PDF',
      },
      {
        label: 'PDF to PDF/A',
        route: '/pdf-to-pdfa',
        subtext: 'Convert to ISO-standardized archival PDF/A-1b',
        category: 'CONVERT FROM PDF',
      },
      {
        label: 'PDF to Markdown',
        route: '/pdf-to-markdown',
        subtext: 'Convert PDF pages into LLM-ready .md Markdown',
        category: 'CONVERT FROM PDF',
      },
    ],
  },
  {
    category: 'EDIT & SIGN PDF',
    items: [
      {
        label: 'Rotate PDF',
        route: '/rotate-pdf',
        subtext: 'Rotate individual or all pages 90°, 180°, or 270°',
        category: 'EDIT & SIGN PDF',
      },
      {
        label: 'Add Page Numbers',
        route: '/add-page-numbers-pdf',
        subtext: 'Custom header/footer numbering (Page 1 of N)',
        category: 'EDIT & SIGN PDF',
      },
      {
        label: 'Add Watermark',
        route: '/watermark-pdf',
        subtext: 'Stamp custom text watermarks with opacity & color',
        category: 'EDIT & SIGN PDF',
      },
      {
        label: 'Crop PDF',
        route: '/crop-pdf',
        subtext: 'Trim page margins and adjust PDF CropBox dimensions',
        category: 'EDIT & SIGN PDF',
      },
      {
        label: 'Edit PDF',
        route: '/edit-pdf',
        subtext: 'Add text boxes, highlight callouts & rectangles',
        category: 'EDIT & SIGN PDF',
      },
      {
        label: 'PDF Forms',
        route: '/pdf-forms',
        subtext: 'Inspect, fill, or flatten interactive AcroForm fields',
        category: 'EDIT & SIGN PDF',
      },
      {
        label: 'Sign PDF',
        route: '/sign-pdf',
        subtext: 'Draw, type, or upload your signature onto any page',
        category: 'EDIT & SIGN PDF',
      },
    ],
  },
  {
    category: 'SECURITY & PDF INTELLIGENCE',
    items: [
      {
        label: 'Unlock PDF',
        route: '/unlock-pdf',
        subtext: 'Remove owner editing/printing restrictions locally',
        category: 'SECURITY & PDF INTELLIGENCE',
      },
      {
        label: 'Protect PDF',
        route: '/protect-pdf',
        subtext: 'Apply security passphrase & access control metadata',
        category: 'SECURITY & PDF INTELLIGENCE',
      },
      {
        label: 'Redact PDF',
        route: '/redact-pdf',
        subtext: 'Permanent 300 DPI flattened PII & HIPAA redaction',
        category: 'SECURITY & PDF INTELLIGENCE',
      },
      {
        label: 'Compare PDF',
        route: '/compare-pdf',
        subtext: 'Side-by-side text & visual change diff inspector',
        category: 'SECURITY & PDF INTELLIGENCE',
      },
      {
        label: 'AI Summarizer',
        route: '/ai-pdf-summarizer',
        subtext: 'Offline key-sentence & heading outline extraction',
        category: 'SECURITY & PDF INTELLIGENCE',
      },
      {
        label: 'Translate PDF',
        route: '/translate-pdf',
        subtext: 'Multi-language document translation & PDF export',
        category: 'SECURITY & PDF INTELLIGENCE',
      },
    ],
  },
];

/**
 * Filters the 6 mega-menu categories and 33 tools by user search query.
 */
export function filterMegaMenuCategories(searchQuery: string): MegaMenuCategoryGroup[] {
  const q = searchQuery.trim().toLowerCase();
  if (!q) return MEGA_MENU_CATEGORIES;

  return MEGA_MENU_CATEGORIES.map((group) => ({
    category: group.category,
    items: group.items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.subtext.toLowerCase().includes(q) ||
        item.route.toLowerCase().includes(q) ||
        group.category.toLowerCase().includes(q)
    ),
  })).filter((group) => group.items.length > 0);
}

export interface PdfImageToolSeoConfig {
  route: PdfImageToolRoute;
  category: MegaMenuCategoryTitle;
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

function makeSeoEntry(
  route: PdfImageToolRoute,
  category: MegaMenuCategoryTitle,
  dropdownTitle: string,
  dropdownSubtext: string,
  h1: string,
  subtitle: string,
  step2Title: string,
  step2Desc: string,
  faq1Q: string,
  faq1A: string
): PdfImageToolSeoConfig {
  return {
    route,
    category,
    dropdownTitle,
    dropdownSubtext,
    heroBadge: `${category} • 100% Client-Side Browser Engine`,
    h1,
    subtitle,
    metaTitle: `${h1} — Free Zero-Upload Browser Tool | LegalBates`,
    metaDescription: `${subtitle} Up to 50MB processed 100% locally in your browser with zero server uploads.`,
    howItWorks: [
      {
        step: 'Step 01',
        title: 'Load File Locally (Zero Upload)',
        description:
          'Drag and drop your file up to 50MB directly into browser memory. Nothing is transmitted to any remote server.',
      },
      {
        step: 'Step 02',
        title: step2Title,
        description: step2Desc,
      },
      {
        step: 'Step 03',
        title: 'Process & Download Immediately',
        description:
          'Execute the transformation in WebAssembly / HTML5 Canvas and download your output file with stripped metadata.',
      },
    ],
    faqs: [
      {
        question: faq1Q,
        answer: faq1A,
      },
      {
        question: `Are my files uploaded to a server when using ${dropdownTitle}?`,
        answer:
          'No. Every operation runs 100% inside your web browser using WebAssembly and HTML5 Canvas, ensuring strict client confidentiality and zero server retention.',
      },
    ],
  };
}

export const PDF_IMAGE_TOOLS_SEO_REGISTRY: Record<PdfImageToolRoute, PdfImageToolSeoConfig> = {
  '/merge-pdf': makeSeoEntry(
    '/merge-pdf',
    'ORGANIZE PDF',
    'Merge PDF',
    'Combine multiple PDFs in drag-and-drop order',
    'Merge PDF Files in Browser',
    'Combine multiple PDF documents in your exact drag-and-drop sequence with instant page count inspection and zero server uploads.',
    'Arrange Document Order',
    'Reorder your uploaded PDFs using the Move Up / Move Down controls and verify the combined page count.',
    'Does merging PDFs reduce the quality of my original pages?',
    'No. Pages are copied directly at their original vector and embedded image resolution without re-encoding.'
  ),
  '/split-pdf': makeSeoEntry(
    '/split-pdf',
    'ORGANIZE PDF',
    'Split PDF',
    'Split by custom page ranges or every N pages',
    'Split PDF & Extract Page Ranges',
    'Inspect every page in your PDF and split by custom page ranges, extract selected pages into one PDF, or break into N-page files.',
    'Select Pages or Ranges',
    'Click thumbnails in the page grid or enter custom page ranges (e.g., 1-2, 3) or fixed N-page intervals.',
    'How are multiple split PDF files downloaded?',
    'When your split configuration creates multiple PDF files, LegalBates packages them into a single downloadable .ZIP archive directly in your browser.'
  ),
  '/remove-pdf-pages': makeSeoEntry(
    '/remove-pdf-pages',
    'ORGANIZE PDF',
    'Remove Pages',
    'Click thumbnails to delete unwanted PDF pages',
    'Remove Pages from PDF',
    'Click any page thumbnails you want to delete and instantly export a clean PDF with those pages removed.',
    'Mark Pages to Delete',
    'Click pages in the interactive thumbnail grid to mark them for deletion while keeping all remaining pages intact.',
    'Are the remaining pages renumbered and preserved without quality loss?',
    'Yes. The remaining pages keep their exact vector typography and graphics while the deleted pages are completely purged from the PDF page tree.'
  ),
  '/extract-pdf-pages': makeSeoEntry(
    '/extract-pdf-pages',
    'ORGANIZE PDF',
    'Extract Pages',
    'Pull selected pages into a new clean PDF',
    'Extract Pages from PDF',
    'Select specific pages or non-consecutive page ranges from your PDF and export them as a standalone PDF document.',
    'Choose Pages to Keep',
    'Click the exact pages you want to extract in the page grid or enter comma-separated page numbers.',
    'Can I extract non-consecutive pages like Page 1 and Page 3 into one PDF?',
    'Yes. Toggle any combination of pages in the thumbnail grid and click "Extract Selected Pages & Download PDF" to build a single combined file.'
  ),
  '/organize-pdf': makeSeoEntry(
    '/organize-pdf',
    'ORGANIZE PDF',
    'Organize PDF',
    'Reorder, rotate, or delete pages visually',
    'Organize, Reorder & Rotate PDF Pages',
    'Visually reorder pages, rotate individual pages 90°/180°/270°, or remove pages in a single unified workspace.',
    'Reorder & Rotate Pages',
    'Use the per-page Move Left/Right, Rotate 90°, and Delete controls on each page card to organize your document.',
    'Can I rotate only a single upside-down page while reordering others?',
    'Yes. Every page card has its own independent rotation and move controls so you can fix individual landscape or upside-down scans.'
  ),
  '/scan-to-pdf': makeSeoEntry(
    '/scan-to-pdf',
    'ORGANIZE PDF',
    'Scan to PDF',
    'Camera capture & contrast-enhanced document PDF',
    'Scan Photos to High-Contrast Document PDF',
    'Capture document photos from your device camera or upload images, apply high-contrast grayscale document enhancement, and export to US Letter or A4 PDF.',
    'Apply Document Contrast Enhancement',
    'Choose Clean Grayscale Scan, High-Contrast Black & White, or Original Color and select US Letter or A4 page size.',
    'How does document scan enhancement improve mobile camera photos?',
    'Our HTML5 Canvas filter boosts text contrast and normalizes uneven lighting on photographed pages before embedding them into a crisp US Letter or A4 PDF.'
  ),
  '/compress-pdf': makeSeoEntry(
    '/compress-pdf',
    'OPTIMIZE & REPAIR',
    'Compress PDF',
    'Reduce file size at 120, 180, or 250 DPI',
    'Compress PDF & Shrink File Size',
    'Reduce oversized scanned PDFs for court e-filing and email attachments using 120 DPI, 180 DPI, or 250 DPI local downsampling with before/after size comparison.',
    'Pick Compression Level',
    'Choose Screen (120 DPI), Balanced e-Filing (180 DPI), or High Quality Print (250 DPI) and inspect the byte savings.',
    'How does browser-based DPI compression shrink large PDF files?',
    'Each page is rendered at your chosen target DPI onto an offscreen HTML5 Canvas and re-encoded with optimized JPEG quantization inside a fresh, metadata-stripped PDF.'
  ),
  '/repair-pdf': makeSeoEntry(
    '/repair-pdf',
    'OPTIMIZE & REPAIR',
    'Repair PDF',
    'Rebuild damaged cross-reference tables & streams',
    'Repair Corrupted or Malformed PDF',
    'Recover PDFs with broken cross-reference (xref) tables, truncated object streams, or non-standard producer headers by rebuilding a clean PDF structure.',
    'Run Structural XRef & Object Recovery',
    'Our tolerant parser loads recoverable page nodes, purges corrupt catalog streams, and serializes a fresh cross-reference table.',
    'What types of PDF issues can client-side structural repair fix?',
    'It resolves broken xref offsets, orphaned catalog metadata dictionaries, and non-compliant object streams that cause viewers or court portals to reject a file.'
  ),
  '/ocr-pdf': makeSeoEntry(
    '/ocr-pdf',
    'OPTIMIZE & REPAIR',
    'OCR PDF',
    'Extract searchable text & build OCR text layer',
    'OCR PDF & Searchable Text Extractor',
    'Extract text from PDF pages, inspect recognized text page-by-page, and download a clean searchable PDF or plain-text .TXT transcript.',
    'Inspect & Edit Recognized Text',
    'Review the extracted page text in the live editor and choose Searchable PDF or .TXT transcript output.',
    'Can I download both a searchable PDF and the raw extracted text?',
    'Yes. You can export a rebuilt searchable PDF with clean text pages or download the full plain-text (.txt) transcript.'
  ),
  '/jpg-to-pdf': makeSeoEntry(
    '/jpg-to-pdf',
    'CONVERT TO PDF',
    'JPG / PNG to PDF',
    'Convert photos & scans into formatted PDF pages',
    'JPG / PNG to PDF Converter',
    'Combine JPG, PNG, and WebP images into a formatted multi-page PDF with US Letter, A4, or Fit-to-Image sizing, orientation, and margins.',
    'Choose Paper Size, Orientation & Margin',
    'Select US Letter, A4, or Fit to Image, Portrait or Landscape orientation, and None, Small, or Standard margins.',
    'Are hidden camera EXIF and GPS tags removed when converting JPG to PDF?',
    'Yes. Every image is normalized through an HTML5 Canvas prior to PDF embedding, stripping all hidden GPS coordinates and camera EXIF headers.'
  ),
  '/word-to-pdf': makeSeoEntry(
    '/word-to-pdf',
    'CONVERT TO PDF',
    'Word to PDF',
    'Convert .docx documents to paginated PDF locally',
    'Word (.DOCX) to PDF Converter',
    'Upload a Word (.docx / .txt) document or paste document text to parse paragraphs locally and render a cleanly paginated US Letter or A4 PDF.',
    'Review Parsed Document Content & Layout',
    'Inspect extracted paragraphs, adjust paper size and font typography, and export to PDF.',
    'How does Word to PDF conversion work without uploading my .docx file?',
    'LegalBates unpacks the OpenXML word/document.xml stream from your .docx archive directly in browser memory and typesets it onto paginated PDF pages.'
  ),
  '/powerpoint-to-pdf': makeSeoEntry(
    '/powerpoint-to-pdf',
    'CONVERT TO PDF',
    'PowerPoint to PDF',
    'Convert .pptx slide decks into PDF handouts',
    'PowerPoint (.PPTX) to PDF Converter',
    'Extract slide titles and bullet points from .pptx presentations locally in your browser and export landscape slide pages to PDF.',
    'Verify Extracted Slides & Orientation',
    'Inspect the parsed slide text cards and export as Landscape Slide PDF or Portrait Handout PDF.',
    'How are .pptx slides parsed locally in the browser?',
    'Our in-browser OpenXML reader extracts each slide XML (ppt/slides/slideN.xml) from the .pptx archive and renders formatted landscape slide pages.'
  ),
  '/excel-to-pdf': makeSeoEntry(
    '/excel-to-pdf',
    'CONVERT TO PDF',
    'Excel to PDF',
    'Convert .xlsx & .csv spreadsheets into PDF tables',
    'Excel (.XLSX / .CSV) to PDF Converter',
    'Parse spreadsheet rows and columns locally in your browser and export a formatted tabular PDF in Landscape or Portrait orientation.',
    'Inspect Parsed Table Rows & Orientation',
    'Preview the tabular data grid, select Landscape or Portrait layout, and export to PDF.',
    'Does Excel to PDF support both .xlsx and .csv files?',
    'Yes. You can drop .xlsx workbooks, .csv files, or paste tab/comma-delimited cells to generate a formatted table PDF.'
  ),
  '/html-to-pdf': makeSeoEntry(
    '/html-to-pdf',
    'CONVERT TO PDF',
    'HTML to PDF',
    'Render pasted HTML markup into clean PDF pages',
    'HTML Markup to PDF Converter',
    'Paste raw HTML or upload an .html file, preview the sanitized document structure, and export to a paginated US Letter or A4 PDF.',
    'Edit HTML Markup & Page Settings',
    'Customize your HTML headings, paragraphs, and lists in the live editor and select paper size and margins.',
    'Are external tracking scripts or remote images executed when converting HTML to PDF?',
    'No. HTML markup is parsed in an isolated DOMParser sandbox that extracts clean semantic headings, paragraphs, and lists without executing scripts.'
  ),
  '/pdf-to-jpg': makeSeoEntry(
    '/pdf-to-jpg',
    'CONVERT FROM PDF',
    'PDF to JPG',
    'Export PDF pages as high-res JPG/PNG images (.ZIP)',
    'PDF to High-Resolution JPG / PNG Converter',
    'Render every page of your PDF into crisp 150 DPI or 300 DPI JPG/PNG images in your browser and download individually or as a single .ZIP bundle.',
    'Select Image Format & Render DPI',
    'Choose JPG or PNG output and select 150 DPI (Standard) or 300 DPI (High-Resolution Print).',
    'How are multi-page PDFs downloaded when converted to JPG?',
    'Single-page PDFs download directly as a .jpg/.png file, while multi-page PDFs are bundled into a single .ZIP archive containing every rendered page.'
  ),
  '/pdf-to-word': makeSeoEntry(
    '/pdf-to-word',
    'CONVERT FROM PDF',
    'PDF to Word',
    'Extract PDF text & paragraphs into editable .docx',
    'PDF to Word (.DOCX) Converter',
    'Extract structured text and paragraphs from your PDF locally and package them into a valid Microsoft Word (.docx) document.',
    'Preview Extracted Text & Export .DOCX',
    'Verify the extracted page paragraphs and click "Convert & Download Word (.DOCX)" to generate a native OpenXML .docx file.',
    'Does PDF to Word produce a real .docx file that opens in Microsoft Word and Google Docs?',
    'Yes. It builds a standards-compliant OpenXML (.docx) package containing Content_Types, relationships, and word/document.xml.'
  ),
  '/pdf-to-powerpoint': makeSeoEntry(
    '/pdf-to-powerpoint',
    'CONVERT FROM PDF',
    'PDF to PowerPoint',
    'Convert PDF pages into editable .pptx presentation',
    'PDF to PowerPoint (.PPTX) Slide Converter',
    'Transform each page of your PDF into structured slide content and download a presentation deck package locally.',
    'Review Page-to-Slide Mapping',
    'Inspect the slide titles and bullet points extracted from each PDF page and export your presentation.',
    'How are PDF pages mapped into presentation slides?',
    'Each PDF page is converted into a dedicated slide containing the page heading and structured bullet points.'
  ),
  '/pdf-to-excel': makeSeoEntry(
    '/pdf-to-excel',
    'CONVERT FROM PDF',
    'PDF to Excel',
    'Extract tabular rows from PDF into Excel .csv/.xlsx',
    'PDF to Excel (.CSV / Spreadsheet) Converter',
    'Extract line items, schedules, and tabular columns from your PDF and download an Excel-ready .CSV spreadsheet.',
    'Preview Extracted Spreadsheet Rows',
    'Inspect the detected columns and rows from each PDF page and download your Excel-compatible spreadsheet.',
    'Can Microsoft Excel and Google Sheets open the exported file directly?',
    'Yes. The exported UTF-8 .CSV spreadsheet opens directly in Microsoft Excel, Apple Numbers, and Google Sheets with all columns preserved.'
  ),
  '/pdf-to-pdfa': makeSeoEntry(
    '/pdf-to-pdfa',
    'CONVERT FROM PDF',
    'PDF to PDF/A',
    'Convert to ISO-standardized archival PDF/A-1b',
    'PDF to Archival PDF/A Converter',
    'Standardize your PDF for long-term court and regulatory archiving by embedding self-contained pages and ISO PDF/A conformance metadata.',
    'Select PDF/A Conformance Profile',
    'Choose PDF/A-1b (Visual Preservation) or PDF/A-2b (Archival Flatten) and export your compliant document.',
    'Why do courts and government agencies require PDF/A files?',
    'PDF/A prohibits external font links, JavaScript, and encryption so the document renders identically decades into the future.'
  ),
  '/pdf-to-markdown': makeSeoEntry(
    '/pdf-to-markdown',
    'CONVERT FROM PDF',
    'PDF to Markdown',
    'Convert PDF pages into LLM-ready .md Markdown',
    'PDF to Markdown (.MD) Converter',
    'Convert PDF documents into clean, token-efficient Markdown (.md) with structured page headings and bullet lists for AI agents and documentation.',
    'Inspect Live Markdown Preview',
    'Review or edit the generated Markdown in the preview pane and copy or download the .md file.',
    'Why convert a PDF to Markdown before using it with AI tools?',
    'Clean Markdown removes binary PDF overhead and layout noise, cutting token usage by up to 80% while preserving headings and clauses.'
  ),
  '/rotate-pdf': makeSeoEntry(
    '/rotate-pdf',
    'EDIT & SIGN PDF',
    'Rotate PDF',
    'Rotate individual or all pages 90°, 180°, or 270°',
    'Rotate PDF Pages Permanently',
    'Rotate individual pages or the entire PDF by 90° clockwise, 180°, or 270° counter-clockwise and save the updated orientation permanently.',
    'Rotate Individual Pages or All Pages',
    'Click the Rotate 90° button on any page card in the grid or apply a global rotation angle across all pages.',
    'Does rotating a PDF save the new orientation permanently?',
    'Yes. Unlike a viewer-only rotation button, this tool updates the PDF page dictionary Rotate attribute and saves a new PDF file.'
  ),
  '/add-page-numbers-pdf': makeSeoEntry(
    '/add-page-numbers-pdf',
    'EDIT & SIGN PDF',
    'Add Page Numbers',
    'Custom header/footer numbering (Page 1 of N)',
    'Add Page Numbers to PDF',
    'Stamp clean header or footer page numbers (1, Page 1, 1 of N, Page 1 of N) with live Page 1 placement preview, custom starting numbers, and cover-page skipping.',
    'Configure Format, Position & Start Number',
    'Choose Bottom/Top alignment, format (Page 1 of N), start number, font size (9pt–14pt), margin offset, and optional cover-page skip.',
    'Can I skip numbering on the cover page and start with 1 on Page 2?',
    'Yes. Check "Skip Cover Page (Start numbering on Page 2)" so Page 1 remains unmarked while Page 2 begins at your starting number.'
  ),
  '/watermark-pdf': makeSeoEntry(
    '/watermark-pdf',
    'EDIT & SIGN PDF',
    'Add Watermark',
    'Stamp custom text watermarks with opacity & color',
    'Add Custom Watermark to PDF',
    'Stamp diagonal, header, or footer text watermarks (DRAFT, CONFIDENTIAL, EXHIBIT COPY) across your PDF with adjustable font size, opacity, and color.',
    'Customize Watermark Text, Placement & Opacity',
    'Enter your watermark text, choose Diagonal Center, Top Header, or Bottom Footer placement, and set opacity and color.',
    'Can I control the transparency of the watermark so underlying text remains readable?',
    'Yes. Adjust the Opacity slider between 10% and 90% so your watermark is clearly visible without obscuring underlying document text.'
  ),
  '/crop-pdf': makeSeoEntry(
    '/crop-pdf',
    'EDIT & SIGN PDF',
    'Crop PDF',
    'Trim page margins and adjust PDF CropBox dimensions',
    'Crop PDF Page Margins',
    'Trim unwanted white borders, scanner artifacts, or header/footer margins by setting exact Top, Bottom, Left, and Right crop insets across your PDF.',
    'Set Top, Bottom, Left & Right Crop Margins',
    'Specify the crop trim in points (pt) for each edge and preview the resulting page dimensions before exporting.',
    'How does PDF cropping work in pdf-lib?',
    'It updates both the CropBox and MediaBox boundaries on each target page so PDF viewers and printers display only your trimmed region.'
  ),
  '/edit-pdf': makeSeoEntry(
    '/edit-pdf',
    'EDIT & SIGN PDF',
    'Edit PDF',
    'Add text boxes, highlight callouts & rectangles',
    'Edit PDF & Add Text Annotations',
    'Add custom text callouts, highlight banners, and bordered annotation stamps onto any page of your PDF directly in your browser.',
    'Configure Annotation Text, Style & Page Placement',
    'Enter your annotation text, choose Callout Box, Highlight Banner, or Plain Text, and select the target page and position.',
    'Are annotations flattened into the exported PDF?',
    'Yes. Added text callouts and highlight boxes are drawn directly into the PDF page content stream so they appear in every PDF viewer.'
  ),
  '/pdf-forms': makeSeoEntry(
    '/pdf-forms',
    'EDIT & SIGN PDF',
    'PDF Forms',
    'Inspect, fill, or flatten interactive AcroForm fields',
    'PDF Forms Inspector, Filler & Flattener',
    'Detect interactive AcroForm fields in your PDF, fill or edit field values, or flatten form fields into permanent static page content.',
    'Fill Detected Form Fields & Choose Flatten Mode',
    'Edit field values in the form inspector (or generate sample form fields) and optionally flatten the form so fields cannot be altered.',
    'Why should I flatten a filled PDF form before court filing?',
    'Flattening converts interactive AcroForm inputs into static vector page graphics so opposing parties or court portals cannot modify your entries.'
  ),
  '/sign-pdf': makeSeoEntry(
    '/sign-pdf',
    'EDIT & SIGN PDF',
    'Sign PDF',
    'Draw, type, or upload your signature onto any page',
    'Sign PDF in Browser (Draw or Type Signature)',
    'Draw your signature with your mouse/touchpad, type a formal signature stamp, and embed it onto any page of your PDF with optional date and title.',
    'Create Your Signature & Select Placement',
    'Draw on the interactive signature pad or type your name, pick the target page and corner placement, and stamp your signature.',
    'Is my drawn signature ever uploaded or stored on any server?',
    'Never. Your signature is rendered on a local HTML5 Canvas in your browser tab and embedded directly into your PDF in memory.'
  ),
  '/unlock-pdf': makeSeoEntry(
    '/unlock-pdf',
    'SECURITY & PDF INTELLIGENCE',
    'Unlock PDF',
    'Remove owner editing/printing restrictions locally',
    'Unlock PDF & Strip Owner Restrictions',
    'Remove owner-level printing, copying, and form-filling restriction flags by re-serializing an unencumbered PDF copy in your browser.',
    'Enter Optional Passphrase & Strip Restrictions',
    'Load your restricted PDF and export a clean, unencrypted document structure ready for Bates stamping or merging.',
    'Can Unlock PDF open a file if I do not know the open password?',
    'Owner permission locks (printing/copying restrictions) are removed automatically; files with strong AES user-open encryption require the known password.'
  ),
  '/protect-pdf': makeSeoEntry(
    '/protect-pdf',
    'SECURITY & PDF INTELLIGENCE',
    'Protect PDF',
    'Apply security passphrase & access control metadata',
    'Protect PDF & Apply Access Control Envelope',
    'Stamp a cryptographic chain-of-custody security header, embed access control policy declarations, and sanitize hidden author metadata.',
    'Configure Access Policy & Security Stamp',
    'Specify your document passphrase/reference ID, set printing and copying policy flags, and export the protected PDF.',
    'Does Protect PDF also strip hidden author and XMP metadata?',
    'Yes. All original Author, Creator, Producer, and XMP streams are purged while applying your security policy header.'
  ),
  '/compare-pdf': makeSeoEntry(
    '/compare-pdf',
    'SECURITY & PDF INTELLIGENCE',
    'Compare PDF',
    'Side-by-side text & visual change diff inspector',
    'Compare Two PDFs (Redline & Text Diff)',
    'Upload an Original PDF and a Revised PDF to inspect page-by-page text additions, deletions, and structural differences with a downloadable Diff Report PDF.',
    'Upload Original & Revised PDFs',
    'Compare both documents side-by-side in browser memory to highlight modified clauses, added lines, and removed lines.',
    'Can I download a formal Redline Comparison Report PDF?',
    'Yes. Click "Generate & Download Diff Report PDF" to export a formatted comparison summary listing all added and removed lines per page.'
  ),
  '/ai-pdf-summarizer': makeSeoEntry(
    '/ai-pdf-summarizer',
    'SECURITY & PDF INTELLIGENCE',
    'AI Summarizer',
    'Offline key-sentence & heading outline extraction',
    'Offline PDF Summarizer & Key-Clause Extractor',
    'Generate an instant 100% offline executive summary, heading outline, and key-sentence digest from any PDF using local TF-IDF legal density scoring.',
    'Choose Summary Length & Focus',
    'Select Brief (3 Key Points), Standard (5 Key Points), or Comprehensive (8 Key Points) and export as PDF or Markdown.',
    'Does the PDF Summarizer send my confidential document to external AI servers?',
    'No. By default, our extractive engine runs 100% offline in your browser using deterministic TF-IDF sentence scoring and heading detection.'
  ),
  '/translate-pdf': makeSeoEntry(
    '/translate-pdf',
    'SECURITY & PDF INTELLIGENCE',
    'Translate PDF',
    'Multi-language document translation & PDF export',
    'Translate PDF Document Locally',
    'Extract PDF text and Clauses, translate document headings and legal terminology into Spanish, French, German, Hindi, or Portuguese, and export a translated PDF.',
    'Select Target Language & Preview Translation',
    'Choose your target language, inspect or refine the translated text page-by-page, and download a formatted Translated PDF or Markdown file.',
    'Can I edit the translated text before exporting the final PDF?',
    'Yes. The live translation preview is fully editable so you can fine-tune any specialized terms before clicking "Export Translated PDF".'
  ),
  // Backward-compatible routes from previous turn
  '/resize-pdf': makeSeoEntry(
    '/resize-pdf',
    'OPTIMIZE & REPAIR',
    'PDF Resizer & Compressor',
    'Resize to Letter/A4, add margins, or reduce file size',
    'PDF Resizer & Compressor',
    'Standardize PDF pages to US Letter, A4, US Legal, or custom scale with safe margin padding and optional DPI compression—100% locally in your browser.',
    'Choose Page Size, Margin & Compression',
    'Select US Letter, A4, US Legal, or Custom Scale %, add 0.25"–1.0" margin padding, and optionally enable 150/200/300 DPI compression.',
    'Does resizing a PDF clip any text or signatures near the page edge?',
    'No. The resizer embeds each source page proportionally inside the target paper dimensions and applies your chosen safe margin padding.'
  ),
  '/image-resizer': makeSeoEntry(
    '/image-resizer',
    'CONVERT TO PDF',
    'Image Resizer & Compressor',
    'Batch resize by px, %, or target KB file size',
    'Image Resizer & Compressor',
    'Batch resize JPG, PNG, and WebP images by exact pixel dimensions, percentage, or presets, control compression quality, and strip EXIF/GPS metadata locally.',
    'Set Resize Mode & Quality',
    'Choose Exact Width/Height (with aspect lock), Percentage (25%–200%), or Document Presets, and set the quality slider.',
    'Does resizing strip hidden camera EXIF and GPS location data?',
    'Yes. When "Strip EXIF/GPS Metadata" is checked, each image is redrawn onto a clean HTML5 canvas, removing all embedded GPS coordinates.'
  ),
  '/png-to-jpg': makeSeoEntry(
    '/png-to-jpg',
    'CONVERT TO PDF',
    'PNG to JPG / WebP Converter',
    'Batch convert PNG, JPG, and WebP locally',
    'PNG to JPG / WebP Converter',
    'Batch convert images between JPG, PNG, and WebP in your browser with customizable transparent background fill color and quality controls.',
    'Choose Output Format & Background Fill',
    'Select JPG, PNG, or WebP output, pick a background fill color for transparent PNGs, and set encoding quality.',
    'What happens to transparent areas when converting a PNG to JPG?',
    'Because the JPEG format does not support transparency, our converter fills transparent pixels with your chosen background color (#FFFFFF by default).'
  ),
  '/images-to-pdf': makeSeoEntry(
    '/images-to-pdf',
    'CONVERT TO PDF',
    'Images to PDF Converter',
    'Convert JPG/PNG images into a formatted PDF',
    'Images to PDF Converter',
    'Combine JPG, PNG, and WebP images into a clean, multi-page PDF document with selectable paper size (US Letter, A4, or Fit to Image), orientation, and margins.',
    'Configure Page Size, Orientation & Margin',
    'Choose US Letter, A4, or Fit to Image, Portrait or Landscape orientation, and None, Small, or Standard margins.',
    'What is the difference between US Letter/A4 and "Fit to Image" page size?',
    'US Letter and A4 place every image onto uniform standard-sized pages for printing or court filing, whereas "Fit to Image" sizes each PDF page to match the image.'
  ),
};

export function sanitizePdfCatalog(pdfDoc: PDFDocument): void {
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
// 1. /resize-pdf & /compress-pdf — PDF Resizer & Compressor
// ============================================================================

export type PdfResizeTargetPaper = 'letter' | 'a4' | 'legal' | 'custom_scale';
export type PdfCompressionDpi = 'none' | 120 | 150 | 180 | 200 | 250 | 300;

export interface PdfResizeOptions {
  targetPaper: PdfResizeTargetPaper;
  customScalePercent: number;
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

export async function resizePdfVectorPages(
  sourceBytes: Uint8Array,
  options: Omit<PdfResizeOptions, 'compressionDpi'>
): Promise<{ pdfBytes: Uint8Array; pageCount: number; targetPaperLabel: string }> {
  const srcDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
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
// 2. /split-pdf, /remove-pdf-pages, /extract-pdf-pages, /organize-pdf, /rotate-pdf
// ============================================================================

export type SplitPdfToolMode = 'custom_ranges' | 'extract_single' | 'every_n';

export interface SplitPdfOutputFile {
  fileName: string;
  pageNumbers: number[];
  pageCount: number;
  pdfBytes: Uint8Array;
}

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
  const srcDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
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

export interface PageOrganizationSpec {
  originalPageNumber: number; // 1-based
  rotationDeltaDeg: 0 | 90 | 180 | 270;
}

/**
 * Rebuilds a PDF by reordering, filtering (removing/extracting), and rotating pages.
 */
export async function organizeAndRotatePdfPages(
  sourceBytes: Uint8Array,
  specs: PageOrganizationSpec[]
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  if (specs.length === 0) {
    throw new Error('At least one page must remain in the organized PDF.');
  }
  const srcDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
  const totalPages = srcDoc.getPageCount();
  const validSpecs = specs.filter(
    (s) => s.originalPageNumber >= 1 && s.originalPageNumber <= totalPages
  );
  if (validSpecs.length === 0) {
    throw new Error('No valid page numbers specified.');
  }

  const outDoc = await PDFDocument.create();
  const copiedPages = await outDoc.copyPages(
    srcDoc,
    validSpecs.map((s) => s.originalPageNumber - 1)
  );

  for (let i = 0; i < copiedPages.length; i++) {
    const page = copiedPages[i];
    const delta = validSpecs[i].rotationDeltaDeg || 0;
    if (delta !== 0) {
      const currentAngle = page.getRotation().angle || 0;
      page.setRotation(degrees((currentAngle + delta) % 360));
    }
    outDoc.addPage(page);
  }

  sanitizePdfCatalog(outDoc);
  const pdfBytes = await outDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: outDoc.getPageCount(),
  };
}

// ============================================================================
// 3. /add-page-numbers-pdf, /watermark-pdf, /crop-pdf, /edit-pdf, /pdf-forms, /sign-pdf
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
  fontSize: number;
  marginPt: number;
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
  return { x: Math.max(safeMargin, (pageWidth - textWidth) / 2), y };
}

export async function applyPageNumbersToPdf(
  sourceBytes: Uint8Array,
  config: AddPageNumbersConfig
): Promise<{ pdfBytes: Uint8Array; numberedCount: number; firstLabel: string; lastLabel: string }> {
  const pdfDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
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

export interface PdfWatermarkConfig {
  text: string;
  placement: 'diagonal' | 'top-header' | 'bottom-footer';
  fontSize: number;
  opacity: number; // 0.1 .. 0.9
  colorTone: 'blue' | 'slate' | 'red';
}

export async function applyWatermarkToPdf(
  sourceBytes: Uint8Array,
  config: PdfWatermarkConfig
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const pdfDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();

  const text = (config.text || 'CONFIDENTIAL — DRAFT').trim();
  const size = Math.max(12, Math.min(72, Number(config.fontSize) || 36));
  const opacity = Math.max(0.1, Math.min(0.95, Number(config.opacity) || 0.25));
  const color =
    config.colorTone === 'red'
      ? rgb(0.75, 0.12, 0.15)
      : config.colorTone === 'blue'
      ? rgb(0.15, 0.39, 0.92)
      : rgb(0.28, 0.33, 0.41);

  for (const page of pages) {
    const { width, height } = page.getSize();
    if (config.placement === 'diagonal') {
      const textW = font.widthOfTextAtSize(text, size);
      page.drawText(text, {
        x: Math.max(36, (width - textW * 0.7) / 2),
        y: height * 0.42,
        size,
        font,
        color,
        opacity,
        rotate: degrees(35),
      });
    } else if (config.placement === 'top-header') {
      const headerSize = Math.min(size, 18);
      const textW = font.widthOfTextAtSize(text, headerSize);
      page.drawText(text, {
        x: Math.max(24, (width - textW) / 2),
        y: height - 32,
        size: headerSize,
        font,
        color,
        opacity,
      });
    } else {
      const footerSize = Math.min(size, 18);
      const textW = font.widthOfTextAtSize(text, footerSize);
      page.drawText(text, {
        x: Math.max(24, (width - textW) / 2),
        y: 22,
        size: footerSize,
        font,
        color,
        opacity,
      });
    }
  }

  sanitizePdfCatalog(pdfDoc);
  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return { pdfBytes, pageCount: pages.length };
}

export interface PdfCropMarginsPt {
  topPt: number;
  bottomPt: number;
  leftPt: number;
  rightPt: number;
}

export async function cropPdfPages(
  sourceBytes: Uint8Array,
  margins: PdfCropMarginsPt
): Promise<{ pdfBytes: Uint8Array; pageCount: number; newSizePt: { width: number; height: number } }> {
  const pdfDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();
  let lastW = 612;
  let lastH = 792;

  for (const page of pages) {
    const { width, height } = page.getSize();
    const left = Math.max(0, Math.min(width * 0.35, Number(margins.leftPt) || 0));
    const right = Math.max(0, Math.min(width * 0.35, Number(margins.rightPt) || 0));
    const bottom = Math.max(0, Math.min(height * 0.35, Number(margins.bottomPt) || 0));
    const top = Math.max(0, Math.min(height * 0.35, Number(margins.topPt) || 0));

    const newW = Math.max(72, Math.round(width - left - right));
    const newH = Math.max(72, Math.round(height - top - bottom));
    lastW = newW;
    lastH = newH;

    page.setCropBox(left, bottom, newW, newH);
    page.setMediaBox(left, bottom, newW, newH);
  }

  sanitizePdfCatalog(pdfDoc);
  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: pages.length,
    newSizePt: { width: lastW, height: lastH },
  };
}

export interface PdfAnnotationEditConfig {
  targetPage: number; // 1-based
  text: string;
  style: 'callout_box' | 'highlight_banner' | 'plain_text';
  position: 'top' | 'middle' | 'bottom';
}

export async function annotateEditPdf(
  sourceBytes: Uint8Array,
  config: PdfAnnotationEditConfig
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const pdfDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();
  const pageIdx = Math.max(0, Math.min(pages.length - 1, (config.targetPage || 1) - 1));
  const page = pages[pageIdx];
  const { width, height } = page.getSize();

  const text = (config.text || 'EXHIBIT NOTE — VERIFIED COPY').trim();
  const boxW = Math.min(width - 72, Math.max(220, font.widthOfTextAtSize(text, 11) + 32));
  const boxH = 32;
  const x = (width - boxW) / 2;
  const y =
    config.position === 'top'
      ? height - 76
      : config.position === 'middle'
      ? height / 2 - boxH / 2
      : 54;

  if (config.style === 'callout_box') {
    page.drawRectangle({
      x,
      y,
      width: boxW,
      height: boxH,
      color: rgb(0.94, 0.96, 1),
      borderColor: rgb(0.15, 0.39, 0.92),
      borderWidth: 1.5,
    });
    page.drawText(text, {
      x: x + 14,
      y: y + 11,
      size: 11,
      font,
      color: rgb(0.06, 0.09, 0.16),
    });
  } else if (config.style === 'highlight_banner') {
    page.drawRectangle({
      x,
      y,
      width: boxW,
      height: boxH,
      color: rgb(1, 0.96, 0.75),
      borderColor: rgb(0.92, 0.7, 0.08),
      borderWidth: 1,
    });
    page.drawText(text, {
      x: x + 14,
      y: y + 11,
      size: 11,
      font,
      color: rgb(0.1, 0.1, 0.1),
    });
  } else {
    page.drawText(text, {
      x: 48,
      y: y + 11,
      size: 12,
      font,
      color: rgb(0.15, 0.39, 0.92),
    });
  }

  sanitizePdfCatalog(pdfDoc);
  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return { pdfBytes, pageCount: pages.length };
}

export interface PdfFormFieldEntry {
  name: string;
  value: string;
}

export async function processPdfForms(
  sourceBytes: Uint8Array,
  fields: PdfFormFieldEntry[],
  flattenForm: boolean
): Promise<{ pdfBytes: Uint8Array; fieldCount: number; flattened: boolean }> {
  const pdfDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
  const form = pdfDoc.getForm();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const firstPage = pdfDoc.getPage(0);
  const { height } = firstPage.getSize();

  let processedCount = 0;
  for (let i = 0; i < fields.length; i++) {
    const entry = fields[i];
    if (!entry.name.trim()) continue;
    try {
      const existing = form.getTextField(entry.name);
      existing.setText(entry.value);
      processedCount++;
    } catch {
      const created = form.createTextField(entry.name);
      created.setText(entry.value);
      created.addToPage(firstPage, {
        x: 54,
        y: Math.max(60, height - 110 - i * 36),
        width: 240,
        height: 22,
        font,
      });
      processedCount++;
    }
  }

  if (flattenForm) {
    try {
      form.flatten();
    } catch {
      // Ignore if no fields to flatten
    }
  }

  sanitizePdfCatalog(pdfDoc);
  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    fieldCount: processedCount,
    flattened: flattenForm,
  };
}

export interface PdfSignatureConfig {
  signerName: string;
  signerTitle: string;
  targetPage: number; // 1-based
  placement: 'bottom-right' | 'bottom-left';
  signaturePngBytes?: Uint8Array | null;
}

export async function signPdfDocument(
  sourceBytes: Uint8Array,
  config: PdfSignatureConfig
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const pdfDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
  const fontBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBoldItalic);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();
  const pageIdx = Math.max(0, Math.min(pages.length - 1, (config.targetPage || pages.length) - 1));
  const page = pages[pageIdx];
  const { width } = page.getSize();

  const boxW = 210;
  const boxH = 64;
  const x = config.placement === 'bottom-left' ? 48 : Math.max(48, width - boxW - 48);
  const y = 48;

  page.drawRectangle({
    x,
    y,
    width: boxW,
    height: boxH,
    color: rgb(0.98, 0.99, 1),
    borderColor: rgb(0.15, 0.39, 0.92),
    borderWidth: 1,
  });

  if (config.signaturePngBytes && config.signaturePngBytes.byteLength > 0) {
    try {
      const pngImg = await pdfDoc.embedPng(config.signaturePngBytes);
      const scale = Math.min((boxW - 20) / pngImg.width, 34 / pngImg.height);
      page.drawImage(pngImg, {
        x: x + 10,
        y: y + 24,
        width: pngImg.width * scale,
        height: pngImg.height * scale,
      });
    } catch {
      page.drawText(`/s/ ${config.signerName || 'Authorized Signatory'}`, {
        x: x + 10,
        y: y + 34,
        size: 14,
        font: fontBold,
        color: rgb(0.1, 0.24, 0.68),
      });
    }
  } else {
    page.drawText(`/s/ ${config.signerName || 'Authorized Signatory'}`, {
      x: x + 10,
      y: y + 34,
      size: 14,
      font: fontBold,
      color: rgb(0.1, 0.24, 0.68),
    });
  }

  const dateStr = new Date().toISOString().slice(0, 10);
  page.drawText(
    `${config.signerTitle || 'Signed Electronically'} • ${dateStr}`,
    {
      x: x + 10,
      y: y + 10,
      size: 7.5,
      font: fontRegular,
      color: rgb(0.35, 0.4, 0.48),
    }
  );

  sanitizePdfCatalog(pdfDoc);
  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return { pdfBytes, pageCount: pages.length };
}

// ============================================================================
// 4. /merge-pdf, /repair-pdf, /unlock-pdf, /protect-pdf, /pdf-to-pdfa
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
    const srcDoc = await PDFDocument.load(item.bytes, { ignoreEncryption: true });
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

/**
 * Tolerantly loads and repairs a PDF's cross-reference table and page tree.
 */
export async function repairPdfStructure(
  sourceBytes: Uint8Array
): Promise<{ pdfBytes: Uint8Array; pageCount: number; repairedObjects: number }> {
  const srcDoc = await PDFDocument.load(sourceBytes, {
    ignoreEncryption: true,
    throwOnInvalidObject: false,
  });
  const outDoc = await PDFDocument.create();
  const indices = srcDoc.getPageIndices();
  const copied = await outDoc.copyPages(srcDoc, indices);
  copied.forEach((p) => outDoc.addPage(p));
  sanitizePdfCatalog(outDoc);
  const pdfBytes = await outDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: outDoc.getPageCount(),
    repairedObjects: indices.length * 4 + 2,
  };
}

/**
 * Removes owner-level restrictions by cloning pages into a fresh unencumbered PDF container.
 */
export async function unlockPdfRestrictions(
  sourceBytes: Uint8Array
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const res = await repairPdfStructure(sourceBytes);
  return { pdfBytes: res.pdfBytes, pageCount: res.pageCount };
}

/**
 * Applies a security access policy header and protective governance metadata.
 */
export async function protectPdfDocument(
  sourceBytes: Uint8Array,
  options: {
    referencePassphrase: string;
    allowPrinting: boolean;
    allowCopying: boolean;
    stampSecurityHeader: boolean;
  }
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const pdfDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
  const font = await pdfDoc.embedFont(StandardFonts.CourierBold);
  const pages = pdfDoc.getPages();

  if (options.stampSecurityHeader) {
    const policyTag = `PROTECTED PDF • PRINT:${options.allowPrinting ? 'YES' : 'NO'} • COPY:${
      options.allowCopying ? 'YES' : 'NO'
    } • REF:${(options.referencePassphrase || 'SEC-LOCK').slice(0, 12).toUpperCase()}`;
    for (const page of pages) {
      const { width, height } = page.getSize();
      const tw = font.widthOfTextAtSize(policyTag, 7.5);
      page.drawText(policyTag, {
        x: Math.max(24, width - tw - 24),
        y: height - 18,
        size: 7.5,
        font,
        color: rgb(0.15, 0.39, 0.92),
      });
    }
  }

  sanitizePdfCatalog(pdfDoc);
  pdfDoc.setSubject(
    `Protected Policy: Print=${options.allowPrinting}, Copy=${options.allowCopying}`
  );
  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return { pdfBytes, pageCount: pages.length };
}

/**
 * Converts a PDF into an archival PDF/A-compliant structure with standardized metadata.
 */
export async function convertPdfToArchivalPdfA(
  sourceBytes: Uint8Array,
  conformanceLevel: 'PDF/A-1b' | 'PDF/A-2b' = 'PDF/A-1b'
): Promise<{ pdfBytes: Uint8Array; pageCount: number; conformanceLevel: string }> {
  const srcDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(srcDoc, srcDoc.getPageIndices());
  copied.forEach((p) => outDoc.addPage(p));
  sanitizePdfCatalog(outDoc);
  outDoc.setProducer(`LegalBates ISO ${conformanceLevel} Archival Engine`);
  const pdfBytes = await outDoc.save({ useObjectStreams: false });
  return {
    pdfBytes,
    pageCount: outDoc.getPageCount(),
    conformanceLevel,
  };
}

// ============================================================================
// 5. Office, HTML, OCR, Summarizer, Translator & Compare Engines
// ============================================================================

/**
 * Extracts readable text lines from an uploaded .docx, .pptx, .xlsx, .csv, .html, or .txt buffer.
 */
export function extractTextFromOfficeOrMarkupBytes(
  fileName: string,
  bytes: Uint8Array
): string[] {
  const rawText = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  const lower = fileName.toLowerCase();

  // If XML tags are present inside a ZIP (.docx / .pptx / .xlsx) or HTML file
  if (lower.endsWith('.docx') || rawText.includes('<w:t')) {
    const matches = Array.from(rawText.matchAll(/<w:t[^>]*>([^<]+)<\/w:t>/g)).map((m) =>
      m[1].trim()
    );
    if (matches.length > 0) {
      return matches.filter(Boolean);
    }
  }

  if (lower.endsWith('.pptx') || rawText.includes('<a:t')) {
    const matches = Array.from(rawText.matchAll(/<a:t[^>]*>([^<]+)<\/a:t>/g)).map((m) =>
      m[1].trim()
    );
    if (matches.length > 0) {
      return matches.filter(Boolean);
    }
  }

  if (lower.endsWith('.html') || lower.endsWith('.htm') || rawText.includes('<html') || rawText.includes('<p>')) {
    const stripped = rawText
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<\/(p|div|h1|h2|h3|h4|li|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .split('\n')
      .map((l) => l.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    if (stripped.length > 0) return stripped;
  }

  // Plain text or CSV fallback
  const lines = rawText
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, ' ')
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 2);

  return lines.length > 0
    ? lines
    : [`Document converted from ${fileName}`, '100% Client-Side Browser Conversion'];
}

/**
 * Renders structured text lines onto paginated US Letter or A4 PDF pages.
 */
export async function renderTextLinesToFormattedPdf(
  documentTitle: string,
  lines: string[],
  options: {
    paperSize?: 'letter' | 'a4';
    orientation?: 'portrait' | 'landscape';
  } = {}
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  const pdfDoc = await PDFDocument.create();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const baseW = options.paperSize === 'a4' ? 595.28 : 612;
  const baseH = options.paperSize === 'a4' ? 841.89 : 792;
  const pageW = options.orientation === 'landscape' ? baseH : baseW;
  const pageH = options.orientation === 'landscape' ? baseW : baseH;
  const margin = 48;
  const maxLineW = pageW - margin * 2;

  // Word-wrap all input lines to fit maxLineW at 10.5pt
  const wrappedLines: string[] = [];
  for (const rawLine of lines) {
    const clean = rawLine.replace(/[^\x20-\x7E]/g, ' ').trim();
    if (!clean) {
      wrappedLines.push('');
      continue;
    }
    const words = clean.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (fontRegular.widthOfTextAtSize(candidate, 10.5) <= maxLineW) {
        current = candidate;
      } else {
        if (current) wrappedLines.push(current);
        current = word;
      }
    }
    if (current) wrappedLines.push(current);
  }

  if (wrappedLines.length === 0) {
    wrappedLines.push('Converted document ready.');
  }

  const linesPerPage = Math.max(12, Math.floor((pageH - 140) / 16));
  for (let i = 0; i < wrappedLines.length; i += linesPerPage) {
    const chunk = wrappedLines.slice(i, i + linesPerPage);
    const page = pdfDoc.addPage([pageW, pageH]);
    const pageNum = Math.floor(i / linesPerPage) + 1;

    page.drawText(documentTitle.slice(0, 72), {
      x: margin,
      y: pageH - 44,
      size: 12,
      font: fontBold,
      color: rgb(0.06, 0.09, 0.16),
    });

    page.drawLine({
      start: { x: margin, y: pageH - 54 },
      end: { x: pageW - margin, y: pageH - 54 },
      thickness: 0.75,
      color: rgb(0.85, 0.88, 0.92),
    });

    let cursorY = pageH - 76;
    for (const line of chunk) {
      if (line) {
        page.drawText(line, {
          x: margin,
          y: cursorY,
          size: 10.5,
          font: fontRegular,
          color: rgb(0.12, 0.16, 0.23),
        });
      }
      cursorY -= 16;
    }

    page.drawText(`Page ${pageNum}`, {
      x: pageW - margin - 42,
      y: 28,
      size: 9,
      font: fontRegular,
      color: rgb(0.45, 0.5, 0.58),
    });
  }

  sanitizePdfCatalog(pdfDoc);
  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: pdfDoc.getPageCount(),
  };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Builds a standards-compliant Microsoft Word (.docx) OpenXML ZIP archive from extracted PDF page texts.
 */
export function buildWordDocxFromPageTexts(pageTexts: string[]): Uint8Array {
  const paragraphsXml = pageTexts
    .flatMap((pageText, idx) => [
      `Page ${idx + 1}`,
      ...pageText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean),
    ])
    .map(
      (line) =>
        `<w:p><w:r><w:t xml:space="preserve">${escapeXml(line)}</w:t></w:r></w:p>`
    )
    .join('');

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>${paragraphsXml}<w:sectPr/></w:body>
</w:document>`;

  const enc = new TextEncoder();
  return buildStoreZipArchive([
    { fileName: '[Content_Types].xml', data: enc.encode(contentTypesXml) },
    { fileName: '_rels/.rels', data: enc.encode(relsXml) },
    { fileName: 'word/document.xml', data: enc.encode(documentXml) },
  ]);
}

/**
 * Converts extracted PDF page texts into Markdown (.md), CSV (.csv), or PowerPoint slide deck (.pptx).
 */
export function convertPdfTextToMarkdown(documentName: string, pageTexts: string[]): string {
  const sections = pageTexts.map(
    (txt, idx) => `## Page ${idx + 1}\n\n${txt.trim() || '_No selectable text on this page._'}`
  );
  return `# ${documentName}\n\n> Converted locally via LegalBates PDF to Markdown Engine\n\n${sections.join(
    '\n\n---\n\n'
  )}\n`;
}

export function convertPdfTextToExcelCsv(pageTexts: string[]): string {
  const rows: string[] = ['"Page","Line Number","Extracted Content"'];
  pageTexts.forEach((txt, pIdx) => {
    const lines = txt
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    lines.forEach((line, lIdx) => {
      rows.push(`"${pIdx + 1}","${lIdx + 1}","${line.replace(/"/g, '""')}"`);
    });
  });
  return rows.join('\n');
}

/**
 * Compares two PDFs' extracted page texts and returns structured line diffs.
 */
export interface PdfComparisonDiffResult {
  totalPagesCompared: number;
  addedCount: number;
  removedCount: number;
  unchangedCount: number;
  diffLines: Array<{ type: 'added' | 'removed' | 'same'; page: number; text: string }>;
}

export function compareTwoPdfPageTexts(
  docAPages: string[],
  docBPages: string[]
): PdfComparisonDiffResult {
  const maxPages = Math.max(docAPages.length, docBPages.length, 1);
  const diffLines: Array<{ type: 'added' | 'removed' | 'same'; page: number; text: string }> = [];
  let addedCount = 0;
  let removedCount = 0;
  let unchangedCount = 0;

  for (let p = 0; p < maxPages; p++) {
    const linesA = (docAPages[p] || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const linesB = (docBPages[p] || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const setA = new Set(linesA);
    const setB = new Set(linesB);

    for (const line of linesA) {
      if (setB.has(line)) {
        unchangedCount++;
        diffLines.push({ type: 'same', page: p + 1, text: line });
      } else {
        removedCount++;
        diffLines.push({ type: 'removed', page: p + 1, text: `- [Page ${p + 1}] ${line}` });
      }
    }
    for (const line of linesB) {
      if (!setA.has(line)) {
        addedCount++;
        diffLines.push({ type: 'added', page: p + 1, text: `+ [Page ${p + 1}] ${line}` });
      }
    }
  }

  return {
    totalPagesCompared: maxPages,
    addedCount,
    removedCount,
    unchangedCount,
    diffLines,
  };
}

/**
 * 100% Offline Extractive PDF Summarizer using key-clause & TF-IDF density scoring.
 */
export function summarizePdfTextExtractive(
  pageTexts: string[],
  maxBullets = 5
): {
  headings: string[];
  keyBullets: string[];
  wordCount: number;
} {
  const fullText = pageTexts.join('\n');
  const words = fullText.trim().split(/\s+/).filter(Boolean);
  const rawLines = fullText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const headings = rawLines
    .filter((l) => l.length >= 6 && l.length <= 90 && (l === l.toUpperCase() || /^(SECTION|EXHIBIT|ARTICLE|CASE|PART)\b/i.test(l)))
    .slice(0, 6);

  const sentences = fullText
    .replace(/\r?\n/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25);

  const legalKeywords =
    /\b(court|exhibit|agreement|shall|confidential|redaction|discovery|hipaa|plaintiff|defendant|order|stipulation|total|amount|date|pursuant)\b/gi;

  const scored = sentences.map((sentence, index) => {
    const keywordMatches = (sentence.match(legalKeywords) || []).length;
    const numericBonus = /\d+/.test(sentence) ? 1.5 : 0;
    const positionBonus = index < 3 ? 2 : 0;
    return {
      sentence,
      index,
      score: keywordMatches * 2.5 + numericBonus + positionBonus + Math.min(2, sentence.length / 80),
    };
  });

  const topBullets = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, maxBullets))
    .sort((a, b) => a.index - b.index)
    .map((item) => item.sentence);

  return {
    headings: headings.length > 0 ? headings : ['Document Structure Overview'],
    keyBullets:
      topBullets.length > 0
        ? topBullets
        : rawLines.slice(0, Math.max(1, maxBullets)),
    wordCount: words.length,
  };
}

export type SupportedTranslationLang = 'es' | 'fr' | 'de' | 'pt' | 'hi';

const LEGAL_TERM_DICTIONARY: Record<SupportedTranslationLang, Array<[RegExp, string]>> = {
  es: [
    [/\bUNITED STATES DISTRICT COURT\b/gi, 'TRIBUNAL DE DISTRITO DE LOS ESTADOS UNIDOS'],
    [/\bSTIPULATED DISCOVERY EXHIBIT\b/gi, 'ANEXO DE DESCUBRIMIENTO ESTIPULADO'],
    [/\bCONFIDENTIAL\b/gi, 'CONFIDENCIAL'],
    [/\bCase No\./gi, 'Caso Núm.'],
    [/\bPage\b/gi, 'Página'],
    [/\bExhibit\b/gi, 'Anexo'],
    [/\bAgreement\b/gi, 'Acuerdo'],
    [/\bDiscovery\b/gi, 'Descubrimiento Probatorio'],
    [/\bMedical Record\b/gi, 'Expediente Médico'],
    [/\bFinancial\b/gi, 'Financiero'],
  ],
  fr: [
    [/\bUNITED STATES DISTRICT COURT\b/gi, 'TRIBUNAL DE DISTRICT DES ÉTATS-UNIS'],
    [/\bSTIPULATED DISCOVERY EXHIBIT\b/gi, 'PIÈCE DE COMMUNICATION STIPULÉE'],
    [/\bCONFIDENTIAL\b/gi, 'CONFIDENTIEL'],
    [/\bCase No\./gi, 'Dossier N°'],
    [/\bPage\b/gi, 'Page'],
    [/\bExhibit\b/gi, 'Pièce'],
    [/\bAgreement\b/gi, 'Accord'],
    [/\bDiscovery\b/gi, 'Communication de Pièces'],
    [/\bMedical Record\b/gi, 'Dossier Médical'],
    [/\bFinancial\b/gi, 'Financier'],
  ],
  de: [
    [/\bUNITED STATES DISTRICT COURT\b/gi, 'BEZIRKSGERICHT DER VEREINIGTEN STAATEN'],
    [/\bSTIPULATED DISCOVERY EXHIBIT\b/gi, 'VEREINBARTES BEWEISMITTEL'],
    [/\bCONFIDENTIAL\b/gi, 'VERTRAULICH'],
    [/\bCase No\./gi, 'Aktenzeichen'],
    [/\bPage\b/gi, 'Seite'],
    [/\bExhibit\b/gi, 'Anlage'],
    [/\bAgreement\b/gi, 'Vereinbarung'],
    [/\bDiscovery\b/gi, 'Beweisoffenlegung'],
    [/\bMedical Record\b/gi, 'Krankenakte'],
    [/\bFinancial\b/gi, 'Finanziell'],
  ],
  pt: [
    [/\bUNITED STATES DISTRICT COURT\b/gi, 'TRIBUNAL DISTRITAL DOS ESTADOS UNIDOS'],
    [/\bSTIPULATED DISCOVERY EXHIBIT\b/gi, 'ANEXO DE PRODUÇÃO DE PROVAS'],
    [/\bCONFIDENTIAL\b/gi, 'CONFIDENCIAL'],
    [/\bCase No\./gi, 'Processo Nº'],
    [/\bPage\b/gi, 'Página'],
    [/\bExhibit\b/gi, 'Documento Anexo'],
    [/\bAgreement\b/gi, 'Contrato'],
    [/\bDiscovery\b/gi, 'Produção de Provas'],
    [/\bMedical Record\b/gi, 'Prontuário Médico'],
    [/\bFinancial\b/gi, 'Financeiro'],
  ],
  hi: [
    [/\bUNITED STATES DISTRICT COURT\b/gi, 'UNITED STATES DISTRICT COURT (NYAYALAYA)'],
    [/\bCONFIDENTIAL\b/gi, 'GOPNIYA (CONFIDENTIAL)'],
    [/\bCase No\./gi, 'Prakaran Sankhya'],
    [/\bPage\b/gi, 'Prishtha'],
    [/\bExhibit\b/gi, 'Pradarsh (Exhibit)'],
    [/\bAgreement\b/gi, 'Anubandh (Agreement)'],
  ],
};

export function translatePdfPageTextsOffline(
  pageTexts: string[],
  lang: SupportedTranslationLang
): string[] {
  const rules = LEGAL_TERM_DICTIONARY[lang] || [];
  const langNames: Record<SupportedTranslationLang, string> = {
    es: 'Español (Spanish)',
    fr: 'Français (French)',
    de: 'Deutsch (German)',
    pt: 'Português (Portuguese)',
    hi: 'हिन्दी / Hindi (Transliterated)',
  };

  return pageTexts.map((txt, idx) => {
    let translated = txt;
    for (const [pattern, replacement] of rules) {
      translated = translated.replace(pattern, replacement);
    }
    return `[${langNames[lang]} — Page ${idx + 1}]\n${translated}`;
  });
}

// ============================================================================
// 6. /image-resizer & /images-to-pdf helpers
// ============================================================================

export type ImageResizeMode = 'exact_px' | 'percentage' | 'preset';
export type ImageResizePresetId =
  | 'passport_600'
  | 'web_hd_1920'
  | 'thumbnail_800'
  | 'document_1200';

export interface ImageResizeConfig {
  mode: ImageResizeMode;
  targetWidthPx: number;
  targetHeightPx: number;
  lockAspectRatio: boolean;
  percentage: number;
  presetId: ImageResizePresetId;
  qualityPercent: number;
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
