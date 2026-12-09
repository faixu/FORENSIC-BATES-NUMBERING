/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Complete route-to-meta map for all 94 published LegalBates (www.legalbates.com) routes.
 * Provides per-route title, meta description, self-referencing canonical URL,
 * Open Graph tags, and Twitter Card metadata.
 */

import {
  ALL_PUBLISHED_SITEMAP_ROUTES,
  getGuideArticleByRoute,
  getRouteSeoPageDefinition,
} from './seoRoutesRegistry';

export interface RouteSeoMetaEntry {
  path: string;
  title: string;
  description: string;
  canonical: string;
  ogType: 'website' | 'article';
  ogTitle: string;
  ogDescription: string;
  ogUrl: string;
  twitterTitle: string;
  twitterDescription: string;
}

export function normalizeSeoPath(rawPath: string): string {
  if (!rawPath || rawPath === '/' || rawPath === '/index.html') {
    return '/';
  }
  const withoutTrailing = rawPath.replace(/\/+$/, '').toLowerCase();
  return withoutTrailing.startsWith('/') ? withoutTrailing : `/${withoutTrailing}`;
}

export function getCanonicalForPath(rawPath: string): string {
  const clean = normalizeSeoPath(rawPath);
  return clean === '/' ? 'https://www.legalbates.com/' : `https://www.legalbates.com${clean}`;
}

export const SEO_META_MAP: Record<string, RouteSeoMetaEntry> = (() => {
  const map: Record<string, RouteSeoMetaEntry> = {};
  const uniquePaths = Array.from(new Set(ALL_PUBLISHED_SITEMAP_ROUTES));
  for (const rawPath of uniquePaths) {
    const path = normalizeSeoPath(rawPath);
    const def = getRouteSeoPageDefinition(path);
    const canonical = getCanonicalForPath(path);
    const isArticle =
      Boolean(getGuideArticleByRoute(path)) ||
      path === '/guides/bates-numbering-best-practices';
    map[path] = {
      path,
      title: def.title,
      description: def.description,
      canonical,
      ogType: isArticle ? 'article' : 'website',
      ogTitle: def.title,
      ogDescription: def.description,
      ogUrl: canonical,
      twitterTitle: def.title,
      twitterDescription: def.description,
    };
  }
  return map;
})();

export function getSeoMetaForPath(rawPath: string): RouteSeoMetaEntry {
  const clean = normalizeSeoPath(rawPath);
  if (SEO_META_MAP[clean]) {
    return SEO_META_MAP[clean];
  }
  const def = getRouteSeoPageDefinition(clean);
  const canonical = getCanonicalForPath(clean);
  return {
    path: clean,
    title: def.title,
    description: def.description,
    canonical,
    ogType: 'website',
    ogTitle: def.title,
    ogDescription: def.description,
    ogUrl: canonical,
    twitterTitle: def.title,
    twitterDescription: def.description,
  };
}
