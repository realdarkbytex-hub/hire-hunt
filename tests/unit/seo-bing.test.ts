import { describe, expect, it, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  bingSiteVerification, indexNowKey, indexNowKeyLocation,
  indexNowKeyMatches, indexNowPayload, isValidIndexNowKey,
} from '@/lib/seo-bing';
import { GET } from '@/app/api/indexnow-key/route';
import nextConfig from '../../next.config';

const KEY = 'test-key-12345678';

afterEach(() => { delete process.env.INDEXNOW_KEY; });

describe('Bing verification meta (env placeholder)', () => {
  it('blank/unset env means no meta; set env is used verbatim', () => {
    expect(bingSiteVerification({})).toBeUndefined();
    expect(bingSiteVerification({ NEXT_PUBLIC_BING_SITE_VERIFICATION: '  ' })).toBeUndefined();
    expect(bingSiteVerification({ NEXT_PUBLIC_BING_SITE_VERIFICATION: ' abc123 ' })).toBe('abc123');
  });
  it('layout wires msvalidate.01 from env, canonical host unchanged', () => {
    const layout = readFileSync('src/app/layout.tsx', 'utf8');
    expect(layout).toContain("'msvalidate.01'");
    expect(layout).toContain('bingSiteVerification()');
    expect(layout).toContain("metadataBase: new URL('https://gethirehunt.dev')");
    const envExample = readFileSync('.env.example', 'utf8');
    expect(envExample).toContain('NEXT_PUBLIC_BING_SITE_VERIFICATION=\n');
    expect(envExample).toContain('INDEXNOW_KEY=\n');
  });
});

describe('IndexNow key', () => {
  it('validates key shape and env', () => {
    expect(isValidIndexNowKey(KEY)).toBe(true);
    expect(isValidIndexNowKey('short')).toBe(false);
    expect(isValidIndexNowKey('has spaces in it!')).toBe(false);
    expect(isValidIndexNowKey(null)).toBe(false);
    expect(indexNowKey({ INDEXNOW_KEY: KEY })).toBe(KEY);
    expect(indexNowKey({ INDEXNOW_KEY: 'nope!' })).toBeUndefined();
    expect(indexNowKeyLocation(KEY)).toBe(`https://gethirehunt.dev/${KEY}.txt`);
  });

  it('key route serves only the exact env key at /<key>.txt', async () => {
    process.env.INDEXNOW_KEY = KEY;
    const ok = GET(new Request(`https://gethirehunt.dev/api/indexnow-key?key=${KEY}`));
    expect(ok.status).toBe(200);
    expect(ok.headers.get('content-type')).toContain('text/plain');
    expect(await ok.text()).toBe(KEY);

    const wrong = GET(new Request('https://gethirehunt.dev/api/indexnow-key?key=wrong-key-12345'));
    expect(wrong.status).toBe(404);
    expect(await wrong.text()).not.toContain('wrong-key');

    delete process.env.INDEXNOW_KEY;
    expect(GET(new Request(`https://gethirehunt.dev/api/indexnow-key?key=${KEY}`)).status).toBe(404);
    expect(indexNowKeyMatches(KEY, KEY)).toBe(true);
    expect(indexNowKeyMatches(KEY, undefined)).toBe(false);
  });

  it('next.config rewrites /<key>.txt to the key route', async () => {
    const rewrites = await nextConfig.rewrites!();
    const list = Array.isArray(rewrites) ? rewrites : rewrites.afterFiles ?? [];
    expect(list).toContainEqual({
      source: '/:key([A-Za-z0-9-]{8,128}).txt',
      destination: '/api/indexnow-key?key=:key',
    });
  });

  it('payload keeps only canonical-host URLs, deduped', () => {
    const p = indexNowPayload(KEY, [
      'https://gethirehunt.dev/jobs/a',
      'https://gethirehunt.dev/jobs/a',
      'https://evil.example/jobs/a',
      'not a url',
    ]);
    expect(p.host).toBe('gethirehunt.dev');
    expect(p.keyLocation).toBe(`https://gethirehunt.dev/${KEY}.txt`);
    expect(p.urlList).toEqual(['https://gethirehunt.dev/jobs/a']);
  });

  it('submit script + sitemap docs exist, no real key committed', () => {
    const script = readFileSync('scripts/indexnow-submit.mjs', 'utf8');
    expect(script).toContain('api.indexnow.org/indexnow');
    expect(script).toContain('process.env.INDEXNOW_KEY');
    const docs = readFileSync('docs/seo-bing-indexnow.md', 'utf8');
    expect(docs).toContain('https://gethirehunt.dev/sitemap.xml');
    expect(docs).toContain('Bing Webmaster Tools');
    expect(docs).toContain('seo:indexnow');
  });
});
