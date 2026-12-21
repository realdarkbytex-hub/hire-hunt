import { MetadataRoute } from 'next';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { getCollections } from '@/lib/jobs/mock-data';
import { professionCounts } from '@/lib/jobs/enrich';
import { SITE_URL, companySlug, citySlug, primaryCity, professionSlug } from '@/lib/phase5';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const jobs = (await getJobsFromDbOrMock()).filter((j) => !isJobFulfilled(j));
  const page = (path: string, priority: number, freq: 'daily' | 'weekly' = 'daily') => ({
    url: `${SITE_URL}${path}`, lastModified: now, changeFrequency: freq, priority,
  });
  const staticPages = [
    page('', 1), page('/collections', 0.9), page('/industry', 0.9), page('/companies', 0.9),
    page('/salary', 0.8), page('/interview', 0.8), page('/resume', 0.8), page('/alerts', 0.7),
    page('/tracker', 0.7, 'weekly'), page('/pipeline', 0.6),
  ];
  const collections = getCollections().map((c) => page(`/collections/${c.slug}`, 0.8));
  const professions = professionCounts(jobs, Infinity)
    .filter((p) => p.label !== 'Other' && p.count >= 3)
    .map((p) => page(`/${professionSlug(p.label)}`, 0.85));
  const cityCounts = new Map<string, number>();
  for (const j of jobs) cityCounts.set(primaryCity(j.location), (cityCounts.get(primaryCity(j.location)) ?? 0) + 1);
  const cities = [...cityCounts.entries()].filter(([, n]) => n >= 5)
    .map(([city]) => page(`/jobs-in/${citySlug(city)}`, 0.85));
  const companies = [...new Set(jobs.map((j) => companySlug(j.company)))]
    .slice(0, 300).map((slug) => page(`/companies/${slug}`, 0.7, 'weekly'));
  const jobPages = jobs.slice(0, 1000).map((job) => ({
    url: `${SITE_URL}/jobs/${job.slug}`,
    lastModified: new Date(job.postedAt), changeFrequency: 'weekly' as const, priority: 0.7,
  }));
  return [...staticPages, ...professions, ...cities, ...collections, ...companies, ...jobPages];
}
