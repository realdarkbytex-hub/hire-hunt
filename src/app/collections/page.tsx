import { Metadata } from 'next';
import { getCollections } from '@/lib/jobs/mock-data';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { filterJobs } from '@/lib/jobs/ingestion';
import { CollectionsPageClient } from './CollectionsPageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Curated Job Collections',
  description: 'Browse curated job collections by region, tech stack, and role track. Find Remote India roles, Bengaluru startups, React positions, fresher internships, and more.',
  openGraph: {
    title: 'Curated Job Collections | HireHunt',
    description: 'Browse curated job collections by region, tech stack, and role track.',
    type: 'website',
  },
};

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
      allJobs={openJobs}
      initialCollectionSlug={collection}
    />
  );
}
