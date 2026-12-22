import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { z } from 'zod';
import { aiRateLimitOk, clientIp } from '@/lib/security';
import { summarizeJobWithAi } from '@/lib/ai';
import { DEFAULT_CANDIDATE_PROFILE } from '@/lib/ai-fallback';
import { resolveJobDetailBySlug } from '@/lib/jobs/repository';

const SummarizeRequestSchema = z.object({
  slug: z.string().min(1).max(240),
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
  try {
    const body = await request.json().catch(() => null);
    const parsed = SummarizeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid request payload', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const resolution = await resolveJobDetailBySlug(parsed.data.slug);
    if (!resolution.job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const profile = {
      education: parsed.data.profile?.education ?? DEFAULT_CANDIDATE_PROFILE.education,
      skills: parsed.data.profile?.skills ?? [],
    };

    const result = await summarizeJobWithAi(resolution.job, profile);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      {
        source: 'fallback',
        cached: false,
        summary: 'Unable to load job fit summary right now.',
        matchedSkills: [],
        missingSkills: [],
      },
      { status: 200 }
    );
  }
}
