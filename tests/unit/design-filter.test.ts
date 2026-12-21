import { describe, expect, it } from 'vitest';
import {
  EMPTY_DESIGN_FILTERS,
  filterDesignJobs,
  type DesignJob,
} from '@/lib/jobs/design-filter';

function job(partial: Partial<DesignJob>): DesignJob {
  return {
    id: 'x',
    slug: 'x',
    title: 'Role',
    company: 'Acme',
    location: 'Delhi',
    workMode: 'onsite',
    experienceLevel: 'fresher',
    category: 'Software',
    techStack: [],
    postedAt: '2026-12-20T00:00:00.000Z',
    applyUrl: 'https://example.com/apply',
    ...partial,
  };
}

const jobs = [
  job({ id: '1', title: 'Frontend Developer', company: 'Razorpay', location: 'Remote', workMode: 'remote', techStack: ['React', 'TypeScript'] }),
  job({ id: '2', title: 'Sales Executive', company: 'Swiggy', location: 'Mumbai', category: 'Sales', experienceLevel: 'junior' }),
  job({ id: '3', title: 'Data Analyst Intern', company: 'Cred', location: 'Bengaluru', category: 'Data', experienceLevel: 'internship', techStack: ['SQL'], isRemoteIndia: true }),
  job({ id: '4', title: 'Support Associate', company: 'Zeta', location: 'Pune', category: undefined }),
];

const ids = (list: DesignJob[]) => list.map((j) => j.id);

describe('filterDesignJobs', () => {
  it('returns everything with empty filters', () => {
    expect(ids(filterDesignJobs(jobs, EMPTY_DESIGN_FILTERS))).toEqual(['1', '2', '3', '4']);
  });

  it('AND-matches query tokens across title, company and skills', () => {
    expect(ids(filterDesignJobs(jobs, { ...EMPTY_DESIGN_FILTERS, query: 'react razorpay' }))).toEqual(['1']);
    expect(ids(filterDesignJobs(jobs, { ...EMPTY_DESIGN_FILTERS, query: 'react swiggy' }))).toEqual([]);
    expect(ids(filterDesignJobs(jobs, { ...EMPTY_DESIGN_FILTERS, query: '  SQL ' }))).toEqual(['3']);
  });

  it('filters by profession, treating missing category as Other', () => {
    expect(ids(filterDesignJobs(jobs, { ...EMPTY_DESIGN_FILTERS, profession: 'sales' }))).toEqual(['2']);
    expect(ids(filterDesignJobs(jobs, { ...EMPTY_DESIGN_FILTERS, profession: 'Other' }))).toEqual(['4']);
  });

  it('filters by level and remote (workMode or isRemoteIndia)', () => {
    expect(ids(filterDesignJobs(jobs, { ...EMPTY_DESIGN_FILTERS, level: 'internship' }))).toEqual(['3']);
    expect(ids(filterDesignJobs(jobs, { ...EMPTY_DESIGN_FILTERS, remoteOnly: true }))).toEqual(['1', '3']);
  });

  it('combines profession + level + remote + query', () => {
    expect(
      ids(filterDesignJobs(jobs, { query: 'analyst', profession: 'Data', level: 'internship', remoteOnly: true }))
    ).toEqual(['3']);
    expect(
      ids(filterDesignJobs(jobs, { query: 'analyst', profession: 'Sales', level: null, remoteOnly: false }))
    ).toEqual([]);
  });
});
