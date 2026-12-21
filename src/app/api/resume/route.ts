import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/db';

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
  const body = await request.json().catch(() => null);
  const resume = body?.resume;
  if (!resume || typeof resume !== 'object') return NextResponse.json({ error: 'Invalid resume' }, { status: 400 });
  const skills = Array.isArray(resume.skills) ? resume.skills.filter((s: unknown) => typeof s === 'string').slice(0, 20) : [];
  await prisma.userProfile.upsert({
    where: { userId: session.user.id },
    create: { userId: session.user.id, headline: resume.headline || null, bio: resume.summary || null, skills, projects: { resume }, linkedinUrl: resume.linkedin || null, githubUrl: resume.github || null, portfolioUrl: resume.portfolio || null },
    update: { headline: resume.headline || null, bio: resume.summary || null, skills, projects: { resume }, linkedinUrl: resume.linkedin || null, githubUrl: resume.github || null, portfolioUrl: resume.portfolio || null },
  });
  return NextResponse.json({ ok: true });
}
