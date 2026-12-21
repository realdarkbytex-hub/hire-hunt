import { describe, it, expect } from 'vitest';
import { normalizeJob, deduplicateJobs } from '@/lib/jobs/ingestion';

describe('Job Ingestion Pipeline', () => {
  it('normalizes raw job fields into canonical Job shape', () => {
    const normalized = normalizeJob(
      {
        title: 'Frontend Engineer Intern',
        company: 'Zerodha',
        location: 'Remote India',
        description: 'Build React and TypeScript interfaces.',
        applyUrl: 'https://zerodha.com/careers/frontend-intern',
        sourceBoard: 'Company Careers',
        techStack: ['React', 'TypeScript'],
      },
      'test'
    );

    expect(normalized.workMode).toBe('remote');
    expect(normalized.experienceLevel).toBe('internship');
    expect(normalized.company).toBe('Zerodha');
    expect(normalized.slug).toContain('frontend-engineer-intern');
    expect(normalized.specialization.length).toBeGreaterThan(0);
  });

  it('deduplicates jobs with matching company + title', () => {
    const first = normalizeJob(
      {
        title: 'Backend Engineer',
        company: 'Razorpay',
        location: 'Bengaluru',
        description: 'Node.js & PostgreSQL',
        applyUrl: 'https://razorpay.com/jobs/1',
        sourceBoard: 'Company Careers',
        postedAt: '2026-11-20T00:00:00.000Z',
      },
      'src1'
    );

    const duplicate = normalizeJob(
      {
        title: 'Backend Engineer',
        company: 'Razorpay',
        location: 'Bengaluru',
        description: 'Node.js & PostgreSQL',
        applyUrl: 'https://board.example.com/jobs/99',
        sourceBoard: 'Aggregator',
        postedAt: '2026-11-25T00:00:00.000Z',
      },
      'src2'
    );

    const { unique, groups } = deduplicateJobs([first, duplicate]);
    expect(unique).toHaveLength(1);
    expect(groups).toHaveLength(1);
    expect(groups[0].reason).toBe('same-company-title');
  });
});
