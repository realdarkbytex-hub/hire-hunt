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

/**
 * Cap descriptions for list pages (home/collections) that ship the whole
 * catalog to a client component. The drawer, contract filter and skill-fit
 * corpus only need the opening of the text; the full description stays on
 * the job detail page (loaded from DB by slug). At 80+ ATS boards the
 * uncapped catalog (up to 6k chars/job) dominates page weight.
 */
export const LIST_DESCRIPTION_MAX_CHARS = 1500;
export function trimJobDescriptions(
  jobs: Job[],
  maxChars: number = LIST_DESCRIPTION_MAX_CHARS
): Job[] {
  return jobs.map((job) =>
    job.description.length > maxChars
      ? { ...job, description: job.description.slice(0, maxChars) }
      : job
  );
}
