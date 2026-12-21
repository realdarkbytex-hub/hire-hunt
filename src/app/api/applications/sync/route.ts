import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/db';
import { syncApplicationsSchema } from '@/lib/validations';

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = syncApplicationsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid sync payload' },
      { status: 400 }
    );
  }

  const items = parsed.data.applications;
  if (items.length === 0) {
    const existing = await prisma.application.findMany({
      where: { userId: session.user.id },
      orderBy: { updatedAt: 'desc' },
    });
    return NextResponse.json({ synced: 0, applications: existing });
  }

  const candidateJobIds = items.map((i) => i.jobId);
  const candidateSlugs = items.map((i) => i.jobSlug);
  const matchingJobs = await prisma.job.findMany({
    where: {
      OR: [{ id: { in: candidateJobIds } }, { slug: { in: candidateSlugs } }],
    },
    select: { id: true, slug: true, title: true, company: true },
  });

  const jobById = new Map(matchingJobs.map((j) => [j.id, j]));
  const jobBySlug = new Map(matchingJobs.map((j) => [j.slug, j]));

  for (const item of items) {
    const job = jobById.get(item.jobId) ?? jobBySlug.get(item.jobSlug);
    await prisma.application.upsert({
      where: {
        userId_jobId: {
          userId: session.user.id,
          jobId: item.jobId,
        },
      },
      update: {}, // Keep server state if already synced for this job
      create: {
        userId: session.user.id,
        jobId: item.jobId,
        jobRefId: job?.id ?? null,
        jobSlug: item.jobSlug,
        jobTitle: item.jobTitle ?? job?.title ?? null,
        company: item.company ?? job?.company ?? null,
        status: item.status,
        notes: item.notes,
        appliedAt: item.appliedAt ? new Date(item.appliedAt) : new Date(),
        interviewDates: item.interviewDates ?? [],
        offerDetails: item.offerDetails ?? null,
      },
    });
  }

  const applications = await prisma.application.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: 'desc' },
  });

  return NextResponse.json({
    synced: items.length,
    applications: applications.map((record) => ({
      id: record.id,
      jobId: record.jobId,
      jobSlug: record.jobSlug,
      status: record.status,
      appliedAt: record.appliedAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
      notes: record.notes,
      interviewDates: record.interviewDates,
      offerDetails: record.offerDetails ?? undefined,
      jobTitle: record.jobTitle ?? undefined,
      company: record.company ?? undefined,
    })),
  });
}
