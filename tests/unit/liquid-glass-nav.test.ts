import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
const css = readFileSync('src/app/globals.css', 'utf8');
const mobile = readFileSync('src/components/layout/MobileBottomNav.tsx', 'utf8');
const header = readFileSync('src/components/layout/Header.tsx', 'utf8');
describe('minimal name-pill navigation', () => {
  it('flat pill, no glass blur or specular', () => {
    expect(css).toContain('.hh-liquid-nav');
    expect(css).toContain('backdrop-filter: none !important');
    expect(css).toContain('.hh-liquid-nav a[aria-current="page"]');
    expect(css).toContain('.hh-liquid-indicator');
    expect(mobile).toContain('rounded-full');
    expect(mobile).toContain('safe-area-inset-bottom');
  });
  it('morphing spring indicator both navs', () => {
    expect(mobile).toContain('layoutId="hh-mobile-active"');
    expect(header).toContain('layoutId="hh-desktop-active"');
    expect(mobile).toContain("type: 'spring'");
    expect(header).toContain("type: 'spring'");
  });
  it('name labels visible in pill, not icon-only', () => {
    expect(mobile).toContain('{label}');
    expect(mobile).toContain("label: 'jobs'");
    expect(mobile).toContain("label: 'resume'");
    expect(mobile).toContain("label: 'tracker'");
    expect(header).toContain('{tr(item.label)}');
  });
  it('reduced motion and 44px+ targets', () => {
    expect(mobile).toContain('useReducedMotion');
    expect(mobile).toContain('min-h-[56px]');
    expect(header).toContain('min-h-[44px]');
    expect(css).toContain('prefers-reduced-motion');
  });
});
