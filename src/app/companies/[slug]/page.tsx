import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { groupCompanies, formatLPA, seoMetadata, jobListJsonLd } from '@/lib/phase5';
import { JobMiniList, PageShell } from '@/components/phase5/JobMiniList';
import { escapeJsonLd } from '@/lib/security';

export const dynamic = 'force-dynamic';

async function load(slug: string) {
  const jobs = (await getJobsFromDbOrMock()).filter((j) => !isJobFulfilled(j));
  return groupCompanies(jobs).find((c) => c.slug === slug) ?? null;
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const company = await load(slug);
  if (!company) return { title: 'Company not found', robots: { index: false, follow: true } };
  const realCount = company.jobs.filter((j) => !j.isSample).length;
  return {
    ...seoMetadata(`${company.name} Jobs in India`,
      `${realCount} open roles at ${company.name} in ${company.locations.slice(0, 3).join(', ')}. Fresher-friendly, direct apply links.`,
      `/companies/${company.slug}`),
    // Sample-only company pages stay reachable for users, out of the index.
    ...(realCount === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}
export default async function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const company = await load(slug);
  if (!company) notFound();
  return (
    <PageShell title={`${company.name} jobs`}
      sub={`${company.jobs.length} open roles · ${company.locations.join(', ')} · ${company.professions.join(', ')}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeJsonLd(jobListJsonLd(company.jobs, `${company.name} jobs`)) }} />
      <div className="flex flex-wrap gap-3 mb-6">
        <span className="rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-bold text-[13px] px-3 py-2">
          {company.salaryMin != null
            ? `${formatLPA(company.salaryMin)}–${formatLPA(company.salaryMax)}/yr · ${company.disclosedCount} disclosed`
            : 'Salary not disclosed on these roles'}
        </span>
        {company.predictedCount > 0 && (
          <span className="rounded-full bg-[var(--color-surface-muted)] text-[13px] font-semibold px-3 py-2">
            {company.predictedCount} estimated salaries labelled on cards
          </span>
        )}
      </div>
      <JobMiniList jobs={company.jobs} />
    </PageShell>
  );
}
