import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { cleanJobTitle, formatLocationWorkMode } from '@/lib/jobs/display-title';

describe('cleanJobTitle — listed live titles (changes 4-14, 17)', () => {
  const cases: [string, string][] = [
    ['Airport Ground Staff Jobs At Airport Freshers Coimbatore', 'Airport Ground Staff'],
    ['PGT Physics for CBSE SCHOOL IN KALAGAMPUDI ANDHRA PRADESH', 'PGT Physics Teacher'],
    ['Urgent Hiring in Ground Staff at Airport', 'Ground Staff'],
    ['Airport Largest Jobs Vacancy Ground Staff & Ticket Checker', 'Ground Staff & Ticket Checker'],
    ['Requirements available for Fresher/experience in Airline jobs', 'Airline Ground Staff & Operations Associate'],
    ['Ground Staff Candidate Hire In Airlines Company', 'Airline Ground Staff'],
    ['Airport Jobs Air Ticketing Ground Staff , CSA Fresher Job', 'Customer Service Agent (CSA) & Ticketing Staff'],
    ['Operations Spec', 'Operations Specialist'],
    ['PGT BIOLOGY FOR CBSE SCHOOL IN KALAGAMPUDI ANDHRA PRADESH', 'PGT Biology for CBSE School in Kalagampudi, Andhra Pradesh'],
    ['RBB-IMPERIA RELATIONSHIP MANAGER', 'RBB-Imperia Relationship Manager'],
    ['Pre-Sales & Training Executive– Mumbai , K-12 Education', 'Pre-Sales & Training Executive, K-12 Education (Mumbai)'],
    ['Air Hostess / Ground Staff Jobs in Chennai Airport', 'Air Hostess / Ground Staff'],
  ];
  it.each(cases)('%s -> %s', (raw, expected) => {
    expect(cleanJobTitle(raw)).toBe(expected);
  });

  it('generic rules: all-caps, urgent prefix, acronyms preserved', () => {
    expect(cleanJobTitle('SENIOR HR MANAGER')).toBe('Senior HR Manager');
    expect(cleanJobTitle('Urgent Hiring for Sales Executive')).toBe('Sales Executive');
    expect(cleanJobTitle('Software Engineer')).toBe('Software Engineer');
    expect(cleanJobTitle('')).toBe('');
    expect(cleanJobTitle(null)).toBe('');
  });
});

describe('formatLocationWorkMode (change 16)', () => {
  it('dedupes Remote', () => {
    expect(formatLocationWorkMode('Remote (India)', 'Remote')).toBe('Remote (India)');
    expect(formatLocationWorkMode('Remote', 'Remote')).toBe('Remote');
    expect(formatLocationWorkMode('Bengaluru', 'Hybrid')).toBe('Bengaluru (Hybrid)');
    expect(formatLocationWorkMode('Remote India', 'Remote')).toBe('Remote India');
  });
});

describe('copy cleanup (changes 1-3, 15)', () => {
  it('prompt pills render once, plural freshers', () => {
    const src = readFileSync('src/components/jobs/AiJobAssistant.tsx', 'utf8');
    expect(src.match(/SAMPLE_PROMPTS\.map/g)).toHaveLength(1);
    expect(src).toContain('Remote sales jobs for freshers');
    expect(src).not.toContain("for fresher'");
  });
  it('footer + refresh labels', () => {
    const prefs = readFileSync('src/lib/prefs.ts', 'utf8');
    expect(prefs).toContain('Freshers & internships');
    expect(prefs).toContain('Refresh listings');
    expect(prefs).not.toContain('Sync public API roles');
  });
});

describe('copy cleanup round 2 (10 more)', () => {
  const home = readFileSync('src/app/HomePageClient.tsx', 'utf8');
  it('no Trending row, Profession row kept', () => {
    expect(home).not.toContain("tr('trending')");
    expect(home).toContain("tr('profession')");
  });
  it('no top Fresher friendly pill, sidebar toggle kept', () => {
    expect(home).not.toContain("tr('fresherFriendly')");
    expect(readFileSync('src/components/jobs/FilterPanel.tsx', 'utf8')).toContain('fresherFriendlyYears');
  });
  it('no Sync/Refresh listings button in public UI', () => {
    expect(home).not.toContain("tr('syncRoles')");
  });
  it('stat div has role group with aria-label', () => {
    expect(home).toContain('role="group"');
    expect(home).toContain('aria-label={`${target} ${label}`}');
  });
  it('verified source is subtle text, not pill', () => {
    const card = readFileSync('src/components/jobs/JobCard.tsx', 'utf8');
    expect(card).not.toContain('hh-source-chip');
    expect(card).toContain("tr('verifiedSource')");
  });
  it('sign in dark text on mint; avatar initials light mint', () => {
    const menu = readFileSync('src/components/auth/UserMenu.tsx', 'utf8');
    expect(menu).toContain('bg-[var(--color-emerald-mint)] text-[#071D16]');
    const css = readFileSync('src/app/globals.css', 'utf8');
    expect(css).toContain('.hh-company-tile, .hh-collection-icon { background: var(--color-emerald-pale');
  });
});
