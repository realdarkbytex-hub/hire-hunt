'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-hh py-16">
      <div className="mx-auto max-w-md rounded-[var(--radius-lg)] hh-glass-card p-6 text-center">
        <h1 className="font-display text-[22px] font-bold text-[var(--color-ink)]">
          Something went wrong
        </h1>
        <p className="mt-2 text-[14px] text-[var(--color-ink-secondary)]">
          This page could not load. Your saved jobs and tracker are not affected.
        </p>
        {error.digest && (
          <p className="mt-2 text-[12px] text-[var(--color-ink-secondary)]">
            Reference: {error.digest}
          </p>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-[var(--color-primary-action)] px-5 text-[14px] font-semibold text-[var(--color-on-primary-action)] transition-colors hover:bg-[var(--color-primary-action-hover)] cursor-pointer"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 text-[14px] font-semibold text-[var(--color-ink)] transition-colors hover:border-[var(--color-emerald-mid)]"
          >
            Browse jobs
          </Link>
        </div>
      </div>
    </div>
  );
}
