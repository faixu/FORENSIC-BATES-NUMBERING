import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import {
  DEFAULT_NORMALIZE_MARGINS_OPTIONS,
  DEFAULT_PRIVILEGE_STAMP_OPTIONS,
  DEFAULT_SPLIT_DISCOVERY_OPTIONS,
  applyPrivilegeAndConfidentialityStampsPdf,
  calculateNormalizedPlacement,
  computeSplitRangeSegments,
  normalizePdfPageSizeAndMargins,
  resolvePrivilegeBannerText,
  splitDiscoveryPdf,
} from './courtFilingTools';

async function createMockMultiPagePdf(pageSizes: Array<[number, number]>): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (const [w, h] of pageSizes) {
    const p = doc.addPage([w, h]);
    p.drawText('Sample discovery production page content', { x: 36, y: h - 48, size: 12 });
  }
  return await doc.save();
}

test('resolvePrivilegeBannerText and applyPrivilegeAndConfidentialityStampsPdf stamp protective banners and Bates ranges', async () => {
  assert.equal(
    resolvePrivilegeBannerText({
      preset: 'attorneys-eyes-only',
      customBannerText: '',
    }),
    "HIGHLY CONFIDENTIAL — ATTORNEYS' EYES ONLY"
  );

  const srcBytes = await createMockMultiPagePdf([
    [612, 792],
    [612, 792],
  ]);

  const stamped = await applyPrivilegeAndConfidentialityStampsPdf(srcBytes, {
    ...DEFAULT_PRIVILEGE_STAMP_OPTIONS,
    preset: 'attorneys-eyes-only',
    includeBatesNumber: true,
    batesPrefix: 'AEO-',
    batesStartNumber: 100,
    batesPadding: 5,
  });

  assert.equal(stamped.pageCount, 2);
  assert.equal(stamped.firstBates, 'AEO-00100');
  assert.equal(stamped.lastBates, 'AEO-00101');
});

test('computeSplitRangeSegments and splitDiscoveryPdf break multi-page PDFs by interval or custom ranges', async () => {
  const segmentsFixed = computeSplitRangeSegments(5, {
    ...DEFAULT_SPLIT_DISCOVERY_OPTIONS,
    mode: 'fixed-interval',
    pagesPerFile: 2,
    outputPrefix: 'VOL-',
    startVolumeNumber: 1,
  });

  assert.equal(segmentsFixed.length, 3);
  assert.equal(segmentsFixed[0].startPage, 1);
  assert.equal(segmentsFixed[0].endPage, 2);
  assert.equal(segmentsFixed[2].startPage, 5);
  assert.equal(segmentsFixed[2].endPage, 5);

  const srcBytes = await createMockMultiPagePdf([
    [612, 792],
    [612, 792],
    [612, 792],
  ]);
  const splitFiles = await splitDiscoveryPdf(srcBytes, {
    ...DEFAULT_SPLIT_DISCOVERY_OPTIONS,
    mode: 'custom-ranges',
    customRangesInput: '1-2, 3',
  });
  assert.equal(splitFiles.length, 2);

  const part1 = await PDFDocument.load(splitFiles[0].bytes);
  const part2 = await PDFDocument.load(splitFiles[1].bytes);
  assert.equal(part1.getPageCount(), 2);
  assert.equal(part2.getPageCount(), 1);
});

test('calculateNormalizedPlacement and normalizePdfPageSizeAndMargins resize mixed scan dimensions onto US Letter safely', async () => {
  const placement = calculateNormalizedPlacement(612, 1008, 612, 792, 36, true);
  assert.ok(placement.x >= 36);
  assert.ok(placement.y >= 36);
  assert.ok(placement.width <= 612 - 72);
  assert.ok(placement.height <= 792 - 72);

  // Mixed sizes: Oversized receipt + US Legal -> normalized to US Letter (612x792)
  const mixedBytes = await createMockMultiPagePdf([
    [400, 900],
    [612, 1008],
  ]);
  const normalized = await normalizePdfPageSizeAndMargins(
    mixedBytes,
    DEFAULT_NORMALIZE_MARGINS_OPTIONS
  );
  assert.equal(normalized.pageCount, 2);

  const loaded = await PDFDocument.load(normalized.bytes);
  const p1Size = loaded.getPage(0).getSize();
  const p2Size = loaded.getPage(1).getSize();
  assert.equal(p1Size.width, 612);
  assert.equal(p1Size.height, 792);
  assert.equal(p2Size.width, 612);
  assert.equal(p2Size.height, 792);
});
