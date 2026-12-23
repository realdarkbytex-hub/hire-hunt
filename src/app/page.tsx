import { Metadata } from 'next';
import { computeCatalogMetrics } from '@/lib/jobs/ingestion';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { getLastIngestionAt } from '@/lib/jobs/real-ingestion';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { HomePageClient } from './HomePageClient';
import { trimJobDescriptions } from '@/lib/jobs/trim';
import { seoMetadata, siteJsonLd } from '@/lib/phase5';
import { escapeJsonLd } from '@/lib/security';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = seoMetadata(
  'Fresher Jobs in India — Every Profession',
  'Find fresher jobs in India across every profession — sales, software, healthcare, finance, HR and more. Real roles refreshed daily with direct apply links.',
  '',
);

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; location?: string; type?: string; profession?: string }>;
}) {
  const [{ q, location, type, profession }, allJobs, lastUpdated] = await Promise.all([
    searchParams,
    getJobsFromDbOrMock(),
    getLastIngestionAt(),
  ]);

  const openJobs = allJobs.filter((j) => !isJobFulfilled(j));
  const metrics = computeCatalogMetrics(openJobs);
  const allLocations = [...new Set(openJobs.map((j) => j.location))].sort();
  const allCompanies = [...new Set(openJobs.map((j) => j.company))].sort();

  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeJsonLd(siteJsonLd()) }} />
    <HomePageClient
      initialJobs={trimJobDescriptions(openJobs)}
      metrics={metrics}
      allLocations={allLocations}
      allCompanies={allCompanies}
      initialQuery={typeof q === 'string' ? q : ''}
      initialLocation={typeof location === 'string' ? location : ''}
      initialJobType={typeof type === 'string' ? type : 'all'}
      initialProfession={typeof profession === 'string' ? profession.split(',')[0] : ''}
      lastUpdated={lastUpdated}
    />
    </>
  );
}
