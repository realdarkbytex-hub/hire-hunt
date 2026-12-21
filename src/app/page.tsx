import { Metadata } from 'next';
import { computeCatalogMetrics } from '@/lib/jobs/ingestion';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { getLastIngestionAt } from '@/lib/jobs/real-ingestion';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { HomePageClient } from './HomePageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Jobs in Every Profession in India, Fresher First',
  description: 'Real jobs in every profession across India — software, sales, healthcare, finance, HR and more. Fresher first, transparent filters, direct apply links.',
  openGraph: {
    title: 'HireHunt — Every Profession, Fresher First',
    description: 'Real jobs in every profession across India, fresher first, with direct apply links.',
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
