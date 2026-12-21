import { NextResponse } from 'next/server';
import { fetchPublicJobs } from '@/lib/jobs/public-apis';

export const dynamic = 'force-dynamic';

export async function GET() {
  const result = await fetchPublicJobs();
  return NextResponse.json(result, {
    headers: {
      'Cache-Control': 's-maxage=300, stale-while-revalidate=600',
    },
  });
}
