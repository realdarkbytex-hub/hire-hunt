import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { getJobsFromDbOrMock } from '@/lib/jobs/repository';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { getLastIngestionAt } from '@/lib/jobs/real-ingestion';
import { ChannelFollow } from '@/components/channels/ChannelFollow';
import { Tr } from '@/components/providers/AppPrefs';
import type { LabelKey } from '@/lib/prefs';
import { FooterAuthLink } from './FooterAuthLink';

const FOOTER_SECTIONS: { title: LabelKey; links: { label: LabelKey | string; href: string }[] }[] = [
  {
    title: 'footerExplore',
    links: [
      { label: 'scamChecker', href: '/scam-checker' },
      { label: 'shareToday', href: '/share-today' },
      { label: 'allJobs', href: '/' },
      { label: 'collections', href: '/collections' },
      { label: 'industryGrowth', href: '/industry' },
      { label: 'dataPipeline', href: '/pipeline' },
    ],
  },
  {
    title: 'footerPopular',
    links: [
      { label: 'fresherInternships', href: '/collections?collection=fresher-internships' },
      { label: 'remoteIndia', href: '/collections?collection=remote-india' },
      { label: 'Bengaluru', href: '/collections?collection=bengaluru' },
      { label: 'Delhi NCR / Noida', href: '/collections?collection=delhi-ncr' },
    ],
  },
  {
    title: 'footerWorkspace',
    links: [
      { label: 'applicationTracker', href: '/tracker' },
      { label: 'profile', href: '/profile' },
      { label: 'privacy', href: '/privacy' },
      { label: 'terms', href: '/terms' },
    ],
  },
];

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
    <footer className="hh-footer-premium relative overflow-hidden bg-[var(--color-surface)] text-[var(--color-ink)] border-t border-[var(--color-border)]">
      <div className="container-hh py-12 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
          <div className="sm:col-span-2">
            <Link href="/" className="inline-flex items-center mb-4">
              <Logo size="md" showText tone="light" />
            </Link>
            <p className="text-[14px] text-[var(--color-ink-secondary)] max-w-sm leading-relaxed mb-4">
              <Tr k="footerTagline" />{' '}
              {hasRealJobs
                ? <Tr k="footerReal" vars={{ n: realJobs, updated: updatedLabel ? ` · ${updatedLabel}` : '' }} />
                : <Tr k="footerSample" />}
            </p>
            <div className="inline-flex items-start gap-2.5 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3.5 py-2.5 max-w-sm">
              <ShieldCheck className="h-4 w-4 text-[var(--color-emerald-mint)] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[13px] text-[var(--color-ink)] leading-snug">
                <Tr k="footerNeverPay" />
              </p>
            </div>
          </div>

          {FOOTER_SECTIONS.map((section) => (
            <div key={section.title}>
              <h3 className="font-display text-[14px] font-semibold text-[var(--color-ink)] mb-3">
                <Tr k={section.title} />
              </h3>
              <ul className="space-y-2.5">
                {section.title === 'footerWorkspace' && <li><FooterAuthLink /></li>}
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-[14px] text-[var(--color-ink-secondary)] hover:text-[var(--color-emerald-primary)] transition-colors inline-flex items-center min-h-[28px]"
                    >
                      {link.label === 'Bengaluru' || link.label === 'Delhi NCR / Noida' ? link.label : <Tr k={link.label as LabelKey} />}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <ChannelFollow compact />

        <div className="mt-10 pt-6 border-t border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[13px] text-[var(--color-ink-secondary)]">
          <p><Tr k="footerCopyright" vars={{ year: new Date().getFullYear() }} /></p>
          <p>
            <Tr k="jobSources" />{' '}
            <a href="https://www.adzuna.in" target="_blank" rel="noopener noreferrer" className="underline hover:text-[var(--color-emerald-primary)]">Jobs by Adzuna</a>
            {' · '}<Tr k="companyCareerPages" /> · Jobicy · Himalayas · Jooble.{hasRealJobs ? (updatedLabel ? <> <Tr k="lastUpdated" vars={{ date: updatedLabel }} />.</> : '') : <> <Tr k="sampleUntilReal" /></>}
          </p>
        </div>
      </div>
    </footer>
  );
}
