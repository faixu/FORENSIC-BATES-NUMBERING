import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {
  ALL_PUBLISHED_SITEMAP_ROUTES,
  getRouteSeoPageDefinition,
  INDEXABLE_CANONICAL_SITEMAP_ROUTES,
  renderStaticRouteHtml,
} from './src/data/seoRoutesRegistry';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: null,
        includeAssets: [
          'google272431db41c0e72c.html',
          'BingSiteAuth.xml',
          'yandex_e0653b89191fb4e0.html',
          'llms.txt',
          'llms-full.txt',
          'index.md',
          '404.html',
          '404.css',
          'assets/js/deferred-init.js',
          'legalbates-indexnow-20261211.txt',
          '.well-known/mcp/server-card.json',
          '.well-known/ard.json',
          '.well-known/ai-catalog.json',
          'favicon.svg',
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'robots.txt',
          'ads.txt',
          'sitemap.xml',
          'assets/seo/bates-before-after.svg',
          'assets/seo/redaction-before-after.svg',
          'assets/seo/metadata-before-after.svg',
        ],
        manifest: {
          id: '/',
          name: 'LegalBates: Bates Stamping, Permanent Redaction & Legal Filing Tools',
          short_name: 'LegalBates',
          description:
            'Stamp Bates numbers, permanently redact sensitive legal PDFs, assemble court exhibits, and sanitize metadata locally in your browser with zero server retention.',
          theme_color: '#1D4ED8',
          background_color: '#F9F9F8',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          globPatterns: ['**/*.{js,mjs,css,html,ico,png,svg,woff,woff2,webmanifest,xml,txt,md,json}'],
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          navigateFallback: 'index.html',
          navigateFallbackAllowlist: [
            /^\/$/,
            /^\/(bates-stamp-pdf|bates-numbering|redact-pdf|redact-text-in-pdf|strip-pdf-metadata|exhibit-sticker-pdf|sanitize-pdf-metadata|privilege-watermark-pdf|merge-court-exhibits|evidence-photo-prep|split-discovery-pdf|normalize-pdf-margins|bates-stamp-court-exhibits|redact-ssn-pii-pdf|hipaa-compliant-pdf-redaction|remove-pdf-metadata-before-filing|court-exhibits|discovery-productions|redact-ssn-pii|confidential-stamps|financial-redaction|hipaa-medical-records|guides|about|privacy|terms|contact|sitemap|tools)\/?$/i,
            /^\/compare\/(legalbates-vs-smallpdf-sejda|adobe-acrobat-bates-stamping-alternative|legalbates-vs-xodo-pdf-redaction)\/?$/i,
            /^\/guides\/(bates-numbering-best-practices|bates-number-examples|bates-numbering-machine-history|adobe-acrobat-redaction-bates-alternative|how-to-check-if-pdf-is-properly-redacted|how-to-add-bates-numbers-to-pdf|bates-numbering-without-adobe-acrobat|why-black-boxes-fail-pdf-redaction|client-side-bates-stamping-vs-cloud-ediscovery|how-to-bates-stamp-a-pdf-for-court-exhibits|how-to-permanently-redact-ssns-and-phi-in-a-pdf|pdf-metadata-removal-before-discovery-production|how-client-side-redaction-works|malformed-pdf-structure)\/?$/i,
            /^\/tools\/redact-medical-records-pdf\/?$/i,
          ],
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/health/,
            /^\/\.well-known\//,
            /^\/llms\.txt$/i,
            /^\/llms-full\.txt$/i,
            /^\/index\.md$/i,
            /^\/google272431db41c0e72c\.html$/,
            /^\/BingSiteAuth\.xml$/i,
            /^\/yandex_e0653b89191fb4e0\.html$/i,
            /^\/sitemap\.xml$/i,
            /^\/robots\.txt$/i,
            /^\/ads\.txt$/i,
            /^\/legalbates-indexnow-20261211\.txt$/i,
          ],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: ({request, sameOrigin, url}) =>
                sameOrigin &&
                !url.pathname.startsWith('/node_modules/') &&
                !url.pathname.startsWith('/src/') &&
                !url.pathname.startsWith('/@') &&
                (request.destination === 'script' ||
                  request.destination === 'style' ||
                  request.destination === 'worker' ||
                  request.destination === 'image'),
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'legalbates-static-assets-cache',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      // Copies src/assets into dist/ and generates unique static prerendered HTML files
      // for every route in sitemap.xml so crawlers & static hosts receive distinct title,
      // description, H1, structured data, examples, FAQs, and internal links per page.
      {
        name: 'copy-unbundled-src-assets-and-prerender-seo-routes',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const rootDir = process.cwd();
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          const distIndexHtmlPath = path.resolve(distDir, 'index.html');
          const prerenderRoutes = Array.from(new Set([...ALL_PUBLISHED_SITEMAP_ROUTES]));
          if (fs.existsSync(distIndexHtmlPath)) {
            const baseTemplate = fs.readFileSync(distIndexHtmlPath, 'utf-8');
            for (const route of prerenderRoutes) {
              const renderedHtml = renderStaticRouteHtml(route, baseTemplate);
              if (route === '/') {
                fs.writeFileSync(distIndexHtmlPath, renderedHtml, 'utf-8');
              } else {
                const cleanSlug = route.replace(/^\/+/, '');
                const routeDir = path.resolve(distDir, cleanSlug);
                const flatHtmlPath = path.resolve(distDir, `${cleanSlug}.html`);
                fs.mkdirSync(routeDir, {recursive: true});
                fs.mkdirSync(path.dirname(flatHtmlPath), {recursive: true});
                fs.writeFileSync(path.resolve(routeDir, 'index.html'), renderedHtml, 'utf-8');
                fs.writeFileSync(flatHtmlPath, renderedHtml, 'utf-8');
              }
            }
          }

          // Regenerate Google-compliant UTF-8 XML sitemap (public/sitemap.xml & dist/sitemap.xml)
          // Includes ONLY canonical, indexable routes (INDEXABLE_CANONICAL_SITEMAP_ROUTES)
          // so overlapping noindex presets and secondary utility pages do not bloat the index.
          const escapeXml = (str: string): string =>
            str
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&apos;');

          const uniqueRoutes = Array.from(new Set(INDEXABLE_CANONICAL_SITEMAP_ROUTES));
          const lastmodForRoute = (_route: string): string => '2026-12-11';
          const changefreqForRoute = (route: string): string => {
            if (
              route === '/' ||
              route === '/bates-numbering' ||
              route === '/bates-stamp-pdf' ||
              route === '/redact-pdf' ||
              route === '/redact-text-in-pdf' ||
              route === '/strip-pdf-metadata' ||
              route === '/exhibit-sticker-pdf'
            ) {
              return 'weekly';
            }
            return 'monthly';
          };
          const priorityForRoute = (route: string): string => {
            if (route === '/') return '1.0';
            if (
              route === '/bates-numbering' ||
              route === '/bates-stamp-pdf' ||
              route === '/redact-pdf' ||
              route === '/redact-text-in-pdf' ||
              route === '/strip-pdf-metadata' ||
              route === '/exhibit-sticker-pdf' ||
              route === '/sanitize-pdf-metadata' ||
              route === '/merge-court-exhibits' ||
              route === '/privilege-watermark-pdf'
            ) {
              return '0.9';
            }
            if (
              route === '/about' ||
              route === '/privacy' ||
              route === '/terms' ||
              route === '/contact' ||
              route === '/sitemap'
            ) {
              return '0.6';
            }
            return '0.8';
          };

          const imageForRoute = (route: string): string | null => {
            if (route === '/') return 'https://www.legalbates.com/assets/seo/bates-before-after.svg';
            if (
              route.includes('redact') ||
              route.includes('hipaa') ||
              route.includes('financial') ||
              route.includes('black-boxes')
            ) {
              return 'https://www.legalbates.com/assets/seo/redaction-before-after.svg';
            }
            if (route.includes('metadata') || route.includes('sanitize')) {
              return 'https://www.legalbates.com/assets/seo/metadata-before-after.svg';
            }
            if (route.includes('bates') || route.includes('exhibit') || route.includes('discovery')) {
              return 'https://www.legalbates.com/assets/seo/bates-before-after.svg';
            }
            return null;
          };

          const sitemapEntries = uniqueRoutes
            .map((route) => {
              const loc =
                route === '/'
                  ? 'https://www.legalbates.com/'
                  : `https://www.legalbates.com${route}`;
              const imageLoc = imageForRoute(route);
              const lines = [
                '  <url>',
                `    <loc>${escapeXml(loc)}</loc>`,
                `    <lastmod>${lastmodForRoute(route)}</lastmod>`,
                `    <changefreq>${changefreqForRoute(route)}</changefreq>`,
                `    <priority>${priorityForRoute(route)}</priority>`,
              ];
              if (imageLoc) {
                lines.push(
                  '    <image:image>',
                  `      <image:loc>${escapeXml(imageLoc)}</image:loc>`,
                  '    </image:image>'
                );
              }
              lines.push('  </url>');
              return lines.join('\n');
            })
            .join('\n');

          const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${sitemapEntries}\n</urlset>\n`;
          fs.writeFileSync(path.resolve(rootDir, 'public/sitemap.xml'), sitemapXml, 'utf-8');
          if (fs.existsSync(distDir)) {
            fs.writeFileSync(path.resolve(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');
          }

          // Generate route-specific _redirects so static hosts serve each prerendered route's HTML file,
          // permanently redirect retired generic utility URLs to their closest relevant canonical page,
          // and return a real HTTP 404 (never a 200 SPA fallback) for missing pages.
          const retiredStaticRedirects = [
            '/remove-pdf-metadata /sanitize-pdf-metadata 301',
            '/hipaa-pdf-redaction /hipaa-compliant-pdf-redaction 301',
            '/repair-pdf /guides/malformed-pdf-structure 301',
            '/merge-pdf /merge-court-exhibits 301',
            '/split-pdf /split-discovery-pdf 301',
            '/remove-pdf-pages /split-discovery-pdf 301',
            '/extract-pdf-pages /split-discovery-pdf 301',
            '/organize-pdf /split-discovery-pdf 301',
            '/add-page-numbers-pdf /bates-stamp-pdf 301',
            '/watermark-pdf /privilege-watermark-pdf 301',
            '/rotate-pdf /normalize-pdf-margins 301',
            '/crop-pdf /normalize-pdf-margins 301',
            '/resize-pdf /normalize-pdf-margins 301',
            '/jpg-to-pdf /evidence-photo-prep 301',
            '/images-to-pdf /evidence-photo-prep 301',
            '/pdf-to-excel / 301',
            '/pdf-to-pdfa / 301',
            '/word-to-pdf / 301',
            '/powerpoint-to-pdf / 301',
            '/excel-to-pdf / 301',
            '/html-to-pdf / 301',
            '/pdf-to-jpg / 301',
            '/pdf-to-word / 301',
            '/pdf-to-powerpoint / 301',
            '/pdf-to-markdown / 301',
            '/scan-to-pdf / 301',
            '/compress-pdf / 301',
            '/ocr-pdf / 301',
          ];
          const redirectsLines =
            [
              ...retiredStaticRedirects,
              '/tools /sitemap/index.html 200',
              ...prerenderRoutes
                .filter((r) => r !== '/')
                .map((r) => `${r} ${r}/index.html 200`),
              '/* /404.html 404',
            ].join('\n') + '\n';
          fs.writeFileSync(path.resolve(rootDir, 'public/_redirects'), redirectsLines, 'utf-8');
          if (fs.existsSync(distDir)) {
            fs.writeFileSync(path.resolve(distDir, '_redirects'), redirectsLines, 'utf-8');
          }

          // Generate legalbates-seo-meta.csv matching all published routes
          const csvEsc = (str: string): string => `"${str.replace(/"/g, '""')}"`;
          const csvRows = ['path,title,description,canonical'];
          for (const route of uniqueRoutes) {
            const def = getRouteSeoPageDefinition(route);
            const canonical =
              route === '/'
                ? 'https://www.legalbates.com/'
                : `https://www.legalbates.com${route}`;
            csvRows.push(
              [csvEsc(route), csvEsc(def.title), csvEsc(def.description), csvEsc(canonical)].join(',')
            );
          }
          const csvContent = csvRows.join('\n') + '\n';
          fs.writeFileSync(path.resolve(rootDir, 'public/legalbates-seo-meta.csv'), csvContent, 'utf-8');
          if (fs.existsSync(distDir)) {
            fs.writeFileSync(path.resolve(distDir, 'legalbates-seo-meta.csv'), csvContent, 'utf-8');
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
      dedupe: ['react', 'react-dom'],
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
      ],
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/')) {
              return 'react-vendor';
            }
            if (id.includes('node_modules/pdfjs-dist')) {
              return 'pdfjs-vendor';
            }
            if (id.includes('node_modules/pdf-lib') || id.includes('node_modules/@pdf-lib')) {
              return 'pdf-lib-vendor';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'icons-vendor';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
