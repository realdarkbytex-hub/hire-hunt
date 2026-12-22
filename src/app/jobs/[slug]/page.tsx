import { Metadata } from 'next';
import { resolveJobDetailBySlug } from '@/lib/jobs/repository';
import { SITE_URL, jobPostingJsonLd, breadcrumbJsonLd } from '@/lib/phase5';
import { escapeJsonLd } from '@/lib/security';
import { JobDetailPageClient } from './JobDetailPageClient';
import { JobFulfilled } from '@/components/jobs/JobFulfilled';

export const dynamic = 'force-dynamic';

interface JobDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: JobDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolveJobDetailBySlug(slug);
  const canonical = `${SITE_URL}/jobs/${slug}`;

  if (resolved.status !== 'open' || !resolved.job) {
    const title = resolved.job?.title ?? resolved.inferredMeta?.title ?? 'Role';
    const company = resolved.job?.company ?? resolved.inferredMeta?.company;
    const label = resolved.status === 'not_found' ? 'No longer listed' : 'Filled';
    return {
      title: company ? `${title} at ${company} — ${label}` : `${title} — ${label}`,
      description: 'This role is no longer open — explore similar roles in the catalog on HireHunt.',
      alternates: { canonical, languages: { 'en-IN': canonical, 'x-default': canonical } },
      // Soft-404 / expired posting: keep it out of the index, keep the
      // similar-jobs links crawlable. (The page stays 200 by design so
      // users land on similar roles instead of a dead end.)
      robots: { index: false, follow: true },
      openGraph: {
        title: company ? `${title} at ${company} — ${label}` : `${title} — ${label}`,
        description: 'This role is no longer open — explore similar roles on HireHunt.',
        url: canonical, type: 'website', siteName: 'HireHunt', locale: 'en_IN',
      },
    };
  }

  const job = resolved.job;
  const description = (job.description || `${job.title} at ${job.company}, ${job.location}.`)
    .replace(/\s+/g, ' ').slice(0, 160);
  const ogImage = `${canonical}/opengraph-image`;
  return {
    title: `${job.title} at ${job.company}`,
    description,
    alternates: { canonical, languages: { 'en-IN': canonical, 'x-default': canonical } },
    // Sample-catalog roles are invented listings — never indexable.
    ...(job.isSample ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: `${job.title} at ${job.company} | HireHunt`,
      description,
      url: canonical,
      type: 'website',
      siteName: 'HireHunt',
      locale: 'en_IN',
      images: [{ url: ogImage, width: 1200, height: 630, alt: `${job.title} at ${job.company}` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${job.title} at ${job.company} | HireHunt`,
      description,
      images: [ogImage],
    },
  };
}

export default async function JobDetailPage({ params }: JobDetailPageProps) {
  const { slug } = await params;
  const resolved = await resolveJobDetailBySlug(slug);

  if (resolved.status !== 'open' || !resolved.job) {
    return (
      <JobFulfilled
        status={resolved.status === 'not_found' ? 'not_found' : 'fulfilled'}
        job={resolved.job}
        inferredMeta={resolved.inferredMeta}
        similarJobs={resolved.similarJobs}
        slug={slug}
      />
    );
  }

  const jobPosting = jobPostingJsonLd(resolved.job);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeJsonLd(breadcrumbJsonLd([{name:'Home',path:''},{name:'Jobs',path:'/'},{name:`${resolved.job.title} at ${resolved.job.company}`,path:`/jobs/${slug}`}])) }} />
      {jobPosting && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: escapeJsonLd(jobPosting) }}
        />
      )}
      <JobDetailPageClient
        job={resolved.job}
        relatedJobs={resolved.similarJobs.slice(0, 3)}
      />
    </>
  );
}
