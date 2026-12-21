'use client';

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import {
  Search,
  MapPin,
  SlidersHorizontal,
  X,
  RefreshCw,
  Bookmark,
  GraduationCap,
  AlertCircle,
  CheckCircle2,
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

function StatCountUp({ target, label }: { target: number; label: string }) {
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(reduceMotion ? target : 0);

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(target);
      return;
    }
    const duration = 680;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * target));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, reduceMotion]);

  return (
    <div className="hh-glass-stat rounded-[12px] px-4 py-3 min-w-[120px]">
      <p className="font-display text-[22px] sm:text-[24px] font-bold text-white leading-none tabular-nums">
        {display}
      </p>
      <p className="text-[12px] font-medium text-[var(--color-dark-muted)] mt-1">{label}</p>
    </div>
  );
}

export function HomePageClient({
  initialJobs,
  allLocations,
  allCompanies,
}: HomePageClientProps) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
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

  const combinedJobs = useMemo(() => {
    if (liveJobs.length === 0) return initialJobs;
    const seen = new Set(initialJobs.map((j) => j.id));
    const uniqueLive = liveJobs.filter((j) => !seen.has(j.id));
    return [...uniqueLive, ...initialJobs];
  }, [liveJobs, initialJobs]);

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

  const openJobs = useMemo(
    () => combinedJobs.filter((j) => !isJobFulfilled(j)),
    [combinedJobs]
  );

  const uniqueCompaniesCount = useMemo(
    () => new Set(openJobs.map((j) => j.company)).size,
    [openJobs]
  );

  const uniqueLocationsCount = useMemo(
    () => new Set(openJobs.map((j) => j.location)).size,
    [openJobs]
  );

  const marqueeItems = useMemo(() => {
    const trust = [
      'Direct company career pages',
      'Zero paid job listings',
      'Fresher-friendly 0–5 yrs',
      'No fake counts or reposts',
    ];
    const cats = popularChips.map((c) => `${c.label} (${c.count})`);
    return [...trust, ...cats];
  }, [popularChips]);

  const filteredJobs = useMemo(() => {
    let result = filterJobs(combinedJobs, filters);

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
    resultsRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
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
      {/* Compact Deep Teal Hero with 3 Slow Blurred Orbs */}
      <section className="relative overflow-hidden bg-[var(--color-dark)] text-white border-b border-[var(--color-dark-border)]">
        {/* Ambient Orbs (aria-hidden, pointer-events none) */}
        <div
          className="hh-orb hh-orb-terracotta w-72 h-72 -top-16 right-[8%]"
          aria-hidden="true"
        />
        <div
          className="hh-orb hh-orb-teal w-80 h-80 -bottom-24 left-[2%]"
          aria-hidden="true"
        />
        <div
          className="hh-orb hh-orb-sand w-56 h-56 top-[22%] right-[32%]"
          aria-hidden="true"
        />

        <div className="container-hh py-9 sm:py-12 relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <motion.div
              className="max-w-3xl"
              initial={reduceMotion ? false : { opacity: 0, y: 14, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.65, ease: [0.23, 1, 0.32, 1] }}
            >
              {/* Floating Liquid-Glass Feature Chips (real product attributes, aria-hidden) */}
              <div className="hidden sm:flex flex-wrap items-center gap-2 mb-4" aria-hidden="true">
                <span className="hh-glass-stat hh-float-chip-1 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium text-white">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                  Company career pages
                </span>
                <span className="hh-glass-stat hh-float-chip-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium text-white">
                  <GraduationCap className="h-3.5 w-3.5 text-[var(--color-orb-sand)]" />
                  Fresher 0–5 yrs
                </span>
                <span className="hh-glass-stat hh-float-chip-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium text-white">
                  <MapPin className="h-3.5 w-3.5 text-[var(--color-orb-teal)]" />
                  Remote &amp; India cities
                </span>
              </div>

              <h1 className="font-display text-[28px] sm:text-[36px] lg:text-[42px] font-bold tracking-tight leading-[1.1] text-white">
                Direct jobs for Indian freshers, straight from company career pages.
              </h1>
              <p className="mt-3 text-[15px] sm:text-[16px] text-[var(--color-dark-muted)] leading-relaxed max-w-2xl">
                Built for 0–5 years experience — internships to full-time. Zero reposts, zero fake
                counts, no paid listings.
              </p>
            </motion.div>

            {/* Real Hero Stat Cards (count-up once) */}
            <motion.div
              className="flex flex-wrap sm:flex-nowrap gap-3 shrink-0"
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: [0.23, 1, 0.32, 1] }}
            >
              <StatCountUp target={openJobs.length} label="Open roles" />
              <StatCountUp target={uniqueCompaniesCount} label="Companies" />
              <StatCountUp target={uniqueLocationsCount} label="Locations" />
            </motion.div>
          </div>

          {/* Glass Two-Field Search Bar */}
          <motion.form
            onSubmit={handleSearchSubmit}
            role="search"
            aria-label="Search jobs"
            initial={reduceMotion ? false : { opacity: 0, y: 16, filter: 'blur(5px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.23, 1, 0.32, 1] }}
            className="mt-6 max-w-4xl relative rounded-[14px] hh-glass-search hh-liquid-refract p-2 grid grid-cols-1 md:grid-cols-[1fr_240px_auto] gap-2"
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
                className="w-full min-h-[46px] rounded-[10px] bg-transparent pl-10 pr-3 text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-secondary)] focus:outline-none"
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
                className="w-full min-h-[46px] rounded-[10px] bg-transparent pl-10 pr-3 text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-secondary)] focus:outline-none"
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
              className="min-h-[46px] px-6 rounded-[10px] bg-[var(--color-primary)] hover:bg-[var(--color-accent-dark)] motion-safe:hover:scale-[1.02] active:scale-[0.97] text-white font-semibold text-[15px] transition-[background-color,transform] duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2"
            >
              Search jobs
            </button>
          </motion.form>

          {/* Glass Popular Category Chips (pop stagger) */}
          {popularChips.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-medium text-[var(--color-dark-muted)] mr-1">
                Popular:
              </span>
              {popularChips.map((chip, idx) => {
                const active = filters.specialization?.includes(chip.value);
                return (
                  <motion.button
                    key={chip.value}
                    type="button"
                    initial={reduceMotion ? false : { opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{
                      duration: 0.35,
                      delay: 0.18 + idx * 0.04,
                      ease: [0.23, 1, 0.32, 1],
                    }}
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
                      'hh-glass-chip inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full text-[13px] font-medium cursor-pointer',
                      active ? 'hh-glass-chip-active font-semibold' : 'text-white'
                    )}
                  >
                    <span>{chip.label}</span>
                    <span className={cn('text-[12px] tabular-nums', active ? 'text-[var(--color-ink)]/80' : 'text-[var(--color-dark-muted)]')}>
                      {chip.count}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Slow Marquee of Real Categories & Trust Points (pause on hover) */}
      <div
        className="hh-marquee overflow-hidden border-b border-[var(--color-border)] bg-[var(--color-surface-glass)] py-2.5"
        aria-label="Platform highlights"
      >
        <div className="hh-marquee-track px-4">
          {[...marqueeItems, ...marqueeItems].map((item, i) => (
            <span
              key={`${item}-${i}`}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] text-[12px] font-medium text-[var(--color-ink-secondary)] whitespace-nowrap"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Job Results Layout with Soft Terracotta Ambient Glow */}
      <section ref={resultsRef} className="relative overflow-x-clip">
        <div className="hh-results-glow" aria-hidden="true" />

        <div className="container-hh py-7 sm:py-9 scroll-mt-16 relative z-10">
          {/* Quick Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsFilterDrawerOpen(true)}
                className="lg:hidden inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[10px] border border-[var(--color-border-strong)] hh-glass-card text-[14px] font-medium text-[var(--color-ink)] hover:border-[var(--color-accent)] cursor-pointer"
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
                  'inline-flex items-center gap-2 min-h-[44px] sm:min-h-[40px] px-3.5 rounded-[10px] border text-[13px] font-semibold transition-colors cursor-pointer',
                  isFresherActive
                    ? 'bg-[var(--color-accent-soft)] border-[var(--color-accent)] text-[var(--color-accent-ink)]'
                    : 'bg-[var(--color-surface-glass)] border-[var(--color-border-strong)] text-[var(--color-ink)] hover:border-[var(--color-accent)]'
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
                  'inline-flex items-center gap-2 min-h-[44px] sm:min-h-[40px] px-3.5 rounded-[10px] border text-[13px] font-medium transition-colors cursor-pointer',
                  savedOnly
                    ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]'
                    : 'bg-[var(--color-surface-glass)] border-[var(--color-border-strong)] text-[var(--color-ink)] hover:border-[var(--color-accent)]'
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

          {/* Sync Messages */}
          {syncNotice && (
            <div
              role="status"
              className="mb-4 rounded-[10px] border border-[var(--color-primary-border)] bg-[var(--color-primary-soft)] px-4 py-2.5 text-[13px] font-medium text-[var(--color-primary)] flex items-center justify-between gap-3 animate-fade-in"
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
              className="mb-4 rounded-[10px] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] px-4 py-2.5 text-[13px] font-medium text-[var(--color-danger)] flex flex-wrap items-center justify-between gap-3 animate-fade-in"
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
                  className="inline-flex items-center gap-1.5 min-h-[32px] pl-3 pr-2 rounded-full bg-[var(--color-accent-soft)] border border-[var(--color-accent)]/40 text-[12px] font-semibold text-[var(--color-accent-ink)] hover:bg-[var(--color-accent)] hover:text-[var(--color-ink)] transition-colors cursor-pointer"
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
