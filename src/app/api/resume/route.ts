import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/auth';
import { prisma } from '@/lib/db';
import type { Prisma } from '@prisma/client';
import { normalizeUrl, sanitizeResume, validateResume, type ResumeData } from '@/lib/resume';

const MAX_BODY_BYTES = 50_000;
const str = (max: number) => z.string().max(max).default('');
/** Accept "linkedin.com/in/x" etc. — normalize to https:// before validating,
 *  instead of rejecting the whole save for a missing scheme. */
const urlOrEmpty = z.string().max(300).default('').transform(normalizeUrl).refine(
  (v) => v === '' || /^https:\/\/[^\s]+\.[^\s]+$/i.test(v),
  'URL must be a valid https:// link'
);
const ResumeSchema = z.object({
  name: str(120), headline: str(160), email: str(160), phone: str(40), location: str(120),
  linkedin: urlOrEmpty, github: urlOrEmpty, portfolio: urlOrEmpty, summary: str(2000),
  skills: z.array(z.string().max(60)).max(30).default([]),
  experience: z.array(z.object({
    id: str(40), role: str(160), company: str(160), location: str(120),
    start: str(40), end: str(40), bullets: z.array(z.string().max(600)).max(12).default([]),
  })).max(15).default([]),
  education: z.array(z.object({
    id: str(40), degree: str(200), school: str(200), year: str(40), details: str(600),
  })).max(10).default([]),
  projects: z.array(z.object({
    id: str(40), name: str(160), link: urlOrEmpty, description: str(1000),
  })).max(15).default([]),
  template: z.enum(['classic', 'emerald', 'compact']).default('emerald'),
  updatedAt: z.number().int().nonnegative().default(0),
}).strip();

function storedResume(profile: { projects: unknown } | null): ResumeData | null {
  const projects = profile?.projects as { resume?: unknown } | null;
  return projects?.resume ? sanitizeResume(projects.resume) : null;
}

/** Signed-in resume save: stored in existing user_profiles row (no schema change). */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const profile = await prisma.userProfile.findUnique({ where: { userId: session.user.id } });
    const resume = storedResume(profile);
    return NextResponse.json({ resume, updatedAt: resume?.updatedAt ?? 0 });
  } catch {
    return NextResponse.json({ error: 'Could not load your saved resume. Please retry.' }, { status: 500 });
  }
}
export async function PUT(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return NextResponse.json({ error: 'Resume too large' }, { status: 413 });
  let body: unknown = null;
  try { body = JSON.parse(text); } catch { /* handled below */ }
  const parsed = ResumeSchema.safeParse((body as { resume?: unknown } | null)?.resume);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path.join('.') || 'resume';
    return NextResponse.json(
      { error: `Invalid resume: ${field} — ${issue?.message ?? 'check the highlighted fields'}`, field },
      { status: 400 },
    );
  }
  const resume: ResumeData = { ...parsed.data };
  const issues = validateResume(resume);
  if (issues.length) {
    return NextResponse.json({ error: issues[0].message, field: issues[0].field, issues }, { status: 400 });
  }
  try {
    const existing = await prisma.userProfile.findUnique({ where: { userId: session.user.id } });
    const server = storedResume(existing);
    // Conflict guard: a stale copy (older updatedAt) must not overwrite a newer
    // saved resume. Return the newer copy so the client can adopt it.
    if (server && (server.updatedAt ?? 0) > (resume.updatedAt ?? 0)) {
      return NextResponse.json(
        { error: 'A newer version is saved on your account.', resume: server, updatedAt: server.updatedAt ?? 0 },
        { status: 409 },
      );
    }
    const skills = resume.skills.slice(0, 20);
    // Preserve any other keys already stored under projects — only replace resume.
    const prevProjects = (existing?.projects && typeof existing.projects === 'object' && !Array.isArray(existing.projects))
      ? (existing.projects as Record<string, unknown>) : {};
    const projects = JSON.parse(JSON.stringify({ ...prevProjects, resume })) as Prisma.InputJsonObject;
    await prisma.userProfile.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, headline: resume.headline || null, bio: resume.summary || null, skills, projects, linkedinUrl: resume.linkedin || null, githubUrl: resume.github || null, portfolioUrl: resume.portfolio || null },
      update: { headline: resume.headline || null, bio: resume.summary || null, skills, projects, linkedinUrl: resume.linkedin || null, githubUrl: resume.github || null, portfolioUrl: resume.portfolio || null },
    });
    return NextResponse.json({ ok: true, updatedAt: resume.updatedAt ?? 0 });
  } catch {
    return NextResponse.json({ error: 'Could not save to your account. Your edits are kept on this device — please retry.' }, { status: 500 });
  }
}
