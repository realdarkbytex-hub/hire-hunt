import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { Reveal } from '@/components/ui/Reveal';

describe('ui-motion', () => {
  afterEach(() => vi.restoreAllMocks());

  it('scroll reveal shows content immediately under reduced motion', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: q.includes('prefers-reduced-motion'),
      media: q, addEventListener: () => {}, removeEventListener: () => {},
    }));
    render(<Reveal><p>Collections</p></Reveal>);
    expect(screen.getByText('Collections')).toBeTruthy();
  });

  it('css motion is transform/opacity only with reduced-motion kill switch', () => {
    const css = readFileSync('src/app/globals.css', 'utf8');
    expect(css).toContain('@keyframes hh-fade-up{from{opacity:0;transform:');
    expect(css).toContain('.hh-hero-word{display:inline-block;animation:hh-fade-up');
    expect(css).toContain('.hh-chip-pop{animation:hh-fade-up');
    expect(css).toContain('.hh-glass-search:focus-within');
    expect(css).toContain('transform: scale(1.012)');
    expect(css).toContain('@keyframes hh-save-pop');
    expect(css).toContain('prefers-reduced-motion: reduce');
    // No layout-property animation in the new keyframes.
    const fadeUp = css.match(/@keyframes hh-fade-up\{[^}]+\}[^}]+\}/)?.[0] ?? '';
    expect(fadeUp).not.toMatch(/width|height|margin|padding|top:|left:/);
  });
});
