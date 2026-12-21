import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { aiRateLimitOk, clientIp } from '@/lib/security';
import { improveBulletWithAi } from '@/lib/ai';
const Schema = z.object({ bullet: z.string().min(3).max(600), role: z.string().max(120).optional() });
export async function POST(request: NextRequest) {
  if (!aiRateLimitOk(clientIp(request.headers))) return NextResponse.json({ error: 'Too many requests. Please wait a bit.' }, { status: 429 });
  const parsed = Schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  return NextResponse.json(await improveBulletWithAi(parsed.data.bullet, parsed.data.role ?? ''));
}
