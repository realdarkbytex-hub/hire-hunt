import { NextResponse } from 'next/server';
import { fetchIndustryPulse, CAREER_ROADMAPS, PUBLIC_API_CATALOG, computeSkillDemand } from '@/lib/jobs/public-apis';
import { MOCK_JOBS } from '@/lib/jobs/mock-data';

export const dynamic = 'force-dynamic';

export async function GET() {
  const articles = await fetchIndustryPulse();
  const skillDemand = computeSkillDemand(MOCK_JOBS);

  return NextResponse.json(
    {
      articles,
      roadmaps: CAREER_ROADMAPS,
      apis: PUBLIC_API_CATALOG,
      skillDemand,
      fetchedAt: new Date().toISOString(),
    },
    {
      headers: {
        'Cache-Control': 's-maxage=300, stale-while-revalidate=600',
      },
    }
  );
}
