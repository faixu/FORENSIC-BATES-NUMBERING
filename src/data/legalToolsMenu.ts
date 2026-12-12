/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { WorkspaceToolMode } from '../utils/legalWorkflows';

export type MegaMenuIconKey =
  | 'hash'
  | 'scan'
  | 'file-x'
  | 'shield'
  | 'folder'
  | 'scissors'
  | 'expand'
  | 'camera'
  | 'sparkles';

export interface LegalMegaMenuItem {
  id: string;
  title: string;
  shortLabel: string;
  description: string;
  route: string;
  icon: MegaMenuIconKey;
  activeRoutes: readonly string[];
  homeToolMode?: WorkspaceToolMode;
}

export interface LegalMegaMenuColumn {
  id: 'discovery-redaction' | 'court-filing-exhibits';
  heading: string;
  items: readonly LegalMegaMenuItem[];
}

export const LEGAL_MEGA_MENU_COLUMNS: readonly LegalMegaMenuColumn[] = [
  {
    id: 'discovery-redaction',
    heading: 'DISCOVERY & REDACTION',
    items: [
      {
        id: 'bates-stamping',
        title: 'Bates Numbering & Stamping',
        shortLabel: 'Bates Stamping',
        description: 'Sequential Bates prefixes & page stamps',
        route: '/bates-stamp-pdf',
        icon: 'hash',
        activeRoutes: ['/bates-stamp-pdf', '/bates-numbering', '/bates-stamp-court-exhibits'],
        homeToolMode: 'bates',
      },
      {
        id: 'permanent-redaction',
        title: 'Permanent PDF Redaction (300 DPI)',
        shortLabel: 'Permanent Redact',
        description: 'High-DPI flattened PII & HIPAA redaction',
        route: '/redact-pdf',
        icon: 'scan',
        activeRoutes: [
          '/redact-pdf',
          '/redact-text-in-pdf',
          '/tools/redact-medical-records-pdf',
          '/redact-ssn-pii-pdf',
          '/hipaa-compliant-pdf-redaction',
        ],
        homeToolMode: 'redact',
      },
      {
        id: 'metadata-sanitization',
        title: 'Metadata & XMP Sanitization',
        shortLabel: 'Strip Metadata',
        description: 'Strip hidden author, XMP & form layers',
        route: '/sanitize-pdf-metadata',
        icon: 'file-x',
        activeRoutes: [
          '/sanitize-pdf-metadata',
          '/strip-pdf-metadata',
          '/remove-pdf-metadata-before-filing',
        ],
        homeToolMode: 'metadata',
      },
      {
        id: 'privilege-stamps',
        title: 'Privilege & Confidentiality Stamps',
        shortLabel: 'Privilege Stamps',
        description: 'Batch protective order & privilege banners',
        route: '/privilege-watermark-pdf',
        icon: 'shield',
        activeRoutes: ['/privilege-watermark-pdf', '/confidential-stamps'],
      },
    ],
  },
  {
    id: 'court-filing-exhibits',
    heading: 'COURT FILING & EXHIBITS',
    items: [
      {
        id: 'exhibit-merger',
        title: 'Exhibit Merger & Slip-Sheets',
        shortLabel: 'Exhibit Merger',
        description: 'Combine exhibits with divider pages & TOC',
        route: '/merge-court-exhibits',
        icon: 'folder',
        activeRoutes: ['/merge-court-exhibits', '/exhibit-sticker-pdf'],
      },
      {
        id: 'split-production',
        title: 'Split Production by Bates & Bookmarks',
        shortLabel: 'Split Production',
        description: 'Break large productions into single files',
        route: '/split-discovery-pdf',
        icon: 'scissors',
        activeRoutes: ['/split-discovery-pdf'],
      },
      {
        id: 'page-normalizer',
        title: 'Page Size & Margin Normalizer',
        shortLabel: 'Page Normalizer',
        description: 'Resize mixed scans to US Letter safely',
        route: '/normalize-pdf-margins',
        icon: 'expand',
        activeRoutes: ['/normalize-pdf-margins'],
      },
      {
        id: 'evidence-photo-prep',
        title: 'Evidence Photo Prep & EXIF Stripper',
        shortLabel: 'EXIF Stripper',
        description: 'Strip GPS/EXIF & build court photo exhibits',
        route: '/evidence-photo-prep',
        icon: 'camera',
        activeRoutes: ['/evidence-photo-prep'],
      },
      {
        id: 'practice-presets',
        title: 'Common Legal Practice Presets',
        shortLabel: 'Practice Presets',
        description: 'Ready-to-run discovery & court presets',
        route: '/court-exhibits',
        icon: 'sparkles',
        activeRoutes: [
          '/court-exhibits',
          '/discovery-productions',
          '/redact-ssn-pii',
          '/financial-redaction',
          '/hipaa-medical-records',
        ],
      },
    ],
  },
] as const;

export interface WorkspaceQuickLink {
  label: string;
  title: string;
  route: string;
  icon: MegaMenuIconKey;
}

export const WORKSPACE_DEDICATED_TOOL_LINKS: readonly WorkspaceQuickLink[] = [
  { label: 'Privilege Stamps', title: 'Privilege Watermark PDF', route: '/privilege-watermark-pdf', icon: 'shield' },
  { label: 'Exhibit Merger', title: 'Merge Court Exhibits', route: '/merge-court-exhibits', icon: 'folder' },
  { label: 'Split Production', title: 'Split Discovery PDF', route: '/split-discovery-pdf', icon: 'scissors' },
  { label: 'Page Normalizer', title: 'Normalize PDF Margins', route: '/normalize-pdf-margins', icon: 'expand' },
  { label: 'EXIF Stripper', title: 'Evidence Photo Prep Tool', route: '/evidence-photo-prep', icon: 'camera' },
  { label: 'Practice Presets', title: 'Court Exhibits Preparation', route: '/court-exhibits', icon: 'sparkles' },
] as const;

export const HEADER_UTILITY_LINKS: ReadonlyArray<{ label: string; title: string; route: string }> = [
  { label: 'Privacy', title: 'Privacy Policy', route: '/privacy' },
  { label: 'Terms', title: 'Terms of Service', route: '/terms' },
  { label: 'About', title: 'About LegalBates', route: '/about' },
  { label: 'Sitemap', title: 'HTML Sitemap', route: '/sitemap' },
] as const;

export function normalizeMenuPath(route: string): string {
  return route.replace(/\/+$/, '').toLowerCase() || '/';
}

export function isMegaMenuItemActive(
  item: LegalMegaMenuItem,
  currentRoutePath: string,
  toolMode: WorkspaceToolMode
): boolean {
  const clean = normalizeMenuPath(currentRoutePath);
  if (clean === '/' && item.homeToolMode) {
    return item.homeToolMode === toolMode;
  }
  return item.activeRoutes.includes(clean);
}

export function isAnyLegalToolRouteActive(
  currentRoutePath: string,
  toolMode: WorkspaceToolMode
): boolean {
  return LEGAL_MEGA_MENU_COLUMNS.some((col) =>
    col.items.some((item) => isMegaMenuItemActive(item, currentRoutePath, toolMode))
  );
}
