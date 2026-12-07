/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useRef, useState } from 'react';
import { toJpeg, toPng } from 'html-to-image';
import { CheckCircle2, Code2, Download, Monitor, Smartphone, Tablet } from 'lucide-react';
import { formatFileSize } from './imageProcessingUtils';

interface ViewportPreset {
  id: 'desktop' | 'tablet' | 'mobile' | 'social';
  label: string;
  width: number;
  height?: number;
}

const VIEWPORT_PRESETS: ViewportPreset[] = [
  { id: 'social', label: 'Social Card 1200×630', width: 1200, height: 630 },
  { id: 'desktop', label: 'Desktop 1200px', width: 1200 },
  { id: 'tablet', label: 'Tablet 768px', width: 768 },
  { id: 'mobile', label: 'Mobile 375px', width: 375 },
];

const STARTER_TEMPLATES: Record<string, { label: string; html: string; css: string; preset: ViewportPreset['id'] }> = {
  socialCard: {
    label: 'Social OG Card',
    preset: 'social',
    html: `<div class="card">
  <div class="kicker">ZERO-UPLOAD BROWSER SUITE</div>
  <h1>Client-Side Image &amp; Document Tools</h1>
  <p>Process photos, PDFs, and graphics 100% locally in your browser with instant PNG, JPG, and ZIP export.</p>
  <div class="meta">
    <span>legalbates.com</span>
    <span>·</span>
    <span>HTML5 Canvas Engine</span>
  </div>
</div>`,
    css: `.card {
  width: 100%;
  height: 100%;
  min-height: 540px;
  box-sizing: border-box;
  padding: 64px;
  background: #ffffff;
  border: 2px solid #e2e8f0;
  font-family: "Plus Jakarta Sans", system-ui, sans-serif;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.kicker {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #2563eb;
}
h1 {
  font-size: 56px;
  line-height: 1.1;
  color: #0f172a;
  margin: 18px 0 16px;
  letter-spacing: -0.025em;
}
p {
  font-size: 24px;
  line-height: 1.5;
  color: #475569;
  max-width: 820px;
  margin: 0;
}
.meta {
  display: flex;
  gap: 14px;
  font-size: 18px;
  font-weight: 600;
  color: #0f172a;
  padding-top: 28px;
  border-top: 1px solid #e2e8f0;
}`,
  },
  summaryCard: {
    label: 'Case Summary Sheet',
    preset: 'tablet',
    html: `<div class="sheet">
  <div class="header">
    <h2>Exhibit Cover Summary</h2>
    <span class="tag">EXHIBIT A-01</span>
  </div>
  <table>
    <tr><th>Matter Reference</th><td>Apex Holdings v. Northstar LLC</td></tr>
    <tr><th>Production Range</th><td>PROD-0000101 — PROD-0000248</td></tr>
    <tr><th>Verification Status</th><td>Metadata Sanitized · Local Export</td></tr>
  </table>
</div>`,
    css: `.sheet {
  padding: 40px;
  background: #ffffff;
  font-family: system-ui, sans-serif;
  color: #0f172a;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 2px solid #0f172a;
  padding-bottom: 16px;
  margin-bottom: 24px;
}
h2 { margin: 0; font-size: 26px; }
.tag {
  font-family: monospace;
  font-size: 14px;
  font-weight: 700;
  color: #2563eb;
}
table { width: 100%; border-collapse: collapse; font-size: 16px; }
th, td {
  text-align: left;
  padding: 14px 12px;
  border-bottom: 1px solid #e2e8f0;
}
th { color: #64748b; width: 38%; font-weight: 600; }`,
  },
  mobilePromo: {
    label: 'Mobile Metric Card',
    preset: 'mobile',
    html: `<div class="mob">
  <div class="eyebrow">MONTHLY SNAPSHOT</div>
  <div class="metric">100% Local</div>
  <p class="desc">Zero cloud storage fees. Instant high-resolution PNG and JPG exports straight from HTML &amp; CSS.</p>
  <div class="btn">Ready to Share</div>
</div>`,
    css: `.mob {
  padding: 32px 24px;
  background: #f8fafc;
  font-family: system-ui, sans-serif;
  color: #0f172a;
}
.eyebrow {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #2563eb;
}
.metric {
  font-size: 40px;
  font-weight: 800;
  margin: 10px 0 8px;
}
.desc {
  font-size: 15px;
  line-height: 1.5;
  color: #475569;
  margin: 0 0 24px;
}
.btn {
  display: inline-block;
  padding: 10px 18px;
  border-radius: 8px;
  background: #2563eb;
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
}`,
  },
};

/**
 * Strips script tags, iframe/object tags, and inline JS event handlers so user-authored
 * HTML previews render safely inside the browser without executing untrusted scripts.
 */
function sanitizePreviewHtml(rawHtml: string): string {
  return rawHtml
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<(iframe|object|embed|link|meta)[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');
}

function scopePreviewCss(rawCss: string, scopeSelector: string): string {
  // Lightweight scoping so preview CSS stays cleanly contained inside the render surface
  return rawCss.replace(/(^|\})\s*([^{}@]+)\{/g, (match, prefix, selectorGroup) => {
    const trimmed = String(selectorGroup).trim();
    if (!trimmed || trimmed.startsWith('@') || trimmed.startsWith('from') || trimmed.startsWith('to')) {
      return match;
    }
    const scoped = trimmed
      .split(',')
      .map((s) => `${scopeSelector} ${s.trim()}`)
      .join(', ');
    return `${prefix}\n${scoped} {`;
  });
}

export const HtmlToImageTool: React.FC = () => {
  const [htmlCode, setHtmlCode] = useState(STARTER_TEMPLATES.socialCard.html);
  const [cssCode, setCssCode] = useState(STARTER_TEMPLATES.socialCard.css);
  const [viewportId, setViewportId] = useState<ViewportPreset['id']>('social');
  const [outputFormat, setOutputFormat] = useState<'png' | 'jpg'>('png');
  const [pixelRatio, setPixelRatio] = useState<1 | 2>(2);
  const [jpgQuality, setJpgQuality] = useState(92);
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [isExporting, setIsExporting] = useState(false);
  const [lastExportInfo, setLastExportInfo] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const captureRef = useRef<HTMLDivElement | null>(null);
  const activePreset = VIEWPORT_PRESETS.find((v) => v.id === viewportId) || VIEWPORT_PRESETS[0];

  const safeHtml = useMemo(() => sanitizePreviewHtml(htmlCode), [htmlCode]);
  const scopedCss = useMemo(() => scopePreviewCss(cssCode, '#html-to-image-capture-surface'), [cssCode]);

  const previewScale = useMemo(() => {
    if (activePreset.width >= 1200) return 0.52;
    if (activePreset.width >= 768) return 0.72;
    return 1;
  }, [activePreset.width]);

  const handleExport = async () => {
    const node = captureRef.current;
    if (!node) return;
    setIsExporting(true);
    setErrorMsg(null);
    setLastExportInfo(null);

    try {
      const options = {
        backgroundColor: bgColor,
        pixelRatio,
        width: activePreset.width,
        height: activePreset.height || node.scrollHeight,
        style: {
          transform: 'scale(1)',
          transformOrigin: 'top left',
        },
        cacheBust: true,
      };

      const dataUrl =
        outputFormat === 'jpg'
          ? await toJpeg(node, { ...options, quality: jpgQuality / 100 })
          : await toPng(node, options);

      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const fileName = `html_render_${activePreset.id}_${activePreset.width}px.${outputFormat}`;

      const link = document.createElement('a');
      link.download = fileName;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setLastExportInfo(
        `Exported ${fileName} (${activePreset.width * pixelRatio}×${
          (activePreset.height || node.scrollHeight) * pixelRatio
        }px · ${formatFileSize(blob.size)}).`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to render HTML to image. Check for blocked cross-origin external images.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Templates + Viewport Presets + Export Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Starter Templates:</span>
          {Object.entries(STARTER_TEMPLATES).map(([key, tpl]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setHtmlCode(tpl.html);
                setCssCode(tpl.css);
                setViewportId(tpl.preset);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-slate-200 hover:border-[#2563EB] text-xs font-semibold text-[#0F172A] transition-colors whitespace-nowrap"
            >
              {tpl.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
          {VIEWPORT_PRESETS.map((vp) => (
            <button
              key={vp.id}
              type="button"
              onClick={() => setViewportId(vp.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                viewportId === vp.id
                  ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              {vp.id === 'mobile' ? (
                <Smartphone className="w-3.5 h-3.5" />
              ) : vp.id === 'tablet' ? (
                <Tablet className="w-3.5 h-3.5" />
              ) : (
                <Monitor className="w-3.5 h-3.5" />
              )}
              <span>{vp.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Split-Pane Editor (Left) + Live Rendered Preview (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: HTML + CSS Editors */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="html-editor" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                <Code2 className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>HTML Markup</span>
              </label>
              <span className="text-[11px] text-slate-400">Live synced</span>
            </div>
            <textarea
              id="html-editor"
              value={htmlCode}
              onChange={(e) => setHtmlCode(e.target.value)}
              rows={9}
              spellCheck={false}
              className="w-full p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 font-mono text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="css-editor" className="text-xs font-bold text-[#0F172A]">
                CSS Styles
              </label>
              <span className="text-[11px] text-slate-400">Scoped to preview</span>
            </div>
            <textarea
              id="css-editor"
              value={cssCode}
              onChange={(e) => setCssCode(e.target.value)}
              rows={10}
              spellCheck={false}
              className="w-full p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 font-mono text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:bg-white"
            />
          </div>
        </div>

        {/* Right: Live Rendered Preview & Export Panel */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">Live Rendered Preview</h2>
              <p className="text-xs text-slate-500 tabular-nums">
                Viewport: {activePreset.width}px
                {activePreset.height ? ` × ${activePreset.height}px` : ' (auto height)'} · Export scale {pixelRatio}x
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <span>Backdrop</span>
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="w-6 h-6 rounded border border-slate-300 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Scaled Preview Frame */}
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 overflow-auto min-h-[380px] flex items-start justify-center">
            <div
              style={{
                width: `${activePreset.width * previewScale}px`,
                minHeight: activePreset.height ? `${activePreset.height * previewScale}px` : undefined,
              }}
            >
              <style>{scopedCss}</style>
              <div
                id="html-to-image-capture-surface"
                ref={captureRef}
                style={{
                  width: `${activePreset.width}px`,
                  height: activePreset.height ? `${activePreset.height}px` : 'auto',
                  backgroundColor: bgColor,
                  transform: `scale(${previewScale})`,
                  transformOrigin: 'top left',
                  overflow: 'hidden',
                }}
                className="shadow-sm border border-slate-200"
                dangerouslySetInnerHTML={{ __html: safeHtml }}
              />
            </div>
          </div>

          {/* Export Settings & Action */}
          <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Format</label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
                {(['png', 'jpg'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setOutputFormat(fmt)}
                    className={`py-1.5 rounded-md text-xs font-semibold uppercase ${
                      outputFormat === fmt
                        ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                        : 'text-slate-600'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                {outputFormat === 'jpg' ? `JPG Quality (${jpgQuality}%)` : 'Pixel Density'}
              </label>
              {outputFormat === 'jpg' ? (
                <input
                  type="range"
                  min={50}
                  max={100}
                  value={jpgQuality}
                  onChange={(e) => setJpgQuality(Number(e.target.value))}
                  className="w-full accent-[#2563EB] mt-2"
                />
              ) : (
                <div className="grid grid-cols-2 gap-1 p-1 bg-[#F8FAFC] border border-slate-200 rounded-lg">
                  {([1, 2] as const).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setPixelRatio(ratio)}
                      className={`py-1.5 rounded-md text-xs font-semibold ${
                        pixelRatio === ratio
                          ? 'bg-white text-[#2563EB] shadow-2xs border border-slate-200'
                          : 'text-slate-600'
                      }`}
                    >
                      {ratio}x {ratio === 2 ? 'Retina' : 'Std'}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={isExporting}
              onClick={handleExport}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>{isExporting ? 'Rendering...' : `Download ${outputFormat.toUpperCase()}`}</span>
            </button>
          </div>

          {errorMsg && (
            <div role="alert" className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          {lastExportInfo && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs text-slate-700">
              <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0" />
              <span>{lastExportInfo}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
