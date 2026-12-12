/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * IndexNow client and payload builder for notifying Bing, Yandex, Naver, Seznam,
 * and Yep immediately when canonical LegalBates routes are published or updated.
 */

import { INDEXABLE_CANONICAL_SITEMAP_ROUTES } from '../data/seoRoutesRegistry';

export const INDEXNOW_HOST = 'www.legalbates.com';
export const INDEXNOW_KEY = 'legalbates-indexnow-20261211';
export const INDEXNOW_KEY_FILENAME = `${INDEXNOW_KEY}.txt`;
export const INDEXNOW_KEY_LOCATION = `https://${INDEXNOW_HOST}/${INDEXNOW_KEY_FILENAME}`;
export const INDEXNOW_API_ENDPOINT = 'https://api.indexnow.org/indexnow';

export interface IndexNowPayload {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
}

export interface IndexNowSubmitResult {
  ok: boolean;
  status: number;
  submittedCount: number;
  endpoint: string;
  message: string;
}

export function getCanonicalIndexNowUrls(): string[] {
  return Array.from(new Set(INDEXABLE_CANONICAL_SITEMAP_ROUTES)).map((route) =>
    route === '/' ? `https://${INDEXNOW_HOST}/` : `https://${INDEXNOW_HOST}${route}`
  );
}

export function buildIndexNowPayload(candidateUrls?: string[]): IndexNowPayload {
  const canonicalUrls = getCanonicalIndexNowUrls();
  const allowedSet = new Set(canonicalUrls);

  let urlList: string[];
  if (!candidateUrls || candidateUrls.length === 0) {
    urlList = canonicalUrls;
  } else {
    urlList = Array.from(
      new Set(
        candidateUrls
          .map((u) => u.trim())
          .filter((u) => allowedSet.has(u))
      )
    );
    if (urlList.length === 0) {
      throw new Error('No valid canonical LegalBates URLs provided for IndexNow submission.');
    }
  }

  return {
    host: INDEXNOW_HOST,
    key: INDEXNOW_KEY,
    keyLocation: INDEXNOW_KEY_LOCATION,
    urlList: urlList.slice(0, 10000),
  };
}

export async function submitIndexNowBatch(
  candidateUrls?: string[],
  fetchImpl: typeof fetch = fetch
): Promise<IndexNowSubmitResult> {
  const payload = buildIndexNowPayload(candidateUrls);
  const response = await fetchImpl(INDEXNOW_API_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  const bodyText = await response.text().catch(() => '');
  return {
    ok: response.ok,
    status: response.status,
    submittedCount: payload.urlList.length,
    endpoint: INDEXNOW_API_ENDPOINT,
    message: bodyText || response.statusText || (response.ok ? 'Accepted' : 'Failed'),
  };
}
