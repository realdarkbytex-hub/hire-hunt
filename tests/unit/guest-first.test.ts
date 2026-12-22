import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function read(path: string) {
  return readFileSync(path, 'utf8');
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

describe('guest-first: no sign-in wall anywhere', () => {
  it('proxy never redirects guests to sign-in', () => {
    const proxy = read('src/proxy.ts');
    expect(proxy).not.toContain("'/profile");
    expect(proxy).not.toContain('!isLoggedIn');
    expect(proxy).toContain("matcher: ['/sign-in']");
  });

  it('profile renders a guest view instead of redirecting', () => {
    const profile = read('src/app/profile/page.tsx');
    expect(profile).not.toContain('redirect(');
    expect(profile).toContain('<GuestProfile />');
    const guest = read('src/app/profile/GuestProfile.tsx');
    expect(guest).toContain('Everything works without an account');
    expect(guest).toContain('Sign in only if you want');
  });

  it('no page or component redirects to sign-in on open', () => {
    const offenders = walk('src/app')
      .concat(walk('src/components'))
      .filter((f) => /\.(tsx|ts)$/.test(f))
      .filter((f) => /redirect\([^)]*sign-in/.test(read(f)));
    expect(offenders).toEqual([]);
  });

  it('guest-usable routes have no auth gate in their page', () => {
    for (const route of [
      'src/app/page.tsx',
      'src/app/resume/page.tsx',
      'src/app/alerts/page.tsx',
      'src/app/tracker/page.tsx',
      'src/app/dashboard/page.tsx',
      'src/app/companies/page.tsx',
      'src/app/salary/page.tsx',
      'src/app/interview/page.tsx',
      'src/app/collections/page.tsx',
    ]) {
      const page = read(route);
      expect(page, route).not.toContain("redirect('/sign-in");
      expect(page, route).not.toContain('auth()');
    }
  });

  it('header sign-in is a subtle ghost, not a filled CTA', () => {
    const menu = read('src/components/auth/UserMenu.tsx');
    expect(menu).not.toContain('bg-[var(--color-emerald-mint)]');
    expect(menu).not.toContain('bg-[var(--color-primary-action)]');
  });

  it('sign-in wording sells sync benefit, never a gate', () => {
    const tracker = read('src/components/jobs/ApplicationTracker.tsx');
    expect(tracker).toContain('optional: sign in to sync');
    expect(tracker).not.toContain('sign in to sync to PostgreSQL');
  });
});
