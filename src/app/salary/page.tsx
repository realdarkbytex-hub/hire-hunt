import type { Metadata } from 'next';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { salaryStats, primaryCity, formatLPA, seoMetadata, type SalaryStat } from '@/lib/phase5';
import { PageShell } from '@/components/phase5/JobMiniList';
import { Tr } from '@/components/providers/AppPrefs';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = seoMetadata('Salary Insights India', 'Median salaries by profession and city from disclosed job salaries in India. Estimated salaries labelled, never mixed in.', '/salary');

function StatTable({ title, stats }: { title: React.ReactNode; stats: SalaryStat[] }) {
  const max = Math.max(1, ...stats.map((s) => s.median ?? 0));
  return (
    <section className="rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm">
      <h2 className="font-display font-bold text-lg mb-4">{title}</h2>
      <ul className="grid gap-4">
        {stats.filter((s) => s.disclosed >= 3 && s.median !== null).slice(0, 14).map((s) => (
          <li key={s.label}>
            <div className="flex flex-wrap items-baseline gap-x-3 text-sm">
              <span className="font-semibold">{s.label}</span>
              <span className="font-display font-bold text-[var(--color-primary)]">{formatLPA(s.median)}<Tr k="perYearMedian" /></span>
              <span className="text-[var(--color-ink-secondary)] text-[12px]">
                {formatLPA(s.min)}–{formatLPA(s.max)} · {s.disclosed} <Tr k="disclosed" /> / {s.roles} <Tr k={s.roles === 1 ? 'role' : 'roles'} />
                {s.predicted ? <> · <Tr k="estimatedExcluded" vars={{ n: s.predicted }} /></> : ''}
              </span>
            </div>
            <div className="mt-1.5 h-2.5 rounded-full bg-[var(--color-surface-muted)] overflow-hidden" aria-hidden="true">
              <div className="h-full rounded-full bg-[var(--color-emerald-mid)]" style={{ width: `${Math.max(4, ((s.median ?? 0) / max) * 100)}%` }} />
            </div>
          </li>
        ))}
      </ul>
      {stats.every((s) => s.disclosed < 3) && <p className="text-sm text-[var(--color-ink-secondary)]"><Tr k="noDisclosedSalaries" /></p>}
    </section>
  );
}

export default async function SalaryPage() {
  const jobs = (await getJobsFromDbOrMock()).filter((j) => !isJobFulfilled(j) && !j.isSample);
  const byProfession = salaryStats(jobs, (j) => j.category?.trim() || 'Other');
  const byCity = salaryStats(jobs, (j) => primaryCity(j.location))
    .filter((s) => s.roles >= 5 && !/^(india|remote|worldwide|anywhere)$/i.test(s.label.trim()));
  const disclosed = byProfession.reduce((n, s) => n + s.disclosed, 0);
  return (
    <PageShell title={<Tr k="salaryInsights" />}
      sub={<Tr k="salarySub" vars={{ disclosed, roles: jobs.length }} />}>
      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <StatTable title={<Tr k="byProfession" />} stats={byProfession} />
        <StatTable title={<Tr k="byCity" />} stats={byCity} />
      </div>
    </PageShell>
  );
}
