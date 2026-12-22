'use client';

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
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
  TrendingUp,
} from 'lucide-react';
import {
  Job,
  JobFilters,
} from '@/types/job';
import { filterJobs, sortJobs } from '@/lib/jobs/ingestion';
import { professionCounts } from '@/lib/jobs/enrich';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { getExperienceLabel, getSpecializationLabel, getWorkModeLabel, cn } from '@/lib/utils';
import { JobList, JobListHeader } from '@/components/jobs/JobList';
import { FilterPanel } from '@/components/jobs/FilterPanel';
// Below-fold / on-demand only: keep AiPanel (+AiJobAssistant) and the job
// drawer out of the initial homepage bundle. ssr:false — AiPanel is
// personalised from local skills, the drawer only opens on click.
const AiPanel = dynamic(
  () => import('@/components/jobs/AiPanel').then((m) => m.AiPanel),
  {
    ssr: false,
    loading: () => (
      <section className="container-hh py-8" role="status" aria-busy="true" aria-label="Loading AI panel">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" aria-hidden="true">
          <div className="skeleton min-h-[320px] rounded-[18px]" />
          <div className="skeleton min-h-[320px] rounded-[18px]" />
        </div>
        <div className="skeleton mt-5 min-h-[220px] rounded-[18px]" aria-hidden="true" />
      </section>
    ),
  }
);
const JobDetailDrawer = dynamic(
  () => import('@/components/jobs/JobDetailDrawer').then((m) => m.JobDetailDrawer),
  {
    ssr: false,
    loading: () => (
      <div className="fixed inset-0 z-50 flex items-center justify-center" role="status" aria-busy="true" aria-label="Loading job details">
        <div className="skeleton h-[60vh] w-[min(92vw,560px)] rounded-[18px]" aria-hidden="true" />
      </div>
    ),
  }
);
import { readSavedJobIds, toggleSavedJobInStore } from '@/lib/jobs/saved-store';
import { Button } from '@/components/ui/Button';
import { usePrefs } from '@/components/providers/AppPrefs';
import { EASE_PREMIUM, staggerDelayMs, useCountUp } from '@/lib/motion';

interface HomePageClientProps {
  initialJobs: Job[];
  metrics: {
    totalJobs?: number;
    activeSources?: number;
    bySpecialization?: Record<string, number>;
  };
  allLocations: string[];
  allCompanies: string[];
  initialQuery?: string;
  initialLocation?: string;
  initialJobType?: string;
  lastUpdated?: string | null;
}

const SAVED_STORAGE_KEY = 'hirehunt_saved_job_ids';
const PAGE_SIZE = 24;

function StatCountUp({ target, label }: { target: number; label: string }) {
  const shown = useCountUp(target);
  return (
    <motion.div
      initial={{ opacity: 0.9, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE_PREMIUM }}
      className="hh-glass-stat rounded-[12px] px-3.5 py-2.5 min-w-[104px]"
      aria-label={`${target} ${label}`}
    >
      <p aria-hidden="true" className="font-display text-[20px] sm:text-[22px] font-bold text-[var(--color-ink)] leading-none tabular-nums">
        {shown}
      </p>
      <p aria-hidden="true" className="text-[12px] font-medium text-[var(--color-ink-secondary)] mt-1">{label}</p>
    </motion.div>
  );
}

/* Sketch skyline / career path — thin ink lines, drawn once (Saltline calm).
   Decorative only; aria-hidden, reduced-motion shows finished drawing. */
function SketchSkyline() {
  return (
    <svg className="hh-sketch hidden lg:block w-[420px] max-w-full shrink-0" viewBox="0 0 420 190" aria-hidden="true" focusable="false">
      <path className="hh-sketch-faint" d="M6 168 H414" style={{ animationDelay: '0ms' }} />
      <polyline points="30,168 30,96 62,96 62,168" style={{ animationDelay: '120ms' }} />
      <polyline points="62,168 62,64 104,64 104,168" style={{ animationDelay: '240ms' }} />
      <polyline points="104,168 104,112 140,112 140,168" style={{ animationDelay: '360ms' }} />
      <polyline points="140,168 140,44 190,44 190,168" style={{ animationDelay: '480ms' }} />
      <polyline points="190,168 190,88 228,88 228,168" style={{ animationDelay: '600ms' }} />
      <polyline points="228,168 228,58 276,58 276,168" style={{ animationDelay: '720ms' }} />
      <polyline points="276,168 276,118 314,118 314,168" style={{ animationDelay: '840ms' }} />
      <polyline points="314,168 314,78 356,78 356,168" style={{ animationDelay: '960ms' }} />
      <line x1="78" y1="82" x2="90" y2="82" style={{ animationDelay: '1080ms' }} />
      <line x1="156" y1="64" x2="174" y2="64" style={{ animationDelay: '1140ms' }} />
      <line x1="156" y1="86" x2="174" y2="86" style={{ animationDelay: '1200ms' }} />
      <line x1="244" y1="78" x2="260" y2="78" style={{ animationDelay: '1260ms' }} />
      <path className="hh-sketch-accent" d="M18 152 C 110 138, 170 104, 250 84 S 370 44, 402 30" style={{ animationDelay: '700ms' }} />
      <circle cx="402" cy="30" r="4" fill="none" stroke="var(--color-emerald-mid)" strokeWidth="1.4" />
    </svg>
  );
}

export function HomePageClient({
  initialJobs,
  allLocations,
  allCompanies,
  initialQuery = '',
  initialLocation = '',
  initialJobType = 'all',
  lastUpdated = null,
}: HomePageClientProps) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { tr } = usePrefs();
  const resultsRef = useRef<HTMLElement>(null);

  const normalizedInitialQ = initialQuery.trim();
  const normalizedInitialLoc =
    initialLocation.trim() ||
    (normalizedInitialQ.toLowerCase() === 'remote' ? 'Remote' : '');

  const [whatInput, setWhatInput] = useState(
    normalizedInitialQ.toLowerCase() === 'remote' ? '' : normalizedInitialQ
  );
  const [whereInput, setWhereInput] = useState(normalizedInitialLoc);
  // Location filters live as you type — debounce so each keystroke doesn't
  // re-filter/re-render the whole catalog. Submit/clear apply immediately.
  const [debouncedWhere, setDebouncedWhere] = useState(normalizedInitialLoc);
  useEffect(() => {
    const id = setTimeout(() => setDebouncedWhere(whereInput), 250);
    return () => clearTimeout(id);
  }, [whereInput]);

  const [jobType, setJobType] = useState<'all' | 'full-time' | 'internship' | 'contract'>(
    initialJobType === 'full-time' || initialJobType === 'internship' || initialJobType === 'contract'
      ? initialJobType
      : 'all'
  );
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [filters, setFilters] = useState<JobFilters>(() => {
    const init: JobFilters = {};
    if (normalizedInitialQ && normalizedInitialQ.toLowerCase() !== 'remote') {
      init.search = normalizedInitialQ;
    }
    if (initialJobType === 'internship') {
      init.experienceLevel = ['internship'];
    }
    if (
      normalizedInitialQ.toLowerCase() === 'remote' ||
      normalizedInitialLoc.toLowerCase() === 'remote'
    ) {
      init.workMode = ['remote'];
    }
    return init;
  });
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
  const [showAllProfessions, setShowAllProfessions] = useState(false);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [debouncedWhere]);

  useEffect(() => {
    setSavedJobIds(readSavedJobIds());
  }, []);

  const combinedJobs = useMemo(() => {
    if (liveJobs.length === 0) return initialJobs;
    const seen = new Set(initialJobs.map((j) => j.id));
    const uniqueLive = liveJobs.filter((j) => !seen.has(j.id));
    return [...uniqueLive, ...initialJobs];
  }, [liveJobs, initialJobs]);

  // Trending = top professions by real catalog count (all fields, not tech-only).
  const popularChips = useMemo(
    () => professionCounts(combinedJobs.filter((j) => !isJobFulfilled(j)), Infinity)
      .filter((c) => c.label !== 'Other')
      .slice(0, 6)
      .map((c) => ({ value: c.label, label: c.label, count: c.count })),
    [combinedJobs]
  );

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

  const hasRealJobs = useMemo(() => openJobs.some((j) => !j.isSample), [openJobs]);
  const hasSampleJobs = useMemo(() => openJobs.some((j) => j.isSample), [openJobs]);
  const realJobsCount = useMemo(() => openJobs.filter((j) => !j.isSample).length, [openJobs]);
  // Counts always sum to openJobs.length; collapsed view folds the tail into Other.
  const allProfessionChips = useMemo(() => professionCounts(openJobs, Infinity), [openJobs]);
  const professionChips = useMemo(
    () => (showAllProfessions ? allProfessionChips : professionCounts(openJobs, 10)),
    [openJobs, allProfessionChips, showAllProfessions]
  );


  const filteredJobs = useMemo(() => {
    let result = filterJobs(openJobs, filters);
    const whereTerm = debouncedWhere.trim().toLowerCase();
    if (whereTerm && whereTerm !== 'remote') {
      result = result.filter(
        (j) =>
          j.location.toLowerCase().includes(whereTerm) ||
          (whereTerm === 'india' && j.isRemoteIndia)
      );
    }
    if (jobType === 'internship') {
      result = result.filter((j) => j.experienceLevel === 'internship' || /intern/i.test(j.title));
    } else if (jobType === 'contract') {
      result = result.filter((j) => /contract|freelance/i.test(j.title + ' ' + j.description));
    } else if (jobType === 'full-time') {
      result = result.filter(
        (j) => j.experienceLevel !== 'internship' && !/intern\b/i.test(j.title)
      );
    }
    if (savedOnly) {
      result = result.filter((j) => savedJobIds.has(j.id));
    }
    return sortJobs(result, sortBy);
  }, [openJobs, filters, debouncedWhere, jobType, savedOnly, savedJobIds, sortBy]);

  const visibleJobs = useMemo(
    () => filteredJobs.slice(0, visibleCount),
    [filteredJobs, visibleCount]
  );
  const remainingCount = Math.max(0, filteredJobs.length - visibleJobs.length);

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
    if (whereTerm === 'remote') nextFilters.workMode = ['remote'];
    setDebouncedWhere(whereInput);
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
        setSyncNotice(`Synced ${data.jobs.length} roles from public job APIs.`);
      } else {
        setSyncNotice('Catalog is already up to date.');
      }
    } catch {
      setSyncError('Could not reach public job APIs right now. Showing catalog roles.');
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const handleSave = useCallback((job: Job) => {
    const next = toggleSavedJobInStore(job);
    setSavedJobIds(new Set(next));
  }, []);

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

  // Internship type chip and sidebar experience checkbox are one state, shown twice.
  const handleJobTypeChange = (t: typeof jobType) => {
    setJobType(t);
    setVisibleCount(PAGE_SIZE);
    setFilters((f) => {
      const rest = (f.experienceLevel || []).filter((v) => v !== 'internship');
      const next = t === 'internship' ? [...rest, 'internship' as const] : rest;
      return { ...f, experienceLevel: next.length > 0 ? next : undefined };
    });
  };

  const handleFiltersChange = (next: JobFilters) => {
    setFilters(next);
    const internshipChecked = next.experienceLevel?.includes('internship') ?? false;
    if (internshipChecked && jobType !== 'internship') setJobType('internship');
    if (!internshipChecked && jobType === 'internship') setJobType('all');
  };

  const clearAllFilters = () => {
    setFilters({});
    setWhatInput('');
    setWhereInput('');
    setDebouncedWhere('');
    setSavedOnly(false);
    setJobType('all');
    setVisibleCount(PAGE_SIZE);
    router.replace('/', { scroll: false });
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
          setDebouncedWhere('');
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
        onRemove: () => setFilters((f) => ({ ...f, experienceLevel: f.experienceLevel?.filter((v) => v !== exp) })),
      });
    }
    for (const wm of filters.workMode || []) {
      chips.push({
        key: `wm-${wm}`,
        label: getWorkModeLabel(wm),
        onRemove: () => setFilters((f) => ({ ...f, workMode: f.workMode?.filter((v) => v !== wm) })),
      });
    }
    for (const spec of filters.specialization || []) {
      chips.push({
        key: `spec-${spec}`,
        label: getSpecializationLabel(spec),
        onRemove: () => setFilters((f) => ({ ...f, specialization: f.specialization?.filter((v) => v !== spec) })),
      });
    }
    for (const loc of filters.location || []) {
      chips.push({
        key: `loc-${loc}`,
        label: loc,
        onRemove: () => setFilters((f) => ({ ...f, location: f.location?.filter((v) => v !== loc) })),
      });
    }
    for (const tech of filters.techStack || []) {
      chips.push({
        key: `tech-${tech}`,
        label: tech,
        onRemove: () => setFilters((f) => ({ ...f, techStack: f.techStack?.filter((v) => v !== tech) })),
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
      chips.push({ key: 'saved-only', label: 'Saved only', onRemove: () => setSavedOnly(false) });
    }
    const seenLabels = new Set<string>();
    return chips.filter((c) => {
      const k = c.label.trim().toLowerCase();
      if (seenLabels.has(k)) return false;
      seenLabels.add(k);
      return true;
    });
  }, [filters, whereInput, savedOnly]);

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      {/* Minimal editorial hero: sandy, calm, sketch line. No chamak. */}
      <section className="hh-hero-bg text-[var(--color-ink)] border-b border-[var(--color-border)]">
        <div className="container-hh py-14 sm:py-20">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-10">
            <div className="max-w-4xl">
              <h1 aria-label={tr('heroTitle')} className="font-display text-[40px] sm:text-[56px] lg:text-[68px] font-bold tracking-[-0.035em] leading-[1.02] text-[var(--color-heading)]">
                {(() => {
                  // Words stagger blur-to-sharp (60ms apart, ~600ms total);
                  // words after the first sentence take the mint accent.
                  const words = tr('heroTitle').split(' ');
                  const accentFrom = words.findIndex((w) => w.endsWith('.')) + 1;
                  return words.map((word, i) => (
                    <span key={i} aria-hidden="true">
                      <span
                        className={`hh-hero-word${accentFrom > 0 && i >= accentFrom ? ' text-[var(--color-emerald-primary)]' : ''}`}
                        style={{ animationDelay: `${staggerDelayMs(i, 60, 300)}ms` }}
                      >
                        {word}
                      </span>
                      {i < words.length - 1 ? ' ' : ''}
                    </span>
                  ));
                })()}
              </h1>
              <p className="hh-slide-in mt-2 text-[14px] sm:text-[15px] text-[var(--color-ink-secondary)] leading-relaxed max-w-3xl" style={{ animationDelay: '240ms' }}>
                {tr('heroSub')}
              </p>
            </div>

            <div className="flex flex-col items-start lg:items-end gap-5 shrink-0">
              <SketchSkyline />
            {/* Real hero stats — plain editorial figures, no cards */}
            <motion.div
              className="flex flex-wrap sm:flex-nowrap gap-3 shrink-0"
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.16, ease: EASE_PREMIUM }}
            >
              <StatCountUp target={openJobs.length} label="Roles in catalog" />
              <StatCountUp target={uniqueCompaniesCount} label="Companies" />
              <StatCountUp target={uniqueLocationsCount} label="Locations" />
            </motion.div>
            </div>
          </div>

          {/* Simple two-field search bar */}
          <motion.form
            onSubmit={handleSearchSubmit}
            role="search"
            aria-label="Search jobs"
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.12, ease: EASE_PREMIUM }}
            className="mt-7 relative rounded-[12px] hh-glass-search p-2 grid grid-cols-1 md:grid-cols-[1fr_300px_auto] gap-2"
          >
            <div className="relative z-10 flex items-center">
              <label htmlFor="search-what" className="sr-only">
                Role, skill, or company
              </label>
              <Search className="h-4 w-4 text-[var(--color-ink-secondary)] absolute left-3.5 pointer-events-none" aria-hidden="true" />
              <input
                id="search-what"
                type="text"
                value={whatInput}
                onChange={(e) => setWhatInput(e.target.value)}
                placeholder={tr('searchWhat')}
                className="w-full min-h-[54px] rounded-[8px] bg-transparent pl-10 pr-3 text-[16px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-secondary)] focus:outline-none"
              />
            </div>

            <div className="relative z-10 flex items-center border-t md:border-t-0 md:border-l border-[var(--color-border)] pt-2 md:pt-0">
              <label htmlFor="search-where" className="sr-only">
                City or Remote
              </label>
              <MapPin className="h-4 w-4 text-[var(--color-ink-secondary)] absolute left-3.5 top-[calc(50%+4px)] md:top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                id="search-where"
                type="text"
                value={whereInput}
                onChange={(e) => setWhereInput(e.target.value)}
                placeholder={tr('searchWhere')}
                list="hirehunt-cities"
                className="w-full min-h-[54px] rounded-[8px] bg-transparent pl-10 pr-3 text-[16px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-secondary)] focus:outline-none"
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
              className="relative z-10 min-h-[54px] px-7 rounded-[8px] bg-[var(--color-primary-action)] hover:bg-[var(--color-primary-action-hover)] text-[var(--color-on-primary-action)] font-semibold text-[15px] transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-emerald-mid)] focus-visible:ring-offset-2"
            >
              {tr('searchJobs')}
            </button>
          </motion.form>

          {/* Popular Glass Chips (hover/active fills #5EBE97 with #071D16 text) */}
          {popularChips.length > 0 && (
            <div className="mt-3.5 flex items-center gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--color-ink-secondary)] mr-1">
                <TrendingUp className="h-3.5 w-3.5 text-[var(--color-emerald-primary)]" aria-hidden="true" />
                Trending:
              </span>
              {popularChips.map((chip, idx) => {
                const active = filters.category?.includes(chip.value);
                return (
                  <button
                    key={chip.value}
                    type="button"
                    style={{ animationDelay: `${180 + staggerDelayMs(idx, 50, 250)}ms` }}
                    onClick={() => {
                      setFilters((prev) => {
                        const curr = prev.category || [];
                        const next = curr.includes(chip.value)
                          ? curr.filter((v) => v !== chip.value)
                          : [...curr, chip.value];
                        return { ...prev, category: next.length > 0 ? next : undefined };
                      });
                    }}
                    className={cn(
                      'hh-glass-chip hh-chip-pop inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 min-h-[44px] px-3 rounded-full text-[13px] font-medium cursor-pointer',
                      active ? 'hh-glass-chip-active font-semibold' : 'text-[var(--color-ink)]'
                    )}
                  >
                    <span>{chip.label}</span>
                    <span className={cn('text-[12px] tabular-nums', active ? 'opacity-70' : 'text-[var(--color-ink-secondary)]')}>
                      {chip.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <p className="mt-3 text-[12px] text-[var(--color-ink-secondary)]">
            {hasRealJobs && hasSampleJobs ? `${realJobsCount} real jobs first · sample catalog labelled` : hasRealJobs ? 'Real jobs, refreshed daily' : 'Sample catalog — real ingestion coming soon'}
            {lastUpdated ? ` · Last updated ${new Date(lastUpdated).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : ''}
            {' · Estimated salaries are labelled · No paid job listings'}
          </p>
          {professionChips.length > 0 && (
            <div className="mt-2 flex items-center gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Profession filter">
              <span className="text-[13px] font-medium text-[var(--color-ink-secondary)] mr-1">Profession:</span>
              {professionChips.map((chip, idx) => {
                const active = filters.category?.includes(chip.label);
                return (
                  <button
                    key={chip.label}
                    type="button"
                    style={{ animationDelay: `${staggerDelayMs(idx, 50, 300)}ms` }}
                    onClick={() => setFilters((prev) => {
                      const curr = prev.category || [];
                      const next = curr.includes(chip.label) ? curr.filter((v) => v !== chip.label) : [...curr, chip.label];
                      return { ...prev, category: next.length > 0 ? next : undefined };
                    })}
                    className={cn('hh-glass-chip hh-chip-pop inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 min-h-[44px] px-3 rounded-full text-[13px] font-medium cursor-pointer', active ? 'hh-glass-chip-active font-semibold' : 'text-[var(--color-ink)]')}
                  >
                    <span>{chip.label}</span>
                    <span className={cn('text-[12px] tabular-nums', active ? 'opacity-70' : 'text-[var(--color-ink-secondary)]')}>{chip.count}</span>
                  </button>
                );
              })}
              {allProfessionChips.length > 10 && (
                <button
                  type="button"
                  onClick={() => setShowAllProfessions((v) => !v)}
                  aria-expanded={showAllProfessions}
                  className="hh-glass-chip inline-flex shrink-0 whitespace-nowrap items-center min-h-[44px] px-3 rounded-full text-[13px] font-medium cursor-pointer text-[var(--color-ink)] underline underline-offset-2"
                >
                  {showAllProfessions ? 'Show fewer' : `+${allProfessionChips.length - 10} more professions`}
                </button>
              )}
            </div>
          )}
        </div>
      </section>


      <section ref={resultsRef} className="relative overflow-x-clip">
        <div className="container-hh py-5 sm:py-7 scroll-mt-16 relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsFilterDrawerOpen(true)}
                className="lg:hidden inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[10px] border border-[var(--color-border-strong)] hh-glass-card text-[14px] font-medium text-[var(--color-ink)] hover:border-[var(--color-emerald-mid)] cursor-pointer"
              >
                <SlidersHorizontal className="h-4 w-4 text-[var(--color-emerald-primary)]" aria-hidden="true" />
                <span>Filters</span>
                {activeChips.length > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[var(--color-primary-action)] text-[var(--color-on-primary-action)] text-[11px] font-semibold tabular-nums">
                    {activeChips.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={toggleFresherQuick}
                aria-pressed={isFresherActive}
                className={cn(
                  'inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-[10px] border text-[13px] font-semibold transition-colors cursor-pointer',
                  isFresherActive
                    ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary-soft-ink)]'
                    : 'bg-[var(--color-surface-glass)] border-[var(--color-border-strong)] text-[var(--color-ink)] hover:border-[var(--color-emerald-mid)]'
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
                  'inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-[10px] border text-[13px] font-medium transition-colors cursor-pointer',
                  savedOnly
                    ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary-soft-ink)]'
                    : 'bg-[var(--color-surface-glass)] border-[var(--color-border-strong)] text-[var(--color-ink)] hover:border-[var(--color-emerald-mid)]'
                )}
              >
                <Bookmark className={cn('h-4 w-4 shrink-0', savedOnly && 'fill-current')} aria-hidden="true" />
                <span>Saved ({savedJobIds.size})</span>
              </button>

              {/* Explicit Job-Type Filter */}
              <div className="inline-flex flex-wrap items-center gap-1 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-glass)] p-1" role="group" aria-label="Job type filter">
                {(['all', 'full-time', 'internship', 'contract'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={jobType === t}
                    onClick={() => handleJobTypeChange(t)}
                    className={cn(
                      'min-h-[44px] px-3 rounded-[8px] text-[12px] font-semibold transition-colors cursor-pointer',
                      jobType === t
                        ? 'bg-[var(--color-primary-action)] text-[var(--color-on-primary-action)]'
                        : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
                    )}
                  >
                    {t === 'all' ? 'All types' : t === 'full-time' ? 'Full-time' : t === 'internship' ? 'Internship' : 'Contract'}
                  </button>
                ))}
              </div>
            </div>

            <Button variant="secondary" size="sm" onClick={handleSyncLive} loading={isSyncing} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
              Sync public API roles
            </Button>
          </div>

          {syncNotice && (
            <div role="status" className="mb-4 rounded-[10px] border border-[var(--color-primary-border)] bg-[var(--color-emerald-pale)] px-4 py-2.5 text-[13px] font-medium text-[var(--color-emerald-base)] flex items-center justify-between gap-3 hh-slide-in">
              <span>{syncNotice}</span>
              <button type="button" onClick={() => setSyncNotice(null)} aria-label="Dismiss notice" className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] -my-2 -mr-2 hover:opacity-75 cursor-pointer">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
          {syncError && (
            <div role="alert" className="mb-4 rounded-[10px] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] px-4 py-2.5 text-[13px] font-medium text-[var(--color-danger)] flex flex-wrap items-center justify-between gap-3 hh-slide-in">
              <span className="inline-flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {syncError}
              </span>
              <button type="button" onClick={handleSyncLive} className="underline font-semibold cursor-pointer">
                Retry
              </button>
            </div>
          )}

          {activeChips.length > 0 && (
            <div className="mb-5 flex flex-wrap items-center gap-2" aria-label="Active filters">
              {activeChips.map((chip, idx) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  style={{ animationDelay: `${staggerDelayMs(idx, 50, 250)}ms` }}
                  className="hh-chip-pop inline-flex items-center gap-1.5 min-h-[44px] pl-3 pr-2 rounded-full bg-[var(--color-primary-soft)] border border-[var(--color-primary-border)] text-[12px] font-semibold text-[var(--color-primary-soft-ink)] hover:bg-[var(--color-emerald-mint)] hover:text-[var(--color-on-mint)] transition-colors cursor-pointer"
                >
                  <span>{chip.label}</span>
                  <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
              ))}
              <button type="button" onClick={clearAllFilters} className="inline-flex items-center min-h-[44px] text-[12px] font-semibold text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] underline px-2 cursor-pointer">
                Clear all
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[288px_1fr] xl:grid-cols-[304px_1fr] gap-6 xl:gap-8 items-start">
            <div className="hidden lg:block">
              <FilterPanel
                filters={filters}
                onFiltersChange={handleFiltersChange}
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
                jobs={visibleJobs}
                isLoading={isSyncing && visibleJobs.length === 0}
                onSave={handleSave}
                onViewDetails={handleViewDetails}
                onClearFilters={activeChips.length > 0 || jobType !== 'all' ? () => { clearAllFilters(); setJobType('all'); } : undefined}
                savedJobIds={savedJobIds}
                compact={viewMode === 'grid'}
                emptyMessage={
                  savedOnly
                    ? 'You have not saved any jobs yet. Bookmark roles you like to review them here.'
                    : 'No jobs matched your search and filters.'
                }
              />

              {remainingCount > 0 && (
                <div className="mt-6 text-center">
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  >
                    Load more roles ({remainingCount} remaining)
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <AiPanel jobs={openJobs} onSelectJob={setSelectedJob} />

      {/* Collections + industry news, compact strip below AI */}
      <section className="container-hh pb-10 -mt-2" aria-label="Explore more">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link href="/collections" className="rounded-[14px] hh-glass-card hh-collection-card p-4 flex items-center justify-between gap-3">
            <span><span className="block font-display text-[15px] font-semibold text-[var(--color-ink)]">Job collections</span>
            <span className="block text-[13px] text-[var(--color-ink-secondary)] mt-0.5">Curated lists by skill, city and profession</span></span>
            <span aria-hidden="true" className="text-[var(--color-primary)] font-semibold">→</span>
          </Link>
          <Link href="/industry" className="rounded-[14px] hh-glass-card hh-collection-card p-4 flex items-center justify-between gap-3">
            <span><span className="block font-display text-[15px] font-semibold text-[var(--color-ink)]">Industry &amp; career news</span>
            <span className="block text-[13px] text-[var(--color-ink-secondary)] mt-0.5">Hiring trends and career growth updates</span></span>
            <span aria-hidden="true" className="text-[var(--color-primary)] font-semibold">→</span>
          </Link>
        </div>
      </section>

      <FilterPanel
        filters={filters}
        onFiltersChange={handleFiltersChange}
        jobCount={filteredJobs.length}
        availableLocations={availableLocations}
        availableCompanies={allCompanies}
        isOpen={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        mode="mobile"
      />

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
