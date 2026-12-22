import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import type { DesignJob } from '@/lib/jobs/design-filter';
import { DESIGN_NAMES, DesignHome, type DesignVariant } from '@/components/design/DesignHome';

export const dynamic = 'force-dynamic';

function parseVariant(raw: string): DesignVariant | null {
  return raw === '1' || raw === '2' || raw === '3' ? (Number(raw) as DesignVariant) : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ variant: string }>;
}): Promise<Metadata> {
  const variant = parseVariant((await params).variant);
  if (!variant) return { title: 'Design preview', robots: { index: false, follow: false } };
  return {
    title: `Design ${variant} — ${DESIGN_NAMES[variant]} (preview)`,
    description: `Working homepage design preview ${variant}: ${DESIGN_NAMES[variant]}, with real HireHunt jobs.`,
    robots: { index: false, follow: false },
  };
}

export default async function DesignVariantPage({
  params,
}: {
  params: Promise<{ variant: string }>;
}) {
  const variant = parseVariant((await params).variant);
  if (!variant) notFound();

  // Same catalog loader + open-role filter as the real homepage.
  const allJobs = await getJobsFromDbOrMock();
  const jobs: DesignJob[] = allJobs
    .filter((j) => !isJobFulfilled(j))
    .map((j) => ({
      id: j.id,
      slug: j.slug,
      title: j.title,
      company: j.company,
      location: j.location,
      workMode: j.workMode,
      experienceLevel: j.experienceLevel,
      category: j.category,
      techStack: j.techStack,
      postedAt: j.postedAt,
      postedDateClamped: j.postedDateClamped,
      applyUrl: j.applyUrl,
      salaryRange: j.salaryRange,
      isRemoteIndia: j.isRemoteIndia,
      isSample: j.isSample,
    }));

  return <DesignHome variant={variant} jobs={jobs} />;
}
