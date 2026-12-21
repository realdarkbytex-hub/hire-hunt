import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/db';
import { createApplicationSchema } from '@/lib/validations';
import type { Application } from '@/types/job';

function serializeApplication(record: {
  id: string;
  jobId: string;
  jobSlug: string;
  jobTitle: string | null;
  company: string | null;
  status: Application['status'];
  appliedAt: Date;
  updatedAt: Date;
  notes: string;
  interviewDates: string[];
  offerDetails: string | null;
}): Application & { jobTitle?: string; company?: string } {
  return {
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
  };
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const records = await prisma.application.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: 'desc' },
  });

  return NextResponse.json({
    applications: records.map(serializeApplication),
  });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createApplicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid application payload' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const matchingJob = await prisma.job.findFirst({
    where: {
      OR: [{ id: input.jobId }, { slug: input.jobSlug }],
    },
    select: { id: true, title: true, company: true },
  });

  const record = await prisma.application.upsert({
    where: {
      userId_jobId: {
        userId: session.user.id,
        jobId: input.jobId,
      },
    },
    update: {
      jobRefId: matchingJob?.id ?? null,
      jobSlug: input.jobSlug,
      jobTitle: input.jobTitle ?? matchingJob?.title ?? null,
      company: input.company ?? matchingJob?.company ?? null,
      status: input.status,
      notes: input.notes,
      interviewDates: input.interviewDates ?? [],
      offerDetails: input.offerDetails ?? null,
    },
    create: {
      userId: session.user.id,
      jobId: input.jobId,
      jobRefId: matchingJob?.id ?? null,
      jobSlug: input.jobSlug,
      jobTitle: input.jobTitle ?? matchingJob?.title ?? null,
      company: input.company ?? matchingJob?.company ?? null,
      status: input.status,
      notes: input.notes,
      appliedAt: input.appliedAt ? new Date(input.appliedAt) : new Date(),
      interviewDates: input.interviewDates ?? [],
      offerDetails: input.offerDetails ?? null,
    },
  });

  return NextResponse.json({ application: serializeApplication(record) }, { status: 201 });
}
