/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Reusable <SEOHead /> component synchronizing document <title>, meta description,
 * meta keywords, canonical link, Open Graph / Twitter cards, and JSON-LD structured
 * data (SoftwareApplication, FAQPage, HowTo, BreadcrumbList) per active route.
 */

import React, { useEffect } from 'react';
import {
  buildRouteJsonLdGraph,
  getGuideArticleByRoute,
  getRouteIndexability,
  getRouteSeoPageDefinition,
} from '../data/seoRoutesRegistry';

interface SEOHeadProps {
  route: string;
}

function upsertMetaTag(
  attrName: 'name' | 'property',
  attrValue: string,
  content: string
): void {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.content = content;
}

export const SEOHead: React.FC<SEOHeadProps> = ({ route }) => {
  const cleanRoute = route.replace(/\/+$/, '').toLowerCase() || '/';
  const seoDef = getRouteSeoPageDefinition(cleanRoute);
  const indexability = getRouteIndexability(cleanRoute);
  const canonicalHref = indexability.canonicalUrl;
  const isArticle =
    Boolean(getGuideArticleByRoute(cleanRoute)) ||
    cleanRoute === '/guides/bates-numbering-best-practices';
  const jsonLdString = JSON.stringify(buildRouteJsonLdGraph(cleanRoute));

  useEffect(() => {
    document.title = seoDef.title;

    upsertMetaTag('name', 'description', seoDef.description);
    document.querySelector('meta[name="keywords"]')?.remove();
    upsertMetaTag('name', 'robots', indexability.robotsContent);
    upsertMetaTag('property', 'og:type', isArticle ? 'article' : 'website');
    upsertMetaTag('property', 'og:title', seoDef.title);
    upsertMetaTag('property', 'og:description', seoDef.description);
    upsertMetaTag('property', 'og:url', canonicalHref);
    upsertMetaTag('property', 'og:site_name', 'LegalBates (LegalPDFTools)');
    upsertMetaTag('name', 'twitter:card', 'summary_large_image');
    upsertMetaTag('name', 'twitter:title', seoDef.title);
    upsertMetaTag('name', 'twitter:description', seoDef.description);

    let canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.rel = 'canonical';
      canonicalEl.id = 'canonical-url-link';
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.href = canonicalHref;

    // Synchronize route-specific JSON-LD structured data without duplicating fallback script tags
    const allJsonLdScripts = Array.from(
      document.querySelectorAll<HTMLScriptElement>('script[type="application/ld+json"]')
    );
    const existingScript =
      (document.getElementById('dynamic-route-jsonld') as HTMLScriptElement | null) ||
      allJsonLdScripts[0] ||
      null;
    for (const s of allJsonLdScripts) {
      if (s !== existingScript) {
        s.remove();
      }
    }
    const scriptEl = existingScript || document.createElement('script');
    scriptEl.id = 'dynamic-route-jsonld';
    scriptEl.type = 'application/ld+json';
    scriptEl.textContent = jsonLdString;
    if (!existingScript) {
      document.head.appendChild(scriptEl);
    }
  }, [
    canonicalHref,
    indexability.robotsContent,
    isArticle,
    jsonLdString,
    seoDef.description,
    seoDef.title,
  ]);

  return null;
};

export const SchemaMarkup = SEOHead;

