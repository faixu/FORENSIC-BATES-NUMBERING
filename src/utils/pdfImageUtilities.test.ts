/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import {
  annotateEditPdf,
  applyPageNumbersToPdf,
  applyWatermarkToPdf,
  buildWordDocxFromPageTexts,
  bundleSplitPdfsIntoZip,
  compareTwoPdfPageTexts,
  computeResizedImageDimensions,
  convertImagesToFormattedPdf,
  convertPdfTextToExcelCsv,
  convertPdfTextToMarkdown,
  convertPdfToArchivalPdfA,
  cropPdfPages,
  executeSplitPdfTool,
  extractTextFromOfficeOrMarkupBytes,
  filterMegaMenuCategories,
  formatPageNumberLabel,
  MEGA_MENU_CATEGORIES,
  mergeMultiplePdfs,
  organizeAndRotatePdfPages,
  parseSelectedPageNumbers,
  PDF_IMAGE_TOOL_ROUTES,
  PDF_IMAGE_TOOLS_SEO_REGISTRY,
  processPdfForms,
  protectPdfDocument,
  renderTextLinesToFormattedPdf,
  repairPdfStructure,
  resizePdfVectorPages,
  signPdfDocument,
  summarizePdfTextExtractive,
  translatePdfPageTextsOffline,
  unlockPdfRestrictions,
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

test('MEGA_MENU_CATEGORIES defines 6 categories, 33 tools, and filterMegaMenuCategories filters accurately', () => {
  assert.equal(MEGA_MENU_CATEGORIES.length, 6);
  const totalTools = MEGA_MENU_CATEGORIES.reduce((sum, g) => sum + g.items.length, 0);
  assert.equal(totalTools, 33);

  const filtered = filterMegaMenuCategories('watermark');
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].items[0].route, '/watermark-pdf');

  const all = filterMegaMenuCategories('   ');
  assert.equal(all.length, 6);
});

test('SEO registry defines complete metadata, 3-step How It Works, and FAQs for all 36 PDF & Image routes', () => {
  assert.equal(PDF_IMAGE_TOOL_ROUTES.length, 36);
  for (const route of PDF_IMAGE_TOOL_ROUTES) {
    const cfg = PDF_IMAGE_TOOLS_SEO_REGISTRY[route];
    assert.ok(cfg, `Missing SEO entry for ${route}`);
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

test('executeSplitPdfTool & organizeAndRotatePdfPages handle splitting, removing, extracting, reordering, and rotating', async () => {
  const srcBytes = await createSampleTestPdf(5);
  assert.deepEqual(parseSelectedPageNumbers('1-2, 5', 5), [1, 2, 5]);

  const extracted = await executeSplitPdfTool(srcBytes, 'bundle.pdf', 'extract_single', {
    customRangesInput: '',
    selectedPages: [1, 3, 5],
    everyNPages: 1,
  });
  assert.equal(extracted.length, 1);
  assert.equal(extracted[0].pageCount, 3);

  const everyTwo = await executeSplitPdfTool(srcBytes, 'bundle.pdf', 'every_n', {
    customRangesInput: '',
    selectedPages: [],
    everyNPages: 2,
  });
  assert.equal(everyTwo.length, 3);

  const zipBytes = bundleSplitPdfsIntoZip(everyTwo);
  assert.equal(zipBytes[0], 0x50);
  assert.equal(zipBytes[1], 0x4b);

  const organized = await organizeAndRotatePdfPages(srcBytes, [
    { originalPageNumber: 3, rotationDeltaDeg: 90 },
    { originalPageNumber: 1, rotationDeltaDeg: 180 },
  ]);
  assert.equal(organized.pageCount, 2);
  const loadedOrg = await PDFDocument.load(organized.pdfBytes);
  assert.equal(loadedOrg.getPage(0).getRotation().angle, 90);
  assert.equal(loadedOrg.getPage(1).getRotation().angle, 180);
});

test('Edit & Sign PDF engines (page numbers, watermark, crop, edit annotation, forms, and signature)', async () => {
  const srcBytes = await createSampleTestPdf(3, 612, 792);
  assert.equal(formatPageNumberLabel('page_n_of_total', 1, 3), 'Page 1 of 3');

  const numbered = await applyPageNumbersToPdf(srcBytes, {
    position: 'bottom-center',
    format: 'page_n_of_total',
    startNumber: 1,
    skipCoverPage: true,
    fontSize: 11,
    marginPt: 32,
  });
  assert.equal(numbered.numberedCount, 2);

  const watermarked = await applyWatermarkToPdf(srcBytes, {
    text: 'CONFIDENTIAL EXHIBIT',
    placement: 'diagonal',
    fontSize: 36,
    opacity: 0.3,
    colorTone: 'blue',
  });
  assert.equal(watermarked.pageCount, 3);

  const cropped = await cropPdfPages(srcBytes, {
    topPt: 36,
    bottomPt: 36,
    leftPt: 24,
    rightPt: 24,
  });
  assert.equal(cropped.newSizePt.width, 612 - 48);
  assert.equal(cropped.newSizePt.height, 792 - 72);

  const edited = await annotateEditPdf(srcBytes, {
    targetPage: 1,
    text: 'VERIFIED DISCOVERY COPY',
    style: 'callout_box',
    position: 'top',
  });
  assert.equal(edited.pageCount, 3);

  const formed = await processPdfForms(
    srcBytes,
    [
      { name: 'CaseNumber', value: '2:26-cv-04192' },
      { name: 'CustodianName', value: 'J. Doe' },
    ],
    true
  );
  assert.equal(formed.fieldCount, 2);
  assert.equal(formed.flattened, true);

  const signed = await signPdfDocument(srcBytes, {
    signerName: 'A. Counsel, Esq.',
    signerTitle: 'Lead Trial Counsel',
    targetPage: 3,
    placement: 'bottom-right',
  });
  assert.equal(signed.pageCount, 3);
});

test('Repair, Unlock, Protect, PDF/A, Office/HTML conversion, Compare, Summarizer, and Translator engines', async () => {
  const srcBytes = await createSampleTestPdf(2);
  const repaired = await repairPdfStructure(srcBytes);
  assert.equal(repaired.pageCount, 2);

  const unlocked = await unlockPdfRestrictions(srcBytes);
  assert.equal(unlocked.pageCount, 2);

  const protectedPdf = await protectPdfDocument(srcBytes, {
    referencePassphrase: 'CASE-2026-LOCK',
    allowPrinting: true,
    allowCopying: false,
    stampSecurityHeader: true,
  });
  assert.equal(protectedPdf.pageCount, 2);

  const pdfa = await convertPdfToArchivalPdfA(srcBytes, 'PDF/A-1b');
  assert.equal(pdfa.conformanceLevel, 'PDF/A-1b');

  // Word (.docx) ZIP build and re-parse
  const docxBytes = buildWordDocxFromPageTexts(['First clause of agreement.', 'Second clause.']);
  assert.equal(docxBytes[0], 0x50);
  assert.equal(docxBytes[1], 0x4b);
  const extractedFromDocx = extractTextFromOfficeOrMarkupBytes('contract.docx', docxBytes);
  assert.ok(extractedFromDocx.some((l) => l.includes('First clause of agreement.')));

  const renderedPdf = await renderTextLinesToFormattedPdf('Sample Converted Word Document', extractedFromDocx, {
    paperSize: 'letter',
    orientation: 'portrait',
  });
  assert.equal(renderedPdf.pageCount, 1);

  const md = convertPdfTextToMarkdown('Agreement.pdf', ['Section 1: Confidential terms']);
  assert.ok(md.includes('## Page 1'));
  const csv = convertPdfTextToExcelCsv(['Item A, $1200']);
  assert.ok(csv.includes('"1","1","Item A, $1200"'));

  const diff = compareTwoPdfPageTexts(
    ['Line 1 same\nOld clause removed'],
    ['Line 1 same\nNew clause added']
  );
  assert.equal(diff.addedCount, 1);
  assert.equal(diff.removedCount, 1);
  assert.equal(diff.unchangedCount, 1);

  const summary = summarizePdfTextExtractive(
    [
      'SECTION 1: STIPULATED DISCOVERY ORDER\nPursuant to the Court Order dated March 14, 2026, Defendant shall produce all confidential medical exhibits within 15 days.',
    ],
    3
  );
  assert.ok(summary.keyBullets.length >= 1);

  const translated = translatePdfPageTextsOffline(
    ['UNITED STATES DISTRICT COURT — CONFIDENTIAL Discovery Exhibit'],
    'es'
  );
  assert.ok(translated[0].includes('TRIBUNAL DE DISTRITO DE LOS ESTADOS UNIDOS'));
  assert.ok(translated[0].includes('CONFIDENCIAL'));
});

test('mergeMultiplePdfs, computeResizedImageDimensions, and convertImagesToFormattedPdf', async () => {
  const pdf1 = await createSampleTestPdf(2);
  const pdf2 = await createSampleTestPdf(3);
  const merged = await mergeMultiplePdfs([
    { fileName: 'part1.pdf', bytes: pdf1 },
    { fileName: 'part2.pdf', bytes: pdf2 },
  ]);
  assert.equal(merged.totalPages, 5);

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

  const pdfOut = await convertImagesToFormattedPdf(
    [
      { fileName: 'img1.jpg', jpegBytes: MINIMAL_1X1_JPEG, widthPx: 1200, heightPx: 900 },
    ],
    {
      pageSize: 'letter',
      orientation: 'landscape',
      margin: 'standard',
    }
  );
  assert.equal(pdfOut.pageCount, 1);
});
