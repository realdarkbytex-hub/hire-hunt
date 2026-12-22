/**
 * Founder-only gate for /admin. Fail-closed: if FOUNDER_EMAIL is unset or
 * empty, nobody is the founder (the page 404s for everyone, including a
 * signed-in user) rather than accidentally opening stats to all accounts.
 * Server-side only — FOUNDER_EMAIL must never be NEXT_PUBLIC_*.
 */
export function isFounder(
  email: string | null | undefined,
  founderEmail: string | undefined = process.env.FOUNDER_EMAIL,
): boolean {
  const founder = founderEmail?.trim().toLowerCase();
  if (!founder || !email) return false;
  return email.trim().toLowerCase() === founder;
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
