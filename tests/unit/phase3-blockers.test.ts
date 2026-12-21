// @vitest-environment node
import { describe, it, expect, vi, afterEach } from 'vitest';
import { formatRelativeTime } from '@/lib/utils';
import { clampPostedDate, isEngineeringTitle } from '@/lib/jobs/enrich';
import { inferProfession, normalizeAdzuna } from '@/lib/jobs/real-ingestion';
import { findMatchingJobsFallback } from '@/lib/ai-fallback';
import { AI_TIMEOUT_MS, askJobAssistantWithAi, clearAiCaches } from '@/lib/ai';
import type { Job } from '@/types/job';

const job = (o: Partial<Job>): Job => ({
  id: '1', slug: 'a', title: 'Sales Executive', company: 'Acme', location: 'Delhi',
  workMode: 'remote', experienceLevel: 'fresher', description: 'sales crm negotiation',
  techStack: [], specialization: [], highlights: [], requirements: [],
  postedAt: new Date().toISOString(), status: 'open', category: 'Sales', ...o,
} as Job);

describe('future posted timestamps', () => {
  it('formats future posted date as today, never future tense', () => {
    const future = new Date(Date.now() + 4 * 3600_000).toISOString();
    expect(formatRelativeTime(future)).toBe('today');
    expect(formatRelativeTime(future)).not.toMatch(/in \d/);
  });
  it('past dates still relative', () => {
    expect(formatRelativeTime(new Date(Date.now() - 4 * 3600_000).toISOString())).toBe('4 hours ago');
  });
  it('clampPostedDate clamps future/invalid to now', () => {
    const now = new Date('2026-12-22T00:00:00Z');
    expect(clampPostedDate(new Date('2026-12-22T04:00:00Z'), now)).toEqual(now);
    expect(clampPostedDate(new Date('bogus'), now)).toEqual(now);
    expect(clampPostedDate(new Date('2026-12-21T00:00:00Z'), now).toISOString()).toBe('2026-12-21T00:00:00.000Z');
  });
  it('ingestion normalise clamps future Adzuna created date', () => {
    const future = new Date(Date.now() + 4 * 3600_000).toISOString();
    const j = normalizeAdzuna({ id: 1, title: 'Sales Executive', company: { display_name: 'Acme' }, location: { display_name: 'Delhi' }, redirect_url: 'https://example.com/a', description: 'sales', created: future, category: { label: 'Sales Jobs' } });
    expect(j).not.toBeNull();
    expect(j!.postedAt.getTime()).toBeLessThanOrEqual(Date.now());
  });
});

describe('engineering titles are not Sales', () => {
  it('title guard', () => {
    expect(isEngineeringTitle('Technical Staff Engineer, Salesforce')).toBe(true);
    expect(isEngineeringTitle('Salesforce Developer')).toBe(true);
    expect(isEngineeringTitle('Solutions Architect')).toBe(true);
    expect(isEngineeringTitle('Sales Executive')).toBe(false);
    expect(isEngineeringTitle('Business Development Executive')).toBe(false);
  });
  it('inferProfession classifies Salesforce engineering as Software', () => {
    expect(inferProfession('Salesforce Developer', 'Sales Jobs')).toBe('Software');
    expect(inferProfession('Technical Staff Engineer - Salesforce', 'Sales')).toBe('Software');
    expect(inferProfession('Sales Executive', 'Sales Jobs')).toBe('Sales');
    expect(inferProfession('Mechanical Engineer', 'Sales')).toBe('Core Engineering');
  });
  it('assistant Sales results exclude engineering roles even if categorised Sales', () => {
    const jobs = [
      job({ id: 's1', title: 'Remote Sales Executive' }),
      job({ id: 'e1', title: 'Technical Staff Engineer, Salesforce', description: 'salesforce sales crm' }),
      job({ id: 'e2', title: 'Salesforce Developer', description: 'salesforce sales' }),
      job({ id: 'e3', title: 'CRM Solutions Architect', description: 'sales crm' }),
    ];
    const r = findMatchingJobsFallback(jobs, 'remote sales jobs for fresher');
    expect(r.jobs.map(j => j.id)).toEqual(['s1']);
  });
});

describe('assistant speed', () => {
  afterEach(() => { vi.unstubAllEnvs(); clearAiCaches(); });
  it('AI route deadline capped at 12s', () => {
    expect(AI_TIMEOUT_MS).toBe(12000);
  });
  it('without NVIDIA key, assistant answers via fast fallback', async () => {
    vi.stubEnv('NVIDIA_API_KEY', '');
    const start = Date.now();
    const r = await askJobAssistantWithAi('remote sales jobs for fresher', [job({ id: 's1', title: 'Remote Sales Executive' })]);
    expect(Date.now() - start).toBeLessThan(2000);
    expect(r.source).toBe('fallback');
    expect(r.jobs.map(j => j.id)).toEqual(['s1']);
  });
});
