import { describe, expect, it } from 'vitest';
import { MOCK_JOBS, getCollections } from '@/lib/jobs/mock-data';
import { filterJobs } from '@/lib/jobs/ingestion';
import { dedupeJobsBySignature } from '@/lib/jobs/repository';

describe('Data honesty & link integrity checks', () => {
  it('never fabricates synthetic /careers/<slug> Apply URLs in the seeded catalog', () => {
    const fabricated = MOCK_JOBS.filter(
      (j) => /^https?:\/\/[^/]+\/careers\/[a-z0-9-]+-[0-9a-z]{6}$/i.test(j.applyUrl || '')
    );
    expect(fabricated).toHaveLength(0);
  });

  it('produces deterministic open catalog counts across calls', () => {
    const dedupedA = dedupeJobsBySignature(MOCK_JOBS);
    const dedupedB = dedupeJobsBySignature(MOCK_JOBS);
    expect(dedupedA.length).toBe(dedupedB.length);
    expect(dedupedA[0]?.id).toBe(dedupedB[0]?.id);
  });

  it('Cloud / DevOps collection strictly matches devops-cloud specialization', () => {
    const cloud = getCollections().find((c) => c.slug === 'cloud-devops');
    expect(cloud).toBeDefined();
    const list = filterJobs(MOCK_JOBS, cloud!.filters);
    expect(cloud!.jobCount).toBe(list.length);
    expect(list.every((j) => j.specialization.includes('devops-cloud'))).toBe(true);
  });
});

import { computeSkillDemand } from '@/lib/jobs/public-apis';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';

describe('Career Growth top-skills denominator', () => {
  it('counts each job once per skill over the open catalog denominator', () => {
    const catalog = dedupeJobsBySignature(MOCK_JOBS).filter((j) => !isJobFulfilled(j));
    const demand = computeSkillDemand(catalog);
    for (const item of demand) {
      const expected = catalog.filter((j) => j.techStack.includes(item.skill)).length;
      expect(item.count).toBe(expected);
      expect(item.sharePct).toBe(Math.round((expected / catalog.length) * 100));
    }
  });
});
