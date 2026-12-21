import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [jobCount, collectionCount] = await Promise.all([
      prisma.job.count(),
      prisma.collection.count(),
    ]);

    return NextResponse.json({
      ok: true,
      database: 'connected',
      counts: {
        jobs: jobCount,
        collections: collectionCount,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Database health check failed:', error);
    return NextResponse.json(
      {
        ok: false,
        database: 'disconnected',
        error: error instanceof Error ? error.message : 'Unknown database error',
      },
      { status: 503 }
    );
  }
}
