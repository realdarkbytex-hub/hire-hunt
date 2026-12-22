import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const home = readFileSync('src/app/HomePageClient.tsx', 'utf8');
const card = readFileSync('src/components/jobs/JobCard.tsx', 'utf8');
const filter = readFileSync('src/components/jobs/FilterPanel.tsx', 'utf8');

describe('homepage jobs-first order', () => {
  it('renders jobs before the AI panel and collections strip', () => {
    expect(home.indexOf('<JobList')).toBeGreaterThan(-1);
    expect(home.indexOf('<JobList')).toBeLessThan(home.indexOf('<AiPanel'));
    expect(home.indexOf('<AiPanel')).toBeLessThan(home.indexOf('/collections'));
  });

  it('has no marquee and keeps search + profession chips in hero', () => {
    expect(home).not.toContain('hh-marquee');
    expect(home).toContain("aria-label={tr('searchJobs')}"); // localized; en label is "Search jobs"
    expect(home).toContain("aria-label={tr('professionFilter')}");
  });

  it('job card shows at most 3 skills with small fit ring', () => {
    expect(card).toContain('.slice(0, 3)');
    expect(card).toContain('size={34}');
  });

  it('mobile filters open as a bottom sheet', () => {
    expect(filter).toContain('inset-x-0 bottom-0');
    expect(filter).toContain('rounded-t-[18px]');
  });
});
