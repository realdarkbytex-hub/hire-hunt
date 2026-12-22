import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { z } from 'zod';
import { aiRateLimitOk, clientIp } from '@/lib/security';
import { improveBulletWithAi } from '@/lib/ai';
const Schema = z.object({ bullet: z.string().trim().min(3).max(600), role: z.string().max(120).optional() });
export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  if (!aiRateLimitOk(clientIp(request.headers))) return NextResponse.json({ error: 'Too many requests. Please wait a bit.' }, { status: 429 });
  const parsed = Schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Write a bullet of at least 3 characters first.' }, { status: 400 });
  try {
    const result = await improveBulletWithAi(parsed.data.bullet, parsed.data.role ?? '');
    if (!result.suggestion?.trim()) {
      return NextResponse.json({ error: 'AI could not improve this bullet. Your original is unchanged.' }, { status: 502 });
    }
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'AI improve failed. Your original bullet is unchanged — please retry.' }, { status: 502 });
  }
}
