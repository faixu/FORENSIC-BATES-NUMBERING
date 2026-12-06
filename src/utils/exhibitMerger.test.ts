import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, PDFName } from 'pdf-lib';
import {
  DEFAULT_EXHIBIT_MERGER_OPTIONS,
  calculateExhibitPacketPlan,
  formatExhibitIdentifier,
  generateExhibitIndexCsv,
  generateSampleCourtExhibitsQueue,
  indexToAlphabeticalCode,
  inferDefaultExhibitDescription,
  mergeCourtExhibitsPdf,
} from './exhibitMerger';

test('indexToAlphabeticalCode and formatExhibitIdentifier format alphabetical, numeric, and custom prefixes', () => {
  assert.equal(indexToAlphabeticalCode(0), 'A');
  assert.equal(indexToAlphabeticalCode(1), 'B');
  assert.equal(indexToAlphabeticalCode(25), 'Z');
  assert.equal(indexToAlphabeticalCode(26), 'AA');

  assert.equal(formatExhibitIdentifier(0, 'alphabetical'), 'Exhibit A');
  assert.equal(formatExhibitIdentifier(2, 'numeric'), 'Exhibit 3');
  assert.equal(formatExhibitIdentifier(0, 'custom-prefix', 'EXH-'), 'EXH-001');
  assert.equal(formatExhibitIdentifier(11, 'custom-prefix', 'DOC-'), 'DOC-012');
});

test('inferDefaultExhibitDescription strips file extensions and leading exhibit markers', () => {
  assert.equal(
    inferDefaultExhibitDescription('01_Signed_Employment_Agreement.pdf'),
    'Signed Employment Agreement'
  );
  assert.equal(
    inferDefaultExhibitDescription('Exhibit_B-Escrow_Wire_Schedule.PDF'),
    'Escrow Wire Schedule'
  );
});

test('calculateExhibitPacketPlan computes exact packet page ranges and continuous Bates labels', () => {
  const mockItems = [
    {
      id: '1',
      fileName: 'agreement.pdf',
      pageCount: 2,
      exhibitId: 'Exhibit A',
      description: 'Employment Agreement',
      insertSlipSheet: true,
    },
    {
      id: '2',
      fileName: 'wire.pdf',
      pageCount: 3,
      exhibitId: 'Exhibit B',
      description: 'Wire Ledger',
      insertSlipSheet: true,
    },
  ];

  // With cover index page (1 pg) + slip-sheets enabled + continuous Bates skipping slip-sheets
  const plan = calculateExhibitPacketPlan(mockItems, {
    ...DEFAULT_EXHIBIT_MERGER_OPTIONS,
    enableSlipSheets: true,
    prependExhibitIndex: true,
    applyContinuousBates: true,
    batesPrefix: 'EXH-',
    batesStartNumber: 1,
    batesPadding: 4,
    skipBatesOnSlipSheets: true,
  });

  // Page 1: Index cover
  // Page 2: Exhibit A slip-sheet (skipped by Bates)
  // Pages 3-4: Exhibit A content (EXH-0001..EXH-0002)
  // Page 5: Exhibit B slip-sheet (skipped by Bates)
  // Pages 6-8: Exhibit B content (EXH-0003..EXH-0005)
  assert.equal(plan.indexPageCount, 1);
  assert.equal(plan.totalPacketPages, 8);
  assert.equal(plan.entries[0].slipSheetPage, 2);
  assert.equal(plan.entries[0].contentStartPage, 3);
  assert.equal(plan.entries[0].contentEndPage, 4);
  assert.equal(plan.entries[0].packetStartPage, 2);
  assert.equal(plan.entries[0].batesStart, 'EXH-0001');
  assert.equal(plan.entries[0].batesEnd, 'EXH-0002');

  assert.equal(plan.entries[1].slipSheetPage, 5);
  assert.equal(plan.entries[1].contentStartPage, 6);
  assert.equal(plan.entries[1].contentEndPage, 8);
  assert.equal(plan.entries[1].batesStart, 'EXH-0003');
  assert.equal(plan.entries[1].batesEnd, 'EXH-0005');
  assert.equal(plan.firstBatesLabel, 'EXH-0001');
  assert.equal(plan.lastBatesLabel, 'EXH-0005');
});

test('generateExhibitIndexCsv outputs valid CSV rows with headers and ranges', () => {
  const plan = calculateExhibitPacketPlan(
    [
      {
        id: '1',
        fileName: 'agreement.pdf',
        pageCount: 2,
        exhibitId: 'Exhibit A',
        description: 'Signed Agreement, Amended',
        insertSlipSheet: true,
      },
    ],
    DEFAULT_EXHIBIT_MERGER_OPTIONS
  );

  const csv = generateExhibitIndexCsv(plan, 'Smith v. Acme Corp | Case No. 2026-CV-0142');
  assert.ok(csv.includes('Smith v. Acme Corp | Case No. 2026-CV-0142'));
  assert.ok(csv.includes('"Signed Agreement, Amended"'));
  assert.ok(csv.includes('Pages 2-4'));
});

test('mergeCourtExhibitsPdf assembles cover index, slip-sheets, exhibit pages, Bates stamps, and PDF Outlines', async () => {
  const sampleQueue = await generateSampleCourtExhibitsQueue();
  assert.equal(sampleQueue.length, 3); // 2 pages + 1 page + 1 page = 4 content pages

  const result = await mergeCourtExhibitsPdf(sampleQueue, {
    ...DEFAULT_EXHIBIT_MERGER_OPTIONS,
    caseCaptionHeader: 'Smith v. Acme Corp | Case No. 2026-CV-0142',
    applyContinuousBates: true,
    batesPrefix: 'PACKET-',
    batesStartNumber: 10,
    batesPadding: 4,
    skipBatesOnSlipSheets: true,
    generatePdfBookmarks: true,
  });

  // 1 index page + 3 slip-sheets + 4 content pages = 8 total pages
  assert.equal(result.totalPages, 8);
  assert.equal(result.plan.firstBatesLabel, 'PACKET-0010');
  assert.equal(result.plan.lastBatesLabel, 'PACKET-0013');

  const loadedDoc = await PDFDocument.load(result.bytes);
  assert.equal(loadedDoc.getPageCount(), 8);
  assert.equal(loadedDoc.catalog.has(PDFName.of('Outlines')), true);
});
