import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { interviewQuestionsWithAi } from '@/lib/ai';
const Schema = z.object({ profession: z.string().trim().min(2).max(60) });
export async function POST(request: NextRequest) {
  const parsed = Schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  return NextResponse.json(await interviewQuestionsWithAi(parsed.data.profession));
}
