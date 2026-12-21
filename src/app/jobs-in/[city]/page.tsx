import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { primaryCity, citySlug, cityFromSlug, seoMetadata, jobListJsonLd } from '@/lib/phase5';
import { JobMiniList, PageShell } from '@/components/phase5/JobMiniList';
import { escapeJsonLd } from '@/lib/security';

export const dynamic = 'force-dynamic';
async function load(slug: string) {
  const jobs = (await getJobsFromDbOrMock()).filter((j) => !isJobFulfilled(j));
  const cities = [...new Set(jobs.map((j) => primaryCity(j.location)))];
  const city = cityFromSlug(slug, cities);
  return { city, jobs: city ? jobs.filter((j) => citySlug(primaryCity(j.location)) === slug) : [] };
}
export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
  const { city: slug } = await params;
  const { city, jobs } = await load(slug);
  if (!city) return { title: 'Jobs by city', robots: { index: false, follow: true } };
  const realCount = jobs.filter((j) => !j.isSample).length;
  return {
    ...seoMetadata(`Jobs in ${city} for Freshers`,
      `${realCount} open roles in ${city} across every profession, fresher first, direct apply links, refreshed daily.`,
      `/jobs-in/${citySlug(city)}`),
    // Thin/sample-only city pages: reachable, not indexable (sitemap needs 5+ real).
    ...(realCount < 5 ? { robots: { index: false, follow: true } } : {}),
  };
}
export default async function CityJobsPage({ params }: { params: Promise<{ city: string }> }) {
  const { city: slug } = await params;
  const { city, jobs } = await load(slug);
  if (!city) notFound();
  return (
    <PageShell title={`Jobs in ${city}`} sub={`${jobs.length} open roles in ${city} — every profession, fresher first. Estimated salaries are labelled.`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeJsonLd(jobListJsonLd(jobs, `Jobs in ${city}`)) }} />
      <JobMiniList jobs={jobs.slice(0, 60)} />
    </PageShell>
  );
}
