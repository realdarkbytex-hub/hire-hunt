'use client';

import { Job } from '@/types/job';
import { JobCard, JobCardSkeleton, type CardFitInfo } from './JobCard';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface JobListProps {
  jobs: Job[];
  isLoading?: boolean;
  onSave?: (job: Job) => void;
  onQuickMatch?: (job: Job) => void;
  onViewDetails?: (job: Job) => void;
  savedJobIds?: Set<string>;
  aiRankings?: Record<string, CardFitInfo>;
  aiLoadingIds?: Set<string>;
  compact?: boolean;
  emptyMessage?: string;
  className?: string;
}

export function JobList({
  jobs,
  isLoading = false,
  onSave,
  onQuickMatch,
  onViewDetails,
  savedJobIds = new Set(),
  aiRankings,
  aiLoadingIds,
  compact = false,
  emptyMessage = 'No jobs found matching your criteria.',
  className,
}: JobListProps) {
  const skeletonCount = compact ? 8 : 6;
  const [showSkeleton, setShowSkeleton] = useState(false);

  // Show skeleton briefly when loading to prevent layout shift
  useEffect(() => {
    if (isLoading) {
      setShowSkeleton(true);
      const timer = setTimeout(() => setShowSkeleton(false), 300);
      return () => clearTimeout(timer);
    }
  }, [isLoading]);

  if (showSkeleton) {
    return (
      <div className={cn('space-y-4', compact && 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4', className)} role="status" aria-label="Loading jobs">
        {Array.from({ length: skeletonCount }).map((_, i) => (
          <JobCardSkeleton key={i} compact={compact} />
        ))}
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className={cn('text-center py-16', className)} role="status">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-surface-lichen mb-4">
          <svg className="h-8 w-8 text-muted-sage" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h3 className="font-display text-heading-md text-text-parchment mb-2">No jobs found</h3>
        <p className="text-body-sm text-muted-sage max-w-sm mx-auto">{emptyMessage}</p>
        <p className="text-caption text-muted-sage mt-2">Try adjusting your filters or search terms</p>
      </div>
    );
  }

  return (
    <div className="relative" role="list" aria-label="Job listings" aria-busy={isLoading}>
      {isLoading && (
        <div className="absolute inset-0 bg-bg-obsidian/50 backdrop-blur-sm flex items-center justify-center z-10 rounded-xl transition-opacity duration-200" aria-live="polite">
          <div className="flex flex-col items-center gap-3 text-text-parchment">
            <Loader2 className="h-8 w-8 animate-spin text-accent-moss" />
            <span className="text-body-sm">Updating results...</span>
          </div>
        </div>
      )}
      <motion.div
        layout
        className={cn(
          compact
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
            : 'space-y-4',
          className
        )}
        style={{
          opacity: isLoading ? 0.6 : 1,
          pointerEvents: isLoading ? 'none' : 'auto',
          transition: 'opacity 200ms ease-out',
        }}
      >
        <AnimatePresence mode="popLayout">
          {jobs.map((job, index) => (
            <motion.div
              key={job.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{
                duration: 0.28,
                ease: [0.16, 1, 0.3, 1],
                delay: Math.min(index * 0.03, 0.24),
              }}
            >
              <JobCard
                job={job}
                onSave={onSave}
                onQuickMatch={onQuickMatch}
                onViewDetails={onViewDetails}
                isSaved={savedJobIds.has(job.id)}
                fitInfo={aiRankings?.[job.id]}
                isFitLoading={aiLoadingIds?.has(job.id) ?? false}
                compact={compact}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export function JobListHeader({
  count,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
}: {
  count: number;
  sortBy: 'freshness' | 'relevance' | 'company' | 'title';
  onSortChange: (sort: 'freshness' | 'relevance' | 'company' | 'title') => void;
  viewMode: 'list' | 'grid';
  onViewModeChange: (mode: 'list' | 'grid') => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 mb-6 p-4 bg-[#151515] border border-white/8 rounded-[14px]">
      <div className="flex items-center gap-3">
        <span className="font-mono text-metric text-white">{count}</span>
        <span className="text-body-sm text-[#8C8C8C]">{count === 1 ? 'role' : 'roles'} listed</span>
      </div>

      <div className="flex items-center gap-3">
        <label htmlFor="sort-select" className="text-caption text-[#8C8C8C]">Sort:</label>
        <select
          id="sort-select"
          value={sortBy}
          onChange={e => onSortChange(e.target.value as 'freshness' | 'relevance' | 'company' | 'title')}
          className="input py-1.5 px-3 text-caption w-auto min-w-[160px] bg-[#1D1D1D] border-white/10 text-white"
        >
          <option value="freshness">Newest first</option>
          <option value="relevance">Best match</option>
          <option value="company">Company A–Z</option>
          <option value="title">Title A–Z</option>
        </select>

        <div className="flex items-center gap-1 bg-surface-lichen rounded-lg p-0.5" role="group" aria-label="View mode">
          <button
            onClick={() => onViewModeChange('list')}
            className={cn(
              'p-2 rounded-md transition-colors',
              viewMode === 'list' ? 'bg-accent-moss text-text-parchment' : 'text-muted-sage hover:text-text-parchment'
            )}
            aria-pressed={viewMode === 'list'}
            aria-label="List view"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <button
            onClick={() => onViewModeChange('grid')}
            className={cn(
              'p-2 rounded-md transition-colors',
              viewMode === 'grid' ? 'bg-accent-moss text-text-parchment' : 'text-muted-sage hover:text-text-parchment'
            )}
            aria-pressed={viewMode === 'grid'}
            aria-label="Grid view"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}