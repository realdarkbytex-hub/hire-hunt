import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
const css = readFileSync('src/app/globals.css', 'utf8');
const home = readFileSync('src/app/HomePageClient.tsx', 'utf8');
const card = readFileSync('src/components/jobs/JobCard.tsx', 'utf8');
describe('minimal ui', () => {
  it('no glow, glass blur, decorative shadow or marquee', () => {
    expect(css).toContain('box-shadow: none !important');
    expect(css).toContain('backdrop-filter: none !important');
    expect(css).toContain('.hh-marquee-track { animation: none !important');
    expect(css).toContain('.hh-job-card::before, .hh-job-card::after');
  });
  it('flat hero, big search, profession chips', () => {
    expect(home).toContain('hh-hero-bg text-[var(--color-ink)]');
    expect(home).toContain('min-h-[54px]');
    expect(home).toContain("tr('profession')"); // en label "Profession:"
  });
  it('job card one-line meta, apply and trust source', () => {
    expect(card).toContain('One-line meta: salary');
    expect(card).toContain("tr('verifiedSource')"); // en label "Verified source"
    expect(card).toContain('<ApplyButton job={job} />');
    expect(card).toContain('JobCardSkeleton');
  });
});
