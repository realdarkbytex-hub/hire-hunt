import { MetadataRoute } from 'next';
import { MOCK_JOBS } from '@/lib/jobs/mock-data';
import { getCollections } from '@/lib/jobs/mock-data';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://hirehunt.dev';
  const now = new Date();

  const staticPages = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'daily' as const,
      priority: 1.0,
    },
    {
      url: `${baseUrl}/collections`,
      lastModified: now,
      changeFrequency: 'daily' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/industry`,
      lastModified: now,
      changeFrequency: 'daily' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/pipeline`,
      lastModified: now,
      changeFrequency: 'hourly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tracker`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    },
  ];

  // Collection pages
  const collections = getCollections();
  const collectionPages = collections.map(collection => ({
    url: `${baseUrl}/collections/${collection.slug}`,
    lastModified: now,
    changeFrequency: 'daily' as const,
    priority: 0.8,
  }));

  // Job pages (limit to 1000 for sitemap size)
  const jobPages = MOCK_JOBS.slice(0, 1000).map(job => ({
    url: `${baseUrl}/jobs/${job.slug}`,
    lastModified: new Date(job.postedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  return [...staticPages, ...collectionPages, ...jobPages];
}