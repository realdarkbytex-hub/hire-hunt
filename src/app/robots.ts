import { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/phase5';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Only the API is off-limits. /_next assets must stay crawlable for
        // rendering, and private pages carry noindex meta — which crawlers
        // can only see if the page itself is not blocked here.
        disallow: ['/api/', '/sign-in', '/dashboard', '/profile', '/tracker', '/alerts', '/resume', '/pipeline', '/design', '/admin'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
