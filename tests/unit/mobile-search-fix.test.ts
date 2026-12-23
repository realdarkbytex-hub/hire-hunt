import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

describe('mobile search bar', () => {
  const home = readFileSync('src/app/HomePageClient.tsx', 'utf8');
  const css = readFileSync('src/app/globals.css', 'utf8');

  it('grid column can shrink below input min-content (no 390px overflow)', () => {
    expect(home).toContain('grid-cols-[minmax(0,1fr)]');
    expect(home).toContain('md:grid-cols-[minmax(0,1fr)_300px_auto]');
    expect(home.match(/w-full min-w-0 min-h-\[52px\]/g)).toHaveLength(2);
  });

  it('stacked mobile search is a soft card with full-width 52px button', () => {
    expect(css).toContain('.hh-glass-search{border-radius:28px;padding:10px;max-width:100%}');
    expect(css).toContain('.hh-glass-search:focus-within{transform:none}');
    expect(home).toContain('w-full md:w-auto min-h-[52px]');
  });
});
