import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/auth';
import { prisma } from '@/lib/db';

const MAX_BODY_BYTES = 50_000;
const str = (max: number) => z.string().max(max).default('');
const httpsOrEmpty = z.string().max(300).default('').refine(
  (v) => v === '' || /^https:\/\//i.test(v),
  'URL must start with https://'
);
const ResumeSchema = z.object({
  name: str(120), headline: str(160), email: str(160), phone: str(40), location: str(120),
  linkedin: httpsOrEmpty, github: httpsOrEmpty, portfolio: httpsOrEmpty, summary: str(2000),
  skills: z.array(z.string().max(60)).max(30).default([]),
  experience: z.array(z.object({
    id: str(40), role: str(160), company: str(160), location: str(120),
    start: str(40), end: str(40), bullets: z.array(z.string().max(600)).max(12).default([]),
  })).max(15).default([]),
  education: z.array(z.object({
    id: str(40), degree: str(200), school: str(200), year: str(40), details: str(600),
  })).max(10).default([]),
  projects: z.array(z.object({
    id: str(40), name: str(160), link: httpsOrEmpty, description: str(1000),
  })).max(15).default([]),
  template: z.enum(['classic', 'emerald', 'compact']).default('emerald'),
}).strip();

/** Signed-in resume save: stored in existing user_profiles row (no schema change). */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const profile = await prisma.userProfile.findUnique({ where: { userId: session.user.id } });
  const projects = profile?.projects as { resume?: unknown } | null;
  return NextResponse.json({ resume: projects?.resume ?? null });
}
export async function PUT(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return NextResponse.json({ error: 'Resume too large' }, { status: 413 });
  let body: unknown = null;
  try { body = JSON.parse(text); } catch { /* handled below */ }
  const parsed = ResumeSchema.safeParse((body as { resume?: unknown } | null)?.resume);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid resume' }, { status: 400 });
  const resume = parsed.data;
  const skills = resume.skills.slice(0, 20);
  await prisma.userProfile.upsert({
    where: { userId: session.user.id },
    create: { userId: session.user.id, headline: resume.headline || null, bio: resume.summary || null, skills, projects: { resume }, linkedinUrl: resume.linkedin || null, githubUrl: resume.github || null, portfolioUrl: resume.portfolio || null },
    update: { headline: resume.headline || null, bio: resume.summary || null, skills, projects: { resume }, linkedinUrl: resume.linkedin || null, githubUrl: resume.github || null, portfolioUrl: resume.portfolio || null },
  });
  return NextResponse.json({ ok: true });
}
