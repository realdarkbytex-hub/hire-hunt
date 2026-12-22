import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { founderEmails, isFounder, normalizeEmail, signupsByDay } from '@/lib/founder';

describe('founder guard (/admin)', () => {
  it('allows only the exact FOUNDER_EMAIL, case/space-insensitive', () => {
    expect(isFounder('boss@example.com', 'boss@example.com')).toBe(true);
    expect(isFounder(' Boss@Example.com ', 'boss@example.com')).toBe(true);
    expect(isFounder('other@example.com', 'boss@example.com')).toBe(false);
    expect(isFounder('boss@example.com.evil.com', 'boss@example.com')).toBe(false);
  });
  it('fails closed when env unset/empty or no session email', () => {
    expect(isFounder('boss@example.com', undefined)).toBe(false);
    expect(isFounder('boss@example.com', '')).toBe(false);
    expect(isFounder('boss@example.com', '   ')).toBe(false);
    expect(isFounder(null, 'boss@example.com')).toBe(false);
    expect(isFounder(undefined, 'boss@example.com')).toBe(false);
    expect(isFounder('', 'boss@example.com')).toBe(false);
  });
  it('/admin checks the session server-side and 404s everyone else', () => {
    const page = readFileSync('src/app/admin/page.tsx', 'utf8');
    expect(page).toContain('await auth()');
    expect(page).toContain('isFounder(session?.user?.email)');
    expect(page).toContain('notFound()');
    expect(page).toContain('index: false');
    // No client-side gate / leaked founder email.
    expect(page).not.toContain("'use client'");
    expect(page).not.toContain('NEXT_PUBLIC');
  });
  it('tolerates quoted/whitespace env values and allowlists', () => {
    expect(normalizeEmail(' "Boss@Example.com"\n')).toBe('boss@example.com');
    expect(isFounder('boss@example.com', '"boss@example.com"')).toBe(true);
    expect(isFounder('boss@example.com', "'boss@example.com'")).toBe(true);
    expect(founderEmails({ FOUNDER_EMAILS: 'a@x.com, b@y.com;c@z.com' })).toEqual([
      'a@x.com',
      'b@y.com',
      'c@z.com',
    ]);
    expect(founderEmails({ FOUNDER_EMAIL: 'a@x.com', FOUNDER_EMAILS: 'a@x.com,b@y.com' })).toEqual([
      'a@x.com',
      'b@y.com',
    ]);
    expect(founderEmails({})).toEqual([]);
    expect(founderEmails({ FOUNDER_EMAIL: 'not-an-email' })).toEqual([]);
  });
  it('/admin falls back to DB email lookup by session user id', () => {
    const page = readFileSync('src/app/admin/page.tsx', 'utf8');
    expect(page).toContain('session?.user?.id');
    expect(page).toContain('prisma.user.findUnique');
    expect(page).toContain('isFounder(account?.email)');
    const authConfig = readFileSync('src/auth.config.ts', 'utf8');
    expect(authConfig).toContain('token.email = user.email');
    expect(authConfig).toContain('session.user.email = token.email');
  });
  it('buckets signups by UTC day over the window', () => {
    const now = new Date('2026-12-22T10:00:00Z');
    const rows = signupsByDay(
      [
        new Date('2026-12-22T01:00:00Z'),
        new Date('2026-12-22T23:00:00Z'),
        new Date('2026-12-21T12:00:00Z'),
        new Date('2026-11-01T12:00:00Z'),
      ],
      14,
      now,
    );
    expect(rows).toHaveLength(14);
    expect(rows.at(-1)).toEqual({ day: '2026-12-22', count: 2 });
    expect(rows.at(-2)).toEqual({ day: '2026-12-21', count: 1 });
    expect(rows[0]).toEqual({ day: '2026-12-09', count: 0 });
  });
});
