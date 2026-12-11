import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HEADER_UTILITY_LINKS,
  LEGAL_MEGA_MENU_COLUMNS,
  WORKSPACE_DEDICATED_TOOL_LINKS,
  isAnyLegalToolRouteActive,
  isMegaMenuItemActive,
} from '../data/legalToolsMenu';
import { ALL_PUBLISHED_SITEMAP_ROUTES } from '../data/seoRoutesRegistry';

test('mega-menu contains exact two columns with 4 Discovery & 5 Court Filing tools', () => {
  assert.equal(LEGAL_MEGA_MENU_COLUMNS.length, 2);
  assert.equal(LEGAL_MEGA_MENU_COLUMNS[0].heading, 'DISCOVERY & REDACTION');
  assert.equal(LEGAL_MEGA_MENU_COLUMNS[0].items.length, 4);
  assert.equal(LEGAL_MEGA_MENU_COLUMNS[1].heading, 'COURT FILING & EXHIBITS');
  assert.equal(LEGAL_MEGA_MENU_COLUMNS[1].items.length, 5);
});

test('every mega-menu route, quick link, and utility route maps to an existing published route', () => {
  const allMenuRoutes = LEGAL_MEGA_MENU_COLUMNS.flatMap((col) =>
    col.items.map((item) => item.route)
  );
  const allQuickLinkRoutes = WORKSPACE_DEDICATED_TOOL_LINKS.map((link) => link.route);
  const allUtilityRoutes = HEADER_UTILITY_LINKS.map((link) => link.route);

  for (const route of [...allMenuRoutes, ...allQuickLinkRoutes, ...allUtilityRoutes]) {
    assert.ok(
      ALL_PUBLISHED_SITEMAP_ROUTES.includes(route),
      `Expected route "${route}" to exist in ALL_PUBLISHED_SITEMAP_ROUTES`
    );
  }
});

test('isMegaMenuItemActive tracks homepage toolMode and dedicated sub-routes accurately', () => {
  const batesItem = LEGAL_MEGA_MENU_COLUMNS[0].items[0];
  const redactItem = LEGAL_MEGA_MENU_COLUMNS[0].items[1];
  const metadataItem = LEGAL_MEGA_MENU_COLUMNS[0].items[2];
  const mergerItem = LEGAL_MEGA_MENU_COLUMNS[1].items[0];
  const presetsItem = LEGAL_MEGA_MENU_COLUMNS[1].items[4];

  assert.equal(isMegaMenuItemActive(batesItem, '/', 'bates'), true);
  assert.equal(isMegaMenuItemActive(redactItem, '/', 'bates'), false);
  assert.equal(isMegaMenuItemActive(redactItem, '/', 'redact'), true);
  assert.equal(isMegaMenuItemActive(metadataItem, '/', 'metadata'), true);

  assert.equal(isMegaMenuItemActive(mergerItem, '/merge-court-exhibits', 'bates'), true);
  assert.equal(isMegaMenuItemActive(batesItem, '/merge-court-exhibits', 'bates'), false);
  assert.equal(isMegaMenuItemActive(presetsItem, '/discovery-productions', 'bates'), true);

  assert.equal(isAnyLegalToolRouteActive('/guides', 'bates'), false);
  assert.equal(isAnyLegalToolRouteActive('/split-discovery-pdf', 'bates'), true);
});
