import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  APPLICATIONS_STORAGE_KEY,
  SAVED_IDS_STORAGE_KEY,
  mergeSavedIdsIntoApplications,
  readSavedJobIds,
  removeSavedJobFromStore,
} from '@/lib/jobs/saved-store';
import type { Job } from '@/types/job';

function stubLocalStorage() {
  const store = new Map<string, string>();
  const localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
  vi.stubGlobal('window', { localStorage });
  return store;
}

const job = { id: 'job-1', slug: 'job-1' } as Job;

describe('removeSavedJobFromStore (tracker delete sync)', () => {
  beforeEach(() => stubLocalStorage());
  afterEach(() => vi.unstubAllGlobals());

  it('clears both storage keys so Home stops showing the job as saved', () => {
    window.localStorage.setItem(SAVED_IDS_STORAGE_KEY, JSON.stringify(['job-1', 'job-2']));
    window.localStorage.setItem(
      APPLICATIONS_STORAGE_KEY,
      JSON.stringify([
        { id: 'saved-job-1', jobId: 'job-1', jobSlug: 'job-1', status: 'saved' },
        { id: 'app-2', jobId: 'job-2', jobSlug: 'job-2', status: 'applied' },
      ])
    );

    const remaining = removeSavedJobFromStore('job-1');

    expect(Array.from(remaining)).toEqual(['job-2']);
    expect(readSavedJobIds().has('job-1')).toBe(false);
    const apps = JSON.parse(window.localStorage.getItem(APPLICATIONS_STORAGE_KEY)!);
    expect(apps).toHaveLength(1);
    expect(apps[0].jobId).toBe('job-2');
  });

  it('deleted saved job is not resurrected by mergeSavedIdsIntoApplications', () => {
    window.localStorage.setItem(SAVED_IDS_STORAGE_KEY, JSON.stringify(['job-1']));
    window.localStorage.setItem(APPLICATIONS_STORAGE_KEY, JSON.stringify([]));

    removeSavedJobFromStore('job-1');

    expect(mergeSavedIdsIntoApplications([], [job])).toEqual([]);
  });
});
