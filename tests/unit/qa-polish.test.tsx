import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { oauthErrorMessage, safeCallbackUrl } from '@/lib/auth-errors';
import { stripJobText } from '@/lib/jobs/trim';
import { AppPrefsProvider, usePrefs } from '@/components/providers/AppPrefs';
import type { Job } from '@/types/job';

const job = (over: Partial<Job>): Job => ({
  id: 'j1', slug: 'sales-exec', title: 'Sales Executive', company: 'Acme', companyType: 'startup',
  location: 'Bengaluru', workMode: 'onsite', experienceLevel: 'junior', specialization: [],
  techStack: ['Excel'], postedAt: new Date().toISOString(), freshnessTag: '24h',
  ghostRiskScore: 0, ghostRiskLevel: 'verified', sourceBoard: 'Adzuna', applyUrl: 'https://x',
  description: 'long text', requirements: ['req'], highlights: ['hi'], ...over,
});

describe('sign-in OAuth errors + callback', () => {
  it('maps known codes, generic for unknown, null when absent', () => {
    expect(oauthErrorMessage('OAuthAccountNotLinked')).toContain('different sign-in method');
    expect(oauthErrorMessage('AccessDenied')).toContain('cancelled');
    expect(oauthErrorMessage('WhateverNew')).toContain('did not complete');
    expect(oauthErrorMessage(null)).toBeNull();
    expect(oauthErrorMessage('')).toBeNull();
  });
  it('only same-site callback paths survive', () => {
    expect(safeCallbackUrl('/resume')).toBe('/resume');
    expect(safeCallbackUrl('/jobs/x?y=1')).toBe('/jobs/x?y=1');
    expect(safeCallbackUrl('//evil.example')).toBe('/tracker');
    expect(safeCallbackUrl('/\\evil.example')).toBe('/tracker');
    expect(safeCallbackUrl('https://evil.example')).toBe('/tracker');
    expect(safeCallbackUrl(null)).toBe('/tracker');
  });
});

describe('payload trim', () => {
  it('strips text fields, keeps card/metrics fields, does not mutate input', () => {
    const input = [job({})];
    const [out] = stripJobText(input);
    expect(out.description).toBe('');
    expect(out.requirements).toEqual([]);
    expect(out.highlights).toEqual([]);
    expect(out.title).toBe('Sales Executive');
    expect(out.techStack).toEqual(['Excel']);
    expect(input[0].description).toBe('long text');
  });
});

function ThemeProbe() {
  const { theme, toggleTheme } = usePrefs();
  return <button onClick={toggleTheme}>{theme}</button>;
}

describe('AppPrefs theme init (no flash)', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.dataset.theme = '';
    document.documentElement.lang = 'en-IN';
    vi.stubGlobal('matchMedia', vi.fn().mockImplementation((q: string) => ({
      matches: false, media: q, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })));
  });

  it('stored dark survives mount and toggle flips from the live value', () => {
    localStorage.setItem('hirehunt_theme', 'dark');
    document.documentElement.dataset.theme = 'dark'; // pre-paint script result
    render(<AppPrefsProvider><ThemeProbe /></AppPrefsProvider>);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(screen.getByRole('button')).toHaveTextContent('light');
    act(() => { screen.getByRole('button').click(); });
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('hirehunt_theme')).toBe('light');
  });

  it('no stored choice defaults to light sandy', () => {
    render(<AppPrefsProvider><ThemeProbe /></AppPrefsProvider>);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(screen.getByRole('button')).toHaveTextContent('light');
  });

  it('stored light survives mount (preference respected over light default)', () => {
    localStorage.setItem('hirehunt_theme', 'light');
    document.documentElement.dataset.theme = 'light'; // pre-paint script result
    render(<AppPrefsProvider><ThemeProbe /></AppPrefsProvider>);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(screen.getByRole('button')).toHaveTextContent('light');
  });
});
