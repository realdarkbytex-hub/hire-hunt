'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { motion, useReducedMotion, type Variants } from 'motion/react';
import {
  ArrowLeft,
  Bell,
  Briefcase,
  Building2,
  Check,
  MapPin,
  Sparkles,
} from 'lucide-react';
import type { Job } from '@/types/job';
import {
  SAVED_SEARCHES_STORAGE_KEY,
  type InferredJobMeta,
  type SavedSearchEntry,
} from '@/lib/jobs/fulfilled';
import { localStorageGet, localStorageSet } from '@/lib/utils';
import { JobCard } from '@/components/jobs/JobCard';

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
  const router = useRouter();
  const { status: sessionStatus } = useSession();
  const prefersReducedMotion = useReducedMotion();

  const [notifyState, setNotifyState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [notifyMessage, setNotifyMessage] = useState<string | null>(null);

  const displayTitle = job?.title ?? inferredMeta?.title ?? null;
  const displayCompany = job?.company ?? inferredMeta?.company ?? null;
  const displayLocation = job?.location ?? inferredMeta?.location ?? null;
  const primaryCategory = job?.specialization?.[0] ?? inferredMeta?.specialization?.[0] ?? 'fullstack';

  const handleBrowseSimilar = () => {
    const target = document.getElementById('similar-jobs');
    if (target) {
      target.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      return;
    }
    router.push('/');
  };

  const handleNotifySimilar = async () => {
    if (notifyState === 'saving' || notifyState === 'saved') return;
    setNotifyState('saving');
    setNotifyMessage(null);

    const payload = {
      query: displayTitle ?? undefined,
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
        if (!res.ok) throw new Error('Unable to save alert');
        setNotifyState('saved');
        setNotifyMessage('Alert saved to your account for similar roles.');
        return;
      }

      const existing = localStorageGet<SavedSearchEntry[]>(SAVED_SEARCHES_STORAGE_KEY, []);
      const alreadySaved = existing.some(
        (item) =>
          item.category === payload.category &&
          item.query === payload.query &&
          item.company === payload.company
      );

      if (!alreadySaved) {
        const next: SavedSearchEntry[] = [
          {
            id: `search-${Date.now()}`,
            ...payload,
            createdAt: new Date().toISOString(),
          },
          ...existing,
        ];
        localStorageSet(SAVED_SEARCHES_STORAGE_KEY, next);
      }

      setNotifyState('saved');
      setNotifyMessage('Saved to your browser alerts. Sign in anytime to sync.');
    } catch {
      setNotifyState('error');
      setNotifyMessage('Could not save alert right now. Please try again.');
    }
  };

  const staggerContainerVariants: Variants = {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : 0.08,
        delayChildren: prefersReducedMotion ? 0 : 0.1,
      },
    },
  };

  const staggerItemVariants: Variants = {
    hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: prefersReducedMotion
        ? { duration: 0 }
        : { duration: 0.28, ease: [0.16, 1, 0.3, 1] },
    },
  };

  return (
    <div
      className="relative min-h-[calc(100vh-4rem)] bg-[#0E0B1D] text-white overflow-hidden px-4 sm:px-6 py-12 sm:py-16"
      data-job-status={status}
    >
      {/* Soft purple ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full blur-[120px] opacity-35"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, #5A3B8C 0%, rgba(139, 124, 199, 0.35) 45%, transparent 75%)',
        }}
      />

      <div className="relative z-10 max-w-5xl mx-auto flex flex-col items-center">
        {/* Centered Fulfilled Card */}
        <motion.section
          aria-labelledby="job-fulfilled-heading"
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { type: 'spring', duration: 0.35, bounce: 0.2 }
          }
          className="w-full max-w-[640px] rounded-2xl bg-[#2A1E4D] border border-[#3A3A52] p-6 sm:p-10 text-center shadow-[0_24px_64px_rgba(14,11,29,0.75)]"
        >
          <motion.div
            variants={staggerContainerVariants}
            initial={prefersReducedMotion ? false : 'hidden'}
            animate="visible"
            className="flex flex-col items-center"
          >
            {/* Top Badge */}
            <motion.div variants={staggerItemVariants} className="mb-5">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold tracking-wide text-white shadow-sm"
                style={{
                  background: 'linear-gradient(90deg, #5A3B8C 0%, #8B7CC7 100%)',
                }}
              >
                Filled
              </span>
            </motion.div>

            {/* Animated Briefcase + Check Icon */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.55 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 360, damping: 16, delay: 0.08 }
              }
              className="mb-5"
            >
              <motion.div
                animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }}
                transition={
                  prefersReducedMotion
                    ? undefined
                    : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
                }
                className="relative inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#0E0B1D]/70 border border-[#3A3A52]"
              >
                <Briefcase className="h-8 w-8 text-[#C9C2E3]" aria-hidden="true" />
                <span className="absolute -bottom-1.5 -right-1.5 flex items-center justify-center w-7 h-7 rounded-full bg-[#5A3B8C] border-2 border-[#2A1E4D] text-white">
                  <Check className="h-3.5 w-3.5 stroke-[2.75]" aria-hidden="true" />
                </span>
              </motion.div>
            </motion.div>

            {/* Known Role Context */}
            {(displayTitle || displayCompany || displayLocation) && (
              <motion.div
                variants={staggerItemVariants}
                className="mb-4 inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl bg-[#0E0B1D]/45 border border-[#3A3A52] px-4 py-2 text-xs sm:text-sm text-[#C9C2E3]"
              >
                {displayTitle && (
                  <span className="font-semibold text-white">{displayTitle}</span>
                )}
                {displayCompany && (
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-[#8B7CC7]" aria-hidden="true" />
                    {displayCompany}
                  </span>
                )}
                {displayLocation && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#8B7CC7]" aria-hidden="true" />
                    {displayLocation}
                  </span>
                )}
              </motion.div>
            )}

            {/* Heading */}
            <motion.h1
              id="job-fulfilled-heading"
              variants={staggerItemVariants}
              className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white mb-3"
            >
              Oops! This job is fulfilled
            </motion.h1>

            {/* Subtext */}
            <motion.p
              variants={staggerItemVariants}
              className="text-sm sm:text-base text-[#C9C2E3] max-w-md mb-7 leading-relaxed"
            >
              This role has been filled — but don&apos;t worry, similar roles are still open.
            </motion.p>

            {/* Primary & Outline CTAs */}
            <motion.div
              variants={staggerItemVariants}
              className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 mb-5"
            >
              <button
                type="button"
                onClick={handleBrowseSimilar}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#5A3B8C] hover:bg-[#5A3B8C]/90 px-5 py-3 text-sm font-medium text-white transition-transform active:scale-[0.98] cursor-pointer"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Browse Similar Jobs
              </button>

              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#8B7CC7] bg-transparent hover:bg-[#8B7CC7]/15 px-5 py-3 text-sm font-medium text-[#C9C2E3] hover:text-white transition-colors"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to All Jobs
              </Link>
            </motion.div>

            {/* Small Notify Link */}
            <motion.div variants={staggerItemVariants} className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleNotifySimilar()}
                disabled={notifyState === 'saving' || notifyState === 'saved'}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#8B7CC7] hover:text-white underline underline-offset-4 disabled:no-underline disabled:opacity-80 transition-colors cursor-pointer"
              >
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                {notifyState === 'saved'
                  ? 'Notification saved for similar roles'
                  : notifyState === 'saving'
                    ? 'Saving alert...'
                    : 'Notify me for similar roles'}
              </button>
              {notifyMessage && (
                <p role="status" className="text-xs text-[#C9C2E3]">
                  {notifyMessage}
                </p>
              )}
            </motion.div>
          </motion.div>
        </motion.section>

        {/* Similar Jobs Section */}
        {similarJobs.length > 0 && (
          <section
            id="similar-jobs"
            tabIndex={-1}
            aria-labelledby="similar-jobs-heading"
            className="w-full mt-12 scroll-mt-20"
          >
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2
                  id="similar-jobs-heading"
                  className="font-display text-xl sm:text-2xl font-semibold text-white"
                >
                  Similar jobs for you
                </h2>
                <p className="text-sm text-[#C9C2E3] mt-0.5">
                  Open roles matching {displayCompany || primaryCategory}
                </p>
              </div>
              <Link
                href="/"
                className="text-sm font-medium text-[#8B7CC7] hover:text-white transition-colors shrink-0"
              >
                View all →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {similarJobs.slice(0, 4).map((similarJob, index) => (
                <motion.div
                  key={similarJob.id}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : {
                          duration: 0.25,
                          delay: index * 0.05,
                          ease: [0.16, 1, 0.3, 1],
                        }
                  }
                >
                  <JobCard
                    job={similarJob}
                    compact
                    onViewDetails={(selected) => router.push(`/jobs/${selected.slug}`)}
                  />
                </motion.div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
