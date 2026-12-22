import type { Metadata } from 'next';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { professionCounts } from '@/lib/jobs/enrich';
import { primaryCity, seoMetadata } from '@/lib/phase5';
import { PageShell } from '@/components/phase5/JobMiniList';
import { AlertsClient } from '@/components/phase5/AlertsClient';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  ...seoMetadata('Job Alerts', 'Create in-app job alerts by profession, city and level. New matching real jobs, refreshed daily.', '/alerts'),
  robots: { index: false, follow: true },
};

export default async function AlertsPage() {
  // Real roles only — an alert must never 'match' an invented sample job.
  const jobs = (await getJobsFromDbOrMock()).filter((j) => !isJobFulfilled(j) && !j.isSample);
  const professions = professionCounts(jobs, Infinity).map((p) => p.label).filter((p) => p !== 'Other');
  const cities = [...new Set(jobs.map((j) => primaryCity(j.location)))]
    .filter((c) => c && !/remote|india/i.test(c)).sort().slice(0, 40);
  return (
    <PageShell title="Job alerts" sub="Pick a profession, city and level. New matching jobs appear here after every daily refresh.">
      <AlertsClient jobs={jobs} professions={professions} cities={cities} />
    </PageShell>
  );
}
