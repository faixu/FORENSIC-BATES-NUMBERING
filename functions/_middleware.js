const AGENT_LINK_HEADER =
  '</llms.txt>; rel="llms-txt"; type="text/plain", </index.md>; rel="alternate"; type="text/markdown", </.well-known/mcp/server-card.json>; rel="service-desc"; type="application/json"';

const VALID_SPA_PATHS = new Set([
  '/',
  '/index.html',
  '/bates-stamp-pdf',
  '/redact-pdf',
  '/sanitize-pdf-metadata',
  '/court-exhibits',
  '/discovery-productions',
  '/redact-ssn-pii',
  '/confidential-stamps',
  '/financial-redaction',
  '/hipaa-medical-records',
  '/guides',
  '/about',
  '/privacy',
  '/terms',
  '/contact',
]);

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const rawPath = url.pathname;
  const normalizedPath = rawPath.length > 1 ? rawPath.replace(/\/+$/, '').toLowerCase() : '/';
  const accept = (request.headers.get('accept') || '').toLowerCase();

  // Serve Markdown representation when an agent requests Accept: text/markdown
  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    VALID_SPA_PATHS.has(normalizedPath) &&
    (accept.includes('text/markdown') || accept.includes('text/x-markdown'))
  ) {
    const mdUrl = new URL('/index.md', request.url);
    const mdRes = await env.ASSETS.fetch(new Request(mdUrl.toString(), request));
    const headers = new Headers(mdRes.headers);
    headers.set('Content-Type', 'text/markdown; charset=utf-8');
    headers.set('Link', AGENT_LINK_HEADER);
    headers.set('Vary', 'Accept');
    return new Response(mdRes.body, {
      status: 200,
      headers,
    });
  }

  const response = await next();
  const headers = new Headers(response.headers);
  if (!headers.has('Link')) {
    headers.set('Link', AGENT_LINK_HEADER);
  }
  headers.set('Vary', 'Accept');

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
