import { describe, expect, it } from 'vitest';
import type { Job } from '@/types/job';
import { buildSkillMatch, extractSkillsFromText } from '@/lib/skill-matcher';
import { formatSalary } from '@/lib/jobs/salary';
import {
  alertKey, annualSalary, dedupeAlerts, jobListJsonLd, jobPostingJsonLd,
  mergeServerAlerts, parseAlerts, salaryStats, seoMetadata, sitemapEntries,
  type JobAlert,
} from '@/lib/phase5';

function job(partial: Partial<Job>): Job {
  return {
    id: 'real-1', slug: 'sales-executive-acme', title: 'Sales Executive', company: 'Acme',
    companyType: 'startup', location: 'Bengaluru, Karnataka', workMode: 'onsite',
    experienceLevel: 'fresher', specialization: [], techStack: [],
    postedAt: '2026-12-20T00:00:00.000Z', freshnessTag: '3d', ghostRiskScore: 10,
    ghostRiskLevel: 'verified', sourceBoard: 'adzuna', applyUrl: 'https://example.com',
    description: 'Sell things to people.', requirements: [], highlights: [], category: 'Sales',
    ...partial,
  } as Job;
}

describe('skill matcher honesty', () => {
  it('never invents bullets, users or metrics', () => {
    const result = buildSkillMatch({
      jobDescription: 'We need React, TypeScript and Node.js experience.',
      userSkills: 'React, TypeScript',
      userProjects: '',
    });
    expect(result.matchedSkills).toEqual(['React', 'Typescript']);
    expect(result.bulletDrafts.join(' ')).not.toMatch(/10K|users|production systems/i);
    expect(result.bulletDrafts[0]).toContain('[Your project]');
  });

  it('uses the user project lines verbatim as bullets', () => {
    const result = buildSkillMatch({
      jobDescription: 'React and SQL required.',
      userSkills: 'React',
      userProjects: 'Built a shop page with React for my uncle\nWrote SQL reports in college',
    });
    expect(result.bulletDrafts).toEqual([
      'Built a shop page with React for my uncle',
      'Wrote SQL reports in college',
    ]);
    expect(result.matchPercentage).toBe(100);
  });

  it('whole-token extraction: go/java do not fire inside other words', () => {
    expect(extractSkillsFromText('We are going to use JavaScript daily')).toEqual(['javascript']);
    expect(extractSkillsFromText('Go services with PostgreSQL')).toEqual(['postgresql', 'go']);
  });

  it('aliases normalise user skills', () => {
    const result = buildSkillMatch({
      jobDescription: 'Node.js and React APIs',
      userSkills: 'Node, ReactJS',
      userProjects: '',
    });
    expect(result.matchPercentage).toBe(100);
  });
});

describe('alert dedupe identity (profession + city + level)', () => {
  const base: JobAlert = {
    id: 'a1', profession: 'Sales', city: 'Pune', level: 'fresher',
    createdAt: '2026-12-20T00:00:00.000Z',
  };

  it('city and level distinguish alerts', () => {
    expect(alertKey(base)).not.toBe(alertKey({ ...base, city: 'Delhi' }));
    expect(alertKey(base)).not.toBe(alertKey({ ...base, level: 'junior' }));
    expect(dedupeAlerts([base, { ...base, id: 'a2' }, { ...base, id: 'a3', city: 'Delhi' }]))
      .toHaveLength(2);
  });

  it('parseAlerts fills defaults and dedupes stored copies', () => {
    const parsed = parseAlerts(JSON.stringify([
      base, { ...base, id: 'dup' }, { id: 'x' },
    ]));
    expect(parsed).toHaveLength(2);
    expect(parsed[1]).toMatchObject({ profession: 'All', city: 'All India', level: 'all' });
  });

  it('mergeServerAlerts attaches serverId instead of duplicating', () => {
    const merged = mergeServerAlerts([base], [
      { id: 'srv1', category: 'Sales', location: 'Pune', level: 'fresher', createdAt: base.createdAt },
      { id: 'srv2', category: 'Sales', location: 'Delhi', level: 'fresher', createdAt: base.createdAt },
      { id: 'srv3', category: 'Sales', location: 'Pune', level: 'junior', createdAt: base.createdAt },
    ]);
    expect(merged).toHaveLength(3);
    expect(merged[0].serverId).toBe('srv1');
    expect(merged.map((a) => a.level)).toEqual(['fresher', 'fresher', 'junior']);
  });
});

describe('salary stats exclusion (USD / hourly / one-sided)', () => {
  it('annualSalary rejects non-INR, hourly, daily and one-sided ranges', () => {
    expect(annualSalary(job({ salaryRange: { min: 60000, max: 90000, currency: 'USD', period: 'year' } }))).toBeNull();
    expect(annualSalary(job({ salaryRange: { min: 500, max: 800, currency: 'INR', period: 'hour' } }))).toBeNull();
    expect(annualSalary(job({ salaryRange: { min: 2000, max: 3000, currency: 'INR', period: 'daily' } }))).toBeNull();
    expect(annualSalary(job({ salaryRange: { min: 0, max: 900000, currency: 'INR', period: 'year' } }))).toBeNull();
    expect(annualSalary(job({ salaryRange: { min: 400000, max: 0, currency: 'INR', period: 'year' } }))).toBeNull();
    expect(annualSalary(job({ salaryRange: { min: 25000, max: 35000, currency: 'INR', period: 'month' } })))
      .toEqual({ min: 300000, max: 420000, predicted: false });
  });

  it('medians ignore USD/hourly rows entirely', () => {
    const jobs = [
      job({ id: '1', salaryRange: { min: 300000, max: 500000, currency: 'INR', period: 'year' } }),
      job({ id: '2', salaryRange: { min: 100000, max: 120000, currency: 'USD', period: 'year' } }),
      job({ id: '3', salaryRange: { min: 1000, max: 1500, currency: 'INR', period: 'hour' } }),
    ];
    const [sales] = salaryStats(jobs, (j) => j.category ?? 'Other');
    expect(sales.disclosed).toBe(1);
    expect(sales.median).toBe(400000);
    expect(sales.min).toBe(300000);
  });

  it('shared formatter labels hourly pay as hourly', () => {
    const j = job({ salaryRange: { min: 25, max: 40, currency: 'USD', period: 'hour' } });
    expect(formatSalary(j).label).toBe('USD 25–40 / hr');
  });
});

describe('SEO metadata + structured data', () => {
  it('canonical, og:url and PNG og/twitter images', () => {
    const m = seoMetadata('Sales Jobs', 'desc', '/sales-jobs');
    expect(m.alternates.canonical).toBe('https://hire-hunt-app.vercel.app/sales-jobs');
    expect(m.openGraph.url).toBe('https://hire-hunt-app.vercel.app/sales-jobs');
    expect(m.openGraph.images[0].url).toMatch(/\/opengraph-image$/);
    expect(m.twitter.card).toBe('summary_large_image');
  });

  it('JobPosting only for real jobs, disclosed INR salary only', () => {
    expect(jobPostingJsonLd(job({ isSample: true }))).toBeNull();
    const posting = jobPostingJsonLd(job({
      salaryRange: { min: 300000, max: 500000, currency: 'INR', period: 'year' },
    }))!;
    expect(posting['@type']).toBe('JobPosting');
    expect(posting).toMatchObject({ baseSalary: { currency: 'INR' } });
    expect(posting).toMatchObject({ jobLocation: { address: { addressLocality: 'Bengaluru' } } });
    const predicted = jobPostingJsonLd(job({
      salaryRange: { min: 300000, max: 500000, currency: 'INR', period: 'year', predicted: true },
    }))!;
    expect(predicted).not.toHaveProperty('baseSalary');
    const usd = jobPostingJsonLd(job({
      salaryRange: { min: 60000, max: 90000, currency: 'USD', period: 'year' },
    }))!;
    expect(usd).not.toHaveProperty('baseSalary');
  });

  it('job list JSON-LD excludes sample roles', () => {
    const ld = jobListJsonLd([job({}), job({ id: 's', slug: 'sample', isSample: true })], 'Sales jobs');
    expect(ld.numberOfItems).toBe(1);
  });
});

describe('sitemap entries', () => {
  it('excludes collections slugs, private pages and sample-derived URLs', () => {
    const real = Array.from({ length: 6 }, (_, i) => job({
      id: `r${i}`, slug: `sales-${i}`, company: 'Acme',
    }));
    const sample = job({
      id: 'sample-1', slug: 'sample-role', company: 'Invented Co',
      location: 'Nowhere City', category: 'Wizardry', isSample: true,
    });
    const urls = sitemapEntries([...real, sample]).map((e) => e.url);
    expect(urls).toContain('https://hire-hunt-app.vercel.app/jobs/sales-0');
    expect(urls).toContain('https://hire-hunt-app.vercel.app/companies/acme');
    expect(urls).toContain('https://hire-hunt-app.vercel.app/jobs-in/bengaluru');
    expect(urls).toContain('https://hire-hunt-app.vercel.app/sales-jobs');
    expect(urls.some((u) => u.includes('/collections/'))).toBe(false);
    expect(urls.some((u) => /tracker|alerts|resume|pipeline|dashboard|profile|sign-in/.test(u))).toBe(false);
    expect(urls.some((u) => u.includes('sample-role') || u.includes('invented') || u.includes('nowhere') || u.includes('wizardry'))).toBe(false);
  });

  it('static pages carry no fake lastModified', () => {
    const [home] = sitemapEntries([]);
    expect(home.url).toBe('https://hire-hunt-app.vercel.app');
    expect(home.lastModified).toBeUndefined();
  });
});
