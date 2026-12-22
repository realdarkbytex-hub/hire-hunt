#!/usr/bin/env node
/**
 * Submit changed URLs to IndexNow (Bing/Yandex/...).
 * Usage:
 *   INDEXNOW_KEY=<key> npm run seo:indexnow -- [--dry-run] [url ...]
 * With no URLs, the main public pages are submitted. Only
 * gethirehunt.dev URLs are accepted. The key is read from env and
 * never printed. See docs/seo-bing-indexnow.md.
 */
const HOST = 'gethirehunt.dev';
const DEFAULT_URLS = [
  `https://${HOST}/`,
  `https://${HOST}/collections`,
  `https://${HOST}/companies`,
  `https://${HOST}/salary`,
  `https://${HOST}/industry`,
];

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const urls = args.filter((a) => a !== '--dry-run');
const key = (process.env.INDEXNOW_KEY || '').trim();

if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) {
  console.error('INDEXNOW_KEY is missing or invalid (8-128 letters/digits/dashes). See docs/seo-bing-indexnow.md');
  process.exit(1);
}

const urlList = [...new Set(urls.length ? urls : DEFAULT_URLS)].filter((u) => {
  try {
    return new URL(u).host === HOST;
  } catch {
    return false;
  }
});
if (!urlList.length) {
  console.error(`No ${HOST} URLs to submit.`);
  process.exit(1);
}

const payload = { host: HOST, key, keyLocation: `https://${HOST}/${key}.txt`, urlList };

if (dryRun) {
  console.log(JSON.stringify({ ...payload, key: '<redacted>', keyLocation: `https://${HOST}/<key>.txt` }, null, 2));
  process.exit(0);
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});
console.log(`IndexNow: HTTP ${res.status} for ${urlList.length} URL(s)`);
if (!res.ok && res.status !== 202) process.exit(1);
