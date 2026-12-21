'use client';

import { Job } from '@/types/job';
import { JobCard, JobCardSkeleton, type CardFitInfo } from './JobCard';
import { cn } from '@/lib/utils';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface JobListProps {
  jobs: Job[];
  isLoading?: boolean;
  onSave?: (job: Job) => void;
  onQuickMatch?: (job: Job) => void;
  onViewDetails?: (job: Job) => void;
  onClearFilters?: () => void;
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
  onClearFilters,
  savedJobIds = new Set(),
  aiRankings,
  aiLoadingIds,
  compact = false,
  emptyMessage = 'No jobs matched your current filters.',
  className,
}: JobListProps) {
  const skeletonCount = compact ? 6 : 5;

  if (isLoading) {
    return (
      <div
        className={cn(
          compact ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-3',
          className
        )}
        role="status"
        aria-label="Loading jobs"
      >
        {Array.from({ length: skeletonCount }).map((_, i) => (
          <JobCardSkeleton key={i} compact={compact} />
        ))}
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div
        className={cn(
          'rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] px-6 py-14 text-center',
          className
        )}
        role="status"
      >
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-[10px] bg-[var(--color-surface-muted)] text-[var(--color-ink-secondary)] mb-4">
          <Search className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="font-display text-[17px] font-semibold text-[var(--color-ink)] mb-1.5">
          No matching roles found
        </h3>
        <p className="text-[14px] text-[var(--color-ink-secondary)] max-w-md mx-auto">
          {emptyMessage} Try broadening your location, experience level, or keywords.
        </p>
        {onClearFilters && (
          <div className="mt-5">
            <Button variant="secondary" size="md" onClick={onClearFilters}>
              Clear all filters
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'animate-fade-in',
        compact ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-3',
        className
      )}
      role="list"
      aria-label="Job listings"
    >
      {jobs.map((job) => (
        <div key={job.id} role="listitem">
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
        </div>
      ))}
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
    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--color-border)] mb-4">
      <p className="text-[14px] text-[var(--color-ink-secondary)]" aria-live="polite">
        <span className="font-display font-bold text-[var(--color-ink)] tabular-nums text-[16px]">
          {count}
        </span>{' '}
        {count === 1 ? 'role found' : 'roles found'}
      </p>

      <div className="flex items-center gap-2.5">
        <label htmlFor="sort-select" className="text-[13px] font-medium text-[var(--color-ink-secondary)] sr-only sm:not-sr-only">
          Sort by
        </label>
        <select
          id="sort-select"
          value={sortBy}
          onChange={(e) =>
            onSortChange(e.target.value as 'freshness' | 'relevance' | 'company' | 'title')
          }
          className="min-h-[40px] rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-1.5 text-[13px] font-medium text-[var(--color-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-soft)] focus:border-[var(--color-primary)] cursor-pointer"
        >
          <option value="freshness">Newest first</option>
          <option value="relevance">Best match</option>
          <option value="company">Company A–Z</option>
          <option value="title">Title A–Z</option>
        </select>

        <div
          className="hidden sm:inline-flex items-center rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-0.5"
          role="group"
          aria-label="View mode"
        >
          <button
            type="button"
            onClick={() => onViewModeChange('list')}
            className={cn(
              'min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-[6px] transition-colors cursor-pointer',
              viewMode === 'list'
                ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
            )}
            aria-pressed={viewMode === 'list'}
            aria-label="List view"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('grid')}
            className={cn(
              'min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-[6px] transition-colors cursor-pointer',
              viewMode === 'grid'
                ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
            )}
            aria-pressed={viewMode === 'grid'}
            aria-label="Grid view"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
