import { NextResponse } from 'next/server';
import { resolveJobDetailBySlug } from '@/lib/jobs/repository';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const result = await resolveJobDetailBySlug(slug);

  return NextResponse.json({
    status: result.status,
    job: result.job,
    inferredMeta: result.inferredMeta,
    similarJobs: result.similarJobs,
  });
}
