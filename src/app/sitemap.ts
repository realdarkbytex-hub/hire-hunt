import { MetadataRoute } from 'next';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { sitemapEntries } from '@/lib/phase5';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const jobs = (await getJobsFromDbOrMock().catch(() => []))
    .filter((j) => !isJobFulfilled(j));
  // sitemapEntries excludes sample roles, private tool pages and the
  // non-existent /collections/<slug> routes.
  return sitemapEntries(jobs);
}
