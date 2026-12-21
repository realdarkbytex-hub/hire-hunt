import type { Application, Job } from '@/types/job';

export const SAVED_IDS_STORAGE_KEY = 'hirehunt_saved_job_ids';
export const APPLICATIONS_STORAGE_KEY = 'hire-hunt-applications';

export function readSavedJobIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(SAVED_IDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return new Set(parsed.filter((id): id is string => typeof id === 'string'));
      }
    }
    // Also backfill from applications with status 'saved'
    const appsRaw = window.localStorage.getItem(APPLICATIONS_STORAGE_KEY);
    if (appsRaw) {
      const apps = JSON.parse(appsRaw);
      if (Array.isArray(apps)) {
        return new Set(
          apps
            .filter((a: Application) => a?.status === 'saved' && typeof a?.jobId === 'string')
            .map((a: Application) => a.jobId)
        );
      }
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

export function readStoredApplications(): Application[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(APPLICATIONS_STORAGE_KEY);
    const parsed: Application[] = raw && Array.isArray(JSON.parse(raw)) ? JSON.parse(raw) : [];
    return parsed;
  } catch {
    return [];
  }
}

/**
 * Single source of truth for toggling a saved job across Home, Collections, Detail, and Tracker.
 * Writes BOTH hirehunt_saved_job_ids and hire-hunt-applications (status: 'saved').
 */
export function toggleSavedJobInStore(job: Job): Set<string> {
  const savedIds = readSavedJobIds();
  const apps = readStoredApplications();
  const now = new Date().toISOString();

  if (savedIds.has(job.id)) {
    savedIds.delete(job.id);
    const filteredApps = apps.filter((a) => !(a.jobId === job.id && a.status === 'saved'));
    try {
      window.localStorage.setItem(SAVED_IDS_STORAGE_KEY, JSON.stringify(Array.from(savedIds)));
      window.localStorage.setItem(APPLICATIONS_STORAGE_KEY, JSON.stringify(filteredApps));
    } catch {
      // ignore quota errors
    }
  } else {
    savedIds.add(job.id);
    const exists = apps.some((a) => a.jobId === job.id);
    const nextApps = exists
      ? apps
      : [
          {
            id: `saved-${job.id}`,
            jobId: job.id,
            jobSlug: job.slug,
            status: 'saved' as const,
            appliedAt: now,
            updatedAt: now,
            notes: '',
          },
          ...apps,
        ];
    try {
      window.localStorage.setItem(SAVED_IDS_STORAGE_KEY, JSON.stringify(Array.from(savedIds)));
      window.localStorage.setItem(APPLICATIONS_STORAGE_KEY, JSON.stringify(nextApps));
    } catch {
      // ignore quota errors
    }
  }

  return savedIds;
}

/**
 * Merges saved job IDs into an applications list so Tracker always reflects jobs saved on Home/Collections/Detail.
 */
export function mergeSavedIdsIntoApplications(apps: Application[], jobs: Job[]): Application[] {
  const savedIds = readSavedJobIds();
  if (savedIds.size === 0) return apps;
  const byJobId = new Set(apps.map((a) => a.jobId));
  const now = new Date().toISOString();
  const extras: Application[] = [];
  for (const jobId of savedIds) {
    if (byJobId.has(jobId)) continue;
    const job = jobs.find((j) => j.id === jobId);
    if (!job) continue;
    extras.push({
      id: `saved-${job.id}`,
      jobId: job.id,
      jobSlug: job.slug,
      status: 'saved',
      appliedAt: now,
      updatedAt: now,
      notes: '',
    });
  }
  return extras.length > 0 ? [...extras, ...apps] : apps;
}

/**
 * Removes a job from the shared saved store (both localStorage keys).
 * Tracker delete must call this so Home/Collections stop showing the job as saved
 * and mergeSavedIdsIntoApplications cannot resurrect it in the Tracker.
 */
export function removeSavedJobFromStore(jobId: string): Set<string> {
  const savedIds = readSavedJobIds();
  savedIds.delete(jobId);
  const apps = readStoredApplications().filter(
    (a) => !(a.jobId === jobId && a.status === 'saved')
  );
  try {
    window.localStorage.setItem(SAVED_IDS_STORAGE_KEY, JSON.stringify(Array.from(savedIds)));
    window.localStorage.setItem(APPLICATIONS_STORAGE_KEY, JSON.stringify(apps));
  } catch {
    // ignore quota errors
  }
  return savedIds;
}
