import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'google272431db41c0e72c.html',
          'BingSiteAuth.xml',
          'yandex_e0653b89191fb4e0.html',
          'llms.txt',
          'index.md',
          '404.html',
          '.well-known/mcp/server-card.json',
          'favicon.svg',
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'robots.txt',
          'sitemap.xml',
        ],
        manifest: {
          id: '/',
          name: 'LegalBates — Zero-Upload Bates Stamping & Permanent PDF Redaction',
          short_name: 'LegalBates',
          description:
            'Bates stamp and permanently redact PDFs in your browser with zero server retention. Auto-detect SSN, HIPAA PHI, and financial PII, and strip PDF metadata free.',
          theme_color: '#1D4ED8',
          background_color: '#F9FAFB',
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
            /^\/(bates-stamp-pdf|redact-pdf|sanitize-pdf-metadata|privilege-watermark-pdf|merge-court-exhibits|evidence-photo-prep|split-discovery-pdf|normalize-pdf-margins|merge-pdf|split-pdf|remove-pdf-pages|extract-pdf-pages|organize-pdf|scan-to-pdf|compress-pdf|repair-pdf|ocr-pdf|jpg-to-pdf|word-to-pdf|powerpoint-to-pdf|excel-to-pdf|html-to-pdf|pdf-to-jpg|pdf-to-word|pdf-to-powerpoint|pdf-to-excel|pdf-to-pdfa|pdf-to-markdown|rotate-pdf|add-page-numbers-pdf|watermark-pdf|crop-pdf|edit-pdf|pdf-forms|sign-pdf|unlock-pdf|protect-pdf|compare-pdf|ai-pdf-summarizer|translate-pdf|resize-pdf|image-resizer|png-to-jpg|images-to-pdf|court-exhibits|discovery-productions|redact-ssn-pii|confidential-stamps|financial-redaction|hipaa-medical-records|guides|about|privacy|terms|contact)\/?$/i,
          ],
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/health/,
            /^\/\.well-known\//,
            /^\/llms\.txt$/i,
            /^\/index\.md$/i,
            /^\/google272431db41c0e72c\.html$/,
            /^\/BingSiteAuth\.xml$/i,
            /^\/yandex_e0653b89191fb4e0\.html$/i,
            /^\/sitemap\.xml$/i,
            /^\/robots\.txt$/i,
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
              urlPattern: ({request}) =>
                request.destination === 'script' ||
                request.destination === 'style' ||
                request.destination === 'worker' ||
                request.destination === 'image',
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
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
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
