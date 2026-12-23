import { describe, expect, it, vi } from 'vitest';
import {
  ATS_COMPANIES,
  fetchAtsJobsWithStats,
  isIndiaLocation,
  normalizeAshby,
  normalizeGreenhouse,
  normalizeLever,
} from '@/lib/jobs/real-ingestion';
import { trimJobDescriptions, LIST_DESCRIPTION_MAX_CHARS } from '@/lib/jobs/trim';
import { formatRelativeTime } from '@/lib/utils';
import type { Job } from '@/types/job';

describe('ATS board list', () => {
  it('has 200+ unique, well-formed boards across all five providers', () => {
    expect(ATS_COMPANIES.length).toBeGreaterThanOrEqual(200);
    const keys = ATS_COMPANIES.map((c) => `${c.provider}/${c.slug}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const c of ATS_COMPANIES) {
      expect(c.slug).toMatch(/^[a-z0-9][a-z0-9-]*$/);
      expect(c.name.trim().length).toBeGreaterThan(1);
    }
    for (const provider of ['greenhouse', 'lever', 'ashby', 'smartrecruiters', 'workable'] as const) {
      expect(ATS_COMPANIES.some((c) => c.provider === provider)).toBe(true);
    }
  });
});

describe('India location matching', () => {
  it('does not match Indianapolis or Indiana', () => {
    expect(isIndiaLocation('Indianapolis, IN, United States')).toBe(false);
    expect(isIndiaLocation('Indiana, USA')).toBe(false);
    expect(isIndiaLocation('Bengaluru, India')).toBe(true);
    expect(isIndiaLocation('Remote - India')).toBe(true);
    expect(isIndiaLocation('Mysuru')).toBe(true);
    expect(isIndiaLocation('Thiruvananthapuram, Kerala')).toBe(true);
  });

  it('lever: India office in allLocations qualifies, salaryRange kept', () => {
    const job = normalizeLever(
      {
        id: 'l1', text: 'Sales Executive',
        categories: { location: 'San Francisco, CA', allLocations: ['San Francisco, CA', 'Noida, Uttar Pradesh'], team: 'Sales', department: 'Sales' },
        applyUrl: 'https://jobs.lever.co/acme/l1/apply', hostedUrl: 'https://jobs.lever.co/acme/l1',
        descriptionPlain: 'Sell things', createdAt: Date.now(), workplaceType: 'onsite',
        salaryRange: { min: 400000, max: 700000, currency: 'INR', interval: 'per-year-salary' },
      },
      'Acme'
    );
    expect(job?.location).toBe('Noida, Uttar Pradesh');
    expect(job?.salaryMin).toBe(400000);
    expect(job?.salaryMax).toBe(700000);
  });

  it('ashby: India secondaryLocation qualifies', () => {
    const job = normalizeAshby(
      {
        id: 'a1', title: 'Customer Support Specialist', location: 'San Francisco, CA',
        secondaryLocations: [{ location: 'Mumbai, India' }],
        applyUrl: 'https://jobs.ashbyhq.com/acme/a1/application',
        jobUrl: 'https://jobs.ashbyhq.com/acme/a1',
        descriptionPlain: 'Help customers', publishedAt: new Date().toISOString(),
        department: 'Support', team: 'CX', isRemote: false,
      },
      'Acme'
    );
    expect(job?.location).toBe('Mumbai, India');
    expect(job?.category).toBe('Support');
  });

  it('greenhouse: postedAt uses first_published, not updated_at', () => {
    const job = normalizeGreenhouse(
      {
        id: 7, title: 'Accountant', location: { name: 'Pune, India' },
        absolute_url: 'https://boards.greenhouse.io/acme/jobs/7', content: 'Books',
        first_published: '2026-12-01T00:00:00Z', updated_at: '2026-12-21T00:00:00Z',
        departments: [{ name: 'Finance' }],
      },
      'Acme'
    );
    expect(job?.postedAt.toISOString()).toBe('2026-12-01T00:00:00.000Z');
  });
});

describe('ATS fetch resilience', () => {
  const companies = [
    { name: 'Good', provider: 'greenhouse' as const, slug: 'good' },
    { name: 'Flaky', provider: 'lever' as const, slug: 'flaky' },
    { name: 'Dead', provider: 'ashby' as const, slug: 'dead' },
  ];

  it('retries transient failure once, isolates dead board, reports stats', async () => {
    const calls: Record<string, number> = {};
    const fetchFn = vi.fn(async (url: string) => {
      calls[url] = (calls[url] ?? 0) + 1;
      if (url.includes('/good/')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            jobs: [{
              id: 1, title: 'Teacher', location: { name: 'Jaipur, India' },
              absolute_url: 'https://boards.greenhouse.io/good/jobs/1', content: 'Teach',
            }],
          }),
        };
      }
      if (url.includes('/flaky')) {
        if (calls[url] === 1) return { ok: false, status: 503, json: async () => ({}) };
        return {
          ok: true, status: 200,
          json: async () => [{
            id: 'f1', text: 'Nurse', categories: { location: 'Kochi, India' },
            applyUrl: 'https://jobs.lever.co/flaky/f1/apply', descriptionPlain: 'Care',
            createdAt: Date.now(),
          }],
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });
    const { jobs, stats } = await fetchAtsJobsWithStats(fetchFn as never, companies);
    expect(jobs.map((j) => j.title).sort()).toEqual(['Nurse', 'Teacher']);
    expect(stats).toMatchObject({ boards: 3, boardsOk: 2, boardsFailed: 1 });
    expect(stats.failures).toEqual(['ashby/dead']);
    // 404 is not retried; 503 is retried exactly once.
    const deadCalls = Object.entries(calls).filter(([u]) => u.includes('/dead')).map(([, n]) => n);
    const flakyCalls = Object.entries(calls).filter(([u]) => u.includes('/flaky')).map(([, n]) => n);
    expect(deadCalls).toEqual([1]);
    expect(flakyCalls).toEqual([2]);
  });
});

describe('speed trims', () => {
  it('caps list descriptions without mutating input or touching short ones', () => {
    const base = { description: 'x'.repeat(LIST_DESCRIPTION_MAX_CHARS + 500) } as Job;
    const short = { description: 'short' } as Job;
    const [capped, untouched] = trimJobDescriptions([base, short]);
    expect(capped.description).toHaveLength(LIST_DESCRIPTION_MAX_CHARS);
    expect(untouched).toBe(short);
    expect(base.description).toHaveLength(LIST_DESCRIPTION_MAX_CHARS + 500);
  });

  it('relative time buckets without date-fns', () => {
    const now = new Date('2026-12-22T12:00:00Z');
    const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
    expect(formatRelativeTime(ago(30_000), now)).toBe('a minute ago');
    expect(formatRelativeTime(ago(60_000), now)).toBe('1 minute ago');
    expect(formatRelativeTime(ago(5 * 60_000), now)).toBe('5 minutes ago');
    expect(formatRelativeTime(ago(3600_000), now)).toBe('1 hour ago');
    expect(formatRelativeTime(ago(4 * 3600_000), now)).toBe('4 hours ago');
    expect(formatRelativeTime(ago(24 * 3600_000), now)).toBe('1 day ago');
    expect(formatRelativeTime(ago(10 * 24 * 3600_000), now)).toBe('10 days ago');
    expect(formatRelativeTime(ago(90 * 24 * 3600_000), now)).toBe('3 months ago');
    expect(formatRelativeTime(ago(800 * 24 * 3600_000), now)).toBe('2 years ago');
    expect(formatRelativeTime('not-a-date', now)).toBe('Unknown');
  });
});
