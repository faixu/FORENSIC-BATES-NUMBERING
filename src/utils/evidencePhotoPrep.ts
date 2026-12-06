/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PDFDocument, PDFName, StandardFonts, rgb } from 'pdf-lib';

export const MAX_TOTAL_EVIDENCE_PHOTO_BYTES = 50 * 1024 * 1024; // 50 MB combined limit
export const US_LETTER_WIDTH_PT = 612;
export const US_LETTER_HEIGHT_PT = 792;

export type EvidenceResolutionPreset = 'efiling' | 'archival' | 'custom';

export type EvidencePhotoOutputFormat =
  | 'court_letter_single'
  | 'contact_sheet_two_up'
  | 'sanitized_zip';

export interface EvidencePhotoProcessingConfig {
  resolutionPreset: EvidenceResolutionPreset;
  customMaxWidthPx: number;
  outputFormat: EvidencePhotoOutputFormat;
  stripExifAndGps: true;
}

export interface SanitizedEvidencePhotoInput {
  id: string;
  originalFileName: string;
  sanitizedFileName: string;
  caption: string;
  originalWidth: number;
  originalHeight: number;
  outputWidth: number;
  outputHeight: number;
  originalSizeBytes: number;
  jpegBytes: Uint8Array;
}

export const DEFAULT_EVIDENCE_PHOTO_CONFIG: EvidencePhotoProcessingConfig = {
  resolutionPreset: 'efiling',
  customMaxWidthPx: 1800,
  outputFormat: 'court_letter_single',
  stripExifAndGps: true,
};

/**
 * Validates that an uploaded file is a supported image format (JPG, PNG, WebP)
 * and that adding it does not exceed the 50MB combined queue limit.
 */
export function validateEvidenceImageFile(
  fileName: string,
  mimeType: string,
  fileSizeBytes: number,
  currentQueueBytes = 0
): { valid: boolean; error?: string } {
  const lowerName = fileName.trim().toLowerCase();
  const lowerMime = (mimeType || '').trim().toLowerCase();

  const hasValidExt =
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg') ||
    lowerName.endsWith('.png') ||
    lowerName.endsWith('.webp');
  const hasValidMime =
    lowerMime === 'image/jpeg' ||
    lowerMime === 'image/jpg' ||
    lowerMime === 'image/png' ||
    lowerMime === 'image/webp';

  if (!hasValidExt && !hasValidMime) {
    return {
      valid: false,
      error: `"${fileName}" is not a supported image format. Please upload JPG, PNG, or WebP files.`,
    };
  }

  if (fileSizeBytes <= 0) {
    return {
      valid: false,
      error: `"${fileName}" is empty (0 bytes).`,
    };
  }

  if (currentQueueBytes + fileSizeBytes > MAX_TOTAL_EVIDENCE_PHOTO_BYTES) {
    return {
      valid: false,
      error: `Adding "${fileName}" exceeds the 50MB combined browser processing limit.`,
    };
  }

  return { valid: true };
}

/**
 * Resolves the target maximum pixel width and JPEG encoding quality for a given preset.
 */
export function resolveResolutionPresetParams(
  preset: EvidenceResolutionPreset,
  customMaxWidthPx = 1800
): { maxWidthPx: number; jpegQuality: number; label: string } {
  if (preset === 'efiling') {
    return {
      maxWidthPx: 1600,
      jpegQuality: 0.82,
      label: '1600px max width, 82% JPEG (Court E-Filing Optimized)',
    };
  }
  if (preset === 'archival') {
    return {
      maxWidthPx: 2400,
      jpegQuality: 0.92,
      label: '2400px max width, 92% JPEG (High-Detail Print / Archival)',
    };
  }
  const safeCustomWidth = Math.max(400, Math.min(4800, Math.round(Number(customMaxWidthPx) || 1600)));
  return {
    maxWidthPx: safeCustomWidth,
    jpegQuality: 0.88,
    label: `${safeCustomWidth}px max width, 88% JPEG (Custom Resolution)`,
  };
}

/**
 * Computes aspect-ratio-safe output dimensions without upscaling smaller photos.
 */
export function calculateTargetPhotoDimensions(
  originalWidth: number,
  originalHeight: number,
  maxWidthPx: number
): { width: number; height: number; scaleRatio: number } {
  const safeOrigW = Math.max(1, Math.round(originalWidth));
  const safeOrigH = Math.max(1, Math.round(originalHeight));
  const safeMaxW = Math.max(64, Math.round(maxWidthPx));

  if (safeOrigW <= safeMaxW) {
    return {
      width: safeOrigW,
      height: safeOrigH,
      scaleRatio: 1,
    };
  }

  const ratio = safeMaxW / safeOrigW;
  return {
    width: safeMaxW,
    height: Math.max(1, Math.round(safeOrigH * ratio)),
    scaleRatio: Number(ratio.toFixed(4)),
  };
}

/**
 * Generates an initial editable Exhibit Caption from an uploaded photo filename and queue index.
 */
export function inferDefaultPhotoCaption(fileName: string, index: number): string {
  const withoutExt = fileName.replace(/\.(jpe?g|png|webp)$/i, '').trim();
  const cleaned = withoutExt
    .replace(/^(IMG|DSC|PHOTO|PXL|EVIDENCE)[-_]?\d*[-_]?/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const readableBase = cleaned.length >= 3 ? cleaned : withoutExt.replace(/[_-]+/g, ' ').trim() || 'Evidence photo';
  const sentenceCase = readableBase.charAt(0).toUpperCase() + readableBase.slice(1);
  return `${sentenceCase} - Exhibit ${index + 1}`;
}

/**
 * Builds a clean sanitized .jpg filename for ZIP and audit exports.
 */
export function buildSanitizedPhotoFileName(originalFileName: string, index: number): string {
  const base = originalFileName
    .replace(/\.(jpe?g|png|webp)$/i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const prefix = `Exhibit_${String(index + 1).padStart(2, '0')}`;
  return `${prefix}_${base || 'Photo'}_EXIF_Stripped.jpg`;
}

function sanitizePdfCatalogMetadata(pdfDoc: PDFDocument): void {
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

function truncateTextToFit(
  text: string,
  maxWidthPt: number,
  measureWidth: (candidate: string) => number
): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return '';
  if (measureWidth(normalized) <= maxWidthPt) return normalized;

  let low = 0;
  let high = normalized.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const candidate = `${normalized.slice(0, mid).trimEnd()}...`;
    if (measureWidth(candidate) <= maxWidthPt) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return `${normalized.slice(0, Math.max(1, low)).trimEnd()}...`;
}

/**
 * Builds either:
 * - 'court_letter_single': Court-Ready US Letter PDF (1 Photo per Page with Caption & Bates Margins)
 * - 'contact_sheet_two_up': Contact Sheet PDF (2 Photos per US Letter Page)
 */
export async function generateEvidencePhotosPdf(
  photos: SanitizedEvidencePhotoInput[],
  format: 'court_letter_single' | 'contact_sheet_two_up'
): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
  if (photos.length === 0) {
    throw new Error('At least one photo is required to build an Evidence Photo Exhibit PDF.');
  }

  const pdfDoc = await PDFDocument.create();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  if (format === 'court_letter_single') {
    for (let i = 0; i < photos.length; i++) {
      const item = photos[i];
      const page = pdfDoc.addPage([US_LETTER_WIDTH_PT, US_LETTER_HEIGHT_PT]);
      const embeddedJpg = await pdfDoc.embedJpg(item.jpegBytes);

      // Court-ready US Letter layout with dedicated top/bottom Bates margins
      const sideMargin = 48;
      const topHeaderY = US_LETTER_HEIGHT_PT - 52;
      const contentWidth = US_LETTER_WIDTH_PT - sideMargin * 2; // 516 pt

      // Top metadata header bar (leaves top-right open for Bates stamp)
      const headerLabel = `PHOTOGRAPHIC EXHIBIT ${i + 1} OF ${photos.length}`;
      page.drawText(headerLabel, {
        x: sideMargin,
        y: topHeaderY,
        size: 9.5,
        font: fontBold,
        color: rgb(0.15, 0.39, 0.92), // #2563EB
      });

      const subHeaderLabel = `EXIF / GPS Metadata Sanitized • Source: ${item.originalFileName}`;
      const safeSubHeader = truncateTextToFit(subHeaderLabel, contentWidth - 140, (s) =>
        fontRegular.widthOfTextAtSize(s, 8)
      );
      page.drawText(safeSubHeader, {
        x: sideMargin,
        y: topHeaderY - 13,
        size: 8,
        font: fontRegular,
        color: rgb(0.39, 0.45, 0.55),
      });

      // Divider rule
      page.drawLine({
        start: { x: sideMargin, y: topHeaderY - 22 },
        end: { x: US_LETTER_WIDTH_PT - sideMargin, y: topHeaderY - 22 },
        thickness: 0.75,
        color: rgb(0.88, 0.91, 0.94),
      });

      // Photo container box (y from 138 to 704 => 566 pt height, 516 pt width)
      const frameX = sideMargin;
      const frameY = 138;
      const frameW = contentWidth;
      const frameH = 566;

      page.drawRectangle({
        x: frameX,
        y: frameY,
        width: frameW,
        height: frameH,
        color: rgb(0.973, 0.98, 0.988), // #F8FAFC
        borderColor: rgb(0.88, 0.91, 0.94),
        borderWidth: 1,
      });

      // Fit embedded image inside padded frame
      const innerPad = 14;
      const availW = frameW - innerPad * 2;
      const availH = frameH - innerPad * 2;
      const scale = Math.min(availW / embeddedJpg.width, availH / embeddedJpg.height);
      const drawW = embeddedJpg.width * scale;
      const drawH = embeddedJpg.height * scale;
      const drawX = frameX + (frameW - drawW) / 2;
      const drawY = frameY + (frameH - drawH) / 2;

      page.drawImage(embeddedJpg, {
        x: drawX,
        y: drawY,
        width: drawW,
        height: drawH,
      });

      // Caption card below photo frame (y from 68 to 126, leaving bottom 68pt free for Bates stamps)
      const captionBoxY = 68;
      const captionBoxH = 58;
      page.drawRectangle({
        x: frameX,
        y: captionBoxY,
        width: frameW,
        height: captionBoxH,
        color: rgb(1, 1, 1),
        borderColor: rgb(0.82, 0.86, 0.91),
        borderWidth: 1,
      });

      page.drawText('EXHIBIT CAPTION:', {
        x: frameX + 12,
        y: captionBoxY + 39,
        size: 7.5,
        font: fontBold,
        color: rgb(0.39, 0.45, 0.55),
      });

      const captionText = item.caption.trim() || `Evidence Photo Exhibit ${i + 1}`;
      const fittedCaption = truncateTextToFit(captionText, frameW - 24, (s) =>
        fontBold.widthOfTextAtSize(s, 11)
      );
      page.drawText(fittedCaption, {
        x: frameX + 12,
        y: captionBoxY + 22,
        size: 11,
        font: fontBold,
        color: rgb(0.06, 0.09, 0.16),
      });

      const techLine = `Sanitized Resolution: ${item.outputWidth}x${item.outputHeight} px (Original: ${item.originalWidth}x${item.originalHeight} px) • Zero EXIF/GPS`;
      page.drawText(techLine, {
        x: frameX + 12,
        y: captionBoxY + 8,
        size: 7.5,
        font: fontMono,
        color: rgb(0.39, 0.45, 0.55),
      });
    }
  } else {
    // Contact Sheet PDF (2 Photos per US Letter Page)
    for (let i = 0; i < photos.length; i += 2) {
      const page = pdfDoc.addPage([US_LETTER_WIDTH_PT, US_LETTER_HEIGHT_PT]);
      const pageNumber = Math.floor(i / 2) + 1;
      const totalPages = Math.ceil(photos.length / 2);
      const sideMargin = 48;
      const contentWidth = US_LETTER_WIDTH_PT - sideMargin * 2; // 516 pt

      // Top contact sheet header (leaves top-right clear for Bates stamp)
      page.drawText(
        `EVIDENCE PHOTO CONTACT SHEET — PAGE ${pageNumber} OF ${totalPages} (EXIF & GPS STRIPPED)`,
        {
          x: sideMargin,
          y: US_LETTER_HEIGHT_PT - 48,
          size: 9,
          font: fontBold,
          color: rgb(0.15, 0.39, 0.92),
        }
      );

      page.drawLine({
        start: { x: sideMargin, y: US_LETTER_HEIGHT_PT - 56 },
        end: { x: US_LETTER_WIDTH_PT - sideMargin, y: US_LETTER_HEIGHT_PT - 56 },
        thickness: 0.75,
        color: rgb(0.88, 0.91, 0.94),
      });

      const slotTopYs = [722, 392];
      const slotHeight = 312;

      for (let slot = 0; slot < 2; slot++) {
        const photoIdx = i + slot;
        if (photoIdx >= photos.length) break;

        const item = photos[photoIdx];
        const embeddedJpg = await pdfDoc.embedJpg(item.jpegBytes);
        const slotTopY = slotTopYs[slot];
        const slotBottomY = slotTopY - slotHeight;

        const imageBoxH = 254;
        const imageBoxY = slotBottomY + 58;

        page.drawRectangle({
          x: sideMargin,
          y: imageBoxY,
          width: contentWidth,
          height: imageBoxH,
          color: rgb(0.973, 0.98, 0.988),
          borderColor: rgb(0.88, 0.91, 0.94),
          borderWidth: 1,
        });

        const pad = 10;
        const availW = contentWidth - pad * 2;
        const availH = imageBoxH - pad * 2;
        const scale = Math.min(availW / embeddedJpg.width, availH / embeddedJpg.height);
        const drawW = embeddedJpg.width * scale;
        const drawH = embeddedJpg.height * scale;
        const drawX = sideMargin + (contentWidth - drawW) / 2;
        const drawY = imageBoxY + (imageBoxH - drawH) / 2;

        page.drawImage(embeddedJpg, {
          x: drawX,
          y: drawY,
          width: drawW,
          height: drawH,
        });

        // Caption strip beneath slot image
        page.drawRectangle({
          x: sideMargin,
          y: slotBottomY + 8,
          width: contentWidth,
          height: 46,
          color: rgb(1, 1, 1),
          borderColor: rgb(0.82, 0.86, 0.91),
          borderWidth: 1,
        });

        const captionLine = `Photo ${photoIdx + 1}: ${item.caption.trim() || `Exhibit ${photoIdx + 1}`}`;
        const fittedCaption = truncateTextToFit(captionLine, contentWidth - 20, (s) =>
          fontBold.widthOfTextAtSize(s, 9.5)
        );
        page.drawText(fittedCaption, {
          x: sideMargin + 10,
          y: slotBottomY + 34,
          size: 9.5,
          font: fontBold,
          color: rgb(0.06, 0.09, 0.16),
        });

        const metaLine = `${item.originalFileName} • ${item.outputWidth}x${item.outputHeight} px • EXIF/GPS Stripped`;
        const fittedMeta = truncateTextToFit(metaLine, contentWidth - 20, (s) =>
          fontMono.widthOfTextAtSize(s, 7.5)
        );
        page.drawText(fittedMeta, {
          x: sideMargin + 10,
          y: slotBottomY + 17,
          size: 7.5,
          font: fontMono,
          color: rgb(0.39, 0.45, 0.55),
        });
      }
    }
  }

  sanitizePdfCatalogMetadata(pdfDoc);
  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: pdfDoc.getPageCount(),
  };
}

/**
 * Computes IEEE 802.3 CRC-32 checksum for ZIP archive entries.
 */
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipArchiveEntry {
  fileName: string;
  data: Uint8Array;
}

/**
 * Builds a standard PKZIP (STORE method 0) archive in memory with zero external dependencies.
 * Since JPEG files are already Huffman-compressed, STORE mode produces optimal ZIP size at maximum speed.
 */
export function buildStoreZipArchive(entries: ZipArchiveEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let localOffset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.fileName);
    const dataBytes = entry.data;
    const crc = computeCrc32(dataBytes);
    const size = dataBytes.byteLength;

    // Local File Header (30 bytes + fileName)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const localView = new DataView(localHeader.buffer);
    localView.setUint32(0, 0x04034b50, true); // Local file header signature
    localView.setUint16(4, 20, true); // Version needed to extract (2.0)
    localView.setUint16(6, 0x0800, true); // UTF-8 filename flag
    localView.setUint16(8, 0, true); // Compression method: 0 (STORE)
    localView.setUint16(10, 0, true); // Mod time
    localView.setUint16(12, 0x5821, true); // Mod date
    localView.setUint32(14, crc, true); // CRC-32
    localView.setUint32(18, size, true); // Compressed size
    localView.setUint32(22, size, true); // Uncompressed size
    localView.setUint16(26, nameBytes.length, true); // Filename length
    localView.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);

    localChunks.push(localHeader, dataBytes);

    // Central Directory File Header (46 bytes + fileName)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const centralView = new DataView(centralHeader.buffer);
    centralView.setUint32(0, 0x02014b50, true); // Central file header signature
    centralView.setUint16(4, 20, true); // Version made by
    centralView.setUint16(6, 20, true); // Version needed
    centralView.setUint16(8, 0x0800, true); // UTF-8 flag
    centralView.setUint16(10, 0, true); // Compression method: 0 (STORE)
    centralView.setUint16(12, 0, true); // Mod time
    centralView.setUint16(14, 0x5821, true); // Mod date
    centralView.setUint32(16, crc, true); // CRC-32
    centralView.setUint32(20, size, true); // Compressed size
    centralView.setUint32(24, size, true); // Uncompressed size
    centralView.setUint16(28, nameBytes.length, true); // Filename length
    centralView.setUint16(30, 0, true); // Extra field length
    centralView.setUint16(32, 0, true); // Comment length
    centralView.setUint16(34, 0, true); // Disk number start
    centralView.setUint16(36, 0, true); // Internal file attrs
    centralView.setUint32(38, 0, true); // External file attrs
    centralView.setUint32(42, localOffset, true); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralChunks.push(centralHeader);
    localOffset += localHeader.byteLength + dataBytes.byteLength;
  }

  const centralDirSize = centralChunks.reduce((sum, c) => sum + c.byteLength, 0);
  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  eocdView.setUint32(0, 0x06054b50, true); // End of central dir signature
  eocdView.setUint16(4, 0, true); // Number of this disk
  eocdView.setUint16(6, 0, true); // Disk where central directory starts
  eocdView.setUint16(8, entries.length, true); // Number of central dir records on this disk
  eocdView.setUint16(10, entries.length, true); // Total number of central dir records
  eocdView.setUint32(12, centralDirSize, true); // Size of central directory
  eocdView.setUint32(16, localOffset, true); // Offset of start of central directory
  eocdView.setUint16(20, 0, true); // Comment length

  const totalSize = localOffset + centralDirSize + eocd.byteLength;
  const output = new Uint8Array(totalSize);
  let cursor = 0;

  for (const chunk of localChunks) {
    output.set(chunk, cursor);
    cursor += chunk.byteLength;
  }
  for (const chunk of centralChunks) {
    output.set(chunk, cursor);
    cursor += chunk.byteLength;
  }
  output.set(eocd, cursor);

  return output;
}

/**
 * Packages sanitized EXIF-stripped JPEGs and a Chain-of-Custody Manifest into a downloadable .ZIP archive.
 */
export function generateSanitizedPhotosZip(photos: SanitizedEvidencePhotoInput[]): Uint8Array {
  if (photos.length === 0) {
    throw new Error('At least one photo is required to build a sanitized ZIP archive.');
  }

  const manifestLines: string[] = [
    'LEGALBATES — EVIDENCE PHOTO PREP & EXIF STRIPPER MANIFEST',
    '==========================================================',
    `Generated UTC: ${new Date().toISOString()}`,
    `Total Photos Sanitized: ${photos.length}`,
    'Verification: Redrawn via HTML5 <canvas> to permanently strip all EXIF, GPS location coordinates, camera serial numbers, and XMP metadata.',
    '',
  ];

  const entries: ZipArchiveEntry[] = photos.map((photo, idx) => {
    const fileName = photo.sanitizedFileName || buildSanitizedPhotoFileName(photo.originalFileName, idx);
    const crcHex = computeCrc32(photo.jpegBytes).toString(16).toUpperCase().padStart(8, '0');
    manifestLines.push(
      `${idx + 1}. ${fileName}`,
      `   Source File: ${photo.originalFileName}`,
      `   Exhibit Caption: ${photo.caption}`,
      `   Original Dimensions: ${photo.originalWidth}x${photo.originalHeight} px`,
      `   Sanitized Dimensions: ${photo.outputWidth}x${photo.outputHeight} px`,
      `   Sanitized Size: ${photo.jpegBytes.byteLength} bytes (CRC32: ${crcHex})`,
      ''
    );
    return {
      fileName,
      data: photo.jpegBytes,
    };
  });

  entries.push({
    fileName: 'Evidence_Photo_Manifest.txt',
    data: new TextEncoder().encode(manifestLines.join('\n')),
  });

  return buildStoreZipArchive(entries);
}
