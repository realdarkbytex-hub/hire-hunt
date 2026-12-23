import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
const css = readFileSync('src/app/globals.css', 'utf8');
const home = readFileSync('src/app/HomePageClient.tsx', 'utf8');
describe('minimal motionsites saltline', () => {
  it('sandy light, warm dark, ink green', () => {
    expect(css).toContain('--color-bg: #F3EDE2');
    expect(css).toContain('--color-ink: #1A2B22');
    expect(css).toContain('--color-bg: #141612');
  });
  it('corporate hero photo right on desktop, below search on mobile, lazy with alt', () => {
    expect(home).toContain('src="/hero-corporate.webp"');
    expect(home).toContain("alt={tr('heroImageAlt')}");
    expect(home).toContain('loading="lazy"');
    expect(home).toContain('lg:col-start-2 lg:row-start-1');
    // DOM order: search form comes before the photo (mobile: below search)
    expect(home.indexOf('role="search"')).toBeLessThan(home.indexOf('/hero-corporate.webp'));
  });
  it('still no chamak', () => {
    expect(css).toContain('box-shadow: none !important');
    expect(css).toContain('backdrop-filter: none !important');
  });
});
