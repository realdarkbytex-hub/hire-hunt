import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'This HireHunt page could not be found. Browse roles in the catalog instead.',
};

export default function NotFound() {
  return (
    <main className="min-h-[70vh] bg-[var(--color-bg)] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-xl rounded-[16px] hh-glass-card p-8 sm:p-10 text-center">
        <p className="font-mono text-[13px] font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)]">
          HireHunt · 404
        </p>
        <h1 className="font-display mt-3 text-[30px] sm:text-[36px] font-bold leading-tight text-[var(--color-ink)]">
          This page isn&apos;t in the catalog
        </h1>
        <p className="mx-auto mt-3 max-w-[46ch] text-[15px] leading-relaxed text-[var(--color-ink-secondary)]">
          The link may be old or mistyped. The roles themselves are still here — head back and
          keep scanning.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-[var(--color-primary-action)] px-5 text-[14px] font-semibold text-[var(--color-on-primary-action)] transition-colors hover:bg-[var(--color-primary-action-hover)]"
          >
            Browse roles
          </Link>
          <Link
            href="/collections"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 text-[14px] font-semibold text-[var(--color-ink)] transition-colors hover:border-[var(--color-emerald-mid)]"
          >
            View collections
          </Link>
        </div>
      </div>
    </main>
  );
}
