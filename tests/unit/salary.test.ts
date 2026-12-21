import { describe, expect, it } from 'vitest';
import { formatSalary, salaryPeriod } from '@/lib/jobs/salary';
import type { Job } from '@/types/job';

const job = (patch: Partial<Job>): Job => ({
  id: 'real-1', slug: 'x', title: 'Sales Executive', company: 'Acme', companyType: 'startup',
  location: 'Delhi', workMode: 'onsite', experienceLevel: 'fresher', specialization: [],
  techStack: [], postedAt: '2026-12-20T00:00:00.000Z', freshnessTag: '3d', ghostRiskScore: 0,
  ghostRiskLevel: 'verified', sourceBoard: 'Jobs by Adzuna', applyUrl: 'https://example.com',
  description: '', requirements: [], highlights: [], ...patch,
});

describe('formatSalary period handling', () => {
  it('annual intern salary is not rendered as monthly thousands', () => {
    const j = job({ title: 'Marketing Intern', experienceLevel: 'internship',
      salaryRange: { min: 1200000, max: 3120000, currency: 'INR', period: 'year', predicted: true } });
    expect(formatSalary(j).label).toBe('Estimated (Adzuna) ₹12L–31.2L / yr');
  });

  it('annual intern salary without period still reads yearly by magnitude', () => {
    const j = job({ title: 'Data Intern', experienceLevel: 'internship',
      salaryRange: { min: 300000, max: 300000, currency: 'INR' } });
    expect(formatSalary(j).label).toBe('₹3L / yr');
  });

  it('explicit monthly period stays monthly even for large stipends', () => {
    const j = job({ title: 'Design Intern', experienceLevel: 'internship',
      salaryRange: { min: 25000, max: 40000, currency: 'INR', period: 'month' } });
    expect(formatSalary(j).label).toBe('₹25k–40k / mo');
    expect(salaryPeriod(j)).toBe('month');
  });

  it('small intern stipend with no period reads monthly and labelled estimate when sample', () => {
    const j = job({ id: 'job-7', title: 'Intern', experienceLevel: 'internship', isSample: true,
      salaryRange: { min: 15000, max: 40000, currency: 'INR' } });
    expect(formatSalary(j).label).toBe('Level-based est. ₹15k–40k / mo');
  });

  it('regular annual fresher salary in LPA', () => {
    const j = job({ salaryRange: { min: 400000, max: 600000, currency: 'INR', period: 'year' } });
    expect(formatSalary(j).label).toBe('₹4L–6L / yr');
  });

  it('non-INR keeps currency and period unit', () => {
    const j = job({ salaryRange: { min: 60000, max: 90000, currency: 'USD', period: 'year' } });
    expect(formatSalary(j).label).toBe('USD 60k–90k / yr');
  });

  it('undisclosed salary', () => {
    expect(formatSalary(job({})).label).toBe('Salary not disclosed');
    expect(formatSalary(job({ salaryRange: { min: 0, max: 0, currency: 'INR' } })).isDisclosed).toBe(false);
  });
});
