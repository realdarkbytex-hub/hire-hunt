import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/auth';
import { prisma } from '@/lib/db';

const createSavedSearchSchema = z.object({
  query: z.string().trim().max(200).optional(),
  category: z.string().trim().max(120).optional(),
  company: z.string().trim().max(120).optional(),
  location: z.string().trim().max(120).optional(),
  level: z.enum(['all', 'internship', 'fresher', 'junior']).optional(),
  jobSlug: z.string().trim().max(255).optional(),
});

const deleteSavedSearchSchema = z.object({
  id: z.string().trim().min(1).max(255),
});

function unauthorized() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return unauthorized();

  try {
    const savedSearches = await prisma.savedSearch.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ savedSearches });
  } catch {
    return NextResponse.json({ error: 'Could not load saved searches' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return unauthorized();

  const body = await request.json().catch(() => null);
  const parsed = createSavedSearchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid saved search payload' },
      { status: 400 },
    );
  }

  // Dedupe on the full alert identity — city (location) and level included.
  // Ignoring them collapsed distinct alerts and resurrected deleted ones.
  const identity = {
    userId: session.user.id,
    category: parsed.data.category ?? null,
    company: parsed.data.company ?? null,
    query: parsed.data.query ?? null,
    location: parsed.data.location ?? null,
    level: parsed.data.level ?? null,
    jobSlug: parsed.data.jobSlug ?? null,
  };

  try {
    const existing = await prisma.savedSearch.findFirst({ where: identity });
    if (existing) {
      return NextResponse.json({ savedSearch: existing, duplicate: true }, { status: 200 });
    }
    const savedSearch = await prisma.savedSearch.create({ data: identity });
    return NextResponse.json({ savedSearch, duplicate: false }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Could not save search' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return unauthorized();

  const fromQuery = new URL(request.url).searchParams.get('id');
  const body = fromQuery ? { id: fromQuery } : await request.json().catch(() => null);
  const parsed = deleteSavedSearchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Saved search id is required' }, { status: 400 });
  }

  try {
    // Scoped to the owner: deleting someone else's row is a 404, not a delete.
    const { count } = await prisma.savedSearch.deleteMany({
      where: { id: parsed.data.id, userId: session.user.id },
    });
    if (count === 0) {
      return NextResponse.json({ error: 'Saved search not found' }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id: parsed.data.id });
  } catch {
    return NextResponse.json({ error: 'Could not delete saved search' }, { status: 500 });
  }
}
