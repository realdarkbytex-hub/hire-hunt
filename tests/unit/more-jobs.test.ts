import { describe, expect, it, vi } from 'vitest';
import {
  ATS_COMPANIES,
  fetchAdzunaJobs,
  fetchAtsJobsWithStats,
  fetchJoobleJobs,
  normalizeSmartRecruiters,
  normalizeWorkable,
} from '@/lib/jobs/real-ingestion';

describe('more jobs: board list', () => {
  it('has 200+ unique boards across five providers', () => {
    expect(ATS_COMPANIES.length).toBeGreaterThanOrEqual(200);
    const keys = ATS_COMPANIES.map((c) => `${c.provider}/${c.slug.toLowerCase()}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const provider of ['greenhouse', 'lever', 'ashby', 'smartrecruiters', 'workable'] as const) {
      expect(ATS_COMPANIES.some((c) => c.provider === provider)).toBe(true);
    }
  });
});

describe('smartrecruiters normalizer', () => {
  it('keeps India posting, builds apply URL, snippet honesty', () => {
    const job = normalizeSmartRecruiters(
      {
        id: '7440001', name: 'Staff Nurse',
        location: { city: 'Hyderabad', country: 'in', fullLocation: 'Hyderabad, , India', remote: false },
        releasedDate: new Date().toISOString(),
        function: { label: 'Healthcare' },
      },
      'Acme Health', 'AcmeHealth'
    );
    expect(job?.location).toBe('Hyderabad, India');
    expect(job?.applyUrl).toBe('https://jobs.smartrecruiters.com/AcmeHealth/7440001');
    expect(job?.isSnippet).toBe(true);
    expect(job?.category).toBe('Healthcare');
  });
  it('drops non-India posting', () => {
    expect(normalizeSmartRecruiters(
      { id: '1', name: 'Nurse', location: { city: 'Austin', country: 'us' } }, 'Acme', 'Acme'
    )).toBeNull();
  });
});

describe('workable normalizer', () => {
  it('keeps India location from locations list', () => {
    const job = normalizeWorkable(
      {
        title: 'Sales Executive', shortcode: 'ABC123',
        city: 'London', country: 'United Kingdom',
        locations: [{ city: 'Mumbai', country: 'India' }],
        application_url: 'https://apply.workable.com/j/ABC123/apply',
        url: 'https://apply.workable.com/j/ABC123',
        published_on: new Date().toISOString().slice(0, 10),
        description: '<p>Sell things</p>', department: 'Sales',
      },
      'Acme'
    );
    expect(job?.location).toContain('Mumbai');
    expect(job?.category).toBe('Sales');
    expect(job?.description).toContain('Sell things');
  });
  it('drops non-India posting', () => {
    expect(normalizeWorkable(
      { title: 'Nurse', shortcode: 'X1', city: 'Berlin', country: 'Germany', url: 'https://apply.workable.com/j/X1' },
      'Acme'
    )).toBeNull();
  });
});

describe('ats fetch: new providers', () => {
  it('fetches smartrecruiters pages and workable widget, isolates failures', async () => {
    const fetchFn = vi.fn(async (url: string) => {
      if (url.includes('smartrecruiters.com')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            totalFound: 1,
            content: [{
              id: '9', name: 'Accountant',
              location: { city: 'Pune', country: 'in' },
              releasedDate: new Date().toISOString(),
            }],
          }),
        };
      }
      if (url.includes('workable.com')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            jobs: [{
              title: 'Teacher', shortcode: 'T1', city: 'Jaipur', country: 'India',
              url: 'https://apply.workable.com/j/T1',
              published_on: new Date().toISOString().slice(0, 10),
            }],
          }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });
    const { jobs, stats } = await fetchAtsJobsWithStats(fetchFn as never, [
      { name: 'SR Co', provider: 'smartrecruiters' as const, slug: 'SRCo' },
      { name: 'WK Co', provider: 'workable' as const, slug: 'wkco' },
      { name: 'Dead', provider: 'greenhouse' as const, slug: 'dead' },
    ]);
    expect(jobs.map((j) => j.title).sort()).toEqual(['Accountant', 'Teacher']);
    expect(stats).toMatchObject({ boards: 3, boardsOk: 2, boardsFailed: 1 });
  });
});

describe('adzuna/jooble without keys', () => {
  it('skips cleanly, no calls', async () => {
    const fetchFn = vi.fn(async () => { throw new Error('should not be called'); });
    await expect(fetchAdzunaJobs(fetchFn as never, {})).resolves.toMatchObject({ skipped: true, calls: 0 });
    await expect(fetchJoobleJobs(fetchFn as never, {})).resolves.toMatchObject({ skipped: true });
    expect(fetchFn).not.toHaveBeenCalled();
  });
});
