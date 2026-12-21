import { NextResponse } from 'next/server';
import { fetchIndustryPulse, CAREER_ROADMAPS, PUBLIC_API_CATALOG, computeSkillDemand } from '@/lib/jobs/public-apis';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [articles, catalog] = await Promise.all([
    fetchIndustryPulse(),
    getJobsFromDbOrMock().catch(() => []),
  ]);
  // Same open catalog (and denominator) as the industry page and listings —
  // never the mock dataset. Sample-only catalogs are flagged, not hidden.
  const catalogJobs = catalog.filter((j) => !isJobFulfilled(j));
  const skillDemand = computeSkillDemand(catalogJobs);

  return NextResponse.json(
    {
      articles,
      roadmaps: CAREER_ROADMAPS,
      apis: PUBLIC_API_CATALOG,
      skillDemand,
      catalogCount: catalogJobs.length,
      isSampleCatalog: catalogJobs.length > 0 && catalogJobs.every((j) => j.isSample),
      fetchedAt: new Date().toISOString(),
    },
    {
      headers: {
        'Cache-Control': 's-maxage=300, stale-while-revalidate=600',
      },
    }
  );
}
