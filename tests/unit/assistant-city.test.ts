import { describe, it, expect } from 'vitest';
import { findMatchingJobsFallback, jobMatchesCity, parseAssistantQuery } from '@/lib/ai-fallback';
import type { Job } from '@/types/job';

const job = (o: Partial<Job>): Job => ({
  id: '1', slug: 'a', title: 'Sales Executive', company: 'Acme', location: 'Bengaluru',
  workMode: 'onsite', experienceLevel: 'fresher', description: 'sales crm negotiation',
  techStack: [], specialization: [], highlights: [], requirements: [],
  postedAt: new Date().toISOString(), status: 'open', category: 'Sales', ...o,
} as Job);

const jobs = [
  job({ id: 'b1', location: 'Bengaluru' }),
  job({ id: 'b2', location: 'Bangalore, India' }),
  job({ id: 'd1', location: 'Delhi' }),
  job({ id: 'm1', location: 'Mumbai', experienceLevel: 'junior' }),
  job({ id: 'h1', title: 'Staff Nurse', category: 'Healthcare', location: 'Bengaluru', description: 'patient care nursing' }),
];

describe('assistant city hard filter', () => {
  it('parses city with aliases', () => {
    expect(parseAssistantQuery('sales jobs for fresher in Bengaluru').city).toBe('Bengaluru');
    expect(parseAssistantQuery('jobs in bangalore').city).toBe('Bengaluru');
    expect(parseAssistantQuery('finance internships in New Delhi').city).toBe('Delhi');
    expect(parseAssistantQuery('hr jobs in gurgaon').city).toBe('Gurugram');
    expect(parseAssistantQuery('remote sales jobs').city).toBeNull();
  });
  it('jobMatchesCity handles aliases, rejects other cities', () => {
    expect(jobMatchesCity(job({ location: 'Bangalore' }), 'Bengaluru')).toBe(true);
    expect(jobMatchesCity(job({ location: 'Delhi NCR' }), 'Delhi')).toBe(true);
    expect(jobMatchesCity(job({ location: 'Noida' }), 'Delhi')).toBe(false);
    expect(jobMatchesCity(job({ location: 'Remote, India', workMode: 'remote' }), 'Remote India')).toBe(true);
  });
  it('"sales jobs for fresher in Bengaluru" returns Bengaluru sales only', () => {
    const r = findMatchingJobsFallback(jobs, 'sales jobs for fresher in Bengaluru');
    expect(r.jobs.map(j => j.id).sort()).toEqual(['b1', 'b2']);
    expect(r.message).toMatch(/in Bengaluru/);
    expect(r.message).not.toMatch(/No exact match/);
  });
  it('no city match -> closest same profession, labelled not exact', () => {
    const r = findMatchingJobsFallback(jobs, 'sales jobs for fresher in Jaipur');
    expect(r.jobs.length).toBeGreaterThan(0);
    expect(r.jobs.every(j => j.category === 'Sales')).toBe(true);
    expect(r.message).toMatch(/No exact match/);
    expect(r.message).toMatch(/not exact/);
  });
  it('city-only query hard-filters location', () => {
    const r = findMatchingJobsFallback(jobs, 'jobs in Bengaluru');
    expect(r.jobs.every(j => /bengaluru|bangalore/i.test(j.location))).toBe(true);
    expect(r.jobs.length).toBe(3);
  });
});
