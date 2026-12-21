import { Metadata } from 'next';
import { computeCatalogMetrics } from '@/lib/jobs/ingestion';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { HomePageClient } from './HomePageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Job Discovery & Placement Readiness for Indian Tech Talent',
  description: 'Discover direct company career openings, track applications, and match skills to job descriptions. Built for Indian students, freshers, and early-career tech professionals.',
  openGraph: {
    title: 'Hire Hunt — Job Discovery & Placement Readiness',
    description: 'Discover direct company career openings, track applications, and match skills to job descriptions.',
    type: 'website',
  },
};

export default async function HomePage() {
  const allJobs = await getJobsFromDbOrMock();
  const metrics = computeCatalogMetrics(allJobs);
  const allLocations = [...new Set(allJobs.map((j) => j.location))].sort();
  const allCompanies = [...new Set(allJobs.map((j) => j.company))].sort();

  return (
    <HomePageClient
      initialJobs={allJobs}
      metrics={metrics}
      allLocations={allLocations}
      allCompanies={allCompanies}
    />
  );
}
