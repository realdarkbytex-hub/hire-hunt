import { Metadata } from 'next';
import {
  fetchIndustryPulse,
  CAREER_ROADMAPS,
  PUBLIC_API_CATALOG,
  computeSkillDemand,
} from '@/lib/jobs/public-apis';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { getDbNewsArticles } from '@/lib/jobs/real-ingestion';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { IndustryPageClient } from './IndustryPageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Job Industry & Career Growth',
  description:
    'Tech industry news, hiring trends, skill demand rankings, career progression roadmaps, and public job API integrations for Indian tech talent.',
  openGraph: {
    title: 'HireHunt — Job Industry & Career Growth',
    description:
      'Tech industry discussions, career growth roadmaps, and public job API feeds.',
    type: 'website',
  },
};

export default async function IndustryPage() {
  const [pulse, dbNews, allJobs] = await Promise.all([
    fetchIndustryPulse(), getDbNewsArticles(), getJobsFromDbOrMock(),
  ]);
  // Ingested RSS news first (real count), DEV/HN pulse after, deduped by URL.
  const seenUrls = new Set<string>();
  const articles = [...dbNews, ...pulse].filter((a) => {
    if (seenUrls.has(a.url)) return false;
    seenUrls.add(a.url);
    return true;
  });
  // Same open, deduped catalog (and denominator) as home listings and collections.
  const catalogJobs = allJobs.filter((j) => !isJobFulfilled(j));
  const skillDemand = computeSkillDemand(catalogJobs);

  return (
    <IndustryPageClient
      initialArticles={articles}
      roadmaps={CAREER_ROADMAPS}
      apis={PUBLIC_API_CATALOG}
      skillDemand={skillDemand}
      catalogCount={catalogJobs.length}
      isSampleCatalog={catalogJobs.length > 0 && catalogJobs.every((j) => j.isSample)}
    />
  );
}
