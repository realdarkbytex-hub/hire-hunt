import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { auth } from '@/auth';
import { prisma } from '@/lib/db';
import { isFounder, signupsByDay } from '@/lib/founder';

export const metadata: Metadata = {
  title: 'Founder stats',
  robots: { index: false, follow: false },
};

// Real counts per request; never prerender/cache founder stats.
export const dynamic = 'force-dynamic';

const CARD =
  'rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5';
const LABEL = 'text-[12px] font-semibold uppercase tracking-wide text-[var(--color-ink-secondary)]';
const BIG = 'mt-1 font-display text-[30px] font-bold text-[var(--color-heading)]';
const ROW =
  'flex items-center justify-between border-b border-[var(--color-border)] py-2 text-[14px] text-[var(--color-ink-secondary)] last:border-0';

type Stats = {
  users: number;
  signups: { day: string; count: number }[];
  saved: number;
  applied: number;
  trackerTotal: number;
  byStatus: Map<string, number>;
  savedSearches: number;
  jobsTotal: number;
  jobsActive: number;
  jobsBySource: { source: string; _count: { _all: number } }[];
};

async function loadStats(): Promise<Stats> {
  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  const [users, recentSignups, applicationsByStatus, savedSearches, jobsTotal, jobsActive, jobsBySource] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.findMany({
        where: { createdAt: { gte: since } },
        select: { createdAt: true },
      }),
      prisma.application.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.savedSearch.count(),
      prisma.job.count(),
      prisma.job.count({ where: { isActive: true, status: 'open' } }),
      prisma.job.groupBy({
        by: ['source'],
        _count: { _all: true },
        orderBy: { _count: { source: 'desc' } },
      }),
    ]);
  const byStatus = new Map<string, number>(
    applicationsByStatus.map((r: { status: string; _count: { _all: number } }) => [r.status, r._count._all]),
  );
  return {
    users,
    signups: signupsByDay(recentSignups.map((u: { createdAt: Date }) => u.createdAt)),
    saved: byStatus.get('saved') ?? 0,
    applied: byStatus.get('applied') ?? 0,
    trackerTotal: [...byStatus.values()].reduce((a: number, b: number) => a + b, 0),
    byStatus,
    savedSearches,
    jobsTotal,
    jobsActive,
    jobsBySource,
  };
}

export default async function AdminPage() {
  const session = await auth();
  // 404 (not redirect) for guests and non-founders: don't confirm /admin exists.
  let allowed = isFounder(session?.user?.email);
  if (!allowed && session?.user?.id) {
    // Fallback: JWT sessions can carry a missing/stale email while the user
    // id is reliable. Resolve the account's real email from the DB by id and
    // check that against the same fail-closed allowlist.
    try {
      const account = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { email: true },
      });
      allowed = isFounder(account?.email);
    } catch {
      allowed = false;
    }
  }
  if (!allowed) notFound();

  let stats: Awaited<ReturnType<typeof loadStats>> | null = null;
  let dbError = false;
  try {
    stats = await loadStats();
  } catch {
    dbError = true; // show the failure plainly; never fake zeros
  }

  return (
    <div className="container-hh max-w-5xl py-10">
      <h1 className="font-display text-[28px] font-bold text-[var(--color-heading)] sm:text-[34px]">
        Founder stats
      </h1>
      <p className="mt-2 text-[14.5px] text-[var(--color-ink-secondary)]">
        Live counts from the production database, read on every visit. Only the account matching
        the server-side <code>FOUNDER_EMAIL</code> can see this page.
      </p>

      {dbError || !stats ? (
        <div className={`${CARD} mt-6`}>
          <p className="text-[15px] font-semibold text-[var(--color-heading)]">
            Could not read the database right now.
          </p>
          <p className="mt-1 text-[14px] text-[var(--color-ink-secondary)]">
            No numbers are shown rather than wrong ones. Check the database connection
            (DATABASE_URL) and reload.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className={CARD}>
              <p className={LABEL}>Users (total)</p>
              <p className={BIG}>{stats.users.toLocaleString('en-IN')}</p>
            </div>
            <div className={CARD}>
              <p className={LABEL}>Saved jobs</p>
              <p className={BIG}>{stats.saved.toLocaleString('en-IN')}</p>
            </div>
            <div className={CARD}>
              <p className={LABEL}>Applied</p>
              <p className={BIG}>{stats.applied.toLocaleString('en-IN')}</p>
            </div>
            <div className={CARD}>
              <p className={LABEL}>Tracker entries</p>
              <p className={BIG}>{stats.trackerTotal.toLocaleString('en-IN')}</p>
              <p className="mt-1 text-[12.5px] text-[var(--color-ink-secondary)]">
                {[...stats.byStatus].map(([s, n]) => `${s} ${n}`).join(' · ') || 'none yet'}
              </p>
            </div>
            <div className={CARD}>
              <p className={LABEL}>Job alerts (saved searches)</p>
              <p className={BIG}>{stats.savedSearches.toLocaleString('en-IN')}</p>
            </div>
            <div className={CARD}>
              <p className={LABEL}>Jobs (active / total)</p>
              <p className={BIG}>
                {stats.jobsActive.toLocaleString('en-IN')}
                <span className="text-[16px] text-[var(--color-ink-secondary)]">
                  {' / '}
                  {stats.jobsTotal.toLocaleString('en-IN')}
                </span>
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <section className={CARD}>
              <h2 className={LABEL}>Signups by day (last 14 days, UTC)</h2>
              <div className="mt-2">
                {stats.signups.map(({ day, count }) => (
                  <div key={day} className={ROW}>
                    <span>{day}</span>
                    <span className="font-semibold text-[var(--color-heading)]">{count}</span>
                  </div>
                ))}
              </div>
            </section>
            <section className={CARD}>
              <h2 className={LABEL}>Jobs by source (all rows)</h2>
              <div className="mt-2">
                {stats.jobsBySource.length === 0 ? (
                  <p className="py-2 text-[14px] text-[var(--color-ink-secondary)]">No jobs yet.</p>
                ) : (
                  stats.jobsBySource.map((r) => (
                    <div key={r.source} className={ROW}>
                      <span>{r.source}</span>
                      <span className="font-semibold text-[var(--color-heading)]">
                        {r._count._all.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </>
      )}

      <section className={`${CARD} mt-4`}>
        <h2 className={LABEL}>Visits &amp; performance (Vercel)</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-[var(--color-ink-secondary)]">
          Page views, visitors, referrers and Core Web Vitals are measured by Vercel Web Analytics
          and Speed Insights (components in the root layout) and live in the Vercel dashboard —
          they are not stored in our database, so no visit numbers are shown here. Open{' '}
          <a
            className="font-semibold text-[var(--color-primary)] hover:underline"
            href="https://vercel.com/dashboard"
            target="_blank"
            rel="noreferrer"
          >
            vercel.com/dashboard
          </a>
          , pick the HireHunt project, then the <strong>Analytics</strong> tab for visits and the{' '}
          <strong>Speed Insights</strong> tab for performance. If a tab asks you to enable it,
          enable it once there; data starts collecting from the next production deploy/visit and
          is not backfilled.
        </p>
      </section>
    </div>
  );
}
