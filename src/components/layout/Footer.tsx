import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { getLastIngestionAt } from '@/lib/jobs/real-ingestion';

const FOOTER_SECTIONS = [
  {
    title: 'Explore',
    links: [
      { label: 'All jobs', href: '/' },
      { label: 'Collections', href: '/collections' },
      { label: 'Industry & Growth', href: '/industry' },
      { label: 'Data pipeline', href: '/pipeline' },
    ],
  },
  {
    title: 'Popular tracks',
    links: [
      { label: 'Fresher & internships', href: '/collections?collection=fresher-internships' },
      { label: 'Remote India', href: '/collections?collection=remote-india' },
      { label: 'Bengaluru', href: '/collections?collection=bengaluru' },
      { label: 'Delhi NCR / Noida', href: '/collections?collection=delhi-ncr' },
    ],
  },
  {
    title: 'Your workspace',
    links: [
      { label: 'Application tracker', href: '/tracker' },
      { label: 'Profile', href: '/profile' },
      { label: 'Sign in', href: '/sign-in' },
      { label: 'Privacy policy', href: '/privacy' },
      { label: 'Terms of use', href: '/terms' },
    ],
  },
] as const;

async function catalogState(): Promise<{ realJobs: number; lastUpdated: string | null }> {
  try {
    const [catalog, lastUpdated] = await Promise.all([
      getJobsFromDbOrMock(),
      getLastIngestionAt(),
    ]);
    // Single source of truth: same deduped open catalog the home page counts.
    const realJobs = catalog.filter((j) => !j.isSample && !isJobFulfilled(j)).length;
    return { realJobs, lastUpdated };
  } catch {
    return { realJobs: 0, lastUpdated: null };
  }
}

export async function Footer() {
  const state = await catalogState();
  return <FooterView {...state} />;
}

export function FooterView({ realJobs, lastUpdated }: { realJobs: number; lastUpdated: string | null }) {
  const hasRealJobs = realJobs > 0;
  const updatedLabel = lastUpdated
    ? new Date(lastUpdated).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;
  return (
    <footer className="hh-footer-premium relative overflow-hidden bg-[var(--color-emerald-base)] text-white border-t border-[var(--color-dark-border)]">
      {/* Single soft blurred mint orb */}
      <div
        className="hh-orb hh-orb-mint w-72 h-72 -bottom-24 -right-16"
        aria-hidden="true"
      />

      <div className="container-hh py-12 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
          <div className="sm:col-span-2">
            <Link href="/" className="inline-flex items-center mb-4" aria-label="HireHunt Home">
              <Logo size="md" showText tone="dark" />
            </Link>
            <p className="text-[14px] text-[var(--color-dark-muted)] max-w-sm leading-relaxed mb-4">
              Built for Indian freshers and early-career talent in every profession (0–5 years).{' '}
              {hasRealJobs
                ? `${realJobs} real roles from company career pages and job APIs, refreshed daily${updatedLabel ? ` · last updated ${updatedLabel}` : ''}. Estimated salaries are clearly labeled.`
                : 'Explore a curated sample catalog with level-based salary estimates clearly labeled. Real job ingestion is coming soon.'}
            </p>
            <div className="inline-flex items-start gap-2.5 rounded-[10px] border border-[var(--color-dark-border)] bg-[var(--color-emerald-deep)]/80 px-3.5 py-2.5 max-w-sm">
              <ShieldCheck className="h-4 w-4 text-[var(--color-emerald-mint)] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[13px] text-white leading-snug">
                HireHunt never charges money for a job. Never pay anyone for an offer letter.
              </p>
            </div>
          </div>

          {FOOTER_SECTIONS.map((section) => (
            <div key={section.title}>
              <h3 className="font-display text-[14px] font-semibold text-white mb-3">
                {section.title}
              </h3>
              <ul className="space-y-2.5">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-[14px] text-[var(--color-dark-muted)] hover:text-[var(--color-emerald-mint)] transition-colors inline-flex items-center min-h-[28px]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 pt-6 border-t border-[var(--color-dark-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[13px] text-[var(--color-dark-muted)]">
          <p>© {new Date().getFullYear()} HireHunt. Built for Indian freshers and early-career talent.</p>
          <p>
            Job sources:{' '}
            <a href="https://www.adzuna.in" target="_blank" rel="noopener noreferrer" className="underline hover:text-[var(--color-emerald-mint)]">Jobs by Adzuna</a>
            {' · '}Company career pages · Jobicy · Himalayas · Jooble.{hasRealJobs ? (updatedLabel ? ` Last updated ${updatedLabel}.` : '') : ' Sample catalog shown until real ingestion runs.'}
          </p>
        </div>
      </div>
    </footer>
  );
}
