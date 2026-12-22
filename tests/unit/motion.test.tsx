import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { countUpValue, easeOutQuart, staggerDelayMs } from '@/lib/motion';
import { FitRing } from '@/components/jobs/AiPanel';
import { PREFS_INIT_SCRIPT } from '@/components/providers/AppPrefs';

describe('Design 1 motion helpers', () => {
  it('stagger delays step then cap so long lists do not crawl', () => {
    expect(staggerDelayMs(0, 80, 320)).toBe(0);
    expect(staggerDelayMs(1, 80, 320)).toBe(80);
    expect(staggerDelayMs(4, 80, 320)).toBe(320);
    expect(staggerDelayMs(23, 80, 320)).toBe(320);
    // Hero words: 60ms apart, capped at 300ms (~600ms total with 400ms words).
    expect(staggerDelayMs(5, 60, 300)).toBe(300);
    expect(staggerDelayMs(-1, 60, 300)).toBe(0);
  });

  it('count-up eases out and lands exactly on the target', () => {
    expect(countUpValue(0, 92, 0)).toBe(0);
    expect(countUpValue(0, 92, 400)).toBe(86); // easeOutQuart(0.5) = 0.9375
    expect(countUpValue(0, 92, 800)).toBe(92);
    expect(countUpValue(0, 92, 5000)).toBe(92);
    expect(countUpValue(50, 80, 800)).toBe(80);
    expect(countUpValue(80, 50, 800)).toBe(50);
    expect(easeOutQuart(0)).toBe(0);
    expect(easeOutQuart(1)).toBe(1);
    expect(easeOutQuart(2)).toBe(1);
  });

  it('pre-paint script defaults dark, respects stored light', () => {
    expect(PREFS_INIT_SCRIPT).toContain("'light'?'light':'dark'");
    expect(PREFS_INIT_SCRIPT).not.toContain('prefers-color-scheme');
  });
});

describe('FitRing count-up', () => {
  afterEach(() => vi.restoreAllMocks());

  it('reduced motion shows the final score immediately', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: q.includes('prefers-reduced-motion'),
      media: q, addEventListener: () => {}, removeEventListener: () => {},
    }));
    render(<FitRing score={92} size={148} />);
    expect(screen.getByText('92%')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'AI fit score 92 percent' })).toBeTruthy();
  });

  it('aria-label carries the true score while the number counts', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: false, media: q, addEventListener: () => {}, removeEventListener: () => {},
    }));
    render(<FitRing score={92} size={38} />);
    expect(screen.getByRole('img', { name: 'AI fit score 92 percent' })).toBeTruthy();
  });
});
