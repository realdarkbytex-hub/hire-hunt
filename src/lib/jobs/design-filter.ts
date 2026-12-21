import type { ExperienceLevel, Job } from '@/types/job';

/** Trimmed job shape sent to the /design/* preview pages (no descriptions). */
export type DesignJob = Pick<
  Job,
  | 'id'
  | 'slug'
  | 'title'
  | 'company'
  | 'location'
  | 'workMode'
  | 'experienceLevel'
  | 'category'
  | 'techStack'
  | 'postedAt'
  | 'postedDateClamped'
  | 'applyUrl'
  | 'salaryRange'
  | 'isRemoteIndia'
  | 'isSample'
>;

export interface DesignFilters {
  query: string;
  /** Profession label (job.category, 'Other' when unset); null = all. */
  profession: string | null;
  /** Experience level; null = all. */
  level: ExperienceLevel | null;
  remoteOnly: boolean;
}

export const EMPTY_DESIGN_FILTERS: DesignFilters = {
  query: '',
  profession: null,
  level: null,
  remoteOnly: false,
};

export function professionOf(job: Pick<DesignJob, 'category'>): string {
  return job.category?.trim() || 'Other';
}

function searchableText(job: DesignJob): string {
  return [
    job.title,
    job.company,
    job.location,
    professionOf(job),
    job.workMode,
    job.experienceLevel,
    ...job.techStack,
  ]
    .join(' ')
    .toLowerCase();
}

/**
 * Pure filter for the design-variant homepages. Query tokens are AND-matched
 * across title/company/location/profession/skills, so "react remote" and
 * "sales delhi" both narrow instead of widening.
 */
export function filterDesignJobs<T extends DesignJob>(jobs: T[], filters: DesignFilters): T[] {
  const tokens = filters.query.toLowerCase().split(/\s+/).filter(Boolean);
  return jobs.filter((job) => {
    if (filters.profession && professionOf(job).toLowerCase() !== filters.profession.toLowerCase()) {
      return false;
    }
    if (filters.level && job.experienceLevel !== filters.level) return false;
    if (filters.remoteOnly && job.workMode !== 'remote' && !job.isRemoteIndia) return false;
    if (tokens.length > 0) {
      const text = searchableText(job);
      if (!tokens.every((token) => text.includes(token))) return false;
    }
    return true;
  });
}
