import { Metadata } from 'next';
import { getCollections } from '@/lib/jobs/mock-data';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { CollectionsPageClient } from './CollectionsPageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Curated Job Collections',
  description: 'Browse curated job collections by region, tech stack, and role track. Find Remote India roles, Bengaluru startups, React positions, fresher internships, and more.',
  openGraph: {
    title: 'Curated Job Collections | Hire Hunt',
    description: 'Browse curated job collections by region, tech stack, and role track.',
    type: 'website',
  },
};

export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ collection?: string }>;
}) {
  const [{ collection }, collections, allJobs] = await Promise.all([
    searchParams,
    Promise.resolve(getCollections()),
    getJobsFromDbOrMock(),
  ]);

  return (
    <CollectionsPageClient
      initialCollections={collections}
      allJobs={allJobs}
      initialCollectionSlug={collection}
    />
  );
}
