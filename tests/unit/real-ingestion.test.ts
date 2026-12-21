import { describe, expect, it, vi } from 'vitest';
import {
  dedupeNormalized,
  fetchAdzunaJobs,
  fetchJoobleJobs,
  fingerprintFor,
  inferProfession,
  isExpired,
  isIndiaLocation,
  normalizeAdzuna,
  normalizeGreenhouse,
  normalizeHimalayas,
  normalizeJobicy,
  parseRss,
} from '@/lib/jobs/real-ingestion';

const adzunaRaw = {
  id: '123',
  title: 'Staff Nurse',
  company: { display_name: 'Apollo Hospitals' },
  location: { display_name: 'Chennai, Tamil Nadu' },
  category: { label: 'Healthcare & Nursing Jobs' },
  description: '<p>Provide <b>patient care</b></p>',
  redirect_url: 'https://www.adzuna.in/details/123',
  salary_min: 300000,
  salary_max: 450000,
  salary_is_predicted: '1',
  created: '2026-12-20T00:00:00Z',
};

describe('normalisers', () => {
  it('maps Adzuna job with predicted salary + snippet + attribution', () => {
    const job = normalizeAdzuna(adzunaRaw)!;
    expect(job.sourceBoard).toBe('Jobs by Adzuna');
    expect(job.salaryPredicted).toBe(true);
    expect(job.isSnippet).toBe(true);
    expect(job.category).toBe('Healthcare');
    expect(job.description).toBe('Provide patient care');
    expect(job.applyUrl).toContain('adzuna.in');
  });

  it('keeps only India locations from ATS boards', () => {
    const india = normalizeGreenhouse(
      { id: 1, title: 'Sales Executive', location: { name: 'Bengaluru, India' }, absolute_url: 'https://boards.greenhouse.io/x/jobs/1', content: '<p>Sell</p>', departments: [{ name: 'Sales' }] },
      'Acme'
    );
    const us = normalizeGreenhouse(
      { id: 2, title: 'Sales Executive', location: { name: 'New York, USA' }, absolute_url: 'https://boards.greenhouse.io/x/jobs/2', content: '' },
      'Acme'
    );
    expect(india?.category).toBe('Sales');
    expect(india?.sourceBoard).toBe('Company career page');
    expect(us).toBeNull();
    expect(isIndiaLocation('Remote - India')).toBe(true);
    expect(isIndiaLocation('Berlin, Germany')).toBe(false);
  });

  it('filters remote feeds to India-eligible', () => {
    expect(normalizeJobicy({ id: 1, jobTitle: 'Support Rep', companyName: 'X', jobGeo: 'USA Only', url: 'https://jobicy.com/1' })).toBeNull();
    expect(normalizeJobicy({ id: 2, jobTitle: 'Support Rep', companyName: 'X', jobGeo: 'Worldwide', url: 'https://jobicy.com/2' })?.isRemoteIndia).toBe(true);
    expect(normalizeHimalayas({ title: 'Designer', companyName: 'Y', locationRestrictions: ['United States'], applicationLink: 'https://himalayas.app/1' })).toBeNull();
    expect(normalizeHimalayas({ title: 'Designer', companyName: 'Y', locationRestrictions: ['India'], applicationLink: 'https://himalayas.app/2' })?.category).toBe('Design');
  });

  it('infers professions beyond tech', () => {
    expect(inferProfession('Accountant')).toBe('Finance');
    expect(inferProfession('Primary School Teacher')).toBe('Education');
    expect(inferProfession('Frontend Developer')).toBe('Software');
  });
});

describe('dedupe + expiry', () => {
  it('fingerprint is stable across punctuation/case', () => {
    expect(fingerprintFor('Sales Executive!', 'Acme Ltd', 'Pune, Maharashtra'))
      .toBe(fingerprintFor('sales executive', 'acme ltd', 'Pune'));
  });

  it('ATS copy wins over aggregator copy of same job', () => {
    const adzuna = normalizeAdzuna({ ...adzunaRaw, title: 'Sales Executive', company: { display_name: 'Acme' }, location: { display_name: 'Pune' } })!;
    const ats = normalizeGreenhouse(
      { id: 9, title: 'Sales Executive', location: { name: 'Pune, India' }, absolute_url: 'https://boards.greenhouse.io/acme/jobs/9', content: 'Sell' },
      'Acme'
    )!;
    const out = dedupeNormalized([adzuna, ats]);
    expect(out).toHaveLength(1);
    expect(out[0].source).toBe('greenhouse');
  });

  it('expires by age (45d, 30d internships) and missed runs', () => {
    const now = new Date('2026-12-21T00:00:00Z');
    expect(isExpired({ postedAt: new Date('2026-10-01'), experienceLevel: 'fresher' }, now)).toBe(true);
    expect(isExpired({ postedAt: new Date('2026-12-01'), experienceLevel: 'fresher' }, now)).toBe(false);
    expect(isExpired({ postedAt: new Date('2026-11-15'), experienceLevel: 'internship' }, now)).toBe(true);
    expect(isExpired({ postedAt: new Date('2026-12-20'), experienceLevel: 'junior', missedRuns: 2 }, now)).toBe(true);
  });
});

describe('key-gated sources no-op without env', () => {
  it('Adzuna skips without keys and never calls fetch', async () => {
    const fetchFn = vi.fn();
    const r = await fetchAdzunaJobs(fetchFn as never, {});
    expect(r.skipped).toBe(true);
    expect(fetchFn).not.toHaveBeenCalled();
  });
  it('Jooble skips without key', async () => {
    const fetchFn = vi.fn();
    const r = await fetchJoobleJobs(fetchFn as never, {});
    expect(r.skipped).toBe(true);
    expect(fetchFn).not.toHaveBeenCalled();
  });
  it('Adzuna fetches categories with keys (mocked fetch)', async () => {
    const fetchFn = vi.fn(async () => ({
      ok: true,
      json: async () => ({ results: [adzunaRaw] }),
    }));
    const r = await fetchAdzunaJobs(fetchFn as never, { ADZUNA_APP_ID: 'x', ADZUNA_APP_KEY: 'y' });
    expect(r.skipped).toBe(false);
    expect(r.calls).toBeGreaterThan(10);
    expect(r.jobs).toHaveLength(1); // deduped across category calls
  });
});

describe('RSS news', () => {
  it('parses items and drops older than 30 days', () => {
    const xml = `<rss><channel>
      <item><title><![CDATA[Hiring rises in India]]></title><link>https://example.com/1</link><description>Summary</description><pubDate>Sun, 20 Dec 2026 10:00:00 GMT</pubDate></item>
      <item><title>Old news</title><link>https://example.com/2</link><pubDate>Mon, 01 Sep 2026 10:00:00 GMT</pubDate></item>
    </channel></rss>`;
    const items = parseRss(xml, { name: 'ET', category: 'jobs' }, new Date('2026-12-21T00:00:00Z'));
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe('Hiring rises in India');
  });
});
