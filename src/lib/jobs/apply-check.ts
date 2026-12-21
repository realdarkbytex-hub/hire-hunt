/**
 * Server-side probe to detect dead external company career Apply links (HTTP 404/410).
 * Uses a short timeout so slow third-party servers never block page rendering.
 */
export async function checkApplyUrlIs404(applyUrl: string): Promise<boolean> {
  if (!applyUrl) return false;

  let parsed: URL;
  try {
    parsed = new URL(applyUrl);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return false;
  }

  const isLocalHost =
    parsed.hostname === 'localhost' ||
    parsed.hostname === '127.0.0.1' ||
    parsed.hostname === '::1';
  if (isLocalHost) {
    return false;
  }

  try {
    let response = await fetch(parsed.toString(), {
      method: 'HEAD',
      redirect: 'follow',
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
    });

    if (response.status === 405) {
      response = await fetch(parsed.toString(), {
        method: 'GET',
        redirect: 'follow',
        cache: 'no-store',
        signal: AbortSignal.timeout(2500),
      });
    }

    return response.status === 404 || response.status === 410;
  } catch {
    // Do not falsely mark open jobs as filled on network timeout/DNS failure
    return false;
  }
}
