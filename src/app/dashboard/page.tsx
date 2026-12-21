import { Metadata } from 'next';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { DashboardClient } from './DashboardClient';
export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Your applications, resume completeness, alerts and recommended real jobs in one place.',
  robots: { index: false, follow: true },
};
export const dynamic = 'force-dynamic';
export default async function DashboardPage() {
  const jobs = await getJobsFromDbOrMock().catch(() => []);
  return <DashboardClient jobs={jobs.filter((j) => !j.isFulfilled)} />;
}
