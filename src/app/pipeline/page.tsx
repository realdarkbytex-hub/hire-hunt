import { Metadata } from 'next';
import { runFullPipeline, computeCatalogMetrics, INGESTION_SOURCES } from '@/lib/jobs/ingestion';
import { MOCK_JOBS } from '@/lib/jobs/mock-data';
import { PipelinePageClient } from './PipelinePageClient';

export const metadata: Metadata = {
  title: 'Live Data Pipeline & Catalog Metrics',
  description: 'View the real-time job ingestion pipeline stages and live catalog statistics. See source ingest, normalization, enrichment, deduplication, and freshness checking in action.',
  openGraph: {
    title: 'Live Data Pipeline | Hire Hunt',
    description: 'View the real-time job ingestion pipeline stages and live catalog statistics.',
    type: 'website',
  },
};

export default async function PipelinePage() {
  const pipelineResult = await runFullPipeline();
  const metrics = pipelineResult.metrics;

  return (
    <PipelinePageClient
      initialStages={pipelineResult.stages}
      initialMetrics={metrics}
      sources={INGESTION_SOURCES}
      allJobs={MOCK_JOBS}
    />
  );
}