import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { z } from 'zod';
import { aiRateLimitOk, clientIp } from '@/lib/security';
import { rankJobsWithAi } from '@/lib/ai';
import { DEFAULT_CANDIDATE_PROFILE } from '@/lib/ai-fallback';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';

const ProfileSchema = z.object({
  education: z.string().min(1).max(120).optional(),
  skills: z.array(z.string().min(1).max(60)).min(1).max(20).optional(),
  locationPreference: z.string().max(80).optional(),
});

const JobStubSchema = z.object({
  id: z.string().min(1),
});

const RankRequestSchema = z.object({
  profile: ProfileSchema.optional(),
  jobIds: z.array(z.string().min(1)).max(10).optional(),
  jobs: z.array(JobStubSchema).max(10).optional(),
});

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  if (!aiRateLimitOk(clientIp(request.headers))) return NextResponse.json({ error: 'Too many requests. Please wait a bit.' }, { status: 429 });
  try {
    const body = await request.json().catch(() => null);
    const parsed = RankRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid request payload', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const requestedIds = parsed.data.jobIds ?? parsed.data.jobs?.map(j => j.id) ?? [];
    const allJobs = await getJobsFromDbOrMock();
    const jobById = new Map(allJobs.map(job => [job.id, job]));

    const targetJobs =
      requestedIds.length > 0
        ? requestedIds.map(id => jobById.get(id)).filter((j): j is NonNullable<typeof j> => Boolean(j)).slice(0, 10)
        : allJobs.slice(0, 10);

    const profile = {
      education: parsed.data.profile?.education ?? DEFAULT_CANDIDATE_PROFILE.education,
      skills: parsed.data.profile?.skills ?? DEFAULT_CANDIDATE_PROFILE.skills,
      locationPreference: parsed.data.profile?.locationPreference,
    };

    const rateLimitKey =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';

    const result = await rankJobsWithAi(targetJobs, profile, rateLimitKey);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { source: 'fallback', cached: false, rankings: [] },
      { status: 200 }
    );
  }
}
