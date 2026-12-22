import { Metadata } from 'next';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { seoMetadata } from '@/lib/phase5';
import { TrackerPageClient } from './TrackerPageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  ...seoMetadata(
    'Application Tracker & Skill Matcher',
    'Track your applications from saved to offer and match your skills against real job descriptions. Your tracker data stays yours.',
    '/tracker',
  ),
  // Personal tool page — not a landing page for crawlers.
  robots: { index: false, follow: true },
};

export default async function TrackerPage() {
  // Real catalog only: sample/mock roles (invented titles and salaries)
  // must never appear as trackable applications or matcher targets.
  // Fulfilled real roles stay so existing applications still resolve
  // to their title/company instead of "Unknown".
  const catalog = await getJobsFromDbOrMock().catch(() => []);
  const realJobs = catalog
    .filter((j) => !j.isSample)
    .map((j) => ({ ...j, description: (j.description ?? '').slice(0, 3000) }));
  return <TrackerPageClient allJobs={realJobs} />;
}
