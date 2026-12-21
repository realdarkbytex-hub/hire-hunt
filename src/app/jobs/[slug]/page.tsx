import { Metadata } from 'next';
import { resolveJobDetailBySlug } from '@/lib/jobs/repository';
import { JobDetailPageClient } from './JobDetailPageClient';
import { JobFulfilled } from '@/components/jobs/JobFulfilled';

export const dynamic = 'force-dynamic';

interface JobDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: JobDetailPageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const resolved = await resolveJobDetailBySlug(resolvedParams.slug);

  if (resolved.status !== 'open' || !resolved.job) {
    const title = resolved.job?.title ?? resolved.inferredMeta?.title ?? 'Role';
    const company = resolved.job?.company ?? resolved.inferredMeta?.company;
    return {
      title: company ? `${title} at ${company} — Filled` : `${title} — Filled`,
      description: 'This role has been filled — explore similar roles in the catalog on HireHunt.',
    };
  }

  return {
    title: `${resolved.job.title} at ${resolved.job.company}`,
    description: resolved.job.description.slice(0, 160),
    openGraph: {
      title: `${resolved.job.title} at ${resolved.job.company}`,
      description: resolved.job.description.slice(0, 160),
      type: 'website',
      images: [],
    },
    twitter: {
      card: 'summary',
      title: `${resolved.job.title} at ${resolved.job.company}`,
      description: resolved.job.description.slice(0, 160),
    },
    other: {
      'job-posting': 'true',
    },
  };
}

export default async function JobDetailPage({ params }: JobDetailPageProps) {
  const resolvedParams = await params;
  const resolved = await resolveJobDetailBySlug(resolvedParams.slug);

  if (resolved.status !== 'open' || !resolved.job) {
    return (
      <JobFulfilled
        status={resolved.status === 'not_found' ? 'not_found' : 'fulfilled'}
        job={resolved.job}
        inferredMeta={resolved.inferredMeta}
        similarJobs={resolved.similarJobs}
        slug={resolvedParams.slug}
      />
    );
  }

  return (
    <JobDetailPageClient
      job={resolved.job}
      relatedJobs={resolved.similarJobs.slice(0, 3)}
    />
  );
}
