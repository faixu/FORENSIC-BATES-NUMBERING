/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Ultra-lightweight hero & guide route lookup used during initial paint
 * so App.tsx does not eagerly bundle the 150 KB seoRoutesRegistry.ts on '/'.
 */

export interface InitialHeroMeta {
  heroBadge: string;
  h1: string;
  subtitle: string;
}

export const HOMEPAGE_HERO_META: InitialHeroMeta = {
  heroBadge: 'Zero-Upload Browser Bates Stamping & Redaction',
  h1: 'Bates Stamp & Permanently Redact PDFs',
  subtitle:
    'Add sequential Bates numbers, apply bate stamps, and permanently redact sensitive legal PDFs directly in your browser. Zero server uploads. No signup. Free forever.',
};

export const CORE_HERO_META_BY_ROUTE: Record<string, InitialHeroMeta> = {
  '/': HOMEPAGE_HERO_META,
  '/bates-stamp-pdf': {
    heroBadge: 'Batch Sequential Bates Numbering Tool',
    h1: 'Add Sequential Bates Numbers to PDFs Locally',
    subtitle:
      'Apply custom prefixes, zero-padded sequence numbers, and continuous multi-volume Bates ranges directly in your browser with zero server uploads.',
  },
  '/redact-pdf': {
    heroBadge: '300 DPI Raster-Flattened Permanent Redaction',
    h1: 'Permanently Redact Sensitive Text & PII from PDFs Locally',
    subtitle:
      'Automatically detect and permanently flatten SSNs, HIPAA Safe Harbor PHI, and financial identifiers at high DPI with complete underlying text removal.',
  },
  '/sanitize-pdf-metadata': {
    heroBadge: 'Forensic Metadata & XMP Sanitization',
    h1: 'Strip Hidden Metadata, XMP & Revision History from PDFs',
    subtitle:
      'Inspect and permanently purge hidden Author, Creator, Producer, timestamp, and embedded XMP XML catalog streams before court filing or discovery production.',
  },
};

export const STANDALONE_GUIDE_ROUTES = new Set<string>([
  '/guides/how-to-add-bates-numbers-to-pdf',
  '/guides/bates-numbering-without-adobe-acrobat',
  '/guides/why-black-boxes-fail-pdf-redaction',
  '/guides/client-side-bates-stamping-vs-cloud-ediscovery',
  '/guides/how-to-bates-stamp-a-pdf-for-court-exhibits',
  '/guides/how-to-permanently-redact-ssns-and-phi-in-a-pdf',
  '/guides/pdf-metadata-removal-before-discovery-production',
]);

export function isStandaloneGuideRoute(rawRoute: string): boolean {
  const clean = rawRoute.replace(/\/+$/, '').toLowerCase() || '/';
  return STANDALONE_GUIDE_ROUTES.has(clean);
}
