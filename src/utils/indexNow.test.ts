import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildIndexNowPayload,
  getCanonicalIndexNowUrls,
  INDEXNOW_API_ENDPOINT,
  INDEXNOW_HOST,
  INDEXNOW_KEY,
  INDEXNOW_KEY_FILENAME,
  INDEXNOW_KEY_LOCATION,
  submitIndexNowBatch,
} from './indexNow';
import { INDEXABLE_CANONICAL_SITEMAP_ROUTES } from '../data/seoRoutesRegistry';

test('IndexNow verification key file matches INDEXNOW_KEY and follows protocol format', () => {
  assert.match(INDEXNOW_KEY, /^[a-zA-Z0-9-]{8,128}$/);
  const keyPath = path.resolve(process.cwd(), 'public', INDEXNOW_KEY_FILENAME);
  assert.equal(fs.existsSync(keyPath), true, `Expected ${INDEXNOW_KEY_FILENAME} in public/`);
  const fileContents = fs.readFileSync(keyPath, 'utf-8').trim();
  assert.equal(fileContents, INDEXNOW_KEY);
});

test('buildIndexNowPayload emits all canonical sitemap URLs and rejects unallowed hosts', () => {
  const payload = buildIndexNowPayload();
  assert.equal(payload.host, INDEXNOW_HOST);
  assert.equal(payload.key, INDEXNOW_KEY);
  assert.equal(payload.keyLocation, INDEXNOW_KEY_LOCATION);
  assert.equal(payload.urlList.length, INDEXABLE_CANONICAL_SITEMAP_ROUTES.length);
  assert.ok(payload.urlList.includes('https://www.legalbates.com/'));
  assert.ok(payload.urlList.includes('https://www.legalbates.com/bates-stamp-pdf'));
  assert.ok(payload.urlList.includes('https://www.legalbates.com/terms'));

  const subset = buildIndexNowPayload([
    'https://www.legalbates.com/',
    'https://evil.example.com/phishing',
    'https://www.legalbates.com/redact-pdf',
  ]);
  assert.deepEqual(subset.urlList, [
    'https://www.legalbates.com/',
    'https://www.legalbates.com/redact-pdf',
  ]);

  assert.throws(() => buildIndexNowPayload(['https://evil.example.com/only-external']), /No valid canonical/);
});

test('submitIndexNowBatch sends valid POST JSON payload to IndexNow API', async () => {
  let capturedUrl = '';
  let capturedBody = '';
  let capturedMethod = '';

  const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedMethod = init?.method || '';
    capturedBody = String(init?.body || '');
    return new Response('', { status: 200, statusText: 'OK' });
  }) as typeof fetch;

  const result = await submitIndexNowBatch(undefined, mockFetch);
  assert.equal(result.ok, true);
  assert.equal(result.status, 200);
  assert.equal(result.submittedCount, getCanonicalIndexNowUrls().length);
  assert.equal(capturedUrl, INDEXNOW_API_ENDPOINT);
  assert.equal(capturedMethod, 'POST');
  const parsed = JSON.parse(capturedBody);
  assert.equal(parsed.host, INDEXNOW_HOST);
  assert.equal(parsed.key, INDEXNOW_KEY);
  assert.equal(parsed.keyLocation, INDEXNOW_KEY_LOCATION);
  assert.equal(parsed.urlList.length, INDEXABLE_CANONICAL_SITEMAP_ROUTES.length);
});
