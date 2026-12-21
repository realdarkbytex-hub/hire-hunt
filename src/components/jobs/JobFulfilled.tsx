'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bell, Briefcase, Building2, Check, MapPin } from 'lucide-react';
import { useSession } from 'next-auth/react';
import type { Job } from '@/types/job';
import {
  SAVED_SEARCHES_STORAGE_KEY,
  type InferredJobMeta,
  type SavedSearchEntry,
} from '@/lib/jobs/fulfilled';
import { localStorageGet, localStorageSet } from '@/lib/utils';
import { JobCard } from '@/components/jobs/JobCard';
import { Button } from '@/components/ui/Button';

interface JobFulfilledProps {
  status: 'fulfilled' | 'not_found';
  job: Job | null;
  inferredMeta?: InferredJobMeta | null;
  similarJobs: Job[];
  slug: string;
}

export function JobFulfilled({
  status,
  job,
  inferredMeta,
  similarJobs,
  slug,
}: JobFulfilledProps) {
  const { status: sessionStatus } = useSession();
  const [notifyState, setNotifyState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [notifyMessage, setNotifyMessage] = useState<string | null>(null);

  const displayTitle = job?.title ?? inferredMeta?.title ?? 'This role';
  const displayCompany = job?.company ?? inferredMeta?.company ?? null;
  const displayLocation = job?.location ?? inferredMeta?.location ?? null;
  const primaryCategory = job?.specialization?.[0] ?? inferredMeta?.specialization?.[0] ?? 'fullstack';

  const handleNotifySimilar = async () => {
    if (notifyState === 'saving' || notifyState === 'saved') return;
    setNotifyState('saving');
    setNotifyMessage(null);

    const payload = {
      query: displayTitle,
      category: primaryCategory,
      company: displayCompany ?? undefined,
      location: displayLocation ?? undefined,
      jobSlug: slug,
    };

    try {
      if (sessionStatus === 'authenticated') {
        const res = await fetch('/api/saved-searches', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('Failed to save search');
      } else {
        const existing = localStorageGet<SavedSearchEntry[]>(SAVED_SEARCHES_STORAGE_KEY, []);
        const entry: SavedSearchEntry = {
          id: `local-${Date.now()}`,
          query: payload.query,
          category: payload.category,
          company: payload.company,
          location: payload.location,
          jobSlug: payload.jobSlug,
          createdAt: new Date().toISOString(),
        };
        localStorageSet(SAVED_SEARCHES_STORAGE_KEY, [entry, ...existing.slice(0, 19)]);
      }
      setNotifyState('saved');
      setNotifyMessage('Alert saved for similar openings.');
    } catch {
      setNotifyState('error');
      setNotifyMessage('Could not save alert right now. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <div className="bg-[var(--color-surface)] border-b border-[var(--color-border)]">
        <div className="container-hh py-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 min-h-[44px] text-[14px] font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to all jobs
          </Link>
        </div>
      </div>

      <div className="container-hh py-10 max-w-4xl space-y-8">
        <section className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 sm:p-8">
          <span className="inline-flex items-center rounded-full bg-[var(--color-emerald-pale)] border border-[var(--color-primary-border)] px-3 py-1 text-[12px] font-semibold text-[var(--color-emerald-base)] mb-4">
            {status === 'not_found' ? 'Listing unavailable' : 'Role filled or closed'}
          </span>

          <h1 className="font-display text-[24px] sm:text-[30px] font-bold text-[var(--color-ink)] leading-tight">
            {displayTitle} is no longer accepting applications
          </h1>

          {(displayCompany || displayLocation) && (
            <div className="mt-3 flex flex-wrap items-center gap-4 text-[14px] text-[var(--color-ink-secondary)]">
              {displayCompany && (
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-4 w-4" aria-hidden="true" />
                  {displayCompany}
                </span>
              )}
              {displayLocation && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  {displayLocation}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="h-4 w-4" aria-hidden="true" />
                {primaryCategory}
              </span>
            </div>
          )}

          <p className="mt-4 text-[15px] text-[var(--color-ink-secondary)] leading-relaxed max-w-[60ch]">
            Rather than sending you to a broken link or dead 404 page, here are similar roles
            from the HireHunt catalog.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-[8px] bg-[var(--color-primary-action)] hover:bg-[var(--color-primary-action-hover)] text-[var(--color-on-primary-action)] text-[14px] font-semibold transition-colors"
            >
              Browse all roles in catalog
            </Link>
            <Button
              variant="secondary"
              onClick={handleNotifySimilar}
              loading={notifyState === 'saving'}
              disabled={notifyState === 'saved'}
              leftIcon={notifyState === 'saved' ? <Check className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
            >
              {notifyState === 'saved' ? 'Alert saved' : 'Notify me for similar roles'}
            </Button>
          </div>

          {notifyMessage && (
            <p
              className="mt-3 text-[13px] font-medium"
              style={{
                color: notifyState === 'error' ? 'var(--color-danger)' : 'var(--color-primary)',
              }}
            >
              {notifyMessage}
            </p>
          )}
        </section>

        {similarJobs.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-[20px] font-semibold text-[var(--color-ink)]">
              Similar roles in catalog
            </h2>
            <div className="space-y-3">
              {similarJobs.map((sj) => (
                <JobCard key={sj.id} job={sj} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
