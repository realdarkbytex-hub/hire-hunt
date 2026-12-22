import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
const css = readFileSync('src/app/globals.css', 'utf8');
const home = readFileSync('src/app/HomePageClient.tsx', 'utf8');
const list = readFileSync('src/components/jobs/JobList.tsx', 'utf8');
describe('wide layout', () => {
  it('container fills 1920 screens', () => { expect(css).toContain('max-width: 96rem'); });
  it('search spans container', () => { expect(home).not.toContain('max-w-4xl relative rounded-[16px] hh-glass-search'); });
  it('job cards two columns on xl', () => { expect(list).toContain('xl:grid-cols-2'); });
});
