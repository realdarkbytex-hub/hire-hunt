import { Metadata } from 'next';
import { computeCatalogMetrics, type IngestionSource } from '@/lib/jobs/ingestion';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { PipelinePageClient } from './PipelinePageClient';
import { stripJobText } from '@/lib/jobs/trim';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Data Pipeline & Catalog Metrics',
  description: 'Real computed catalog statistics shared identically with Home and Collections.',
  openGraph: {
    title: 'Data Pipeline | HireHunt',
    description: 'Computed catalog statistics for HireHunt.',
    type: 'website',
  },
};

export default async function PipelinePage() {
  const allJobs = await getJobsFromDbOrMock();
  const openJobs = allJobs.filter((j) => !isJobFulfilled(j));
  const baseMetrics = computeCatalogMetrics(openJobs);

  // Real source counts computed directly from openJobs (sum === openJobs.length)
  const sourceCounts = new Map<string, number>();
  for (const job of openJobs) {
    const name = job.sourceBoard || 'Sample Catalog';
    sourceCounts.set(name, (sourceCounts.get(name) || 0) + 1);
  }
  const latestPostedIso = openJobs.reduce(
    (latest, j) => (j.postedAt > latest ? j.postedAt : latest),
    openJobs[0]?.postedAt ?? new Date(0).toISOString()
  );

  const sources: IngestionSource[] = Array.from(sourceCounts.entries()).map(([name, jobCount], idx) => ({
    id: `real-src-${idx + 1}`,
    name,
    type: 'json',
    url: name === 'Sample Catalog' ? 'src/lib/jobs/mock-data.ts' : 'Configured API feed',
    enabled: true,
    lastFetched: latestPostedIso,
    jobCount,
  }));

  // Truthful metrics: one contributing source set (the catalog actually
  // shown) and the catalog's own latest posted date — never page-load time.
  const metrics = {
    ...baseMetrics,
    activeSources: sourceCounts.size,
    lastSync: latestPostedIso,
  };

  const stages = [
    { id: 'ingest', name: 'Source Ingest', description: 'Loaded deterministic catalog & configured feeds', status: 'completed' as const, count: allJobs.length, lastRun: latestPostedIso },
    { id: 'normalize', name: 'Normalize', description: 'Unified title, location, work mode, experience schema', status: 'completed' as const, count: allJobs.length, lastRun: latestPostedIso },
    { id: 'enrich', name: 'Enrich & Tag', description: 'Tagged specialization, skills, and freshness window', status: 'completed' as const, count: allJobs.length, lastRun: latestPostedIso },
    { id: 'dedupe', name: 'Deduplicate', description: 'Removed duplicate company + title + location listings', status: 'completed' as const, count: allJobs.length, lastRun: latestPostedIso },
    { id: 'freshness', name: 'Open Status Filter', description: 'Excluded fulfilled or expired listings', status: 'completed' as const, count: openJobs.length, lastRun: latestPostedIso },
  ];

  return (
    <PipelinePageClient
      initialStages={stages}
      initialMetrics={metrics}
      sources={sources}
      allJobs={stripJobText(openJobs)}
    />
  );
}
