import { describe, expect, it } from 'vitest';
import type { Job } from '@/types/job';
import {
  alertMatchesJob, newJobsForAlert, companySlug, groupCompanies, median,
  salaryStats, professionFromSlug, cityFromSlug, seoMetadata, interviewQuestions,
} from '@/lib/phase5';

function job(partial: Partial<Job>): Job {
  return {
    id: '1', slug: 'x', title: 'Sales Executive', company: 'Acme Pvt. Ltd.',
    companyType: 'startup', location: 'Bangalore, Karnataka', workMode: 'onsite',
    experienceLevel: 'fresher', specialization: [], techStack: [],
    postedAt: '2026-12-20T00:00:00.000Z', freshnessTag: '3d', ghostRiskScore: 10,
    ghostRiskLevel: 'verified', sourceBoard: 'adzuna', applyUrl: 'https://example.com',
    description: '', requirements: [], highlights: [], category: 'Sales',
    ...partial,
  } as Job;
}

describe('phase5 alerts', () => {
  const alert = { id: 'a', profession: 'Sales', city: 'Bengaluru', level: 'fresher', createdAt: '2026-12-19T00:00:00.000Z' };
  it('matches profession+city alias+level', () => {
    expect(alertMatchesJob(alert, job({}))).toBe(true);
    expect(alertMatchesJob(alert, job({ category: 'Finance' }))).toBe(false);
    expect(alertMatchesJob(alert, job({ location: 'Pune' }))).toBe(false);
    expect(alertMatchesJob(alert, job({ experienceLevel: 'junior' }))).toBe(false);
  });
  it('new jobs only after creation', () => {
    const jobs = [job({ id: 'new' }), job({ id: 'old', postedAt: '2026-12-01T00:00:00.000Z' })];
    expect(newJobsForAlert(alert, jobs).map((j) => j.id)).toEqual(['new']);
  });
  it('remote india alert matches remote jobs', () => {
    expect(alertMatchesJob({ profession: 'All', city: 'Remote India', level: 'all' },
      job({ workMode: 'remote', location: 'India' }))).toBe(true);
  });
});

describe('phase5 companies + salary', () => {
  it('company slug stable', () => {
    expect(companySlug('Acme Pvt. Ltd.')).toBe('acme-pvt-ltd');
    expect(companySlug('HCLTech')).toBe('hcltech');
  });
  it('median odd/even', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 3])).toBe(2);
    expect(median([])).toBeNull();
  });
  it('salary stats disclosed only, monthly annualised, predicted excluded', () => {
    const jobs = [
      job({ id: '1', salaryRange: { min: 300000, max: 500000, currency: 'INR' } }),
      job({ id: '2', salaryRange: { min: 25000, max: 35000, currency: 'INR', period: 'month' } }),
      job({ id: '3', salaryRange: { min: 900000, max: 1100000, currency: 'INR', predicted: true } }),
      job({ id: '4' }),
    ];
    const [sales] = salaryStats(jobs, (j) => j.category ?? 'Other');
    expect(sales.disclosed).toBe(2);
    expect(sales.predicted).toBe(1);
    expect(sales.median).toBe(380000); // mids 400k and 360k
    expect(sales.max).toBe(500000);
  });
  it('company group disclosed range only', () => {
    const [c] = groupCompanies([
      job({ salaryRange: { min: 300000, max: 400000, currency: 'INR' } }),
      job({ id: '2', salaryRange: { min: 900000, max: 999999, currency: 'INR', predicted: true } }),
    ]);
    expect(c.salaryMax).toBe(400000);
    expect(c.predictedCount).toBe(1);
  });
});

describe('phase5 SEO + interview', () => {
  it('profession/city slug round trip', () => {
    expect(professionFromSlug('data-and-ai-jobs', ['Data & AI', 'Sales'])).toBe('Data & AI');
    expect(professionFromSlug('nope-jobs', ['Sales'])).toBeNull();
    expect(cityFromSlug('bengaluru', ['Bengaluru', 'Pune'])).toBe('Bengaluru');
  });
  it('metadata canonical + og', () => {
    const m = seoMetadata('Sales Jobs', 'desc', '/sales-jobs');
    expect(m.alternates?.canonical).toBe('https://hire-hunt-app.vercel.app/sales-jobs');
    expect(m.title).toBe('Sales Jobs');
  });
  it('interview fallback per profession', () => {
    expect(interviewQuestions('Sales').join(' ')).toMatch(/sell|target/i);
    expect(interviewQuestions('Unknown').length).toBeGreaterThan(4);
  });
});
