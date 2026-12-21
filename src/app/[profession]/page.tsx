import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { professionCounts } from '@/lib/jobs/enrich';
import { professionFromSlug, seoMetadata, jobListJsonLd } from '@/lib/phase5';
import { JobMiniList, PageShell } from '@/components/phase5/JobMiniList';
import { escapeJsonLd } from '@/lib/security';

export const dynamic = 'force-dynamic';
async function load(slug: string) {
  if (!slug.endsWith('-jobs')) return { profession: null, jobs: [] };
  const jobs = (await getJobsFromDbOrMock()).filter((j) => !isJobFulfilled(j));
  const professions = professionCounts(jobs, Infinity).map((p) => p.label);
  const profession = professionFromSlug(slug, professions);
  return { profession, jobs: profession ? jobs.filter((j) => (j.category?.trim() || 'Other') === profession) : [] };
}
export async function generateMetadata({ params }: { params: Promise<{ profession: string }> }): Promise<Metadata> {
  const { profession: slug } = await params;
  const { profession, jobs } = await load(slug);
  if (!profession) return { title: 'Jobs by profession' };
  return seoMetadata(`${profession} Jobs in India for Freshers`,
    `${jobs.length} open ${profession} roles across India, fresher first, direct apply links, refreshed daily.`,
    `/${slug}`);
}
export default async function ProfessionJobsPage({ params }: { params: Promise<{ profession: string }> }) {
  const { profession: slug } = await params;
  const { profession, jobs } = await load(slug);
  if (!profession) notFound();
  return (
    <PageShell title={`${profession} jobs in India`} sub={`${jobs.length} open ${profession} roles — fresher first, direct apply links. Estimated salaries are labelled.`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeJsonLd(jobListJsonLd(jobs, `${profession} jobs`)) }} />
      <JobMiniList jobs={jobs.slice(0, 60)} />
    </PageShell>
  );
}
