import { indexNowKey, indexNowKeyMatches } from '@/lib/seo-bing';

export const dynamic = 'force-dynamic';

/**
 * IndexNow key file, reached as /<key>.txt via the rewrite in
 * next.config.ts. Serves the key only when the requested name exactly
 * matches INDEXNOW_KEY; every other .txt name is a plain 404 and the
 * requested value is never reflected back.
 */
export function GET(request: Request): Response {
  const key = indexNowKey();
  const candidate = new URL(request.url).searchParams.get('key');
  if (!indexNowKeyMatches(candidate, key)) {
    return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain' } });
  }
  return new Response(key, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
