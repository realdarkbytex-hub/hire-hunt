import { NextResponse } from 'next/server';
import { runIngestion, type IngestionSourceId } from '@/lib/jobs/real-ingestion';
import { timingSafeEqualStr } from '@/lib/security';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const SOURCES: IngestionSourceId[] = ['adzuna', 'ats', 'remote', 'jooble', 'news'];

/**
 * Cron + manual ingestion trigger. Vercel Cron sends
 * `Authorization: Bearer $CRON_SECRET`; manual calls use the same header
 * or `x-cron-secret`. Without CRON_SECRET set, always 401 (fail closed).
 */
async function handle(request: Request, source: string) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get('authorization');
  const headerSecret = request.headers.get('x-cron-secret');
  if (!secret || !(timingSafeEqualStr(auth ?? '', `Bearer ${secret}`) || timingSafeEqualStr(headerSecret ?? '', secret))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!SOURCES.includes(source as IngestionSourceId)) {
    return NextResponse.json({ error: 'Unknown source' }, { status: 404 });
  }
  const result = await runIngestion(source as IngestionSourceId);
  return NextResponse.json(result, { status: result.status === 'error' ? 502 : 200 });
}

export async function GET(request: Request, ctx: { params: Promise<{ source: string }> }) {
  return handle(request, (await ctx.params).source);
}
export async function POST(request: Request, ctx: { params: Promise<{ source: string }> }) {
  return handle(request, (await ctx.params).source);
}
