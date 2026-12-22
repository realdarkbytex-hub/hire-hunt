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
  it('editorial headline and sketch skyline, reduced motion safe', () => {
    expect(home).toContain('lg:text-[68px]');
    expect(home).toContain('SketchSkyline');
    expect(css).toContain('@keyframes hh-sketch-draw');
    expect(css).toContain('.hh-sketch path');
  });
  it('still no chamak', () => {
    expect(css).toContain('box-shadow: none !important');
    expect(css).toContain('backdrop-filter: none !important');
  });
});
