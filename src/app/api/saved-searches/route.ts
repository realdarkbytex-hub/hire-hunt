import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/auth';
import { prisma } from '@/lib/db';

const createSavedSearchSchema = z.object({
  query: z.string().trim().max(200).optional(),
  category: z.string().trim().max(120).optional(),
  company: z.string().trim().max(120).optional(),
  location: z.string().trim().max(120).optional(),
  jobSlug: z.string().trim().max(255).optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const savedSearches = await prisma.savedSearch.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ savedSearches });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createSavedSearchSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid saved search payload' },
      { status: 400 }
    );
  }

  const existing = await prisma.savedSearch.findFirst({
    where: {
      userId: session.user.id,
      category: parsed.data.category ?? null,
      company: parsed.data.company ?? null,
      query: parsed.data.query ?? null,
    },
  });

  if (existing) {
    return NextResponse.json({ savedSearch: existing }, { status: 200 });
  }

  const savedSearch = await prisma.savedSearch.create({
    data: {
      userId: session.user.id,
      query: parsed.data.query ?? null,
      category: parsed.data.category ?? null,
      company: parsed.data.company ?? null,
      location: parsed.data.location ?? null,
      jobSlug: parsed.data.jobSlug ?? null,
    },
  });

  return NextResponse.json({ savedSearch }, { status: 201 });
}
