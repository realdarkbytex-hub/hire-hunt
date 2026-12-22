import type { Metadata } from 'next';
import Link from 'next/link';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { groupCompanies, formatLPA, seoMetadata } from '@/lib/phase5';
import { PageShell } from '@/components/phase5/JobMiniList';
import { CompanyLogo } from '@/components/jobs/CompanyLogo';
import { Tr } from '@/components/providers/AppPrefs';
import { CompanySearchForm } from './CompanySearchForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = seoMetadata('Companies Hiring in India', 'Browse companies with open fresher-friendly roles in India, from real career pages and job APIs.', '/companies');

export default async function CompaniesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams;
  const jobs = (await getJobsFromDbOrMock()).filter((j) => !isJobFulfilled(j));
  const companies = groupCompanies(jobs).filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <PageShell title={<Tr k="companiesHiring" />} sub={<Tr k="companiesSub" vars={{ n: companies.length }} />}>
      <CompanySearchForm q={q} />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {companies.slice(0, 120).map((c) => (
          <li key={c.slug} className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <CompanyLogo company={c.name} applyUrl={c.jobs[0]?.applyUrl} sourceUrl={c.jobs[0]?.sourceUrl} className="w-10 h-10 text-[13px]" />
              <Link href={`/companies/${c.slug}`} className="font-display font-bold text-[var(--color-ink)] hover:text-[var(--color-primary)]">{c.name}</Link>
            </div>
            <p className="text-[13px] text-[var(--color-ink-secondary)] mt-1">
              {c.jobs.length} <Tr k={c.jobs.length === 1 ? 'openRole' : 'openRoles'} /> · {c.locations.slice(0, 3).join(', ')}
            </p>
            <p className="text-[13px] mt-1">{c.professions.slice(0, 3).join(' · ')}</p>
            <p className="text-[13px] font-medium mt-2">
              {c.salaryMin != null ? <>{formatLPA(c.salaryMin)}–{formatLPA(c.salaryMax)}/yr <Tr k="disclosed" /></> : <Tr k="salaryNotDisclosed" />}
            </p>
          </li>
        ))}
      </ul>
      {companies.length === 0 && <p className="text-sm text-[var(--color-ink-secondary)]"><Tr k="noCompanyMatch" vars={{ q }} /></p>}
    </PageShell>
  );
}
