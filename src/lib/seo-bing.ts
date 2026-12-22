import { SITE_URL } from '@/lib/phase5';

/**
 * Bing / IndexNow SEO helpers. Canonical host stays gethirehunt.dev
 * (SITE_URL in lib/phase5). Both values come from env only — no real
 * verification code or IndexNow key is committed to the repo.
 */

/** Bing Webmaster Tools meta value, or undefined when not configured. */
export function bingSiteVerification(
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  const value = env.NEXT_PUBLIC_BING_SITE_VERIFICATION?.trim();
  return value ? value : undefined;
}

/** IndexNow keys are 8–128 chars of letters, digits and dashes. */
export function isValidIndexNowKey(key: string | null | undefined): key is string {
  return typeof key === 'string' && /^[A-Za-z0-9-]{8,128}$/.test(key);
}

export function indexNowKey(
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  const value = env.INDEXNOW_KEY?.trim();
  return isValidIndexNowKey(value) ? value : undefined;
}

/** Public URL where the key file is served: https://gethirehunt.dev/<key>.txt */
export function indexNowKeyLocation(key: string): string {
  return `${SITE_URL}/${key}.txt`;
}

/** Constant-time-ish compare so the key route does not leak via timing. */
export function indexNowKeyMatches(candidate: string | null, key: string | undefined): boolean {
  if (!candidate || !key || candidate.length !== key.length) return false;
  let diff = 0;
  for (let i = 0; i < key.length; i++) diff |= candidate.charCodeAt(i) ^ key.charCodeAt(i);
  return diff === 0;
}

/** Only canonical-host URLs may be submitted; anything else is dropped. */
export function indexNowPayload(key: string, urls: string[]) {
  const host = new URL(SITE_URL).host;
  const urlList = [...new Set(urls)].filter((u) => {
    try {
      return new URL(u).host === host;
    } catch {
      return false;
    }
  });
  return { host, key, keyLocation: indexNowKeyLocation(key), urlList };
}
