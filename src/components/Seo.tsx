/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * <Seo /> component synchronizing per-route <title>, meta description,
 * self-referencing <link rel="canonical">, Open Graph tags, Twitter Card tags,
 * and Schema.org JSON-LD (WebApplication on tool pages, BreadcrumbList on guide/compare pages).
 */

import React from 'react';
import { SEOHead } from './SEOHead';

export interface SeoProps {
  path?: string;
  route?: string;
}

export const Seo: React.FC<SeoProps> = ({ path, route }) => {
  const activeRoute = path || route || (typeof window !== 'undefined' ? window.location.pathname : '/');
  return <SEOHead route={activeRoute} />;
};

export default Seo;
