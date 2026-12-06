/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  MEGA_MENU_CATEGORIES,
  PDF_IMAGE_TOOL_ROUTES,
  PDF_IMAGE_TOOLS_SEO_REGISTRY,
  type MegaMenuCategoryGroup,
  type PdfImageToolRoute,
  type PdfImageToolSeoConfig,
} from '../utils/pdfImageUtilities';

export interface RelatedToolLink {
  label: string;
  route: string;
  subtext: string;
}

export const IMAGE_RESIZER_RELATED_TOOLS: RelatedToolLink[] = [
  {
    label: 'JPG / PNG to PDF',
    route: '/jpg-to-pdf',
    subtext: 'Convert resized JPG, PNG, and WebP images into a formatted US Letter or A4 PDF',
  },
  {
    label: 'PNG to JPG / WebP Converter',
    route: '/png-to-jpg',
    subtext: 'Batch convert transparent PNGs to JPG or WebP with custom background fill',
  },
  {
    label: 'Evidence Photo Prep & EXIF Stripper',
    route: '/evidence-photo-prep',
    subtext: 'Build court photo exhibit PDFs with captions, Bates margins & stripped GPS tags',
  },
  {
    label: 'Compress PDF',
    route: '/compress-pdf',
    subtext: 'Reduce oversized PDF file sizes at 120, 180, or 250 DPI for court e-filing',
  },
];

export {
  MEGA_MENU_CATEGORIES,
  PDF_IMAGE_TOOL_ROUTES,
  PDF_IMAGE_TOOLS_SEO_REGISTRY,
  type MegaMenuCategoryGroup,
  type PdfImageToolRoute,
  type PdfImageToolSeoConfig,
};
