import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { PDFDocument, PDFName, StandardFonts, rgb } from 'pdf-lib';
import {
  calculateBatesPosition,
  clampPaddingDigits,
  formatBatesLabel,
  MAX_PDF_FILE_SIZE_BYTES,
  validatePdfFile,
  type StampAlignment,
  type StampFontFamily,
} from './src/utils/legalWorkflows';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const ALLOWED_ORIGINS = (
  process.env.ALLOWED_ORIGINS ||
  'https://legalbates.com,https://www.legalbates.com,https://legalbates.vercel.app,http://localhost:3000,http://localhost:5173'
)
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// In-memory sliding-window rate limiter per client IP
const rateLimitStore = new Map<string, number[]>();

function createRateLimiter(maxRequestsPerMinute: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      '127.0.0.1';
    const now = Date.now();
    const windowStart = now - 60_000;
    const timestamps = (rateLimitStore.get(ip) || []).filter((t) => t > windowStart);

    if (timestamps.length >= maxRequestsPerMinute) {
      res.setHeader('Retry-After', '60');
      res.status(429).json({
        detail: `Rate limit exceeded (${maxRequestsPerMinute}/minute). Please retry in 60 seconds.`,
      });
      return;
    }

    timestamps.push(now);
    rateLimitStore.set(ip, timestamps);
    res.setHeader('X-RateLimit-Limit', String(maxRequestsPerMinute));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequestsPerMinute - timestamps.length)));
    next();
  };
}

function stripPdfMetadataServer(pdfDoc: PDFDocument): void {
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

async function startServer() {
  const app = express();

  // Security headers & CORS middleware
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

    const origin = req.headers.origin;
    if (origin && ALLOWED_ORIGINS.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, X-Requested-With');
    res.setHeader(
      'Access-Control-Expose-Headers',
      'X-LegalBates-Audit, X-Processed-Pages, X-Redactions-Applied, Content-Disposition'
    );

    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Support up to 65MB JSON payloads (for base64-encoded 50MB PDF payloads)
  app.use(express.json({ limit: '68mb' }));

  // Google Search Console HTML file verification endpoint
  app.get('/google272431db41c0e72c.html', (_req: Request, res: Response) => {
    res.type('text/html').send('google-site-verification: google272431db41c0e72c.html');
  });

  // Bing Webmaster Tools XML file verification endpoint
  app.get('/BingSiteAuth.xml', (_req: Request, res: Response) => {
    res.type('application/xml').send(
      '<?xml version="1.0"?>\n<users>\n\t<user>C03D4600336468DEEC33EFE0AA979DA7</user>\n</users>'
    );
  });

  // Health Check endpoint (/health and /api/health)
  app.get(['/health', '/api/health'], createRateLimiter(120), (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'LegalBates Production Engine',
      version: '2.5.0',
      engine: 'Dual-Runtime (Zero-Upload WASM + FastAPI/PyMuPDF & Node API)',
      max_file_size_mb: 50,
      cors_origins: ALLOWED_ORIGINS,
      rate_limiting: 'slowapi / sliding-window active',
      timestamp: new Date().toISOString(),
    });
  });

  // Server-side Bates Stamping endpoint (/api/bates-stamp and /api/v1/bates-stamp)
  app.post(
    ['/api/bates-stamp', '/api/v1/bates-stamp'],
    createRateLimiter(25),
    async (req: Request, res: Response) => {
      const startedAt = performance.now();
      try {
        const {
          fileBase64,
          fileName = 'document.pdf',
          prefix = 'EXHIBIT-A-',
          suffix = '',
          startNumber = 1,
          padding = 4,
          fontFamily = 'Times-Roman',
          fontSize = 11,
          alignment = 'top-right',
          sanitizeMetadata = true,
          startOffset = 0,
        } = req.body || {};

        if (!fileBase64 || typeof fileBase64 !== 'string') {
          res.status(400).json({ detail: 'Missing PDF payload (fileBase64).' });
          return;
        }

        const rawBytes = new Uint8Array(Buffer.from(fileBase64, 'base64'));
        const validation = validatePdfFile(fileName, rawBytes.byteLength, rawBytes.slice(0, 8));
        if (!validation.valid) {
          const status = rawBytes.byteLength > MAX_PDF_FILE_SIZE_BYTES ? 413 : 415;
          res.status(status).json({ detail: validation.error });
          return;
        }

        const pdfDoc = await PDFDocument.load(rawBytes);
        const stdFont =
          fontFamily === 'Courier'
            ? StandardFonts.Courier
            : fontFamily === 'Helvetica'
            ? StandardFonts.Helvetica
            : StandardFonts.TimesRoman;
        const font = await pdfDoc.embedFont(stdFont);
        const pages = pdfDoc.getPages();

        const safePadding = clampPaddingDigits(Number(padding));
        const safeFontSize = Math.max(7, Math.min(24, Number(fontSize) || 11));
        const safeAlignment: StampAlignment = alignment;
        const safeFontFamily: StampFontFamily = fontFamily;

        let firstStamp = '';
        let lastStamp = '';

        pages.forEach((page, idx) => {
          const label = formatBatesLabel(
            {
              prefix: String(prefix),
              suffix: String(suffix),
              startNumber: Number(startNumber) || 1,
              padding: safePadding,
            },
            (Number(startOffset) || 0) + idx
          );
          if (idx === 0) firstStamp = label;
          if (idx === pages.length - 1) lastStamp = label;

          const { width, height } = page.getSize();
          const textWidth = font.widthOfTextAtSize(label, safeFontSize);
          const pos = calculateBatesPosition(width, height, textWidth, safeFontSize, safeAlignment, 32);

          page.drawText(label, {
            x: pos.x,
            y: pos.y,
            size: safeFontSize,
            font,
            color: rgb(0.07, 0.09, 0.15),
          });
        });

        if (sanitizeMetadata) {
          stripPdfMetadataServer(pdfDoc);
        }

        const outBytes = await pdfDoc.save({ useObjectStreams: true });
        const elapsedMs = Number((performance.now() - startedAt).toFixed(2));
        const auditPayload = {
          operation: 'bates_stamp',
          filename: fileName,
          pages: pages.length,
          range: `${firstStamp}..${lastStamp}`,
          font: `${safeFontFamily} ${safeFontSize}pt`,
          alignment: safeAlignment,
          metadata_sanitized: Boolean(sanitizeMetadata),
          elapsed_ms: elapsedMs,
        };

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="bates_${firstStamp}_${fileName}"`);
        res.setHeader('X-Processed-Pages', String(pages.length));
        res.setHeader('X-LegalBates-Audit', JSON.stringify(auditPayload));
        res.send(Buffer.from(outBytes));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to process PDF for Bates stamping.';
        res.status(400).json({ detail: msg });
      }
    }
  );

  // Server-side Forensic Metadata Sanitization & Verification endpoint
  app.post(
    ['/api/sanitize-metadata', '/api/v1/sanitize-metadata'],
    createRateLimiter(25),
    async (req: Request, res: Response) => {
      const startedAt = performance.now();
      try {
        const { fileBase64, fileName = 'document.pdf' } = req.body || {};
        if (!fileBase64 || typeof fileBase64 !== 'string') {
          res.status(400).json({ detail: 'Missing PDF payload (fileBase64).' });
          return;
        }

        const rawBytes = new Uint8Array(Buffer.from(fileBase64, 'base64'));
        const validation = validatePdfFile(fileName, rawBytes.byteLength, rawBytes.slice(0, 8));
        if (!validation.valid) {
          const status = rawBytes.byteLength > MAX_PDF_FILE_SIZE_BYTES ? 413 : 415;
          res.status(status).json({ detail: validation.error });
          return;
        }

        const pdfDoc = await PDFDocument.load(rawBytes);
        stripPdfMetadataServer(pdfDoc);
        const outBytes = await pdfDoc.save({ useObjectStreams: true });
        const elapsedMs = Number((performance.now() - startedAt).toFixed(2));

        const auditPayload = {
          operation: 'metadata_sanitization',
          filename: fileName,
          pages: pdfDoc.getPageCount(),
          metadata_sanitized: true,
          elapsed_ms: elapsedMs,
        };

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="sanitized_${fileName}"`);
        res.setHeader('X-Processed-Pages', String(pdfDoc.getPageCount()));
        res.setHeader('X-LegalBates-Audit', JSON.stringify(auditPayload));
        res.send(Buffer.from(outBytes));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to sanitize PDF metadata.';
        res.status(400).json({ detail: msg });
      }
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LegalBates full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
