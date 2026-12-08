/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lightweight menu & routing metadata for PDF & Image Tools.
 * Kept strictly free of pdf-lib / pdfjs-dist imports so the main App shell
 * never pulls heavy PDF libraries into the initial JavaScript bundle.
 */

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
  // 6. SECURITY & PDF INTELLIGENCE
  | '/unlock-pdf'
  | '/protect-pdf'
  | '/compare-pdf'
  | '/ai-pdf-summarizer'
  | '/translate-pdf'
  // Backward-compatible routes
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

export const PDF_IMAGE_TOOL_LABELS: Record<PdfImageToolRoute, string> = {
  '/merge-pdf': 'Merge PDF',
  '/split-pdf': 'Split PDF',
  '/remove-pdf-pages': 'Remove Pages',
  '/extract-pdf-pages': 'Extract Pages',
  '/organize-pdf': 'Organize PDF',
  '/scan-to-pdf': 'Scan to PDF',
  '/compress-pdf': 'Compress PDF',
  '/repair-pdf': 'Repair PDF',
  '/ocr-pdf': 'OCR PDF',
  '/jpg-to-pdf': 'JPG / PNG to PDF',
  '/word-to-pdf': 'Word to PDF',
  '/powerpoint-to-pdf': 'PowerPoint to PDF',
  '/excel-to-pdf': 'Excel to PDF',
  '/html-to-pdf': 'HTML to PDF',
  '/pdf-to-jpg': 'PDF to JPG',
  '/pdf-to-word': 'PDF to Word',
  '/pdf-to-powerpoint': 'PDF to PowerPoint',
  '/pdf-to-excel': 'PDF to Excel',
  '/pdf-to-pdfa': 'PDF to PDF/A',
  '/pdf-to-markdown': 'PDF to Markdown',
  '/rotate-pdf': 'Rotate PDF',
  '/add-page-numbers-pdf': 'Add Page Numbers',
  '/watermark-pdf': 'Add Watermark',
  '/crop-pdf': 'Crop PDF',
  '/edit-pdf': 'Edit PDF',
  '/pdf-forms': 'PDF Forms',
  '/sign-pdf': 'Sign PDF',
  '/unlock-pdf': 'Unlock PDF',
  '/protect-pdf': 'Protect PDF',
  '/compare-pdf': 'Compare PDF',
  '/ai-pdf-summarizer': 'AI Summarizer',
  '/translate-pdf': 'Translate PDF',
  '/resize-pdf': 'Resize PDF',
  '/image-resizer': 'Image Resizer',
  '/png-to-jpg': 'PNG to JPG',
  '/images-to-pdf': 'Images to PDF',
};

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
