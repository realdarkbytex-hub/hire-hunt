import Link from 'next/link';
import type { Job } from '@/types/job';
import { companySlug, formatLPA, annualSalary } from '@/lib/phase5';
import { ApplyButton } from '@/components/jobs/JobActions';
import { cleanJobTitle, formatLocationWorkMode } from '@/lib/jobs/display-title';

export function JobMiniList({ jobs, empty = 'No open roles right now.' }: { jobs: Job[]; empty?: string }) {
  if (!jobs.length) return <p className="text-sm text-[var(--color-ink-secondary)] py-8 text-center">{empty}</p>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {jobs.map((j) => {
        const sal = annualSalary(j);
        return (
          <li key={j.id} className="rounded-[14px] border border-[var(--color-border)] bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
            <Link href={`/jobs/${j.slug}`} className="font-display font-semibold text-[15px] text-[var(--color-ink)] hover:text-[var(--color-primary)] leading-snug block" title={cleanJobTitle(j.title) !== j.title ? `Listed as: ${j.title}` : undefined}>{cleanJobTitle(j.title)}</Link>
            <p className="text-[13px] mt-1">
              <Link href={`/companies/${companySlug(j.company)}`} className="font-medium text-[var(--color-primary)] hover:underline">{j.company}</Link>
              <span className="text-[var(--color-ink-secondary)]"> · {formatLocationWorkMode(j.location, j.workMode)} · {j.experienceLevel}</span>
            </p>
            <p className="text-[13px] mt-2 font-medium text-[var(--color-ink)]">
              {sal ? `${formatLPA(sal.min)}–${formatLPA(sal.max)}/yr${sal.predicted ? ' (estimated)' : ''}` : 'Salary not disclosed'}
            </p>
            {j.applyUrl && (
              <ApplyButton job={j} label="Apply →" className="inline-flex items-center min-h-[44px] mt-1 text-[13px] font-semibold text-[var(--color-primary)] hover:underline" />
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function PageShell({ title, sub, children }: { title: React.ReactNode; sub?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="container-hh py-8 sm:py-12 w-full">
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--color-heading)]">{title}</h1>
      {sub && <p className="mt-2 text-[15px] text-[var(--color-ink-secondary)] max-w-2xl">{sub}</p>}
      <div className="mt-8">{children}</div>
    </main>
  );
}
