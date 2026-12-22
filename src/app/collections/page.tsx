import { Metadata } from 'next';
import { getCollections } from '@/lib/jobs/mock-data';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { filterJobs } from '@/lib/jobs/ingestion';
import { CollectionsPageClient } from './CollectionsPageClient';
import { trimJobDescriptions } from '@/lib/jobs/trim';
import { seoMetadata } from '@/lib/phase5';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = seoMetadata('Curated Fresher Job Collections in India', 'Browse curated fresher job collections by city, profession and work mode across India.', '/collections');

export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ collection?: string }>;
}) {
  const [{ collection }, rawCollections, allJobs] = await Promise.all([
    searchParams,
    Promise.resolve(getCollections()),
    getJobsFromDbOrMock(),
  ]);

  const openJobs = allJobs.filter((j) => !isJobFulfilled(j));
  // Compute deterministic collection counts from the exact same open/deduped dataset as Home & Pipeline
  const collections = rawCollections.map((c) => ({
    ...c,
    jobCount: filterJobs(openJobs, c.filters).length,
  }));

  return (
    <CollectionsPageClient
      initialCollections={collections}
      allJobs={trimJobDescriptions(openJobs)}
      initialCollectionSlug={collection}
    />
  );
}
