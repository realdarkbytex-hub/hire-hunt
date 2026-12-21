import { describe, it, expect } from 'vitest';
import { inferJobMetaFromSlug, isJobFulfilled } from '@/lib/jobs/fulfilled';

describe('Job Fulfilled detection & slug inference', () => {
  const now = new Date('2026-11-26T12:00:00.000Z').getTime();

  it('marks jobs with status filled/closed or isActive=false as fulfilled', () => {
    expect(
      isJobFulfilled(
        { status: 'filled', isActive: true, postedAt: '2026-11-25T00:00:00.000Z' },
        now
      )
    ).toBe(true);

    expect(
      isJobFulfilled(
        { status: 'closed', isActive: true, postedAt: '2026-11-25T00:00:00.000Z' },
        now
      )
    ).toBe(true);

    expect(
      isJobFulfilled(
        { status: 'open', isActive: false, postedAt: '2026-11-25T00:00:00.000Z' },
        now
      )
    ).toBe(true);
  });

  it('marks ghost-aged jobs (posted > 60d AND lastSeen > 7d) as fulfilled', () => {
    expect(
      isJobFulfilled(
        {
          status: 'open',
          isActive: true,
          postedAt: '2026-09-01T00:00:00.000Z', // 86 days ago
          lastSeenAt: '2026-11-10T00:00:00.000Z', // 16 days ago
        },
        now
      )
    ).toBe(true);

    // Posted > 60d but seen 2 days ago -> still open
    expect(
      isJobFulfilled(
        {
          status: 'open',
          isActive: true,
          postedAt: '2026-09-01T00:00:00.000Z',
          lastSeenAt: '2026-11-24T00:00:00.000Z',
        },
        now
      )
    ).toBe(false);
  });

  it('infers company, title, and specialization from missing job slug', () => {
    const meta = inferJobMetaFromSlug('supabase-backend-intern-00003o');
    expect(meta.company).toBe('Supabase');
    expect(meta.title).toBe('Backend Intern');
    expect(meta.specialization).toContain('backend');
  });
});
