'use client';

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  MapPin,
  SlidersHorizontal,
  X,
  RefreshCw,
  Bookmark,
  GraduationCap,
  AlertCircle,
} from 'lucide-react';
import {
  Job,
  JobFilters,
  Specialization,
  SPECIALIZATION_OPTIONS,
} from '@/types/job';
import { filterJobs, sortJobs } from '@/lib/jobs/ingestion';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { getExperienceLabel, getSpecializationLabel, getWorkModeLabel, cn } from '@/lib/utils';
import { JobList, JobListHeader } from '@/components/jobs/JobList';
import { FilterPanel } from '@/components/jobs/FilterPanel';
import { JobDetailDrawer } from '@/components/jobs/JobDetailDrawer';
import { Button } from '@/components/ui/Button';

interface HomePageClientProps {
  initialJobs: Job[];
  metrics: {
    totalJobs?: number;
    activeSources?: number;
    bySpecialization?: Record<string, number>;
  };
  allLocations: string[];
  allCompanies: string[];
}

const SAVED_STORAGE_KEY = 'hirehunt_saved_job_ids';

export function HomePageClient({
  initialJobs,
  allLocations,
  allCompanies,
}: HomePageClientProps) {
  const router = useRouter();
  const resultsRef = useRef<HTMLElement>(null);

  const [whatInput, setWhatInput] = useState('');
  const [whereInput, setWhereInput] = useState('');
  const [filters, setFilters] = useState<JobFilters>({});
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'freshness' | 'relevance' | 'company' | 'title'>('freshness');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(new Set());
  const [liveJobs, setLiveJobs] = useState<Job[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  // Hydrate saved job IDs from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSavedJobIds(new Set(parsed.filter((id): id is string => typeof id === 'string')));
        }
      }
    } catch {
      // Ignore malformed storage
    }
  }, []);

  const persistSavedIds = useCallback((next: Set<string>) => {
    try {
      window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(Array.from(next)));
    } catch {
      // Ignore quota errors
    }
  }, []);

  // Merge live-fetched jobs without duplicates
  const combinedJobs = useMemo(() => {
    if (liveJobs.length === 0) return initialJobs;
    const seen = new Set(initialJobs.map((j) => j.id));
    const uniqueLive = liveJobs.filter((j) => !seen.has(j.id));
    return [...uniqueLive, ...initialJobs];
  }, [liveJobs, initialJobs]);

  // Real categories present in current catalog for popular chips
  const popularChips = useMemo(() => {
    const counts = new Map<Specialization, number>();
    for (const job of combinedJobs) {
      if (isJobFulfilled(job)) continue;
      for (const spec of job.specialization || []) {
        counts.set(spec, (counts.get(spec) || 0) + 1);
      }
    }
    return SPECIALIZATION_OPTIONS.filter((opt) => (counts.get(opt.value) || 0) > 0)
      .sort((a, b) => (counts.get(b.value) || 0) - (counts.get(a.value) || 0))
      .slice(0, 6)
      .map((opt) => ({ value: opt.value, label: opt.label, count: counts.get(opt.value) || 0 }));
  }, [combinedJobs]);

  const openJobsCount = useMemo(
    () => combinedJobs.filter((j) => !isJobFulfilled(j)).length,
    [combinedJobs]
  );

  // Filter & sort jobs
  const filteredJobs = useMemo(() => {
    let result = filterJobs(combinedJobs, filters);

    // Extra free-text "Where" match if user typed a partial city name
    const whereTerm = whereInput.trim().toLowerCase();
    if (whereTerm && whereTerm !== 'remote') {
      result = result.filter(
        (j) =>
          j.location.toLowerCase().includes(whereTerm) ||
          (whereTerm === 'india' && j.isRemoteIndia)
      );
    }

    if (savedOnly) {
      result = result.filter((j) => savedJobIds.has(j.id));
    }

    return sortJobs(result, sortBy);
  }, [combinedJobs, filters, whereInput, savedOnly, savedJobIds, sortBy]);

  const availableLocations = useMemo(() => {
    const set = new Set<string>(allLocations);
    for (const j of liveJobs) {
      if (j.location) set.add(j.location);
    }
    return Array.from(set).sort();
  }, [allLocations, liveJobs]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const whereTerm = whereInput.trim().toLowerCase();
    const nextFilters: JobFilters = {
      ...filters,
      search: whatInput.trim() || undefined,
    };

    if (whereTerm === 'remote') {
      nextFilters.workMode = ['remote'];
    }
    setFilters(nextFilters);
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSyncLive = useCallback(async () => {
    setIsSyncing(true);
    setSyncNotice(null);
    setSyncError(null);
    try {
      const res = await fetch('/api/public-jobs');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data.jobs) && data.jobs.length > 0) {
        setLiveJobs(data.jobs);
        setSyncNotice(`Synced ${data.jobs.length} live openings from public career feeds.`);
      } else {
        setSyncNotice('Catalog is already up to date.');
      }
    } catch {
      setSyncError('Could not reach live job feeds right now. Showing cached roles.');
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const handleSave = useCallback(
    (job: Job) => {
      setSavedJobIds((prev) => {
        const next = new Set(prev);
        if (next.has(job.id)) next.delete(job.id);
        else next.add(job.id);
        persistSavedIds(next);
        return next;
      });
    },
    [persistSavedIds]
  );

  const handleViewDetails = useCallback(
    (job: Job) => {
      if (isJobFulfilled(job)) {
        router.push(`/jobs/${job.slug}`);
        return;
      }
      setSelectedJob(job);
    },
    [router]
  );

  const isFresherActive =
    filters.experienceLevel?.includes('fresher') ||
    filters.experienceLevel?.includes('internship') ||
    false;

  const toggleFresherQuick = () => {
    if (isFresherActive) {
      const rest = (filters.experienceLevel || []).filter(
        (v) => v !== 'fresher' && v !== 'internship'
      );
      setFilters({ ...filters, experienceLevel: rest.length > 0 ? rest : undefined });
    } else {
      setFilters({ ...filters, experienceLevel: ['fresher', 'internship'] });
    }
  };

  const clearAllFilters = () => {
    setFilters({});
    setWhatInput('');
    setWhereInput('');
    setSavedOnly(false);
  };

  // Active filter chips for quick removal
  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];

    if (filters.search) {
      chips.push({
        key: `search-${filters.search}`,
        label: `“${filters.search}”`,
        onRemove: () => {
          setWhatInput('');
          setFilters((f) => ({ ...f, search: undefined }));
        },
      });
    }
    if (whereInput.trim()) {
      chips.push({
        key: `where-${whereInput}`,
        label: whereInput.trim(),
        onRemove: () => {
          setWhereInput('');
          if (whereInput.trim().toLowerCase() === 'remote') {
            setFilters((f) => ({
              ...f,
              workMode: f.workMode?.filter((m) => m !== 'remote'),
            }));
          }
        },
      });
    }
    for (const exp of filters.experienceLevel || []) {
      chips.push({
        key: `exp-${exp}`,
        label: getExperienceLabel(exp),
        onRemove: () =>
          setFilters((f) => ({
            ...f,
            experienceLevel: f.experienceLevel?.filter((v) => v !== exp),
          })),
      });
    }
    for (const wm of filters.workMode || []) {
      chips.push({
        key: `wm-${wm}`,
        label: getWorkModeLabel(wm),
        onRemove: () =>
          setFilters((f) => ({
            ...f,
            workMode: f.workMode?.filter((v) => v !== wm),
          })),
      });
    }
    for (const spec of filters.specialization || []) {
      chips.push({
        key: `spec-${spec}`,
        label: getSpecializationLabel(spec),
        onRemove: () =>
          setFilters((f) => ({
            ...f,
            specialization: f.specialization?.filter((v) => v !== spec),
          })),
      });
    }
    for (const loc of filters.location || []) {
      chips.push({
        key: `loc-${loc}`,
        label: loc,
        onRemove: () =>
          setFilters((f) => ({
            ...f,
            location: f.location?.filter((v) => v !== loc),
          })),
      });
    }
    for (const tech of filters.techStack || []) {
      chips.push({
        key: `tech-${tech}`,
        label: tech,
        onRemove: () =>
          setFilters((f) => ({
            ...f,
            techStack: f.techStack?.filter((v) => v !== tech),
          })),
      });
    }
    if (filters.postedWithin) {
      chips.push({
        key: `posted-${filters.postedWithin}`,
        label: `Posted: ${filters.postedWithin}`,
        onRemove: () => setFilters((f) => ({ ...f, postedWithin: undefined })),
      });
    }
    if (savedOnly) {
      chips.push({
        key: 'saved-only',
        label: 'Saved only',
        onRemove: () => setSavedOnly(false),
      });
    }

    return chips;
  }, [filters, whereInput, savedOnly]);

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      {/* Compact Dark Ink-Teal Search Hero */}
      <section className="bg-[var(--color-dark)] text-white border-b border-[var(--color-dark-border)]">
        <div className="container-hh py-9 sm:py-12">
          <div className="max-w-3xl">
            <h1 className="font-display text-[28px] sm:text-[36px] lg:text-[40px] font-bold tracking-tight leading-[1.12] text-white">
              Direct jobs for Indian freshers, straight from company career pages.
            </h1>
            <p className="mt-3 text-[15px] sm:text-[16px] text-[var(--color-dark-muted)] leading-relaxed max-w-2xl">
              {openJobsCount} active openings for 0–5 years experience — internships to full-time.
              No reposts, no fake salaries, no paid listings.
            </p>
          </div>

          {/* Single Two-Field Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            aria-label="Search jobs"
            className="mt-6 max-w-4xl rounded-[12px] bg-[var(--color-surface)] p-2 shadow-[var(--shadow-lg)] grid grid-cols-1 md:grid-cols-[1fr_240px_auto] gap-2"
          >
            <div className="relative flex items-center">
              <label htmlFor="search-what" className="sr-only">
                Role, skill, or company
              </label>
              <Search
                className="h-4 w-4 text-[var(--color-ink-secondary)] absolute left-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="search-what"
                type="text"
                value={whatInput}
                onChange={(e) => setWhatInput(e.target.value)}
                placeholder="Role, skill, or company (e.g. React, Intern)"
                className="w-full min-h-[46px] rounded-[8px] bg-transparent pl-10 pr-3 text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-secondary)] focus:outline-none focus:bg-[var(--color-bg)]"
              />
            </div>

            <div className="relative flex items-center border-t md:border-t-0 md:border-l border-[var(--color-border)] pt-2 md:pt-0">
              <label htmlFor="search-where" className="sr-only">
                City or Remote
              </label>
              <MapPin
                className="h-4 w-4 text-[var(--color-ink-secondary)] absolute left-3.5 top-[calc(50%+4px)] md:top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="search-where"
                type="text"
                value={whereInput}
                onChange={(e) => setWhereInput(e.target.value)}
                placeholder="City or Remote"
                list="hirehunt-cities"
                className="w-full min-h-[46px] rounded-[8px] bg-transparent pl-10 pr-3 text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-secondary)] focus:outline-none focus:bg-[var(--color-bg)]"
              />
              <datalist id="hirehunt-cities">
                <option value="Remote" />
                {availableLocations.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </div>

            <button
              type="submit"
              className="min-h-[46px] px-6 rounded-[8px] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-semibold text-[15px] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2"
            >
              Search jobs
            </button>
          </form>

          {/* Popular Real Category Chips */}
          {popularChips.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-medium text-[var(--color-dark-muted)] mr-1">
                Popular:
              </span>
              {popularChips.map((chip) => {
                const active = filters.specialization?.includes(chip.value);
                return (
                  <button
                    key={chip.value}
                    type="button"
                    onClick={() => {
                      setFilters((prev) => {
                        const curr = prev.specialization || [];
                        const next = curr.includes(chip.value)
                          ? curr.filter((v) => v !== chip.value)
                          : [...curr, chip.value];
                        return { ...prev, specialization: next.length > 0 ? next : undefined };
                      });
                    }}
                    className={cn(
                      'inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full text-[13px] font-medium border transition-colors cursor-pointer',
                      active
                        ? 'bg-[var(--color-accent)] text-[var(--color-ink)] border-[var(--color-accent)]'
                        : 'bg-[var(--color-dark-surface)] text-white border-[var(--color-dark-border)] hover:border-white/35'
                    )}
                  >
                    <span>{chip.label}</span>
                    <span
                      className={cn(
                        'text-[12px] tabular-nums',
                        active ? 'text-[var(--color-ink)]/80' : 'text-[var(--color-dark-muted)]'
                      )}
                    >
                      {chip.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Job Results Layout */}
      <section ref={resultsRef} className="container-hh py-7 sm:py-9 scroll-mt-16">
        {/* Quick Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex flex-wrap items-center gap-2">
            {/* Mobile Filter Button */}
            <button
              type="button"
              onClick={() => setIsFilterDrawerOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[14px] font-medium text-[var(--color-ink)] hover:border-[var(--color-primary)] cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              <span>Filters</span>
              {activeChips.length > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[var(--color-primary)] text-white text-[11px] font-semibold tabular-nums">
                  {activeChips.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleFresherQuick}
              aria-pressed={isFresherActive}
              className={cn(
                'inline-flex items-center gap-2 min-h-[44px] sm:min-h-[40px] px-3.5 rounded-[8px] border text-[13px] font-semibold transition-colors cursor-pointer',
                isFresherActive
                  ? 'bg-[var(--color-accent-soft)] border-[#E2B55A] text-[var(--color-accent-ink)]'
                  : 'bg-[var(--color-surface)] border-[var(--color-border-strong)] text-[var(--color-ink)] hover:border-[var(--color-primary)]'
              )}
            >
              <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Fresher-friendly</span>
            </button>

            <button
              type="button"
              onClick={() => setSavedOnly((s) => !s)}
              aria-pressed={savedOnly}
              className={cn(
                'inline-flex items-center gap-2 min-h-[44px] sm:min-h-[40px] px-3.5 rounded-[8px] border text-[13px] font-medium transition-colors cursor-pointer',
                savedOnly
                  ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]'
                  : 'bg-[var(--color-surface)] border-[var(--color-border-strong)] text-[var(--color-ink)] hover:border-[var(--color-primary)]'
              )}
            >
              <Bookmark className={cn('h-4 w-4 shrink-0', savedOnly && 'fill-current')} aria-hidden="true" />
              <span>Saved ({savedJobIds.size})</span>
            </button>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleSyncLive}
            loading={isSyncing}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Sync live roles
          </Button>
        </div>

        {/* Sync Status Messages */}
        {syncNotice && (
          <div
            role="status"
            className="mb-4 rounded-[8px] border border-[#C8E2DC] bg-[var(--color-primary-soft)] px-4 py-2.5 text-[13px] font-medium text-[var(--color-primary)] flex items-center justify-between gap-3"
          >
            <span>{syncNotice}</span>
            <button
              type="button"
              onClick={() => setSyncNotice(null)}
              aria-label="Dismiss notice"
              className="p-1 hover:opacity-75 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
        {syncError && (
          <div
            role="alert"
            className="mb-4 rounded-[8px] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] px-4 py-2.5 text-[13px] font-medium text-[var(--color-danger)] flex flex-wrap items-center justify-between gap-3"
          >
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {syncError}
            </span>
            <button
              type="button"
              onClick={handleSyncLive}
              className="underline font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Active Filter Chips */}
        {activeChips.length > 0 && (
          <div className="mb-5 flex flex-wrap items-center gap-2" aria-label="Active filters">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onRemove}
                className="inline-flex items-center gap-1.5 min-h-[32px] pl-3 pr-2 rounded-full bg-[var(--color-primary-soft)] border border-[#C8E2DC] text-[12px] font-semibold text-[var(--color-primary)] hover:bg-[#D9ECE7] transition-colors cursor-pointer"
              >
                <span>{chip.label}</span>
                <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-[12px] font-semibold text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] underline px-1.5 py-1 cursor-pointer"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Two-Column Results Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[272px_1fr] gap-6 items-start">
          {/* Desktop Left Filter Sidebar */}
          <div className="hidden lg:block">
            <FilterPanel
              filters={filters}
              onFiltersChange={setFilters}
              jobCount={filteredJobs.length}
              availableLocations={availableLocations}
              availableCompanies={allCompanies}
              mode="desktop"
            />
          </div>

          {/* Job List */}
          <div className="min-w-0">
            <JobListHeader
              count={filteredJobs.length}
              sortBy={sortBy}
              onSortChange={setSortBy}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
            />

            <JobList
              jobs={filteredJobs}
              isLoading={isSyncing && filteredJobs.length === 0}
              onSave={handleSave}
              onViewDetails={handleViewDetails}
              onClearFilters={activeChips.length > 0 ? clearAllFilters : undefined}
              savedJobIds={savedJobIds}
              compact={viewMode === 'grid'}
              emptyMessage={
                savedOnly
                  ? 'You have not saved any jobs yet. Bookmark roles you like to review them here.'
                  : 'No jobs matched your search and filters.'
              }
            />
          </div>
        </div>
      </section>

      {/* Mobile Filter Drawer */}
      <FilterPanel
        filters={filters}
        onFiltersChange={setFilters}
        jobCount={filteredJobs.length}
        availableLocations={availableLocations}
        availableCompanies={allCompanies}
        isOpen={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        mode="mobile"
      />

      {/* Quick Detail Drawer */}
      {selectedJob && (
        <JobDetailDrawer
          job={selectedJob}
          isOpen={Boolean(selectedJob)}
          onClose={() => setSelectedJob(null)}
          onSave={handleSave}
          isSaved={savedJobIds.has(selectedJob.id)}
        />
      )}
    </div>
  );
}
