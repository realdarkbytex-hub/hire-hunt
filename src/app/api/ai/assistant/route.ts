import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { z } from 'zod';
import { aiRateLimitOk, clientIp } from '@/lib/security';
import { ASSISTANT_ROUTE_DEADLINE_MS, askJobAssistantWithAi } from '@/lib/ai';
import { DEFAULT_CANDIDATE_PROFILE, findMatchingJobsFallback } from '@/lib/ai-fallback';
import { getCachedCatalogJobs, getJobsFromDbOrMock } from '@/lib/jobs/repository';

const AssistantRequestSchema = z.object({
  query: z.string().trim().min(1).max(280),
  profile: z
    .object({
      education: z.string().min(1).max(120).optional(),
      skills: z.array(z.string().min(1).max(60)).min(1).max(20).optional(),
    })
    .optional(),
});

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  if (!aiRateLimitOk(clientIp(request.headers))) return NextResponse.json({ error: 'Too many requests. Please wait a bit.' }, { status: 429 });
  // Hard deadline from route entry: covers body parse + catalog load + AI.
  const deadlineAt = Date.now() + ASSISTANT_ROUTE_DEADLINE_MS;
  let query = '';
  let profile = DEFAULT_CANDIDATE_PROFILE;
  try {
    const body = await request.json().catch(() => null);
    const parsed = AssistantRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please enter a valid job question.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    query = parsed.data.query;
    profile = {
      education: parsed.data.profile?.education ?? DEFAULT_CANDIDATE_PROFILE.education,
      skills: parsed.data.profile?.skills ?? DEFAULT_CANDIDATE_PROFILE.skills,
    };
    const rateLimitKey =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';

    const work = (async () => {
      const availableJobs = await getJobsFromDbOrMock();
      return askJobAssistantWithAi(query, availableJobs, profile, rateLimitKey, { deadlineAt });
    })();

    const result = await Promise.race([
      work,
      new Promise<ReturnType<typeof findMatchingJobsFallback>>((resolve) =>
        setTimeout(
          () => {
            // Deadline hit (cold catalog/AI): keyword fallback over the
            // last cached catalog if we have one, else an honest empty.
            const cached = getCachedCatalogJobs();
            resolve(
              cached
                ? findMatchingJobsFallback(
                    cached.filter((j) => j.status !== 'filled' && j.status !== 'closed'),
                    query,
                    profile,
                    6
                  )
                : { source: 'fallback', cached: false, message: 'No matching jobs found', jobs: [] }
            );
          },
          Math.max(1, deadlineAt - Date.now())
        )
      ),
    ]);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { source: 'fallback', cached: false, message: 'No matching jobs found', jobs: [] },
      { status: 200 }
    );
  }
}
