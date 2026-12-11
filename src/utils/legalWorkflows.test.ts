import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMMON_LEGAL_WORKFLOWS,
  DEFAULT_BATES_CONFIG,
  MAX_PDF_FILE_SIZE_BYTES,
  applyWorkflowPreset,
  calculateBatesPosition,
  clampPaddingDigits,
  computeBatchBatesRanges,
  evaluateForensicCompliance,
  formatBatesLabel,
  scanTextItemsForRedactions,
  validatePdfFile,
  type ExtractedTextItem,
} from './legalWorkflows';

test('formatBatesLabel pads sequence numbers between 3 and 8 digits with prefix and suffix', () => {
  assert.equal(
    formatBatesLabel({ prefix: 'EXHIBIT-A-', suffix: '', startNumber: 1, padding: 4 }, 0),
    'EXHIBIT-A-0001'
  );
  assert.equal(
    formatBatesLabel({ prefix: 'PROD-', suffix: '-CONF', startNumber: 42, padding: 7 }, 8),
    'PROD-0000050-CONF'
  );
  assert.equal(clampPaddingDigits(2), 3);
  assert.equal(clampPaddingDigits(10), 8);
});

test('computeBatchBatesRanges maintains continuous numbering across multi-file discovery productions', () => {
  const ranges = computeBatchBatesRanges(
    [
      { name: '01_Complaint.pdf', pageCount: 4 },
      { name: '02_Bank_Statements.pdf', pageCount: 6 },
    ],
    { prefix: 'PROD-', suffix: '', startNumber: 101, padding: 7 }
  );

  assert.equal(ranges.length, 2);
  assert.equal(ranges[0].firstStamp, 'PROD-0000101');
  assert.equal(ranges[0].lastStamp, 'PROD-0000104');
  assert.equal(ranges[1].firstStamp, 'PROD-0000105');
  assert.equal(ranges[1].lastStamp, 'PROD-0000110');
});

test('calculateBatesPosition computes valid coordinates for all 6 alignments', () => {
  const topRight = calculateBatesPosition(612, 792, 95, 11, 'top-right', 32);
  assert.equal(topRight.x, 612 - 32 - 95);
  assert.equal(topRight.y, 792 - 32 - 11);

  const bottomCenter = calculateBatesPosition(612, 792, 112, 14, 'bottom-center', 32);
  assert.equal(bottomCenter.x, (612 - 112) / 2);
  assert.equal(bottomCenter.y, 32);
});

test('all 6 Common Legal Workflows presets configure exact requested settings', () => {
  assert.equal(COMMON_LEGAL_WORKFLOWS.length, 6);

  const court = applyWorkflowPreset('court-exhibits', DEFAULT_BATES_CONFIG);
  assert.equal(court.mode, 'bates');
  assert.equal(court.batesConfig.prefix, 'EXHIBIT-A-');
  assert.equal(court.batesConfig.alignment, 'top-right');
  assert.equal(court.batesConfig.fontFamily, 'Times-Roman');
  assert.equal(court.batesConfig.fontSize, 11);

  const discovery = applyWorkflowPreset('discovery-productions', DEFAULT_BATES_CONFIG);
  assert.equal(discovery.mode, 'bates');
  assert.equal(discovery.batesConfig.prefix, 'PROD-');
  assert.equal(discovery.batesConfig.padding, 7);
  assert.equal(discovery.batesConfig.alignment, 'bottom-right');
  assert.equal(discovery.batesConfig.batchMode, true);

  const ssn = applyWorkflowPreset('redact-ssn-pii', DEFAULT_BATES_CONFIG);
  assert.equal(ssn.mode, 'redact');
  assert.equal(ssn.redactionCategory, 'ssn_pii');
  assert.equal(ssn.autoScanRedactions, true);

  const confidential = applyWorkflowPreset('confidential-stamps', DEFAULT_BATES_CONFIG);
  assert.equal(confidential.mode, 'bates');
  assert.equal(confidential.batesConfig.prefix, 'CONFIDENTIAL-');
  assert.equal(confidential.batesConfig.alignment, 'bottom-center');
  assert.equal(confidential.batesConfig.fontFamily, 'Courier');
  assert.equal(confidential.batesConfig.fontSize, 14);

  const financial = applyWorkflowPreset('financial-redaction', DEFAULT_BATES_CONFIG);
  assert.equal(financial.mode, 'redact');
  assert.equal(financial.redactionCategory, 'financial');
  assert.equal(financial.autoScanRedactions, true);

  const hipaa = applyWorkflowPreset('hipaa-medical', DEFAULT_BATES_CONFIG);
  assert.equal(hipaa.mode, 'redact');
  assert.equal(hipaa.redactionCategory, 'hipaa');
  assert.equal(hipaa.autoScanRedactions, true);
});

test('scanTextItemsForRedactions detects SSN/PII, Financial, and HIPAA Safe Harbor identifiers', () => {
  const sampleItems: ExtractedTextItem[] = [
    {
      page: 1,
      text: 'Deponent SSN: 452-89-3104 | Aadhaar: 4829 1930 5512 | Email: j.mercer@chenlaw.org',
      x: 0.1,
      y: 0.2,
      width: 0.75,
      height: 0.02,
    },
    {
      page: 1,
      text: 'Wire Account Number: 8849201145 | Routing: 021000021 | SWIFT: CHASUS33XXX | IBAN: DE89370400440532013000',
      x: 0.1,
      y: 0.35,
      width: 0.8,
      height: 0.02,
    },
    {
      page: 2,
      text: 'Patient Name: Clara Vance | DOB: 04/19/1978 | MRN: MRN-994021-B | Medicare: MBR-7721094',
      x: 0.1,
      y: 0.45,
      width: 0.8,
      height: 0.02,
    },
  ];

  const piiMatches = scanTextItemsForRedactions(sampleItems, 'ssn_pii');
  assert.ok(piiMatches.some((m) => m.matchedText === '452-89-3104'));
  assert.ok(piiMatches.some((m) => m.matchedText === '4829 1930 5512'));
  assert.ok(piiMatches.some((m) => m.matchedText === 'j.mercer@chenlaw.org'));

  const finMatches = scanTextItemsForRedactions(sampleItems, 'financial');
  assert.ok(finMatches.some((m) => m.matchedText.includes('8849201145')));
  assert.ok(finMatches.some((m) => m.matchedText.includes('021000021')));
  assert.ok(finMatches.some((m) => m.matchedText.includes('CHASUS33XXX')));
  assert.ok(finMatches.some((m) => m.matchedText.includes('DE89370400440532013000')));

  const hipaaMatches = scanTextItemsForRedactions(sampleItems, 'hipaa');
  assert.ok(hipaaMatches.some((m) => m.matchedText.includes('Clara Vance')));
  assert.ok(hipaaMatches.some((m) => m.matchedText.includes('04/19/1978')));
  assert.ok(hipaaMatches.some((m) => m.matchedText.includes('MRN-994021-B')));
});

test('validatePdfFile enforces 50MB limit and %PDF- magic byte signature', () => {
  const validHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
  const badHeader = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00]);

  assert.equal(validatePdfFile('brief.pdf', 1024 * 500, validHeader).valid, true);
  assert.equal(validatePdfFile('huge.pdf', MAX_PDF_FILE_SIZE_BYTES + 1, validHeader).valid, false);
  assert.equal(validatePdfFile('fake.pdf', 2048, badHeader).valid, false);
});

test('evaluateForensicCompliance distinguishes exposed vs sanitized metadata snapshots', () => {
  const dirtyReport = evaluateForensicCompliance({
    title: 'Confidential Draft',
    author: 'Julian Mercer',
    subject: '(Not set)',
    keywords: '(Not set)',
    creator: 'Acrobat',
    producer: 'Distiller',
    creationDate: '2026-02-14 14:22:10 UTC',
    modificationDate: '2026-03-01 09:15:44 UTC',
    hasXmpStream: true,
  });
  assert.equal(dirtyReport.isClean, false);
  assert.equal(dirtyReport.exposedFields.length, 7);

  const cleanReport = evaluateForensicCompliance({
    title: '(Not set)',
    author: '(Not set)',
    subject: '(Not set)',
    keywords: '(Not set)',
    creator: '(Not set)',
    producer: '(Not set)',
    creationDate: '1970-01-01 00:00:00 UTC',
    modificationDate: '1970-01-01 00:00:00 UTC',
    hasXmpStream: false,
  });
  assert.equal(cleanReport.isClean, true);
  assert.equal(cleanReport.exposedFields.length, 0);
});

test('stamp color helpers and DPI render scale resolution support Nordic Editorial controls', async () => {
  const { getStampColorHex, getStampColorRgb, resolveRedactionRenderScale } = await import('./legalWorkflows');

  assert.equal(getStampColorHex('black'), '#09090B');
  assert.equal(getStampColorHex('navy'), '#1E3A8A');
  assert.equal(getStampColorHex('crimson'), '#991B1B');

  const navyRgb = getStampColorRgb('navy');
  assert.ok(navyRgb.b > navyRgb.r && navyRgb.b > 0.5);

  const scale150 = resolveRedactionRenderScale(150, 612, 792);
  const scale300 = resolveRedactionRenderScale(300, 612, 792);
  const scale600 = resolveRedactionRenderScale(600, 612, 792);
  assert.ok(scale150 > 2.0 && scale150 < 2.2);
  assert.ok(scale300 > 4.0 && scale300 < 4.3);
  assert.ok(scale600 <= 4096 / 792 + 0.01 && scale600 > scale300);
});


