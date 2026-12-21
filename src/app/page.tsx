import { Metadata } from 'next';
import { computeCatalogMetrics } from '@/lib/jobs/ingestion';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { getLastIngestionAt } from '@/lib/jobs/real-ingestion';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { HomePageClient } from './HomePageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Early-Career & Fresher Tech Jobs in India',
  description: 'Explore curated early-career tech openings with transparent filters, salary estimate labels, and direct application links.',
  openGraph: {
    title: 'HireHunt — Early-Career & Fresher Tech Jobs',
    description: 'Explore curated early-career tech openings with transparent filters and direct links.',
    type: 'website',
  },
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; location?: string; type?: string }>;
}) {
  const [{ q, location, type }, allJobs, lastUpdated] = await Promise.all([
    searchParams,
    getJobsFromDbOrMock(),
    getLastIngestionAt(),
  ]);

  const openJobs = allJobs.filter((j) => !isJobFulfilled(j));
  const metrics = computeCatalogMetrics(openJobs);
  const allLocations = [...new Set(openJobs.map((j) => j.location))].sort();
  const allCompanies = [...new Set(openJobs.map((j) => j.company))].sort();

  return (
    <HomePageClient
      initialJobs={openJobs}
      metrics={metrics}
      allLocations={allLocations}
      allCompanies={allCompanies}
      initialQuery={typeof q === 'string' ? q : ''}
      initialLocation={typeof location === 'string' ? location : ''}
      initialJobType={typeof type === 'string' ? type : 'all'}
      lastUpdated={lastUpdated}
    />
  );
}
