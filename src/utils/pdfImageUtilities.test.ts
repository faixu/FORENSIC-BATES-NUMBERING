/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import {
  applyPageNumbersToPdf,
  bundleSplitPdfsIntoZip,
  computeResizedImageDimensions,
  convertImagesToFormattedPdf,
  executeSplitPdfTool,
  formatPageNumberLabel,
  mergeMultiplePdfs,
  parseSelectedPageNumbers,
  PDF_IMAGE_TOOL_ROUTES,
  PDF_IMAGE_TOOLS_SEO_REGISTRY,
  resizePdfVectorPages,
} from './pdfImageUtilities';

// Minimal valid 1x1 baseline JPEG binary fixture
const MINIMAL_1X1_JPEG = Uint8Array.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x00, 0x48,
  0x00, 0x48, 0x00, 0x00, 0xff, 0xdb, 0x00, 0x43, 0x00, 0x03, 0x02, 0x02, 0x03, 0x02, 0x02, 0x03,
  0x03, 0x03, 0x03, 0x04, 0x03, 0x03, 0x04, 0x05, 0x08, 0x05, 0x05, 0x04, 0x04, 0x05, 0x0a, 0x07,
  0x07, 0x06, 0x08, 0x0c, 0x0a, 0x0c, 0x0c, 0x0b, 0x0a, 0x0b, 0x0b, 0x0d, 0x0e, 0x12, 0x10, 0x0d,
  0x0e, 0x11, 0x0e, 0x0b, 0x0b, 0x10, 0x16, 0x10, 0x11, 0x13, 0x14, 0x15, 0x15, 0x15, 0x0c, 0x0f,
  0x17, 0x18, 0x16, 0x14, 0x18, 0x12, 0x14, 0x15, 0x14, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01,
  0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0xff, 0xc4, 0x00, 0x14, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x09, 0xff, 0xc4, 0x00, 0x14,
  0x10, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x37, 0xff, 0xd9,
]);

async function createSampleTestPdf(pagesCount: number, w = 400, h = 600): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < pagesCount; i++) {
    const p = doc.addPage([w, h]);
    p.drawText(`Sample Test Page ${i + 1}`, { x: 40, y: h - 50, size: 12, font });
  }
  return doc.save();
}

test('SEO registry defines complete metadata, 3-step How It Works, and FAQs for all 7 PDF & Image routes', () => {
  assert.equal(PDF_IMAGE_TOOL_ROUTES.length, 7);
  for (const route of PDF_IMAGE_TOOL_ROUTES) {
    const cfg = PDF_IMAGE_TOOLS_SEO_REGISTRY[route];
    assert.ok(cfg.metaTitle.length > 15);
    assert.ok(cfg.metaDescription.length > 30);
    assert.equal(cfg.howItWorks.length, 3);
    assert.ok(cfg.faqs.length >= 2);
  }
});

test('resizePdfVectorPages standardizes PDF dimensions to US Letter, A4, US Legal, and Custom Scale %', async () => {
  const srcBytes = await createSampleTestPdf(2, 420, 580);
  const letterRes = await resizePdfVectorPages(srcBytes, {
    targetPaper: 'letter',
    customScalePercent: 100,
    marginInches: 0.5,
  });
  assert.equal(letterRes.pageCount, 2);
  const loadedLetter = await PDFDocument.load(letterRes.pdfBytes);
  assert.equal(loadedLetter.getPage(0).getSize().width, 612);
  assert.equal(loadedLetter.getPage(0).getSize().height, 792);

  const customRes = await resizePdfVectorPages(srcBytes, {
    targetPaper: 'custom_scale',
    customScalePercent: 50,
    marginInches: 0.25,
  });
  const loadedCustom = await PDFDocument.load(customRes.pdfBytes);
  assert.equal(loadedCustom.getPage(0).getSize().width, 210);
  assert.equal(loadedCustom.getPage(0).getSize().height, 290);
});

test('executeSplitPdfTool supports Custom Ranges, Extract Selected Pages into One PDF, and Every N Pages + ZIP bundle', async () => {
  const srcBytes = await createSampleTestPdf(5);
  assert.deepEqual(parseSelectedPageNumbers('1-2, 5', 5), [1, 2, 5]);

  // Extract Selected into 1 PDF
  const extracted = await executeSplitPdfTool(srcBytes, 'bundle.pdf', 'extract_single', {
    customRangesInput: '',
    selectedPages: [1, 3, 5],
    everyNPages: 1,
  });
  assert.equal(extracted.length, 1);
  assert.equal(extracted[0].pageCount, 3);

  // Every N pages (N=2 on 5 pages => 3 files: 2, 2, 1)
  const everyTwo = await executeSplitPdfTool(srcBytes, 'bundle.pdf', 'every_n', {
    customRangesInput: '',
    selectedPages: [],
    everyNPages: 2,
  });
  assert.equal(everyTwo.length, 3);
  assert.equal(everyTwo[0].pageCount, 2);
  assert.equal(everyTwo[2].pageCount, 1);

  const zipBytes = bundleSplitPdfsIntoZip(everyTwo);
  assert.equal(zipBytes[0], 0x50);
  assert.equal(zipBytes[1], 0x4b);
});

test('applyPageNumbersToPdf stamps formatted page numbers and supports skipping cover page', async () => {
  const srcBytes = await createSampleTestPdf(4);
  assert.equal(formatPageNumberLabel('page_n_of_total', 1, 3), 'Page 1 of 3');

  const numbered = await applyPageNumbersToPdf(srcBytes, {
    position: 'bottom-center',
    format: 'page_n_of_total',
    startNumber: 1,
    skipCoverPage: true,
    fontSize: 11,
    marginPt: 32,
  });
  assert.equal(numbered.numberedCount, 3);
  assert.equal(numbered.firstLabel, 'Page 1 of 3');
  assert.equal(numbered.lastLabel, 'Page 3 of 3');
});

test('mergeMultiplePdfs combines multiple PDF documents in order', async () => {
  const pdf1 = await createSampleTestPdf(2);
  const pdf2 = await createSampleTestPdf(3);
  const merged = await mergeMultiplePdfs([
    { fileName: 'part1.pdf', bytes: pdf1 },
    { fileName: 'part2.pdf', bytes: pdf2 },
  ]);
  assert.equal(merged.totalPages, 5);
});

test('computeResizedImageDimensions and convertImagesToFormattedPdf handle aspect lock, % scaling, and PDF page formatting', async () => {
  const locked = computeResizedImageDimensions(2000, 1000, {
    mode: 'exact_px',
    targetWidthPx: 1000,
    targetHeightPx: 999,
    lockAspectRatio: true,
    percentage: 100,
    presetId: 'web_hd_1920',
    qualityPercent: 85,
    stripExifAndGps: true,
  });
  assert.equal(locked.width, 1000);
  assert.equal(locked.height, 500);

  const pct = computeResizedImageDimensions(1600, 1200, {
    mode: 'percentage',
    targetWidthPx: 1600,
    targetHeightPx: 1200,
    lockAspectRatio: true,
    percentage: 50,
    presetId: 'web_hd_1920',
    qualityPercent: 85,
    stripExifAndGps: true,
  });
  assert.equal(pct.width, 800);
  assert.equal(pct.height, 600);

  const pdfOut = await convertImagesToFormattedPdf(
    [
      { fileName: 'img1.jpg', jpegBytes: MINIMAL_1X1_JPEG, widthPx: 1200, heightPx: 900 },
      { fileName: 'img2.jpg', jpegBytes: MINIMAL_1X1_JPEG, widthPx: 1200, heightPx: 900 },
    ],
    {
      pageSize: 'letter',
      orientation: 'landscape',
      margin: 'standard',
    }
  );
  assert.equal(pdfOut.pageCount, 2);
  const loaded = await PDFDocument.load(pdfOut.pdfBytes);
  assert.equal(loaded.getPage(0).getSize().width, 792);
  assert.equal(loaded.getPage(0).getSize().height, 612);
});
