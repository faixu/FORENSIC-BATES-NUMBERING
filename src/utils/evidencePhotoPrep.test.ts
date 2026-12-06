/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import {
  buildSanitizedPhotoFileName,
  calculateTargetPhotoDimensions,
  generateEvidencePhotosPdf,
  generateSanitizedPhotosZip,
  inferDefaultPhotoCaption,
  MAX_TOTAL_EVIDENCE_PHOTO_BYTES,
  resolveResolutionPresetParams,
  validateEvidenceImageFile,
  type SanitizedEvidencePhotoInput,
} from './evidencePhotoPrep';

// Minimal valid 1x1 baseline JPEG binary fixture (SOI + APP0 + DQT + SOF0 + DHT + SOS + EOI)
const MINIMAL_1X1_JPEG_BYTES = Uint8Array.from([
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

test('validateEvidenceImageFile accepts JPG, PNG, WebP and enforces 50MB combined limit', () => {
  assert.equal(validateEvidenceImageFile('bumper.jpg', 'image/jpeg', 120_000, 0).valid, true);
  assert.equal(validateEvidenceImageFile('skidmarks.png', 'image/png', 240_000, 0).valid, true);
  assert.equal(validateEvidenceImageFile('dashcam.webp', 'image/webp', 180_000, 0).valid, true);

  const unsupported = validateEvidenceImageFile('contract.pdf', 'application/pdf', 50_000, 0);
  assert.equal(unsupported.valid, false);

  const oversized = validateEvidenceImageFile(
    'huge.jpg',
    'image/jpeg',
    5 * 1024 * 1024,
    MAX_TOTAL_EVIDENCE_PHOTO_BYTES - 1024 * 1024
  );
  assert.equal(oversized.valid, false);
});

test('resolveResolutionPresetParams and calculateTargetPhotoDimensions scale aspect-ratio-safely without upscaling', () => {
  const efiling = resolveResolutionPresetParams('efiling');
  assert.equal(efiling.maxWidthPx, 1600);
  assert.equal(efiling.jpegQuality, 0.82);

  const archival = resolveResolutionPresetParams('archival');
  assert.equal(archival.maxWidthPx, 2400);
  assert.equal(archival.jpegQuality, 0.92);

  const custom = resolveResolutionPresetParams('custom', 2000);
  assert.equal(custom.maxWidthPx, 2000);

  // Downscale 4000x3000 -> 1600x1200
  const scaled = calculateTargetPhotoDimensions(4000, 3000, 1600);
  assert.equal(scaled.width, 1600);
  assert.equal(scaled.height, 1200);

  // Do not upscale 1024x768 when maxWidthPx is 1600
  const unscaled = calculateTargetPhotoDimensions(1024, 768, 1600);
  assert.equal(unscaled.width, 1024);
  assert.equal(unscaled.height, 768);
  assert.equal(unscaled.scaleRatio, 1);
});

test('inferDefaultPhotoCaption and buildSanitizedPhotoFileName format clean exhibit captions and filenames', () => {
  assert.equal(
    inferDefaultPhotoCaption('IMG_4821_front_bumper_damage.jpg', 0),
    'Front bumper damage - Exhibit 1'
  );
  assert.equal(
    buildSanitizedPhotoFileName('front_bumper_damage.png', 0),
    'Exhibit_01_front_bumper_damage_EXIF_Stripped.jpg'
  );
});

test('generateEvidencePhotosPdf builds 1-per-page US Letter PDF and 2-per-page Contact Sheet PDF with stripped metadata', async () => {
  const samplePhotos: SanitizedEvidencePhotoInput[] = [
    {
      id: 'p1',
      originalFileName: 'IMG_4821_Front_Bumper.jpg',
      sanitizedFileName: 'Exhibit_01_Front_Bumper_EXIF_Stripped.jpg',
      caption: 'Front bumper damage - Exhibit 1',
      originalWidth: 4032,
      originalHeight: 3024,
      outputWidth: 1600,
      outputHeight: 1200,
      originalSizeBytes: 1_850_000,
      jpegBytes: MINIMAL_1X1_JPEG_BYTES,
    },
    {
      id: 'p2',
      originalFileName: 'IMG_4822_Northbound_Skid_Marks.png',
      sanitizedFileName: 'Exhibit_02_Northbound_Skid_Marks_EXIF_Stripped.jpg',
      caption: 'Northbound skid marks - Exhibit 2',
      originalWidth: 3840,
      originalHeight: 2160,
      outputWidth: 1600,
      outputHeight: 900,
      originalSizeBytes: 2_100_000,
      jpegBytes: MINIMAL_1X1_JPEG_BYTES,
    },
    {
      id: 'p3',
      originalFileName: 'IMG_4823_Traffic_Signal_View.webp',
      sanitizedFileName: 'Exhibit_03_Traffic_Signal_View_EXIF_Stripped.jpg',
      caption: 'Intersection signal line of sight - Exhibit 3',
      originalWidth: 3200,
      originalHeight: 2400,
      outputWidth: 1600,
      outputHeight: 1200,
      originalSizeBytes: 1_420_000,
      jpegBytes: MINIMAL_1X1_JPEG_BYTES,
    },
  ];

  // 1. Single photo per US Letter page
  const singleRes = await generateEvidencePhotosPdf(samplePhotos, 'court_letter_single');
  assert.equal(singleRes.pageCount, 3);
  const singleDoc = await PDFDocument.load(singleRes.pdfBytes);
  assert.equal(singleDoc.getPageCount(), 3);
  assert.equal(singleDoc.getPage(0).getSize().width, 612);
  assert.equal(singleDoc.getPage(0).getSize().height, 792);
  assert.equal(singleDoc.getTitle() || '', '');

  // 2. Contact sheet (2 photos per US Letter page => 3 photos = 2 pages)
  const contactRes = await generateEvidencePhotosPdf(samplePhotos, 'contact_sheet_two_up');
  assert.equal(contactRes.pageCount, 2);
  const contactDoc = await PDFDocument.load(contactRes.pdfBytes);
  assert.equal(contactDoc.getPageCount(), 2);
});

test('generateSanitizedPhotosZip produces valid PKZIP archive containing sanitized JPGs and manifest', () => {
  const samplePhotos: SanitizedEvidencePhotoInput[] = [
    {
      id: 'p1',
      originalFileName: 'IMG_4821_Front_Bumper.jpg',
      sanitizedFileName: 'Exhibit_01_Front_Bumper_EXIF_Stripped.jpg',
      caption: 'Front bumper damage - Exhibit 1',
      originalWidth: 4032,
      originalHeight: 3024,
      outputWidth: 1600,
      outputHeight: 1200,
      originalSizeBytes: 1_850_000,
      jpegBytes: MINIMAL_1X1_JPEG_BYTES,
    },
  ];

  const zipBytes = generateSanitizedPhotosZip(samplePhotos);
  // Check PK\x03\x04 local file header magic bytes
  assert.equal(zipBytes[0], 0x50);
  assert.equal(zipBytes[1], 0x4b);
  assert.equal(zipBytes[2], 0x03);
  assert.equal(zipBytes[3], 0x04);

  const decodedText = new TextDecoder().decode(zipBytes);
  assert.equal(decodedText.includes('Exhibit_01_Front_Bumper_EXIF_Stripped.jpg'), true);
  assert.equal(decodedText.includes('Evidence_Photo_Manifest.txt'), true);
  assert.equal(decodedText.includes('Front bumper damage - Exhibit 1'), true);
});
