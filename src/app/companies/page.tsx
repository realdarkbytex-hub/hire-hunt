import type { Metadata } from 'next';
import Link from 'next/link';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { groupCompanies, formatLPA, seoMetadata } from '@/lib/phase5';
import { PageShell } from '@/components/phase5/JobMiniList';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = seoMetadata('Companies Hiring in India', 'Browse companies with open fresher-friendly roles in India, from real career pages and job APIs.', '/companies');

export default async function CompaniesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams;
  const jobs = (await getJobsFromDbOrMock()).filter((j) => !isJobFulfilled(j));
  const companies = groupCompanies(jobs).filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <PageShell title="Companies hiring" sub={`${companies.length} companies with open roles right now. Salary ranges use disclosed salaries only.`}>
      <form action="/companies" className="mb-6 flex gap-2 max-w-md">
        <input name="q" defaultValue={q} placeholder="Search company…" aria-label="Search company"
          className="min-h-[44px] flex-1 rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] px-3 text-sm" />
        <button className="min-h-[44px] px-4 rounded-[10px] bg-[var(--color-primary-action)] text-[var(--color-on-primary-action)] font-semibold text-sm">Search</button>
      </form>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {companies.slice(0, 120).map((c) => (
          <li key={c.slug} className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-sm">
            <Link href={`/companies/${c.slug}`} className="font-display font-bold text-[var(--color-ink)] hover:text-[var(--color-primary)]">{c.name}</Link>
            <p className="text-[13px] text-[var(--color-ink-secondary)] mt-1">
              {c.jobs.length} open role{c.jobs.length === 1 ? '' : 's'} · {c.locations.slice(0, 3).join(', ')}
            </p>
            <p className="text-[13px] mt-1">{c.professions.slice(0, 3).join(' · ')}</p>
            <p className="text-[13px] font-medium mt-2">
              {c.salaryMin != null ? `${formatLPA(c.salaryMin)}–${formatLPA(c.salaryMax)}/yr disclosed` : 'Salary not disclosed'}
            </p>
          </li>
        ))}
      </ul>
      {companies.length === 0 && <p className="text-sm text-[var(--color-ink-secondary)]">No company matches “{q}”.</p>}
    </PageShell>
  );
}
