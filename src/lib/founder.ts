/**
 * Founder-only gate for /admin. Fail-closed: if no founder allowlist is
 * configured, nobody is the founder (the page 404s for everyone, including a
 * signed-in user) rather than accidentally opening stats to all accounts.
 * Server-side only — FOUNDER_EMAIL(S) must never be NEXT_PUBLIC_*.
 *
 * Allowlist sources (either or both):
 *   FOUNDER_EMAIL   single address
 *   FOUNDER_EMAILS  comma/semicolon/space separated addresses
 * Values are normalised defensively: surrounding quotes (a common result of
 * `vercel env add` via shell piping), whitespace and case are ignored.
 */
export function normalizeEmail(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim()
    .toLowerCase();
}

export function founderEmails(
  env: Record<string, string | undefined> = process.env,
): string[] {
  const raw = [env.FOUNDER_EMAIL, env.FOUNDER_EMAILS]
    .filter(Boolean)
    .join(',');
  return [
    ...new Set(
      raw
        .split(/[,;\s]+/)
        .map(normalizeEmail)
        .filter((e) => e.includes('@')),
    ),
  ];
}

export function isFounder(
  email: string | null | undefined,
  founderEmail?: string,
): boolean {
  const candidate = normalizeEmail(email);
  if (!candidate) return false;
  // Explicit argument (tests / callers) wins; otherwise read the env allowlist.
  const allowlist =
    founderEmail !== undefined
      ? founderEmails({ FOUNDER_EMAIL: founderEmail })
      : founderEmails();
  if (allowlist.length === 0) return false;
  return allowlist.includes(candidate);
}

/** Bucket signup timestamps into the last `days` UTC calendar days, oldest first. */
export function signupsByDay(
  createdAts: Date[],
  days = 14,
  now = new Date(),
): { day: string; count: number }[] {
  const counts = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    counts.set(d.toISOString().slice(0, 10), 0);
  }
  for (const at of createdAts) {
    const key = at.toISOString().slice(0, 10);
    if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].map(([day, count]) => ({ day, count }));
}
