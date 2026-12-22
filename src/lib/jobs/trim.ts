import type { Job } from '@/types/job';

/**
 * Strip long text fields before handing jobs to a client component that
 * never renders them (metrics, related-job cards). Description is the
 * bulk of the catalog payload. Do NOT use where the drawer, contract
 * filter, or skill-fit corpus reads description/highlights (home,
 * collections, dashboard).
 */
export function stripJobText(jobs: Job[]): Job[] {
  return jobs.map((job) => ({ ...job, description: '', requirements: [], highlights: [] }));
}
