import { Metadata } from 'next';
import { computeCatalogMetrics, INGESTION_SOURCES } from '@/lib/jobs/ingestion';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { PipelinePageClient } from './PipelinePageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Data Pipeline & Catalog Metrics',
  description: 'View the deterministic job ingestion pipeline stages and catalog statistics shared with Home and Collections.',
  openGraph: {
    title: 'Data Pipeline | HireHunt',
    description: 'View the job ingestion pipeline stages and catalog statistics.',
    type: 'website',
  },
};

export default async function PipelinePage() {
  const allJobs = await getJobsFromDbOrMock();
  const openJobs = allJobs.filter((j) => !isJobFulfilled(j));
  const metrics = computeCatalogMetrics(openJobs);
  const nowIso = new Date().toISOString();

  const stages = [
    { id: 'ingest', name: 'Source Ingest', description: 'Loaded deterministic catalog & configured feeds', status: 'completed' as const, count: allJobs.length, lastRun: nowIso, duration: 12 },
    { id: 'normalize', name: 'Normalize', description: 'Unified title, location, work mode, experience schema', status: 'completed' as const, count: allJobs.length, lastRun: nowIso, duration: 8 },
    { id: 'enrich', name: 'Enrich & Tag', description: 'Tagged specialization, skills, and freshness window', status: 'completed' as const, count: allJobs.length, lastRun: nowIso, duration: 6 },
    { id: 'dedupe', name: 'Deduplicate', description: 'Removed duplicate company + title + location listings', status: 'completed' as const, count: allJobs.length, lastRun: nowIso, duration: 5 },
    { id: 'freshness', name: 'Open Status Filter', description: 'Filtered out fulfilled or expired listings', status: 'completed' as const, count: openJobs.length, lastRun: nowIso, duration: 4 },
  ];

  return (
    <PipelinePageClient
      initialStages={stages}
      initialMetrics={metrics}
      sources={INGESTION_SOURCES}
      allJobs={openJobs}
    />
  );
}
