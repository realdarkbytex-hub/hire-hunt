import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/db';
import { updateApplicationSchema } from '@/lib/validations';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updateApplicationSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid update payload' },
      { status: 400 }
    );
  }

  const existing = await prisma.application.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true },
  });

  if (!existing) {
    return NextResponse.json({ error: 'Application not found' }, { status: 404 });
  }

  const updated = await prisma.application.update({
    where: { id: existing.id },
    data: {
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
      ...(parsed.data.interviewDates !== undefined ? { interviewDates: parsed.data.interviewDates } : {}),
      ...(parsed.data.offerDetails !== undefined ? { offerDetails: parsed.data.offerDetails } : {}),
    },
  });

  return NextResponse.json({
    application: {
      id: updated.id,
      jobId: updated.jobId,
      jobSlug: updated.jobSlug,
      status: updated.status,
      appliedAt: updated.appliedAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
      notes: updated.notes,
      interviewDates: updated.interviewDates,
      offerDetails: updated.offerDetails ?? undefined,
      jobTitle: updated.jobTitle ?? undefined,
      company: updated.company ?? undefined,
    },
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const result = await prisma.application.deleteMany({
    where: { id, userId: session.user.id },
  });

  if (result.count === 0) {
    return NextResponse.json({ error: 'Application not found' }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id });
}
