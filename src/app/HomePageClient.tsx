'use client';

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { motion, useReducedMotion } from 'motion/react';
import {
  Search,
  MapPin,
  SlidersHorizontal,
  X,
  Bookmark,
  AlertCircle,
  CheckCircle2,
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
import { Reveal } from '@/components/ui/Reveal';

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
  initialProfession?: string;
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
      className="hh-glass-stat flex-1 min-w-[96px] sm:min-w-[118px] rounded-[22px] px-[18px] py-[15px]"
      role="group"
      aria-label={`${target} ${label}`}
    >
      <p aria-hidden="true" className="font-display text-[clamp(28px,2.6vw,38px)] font-semibold whitespace-nowrap leading-[1.08] text-[var(--color-ink)] leading-none tabular-nums">
        {shown.toLocaleString('en-IN')}
      </p>
      <p aria-hidden="true" className="text-[12px] font-medium text-[var(--color-ink-secondary)] mt-1">{label}</p>
    </motion.div>
  );
}


export function HomePageClient({
  initialJobs,
  allLocations,
  allCompanies,
  initialQuery = '',
  initialLocation = '',
  initialJobType = 'all',
  initialProfession = '',
  lastUpdated = null,
}: HomePageClientProps) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { tr, trf, lang } = usePrefs();
  const hi = lang === 'hi';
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
    if (initialProfession) init.category = [initialProfession];
    if (
      normalizedInitialQ.toLowerCase() === 'remote' ||
      normalizedInitialLoc.toLowerCase() === 'remote'
    ) {
      init.workMode = ['remote'];
    }
    return init;
  });
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'recommended' | 'freshness' | 'relevance' | 'company' | 'title'>('recommended');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(new Set());
  const [liveJobs, setLiveJobs] = useState<Job[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [debouncedWhere]);

  useEffect(() => {
    setSavedJobIds(readSavedJobIds());
  }, []);

  // Search state in the URL (shareable / back-button safe), debounced.
  useEffect(() => {
    const id = setTimeout(() => {
      const params = new URLSearchParams();
      if (filters.search) params.set('q', filters.search);
      if (debouncedWhere.trim()) params.set('location', debouncedWhere.trim());
      if (jobType !== 'all') params.set('type', jobType);
      if (filters.category?.length) params.set('profession', filters.category.join(','));
      const qs = params.toString();
      router.replace(qs ? `/?${qs}` : '/', { scroll: false });
    }, 400);
    return () => clearTimeout(id);
  }, [filters.search, filters.category, debouncedWhere, jobType, router]);

  const combinedJobs = useMemo(() => {
    if (liveJobs.length === 0) return initialJobs;
    const seen = new Set(initialJobs.map((j) => j.id));
    const uniqueLive = liveJobs.filter((j) => !seen.has(j.id));
    return [...uniqueLive, ...initialJobs];
  }, [liveJobs, initialJobs]);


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
  // Exact counts incl. Other: never fold the tail into Other (count then
  // disagreed with the expanded view and with the Other filter itself).
  const allProfessionChips = useMemo(() => professionCounts(openJobs, Infinity), [openJobs]);
  const professionChips = allProfessionChips;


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
        setSyncNotice(trf('syncedRoles', { n: data.jobs.length }));
      } else {
        setSyncNotice(tr('catalogUpToDate'));
      }
    } catch {
      setSyncError(tr('syncError'));
    } finally {
      setIsSyncing(false);
    }
  }, [tr, trf]);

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
    const exp = next.experienceLevel ?? [];
    const onlyInternship = exp.length === 1 && exp[0] === 'internship';
    if (onlyInternship && jobType !== 'internship') setJobType('internship');
    if (!exp.includes('internship') && jobType === 'internship') setJobType('all');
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
        label: trf('postedChip', { value: filters.postedWithin }),
        onRemove: () => setFilters((f) => ({ ...f, postedWithin: undefined })),
      });
    }
    for (const cat of filters.category || []) {
      chips.push({
        key: `cat-${cat}`, label: cat,
        onRemove: () => setFilters((f) => ({ ...f, category: f.category?.filter((v) => v !== cat) })),
      });
    }
    if (jobType !== 'all' && !(jobType === 'internship' && filters.experienceLevel?.includes('internship'))) {
      chips.push({
        key: `type-${jobType}`,
        label: jobType === 'full-time' ? tr('fullTime') : jobType === 'internship' ? tr('internship') : tr('contract'),
        onRemove: () => handleJobTypeChange('all'),
      });
    }
    if (savedOnly) {
      chips.push({ key: 'saved-only', label: tr('savedOnly'), onRemove: () => setSavedOnly(false) });
    }
    const seenLabels = new Set<string>();
    return chips.filter((c) => {
      const k = c.label.trim().toLowerCase();
      if (seenLabels.has(k)) return false;
      seenLabels.add(k);
      return true;
    });
  }, [filters, whereInput, savedOnly, jobType, tr, trf]);

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      {/* Minimal editorial hero: sandy, calm, corporate photo right. No chamak.
          DOM order is title → search → photo, so on mobile the photo sits
          below search; on lg the grid places it in the right column. */}
      <section className="hh-hero-bg text-[var(--color-ink)] border-b border-[var(--color-border)]">
        <div className="container-hh pt-[clamp(44px,6vw,88px)] pb-10 grid lg:grid-cols-[1.5fr_.85fr] lg:gap-x-[clamp(32px,5vw,72px)] lg:items-center">
            <div className="max-w-4xl lg:col-start-1 lg:row-start-1">
              <p className="hh-fade-up inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-1.5 text-[12px] font-semibold tracking-wide text-[var(--color-emerald-primary)] mb-5">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--color-emerald-mid)]" />
                {openJobs.length.toLocaleString('en-IN')} {tr('rolesInCatalog').toLowerCase()} · {hi ? 'roz refresh' : 'refreshed daily'}{lastUpdated ? ` · ${new Date(lastUpdated).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : ''}
              </p>
              <h1 aria-label={tr('heroTitle')} className="font-display text-[clamp(52px,7.2vw,102px)] font-semibold tracking-[-0.022em] leading-[1.0] text-[var(--color-heading)]">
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
              <p className="hh-slide-in mt-6 text-[clamp(16.5px,1.55vw,19.5px)] text-[var(--color-ink-secondary)] leading-[1.72] max-w-[56ch]" style={{ animationDelay: '240ms' }}>
                {tr('heroSub')}
              </p>
            </div>

          {/* Simple two-field search bar */}
          <motion.form
            onSubmit={handleSearchSubmit}
            role="search"
            aria-label={tr('searchJobs')}
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.12, ease: EASE_PREMIUM }}
            className="mt-[42px] lg:col-span-2 lg:row-start-2 relative hh-glass-search grid grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_300px_auto] gap-2"
          >
            <div className="relative z-10 flex items-center min-w-0">
              <label htmlFor="search-what" className="sr-only">
                {tr('searchWhatLabel')}
              </label>
              <Search className="h-4 w-4 text-[var(--color-ink-secondary)] absolute left-3.5 pointer-events-none" aria-hidden="true" />
              <input
                id="search-what"
                type="text"
                value={whatInput}
                onChange={(e) => setWhatInput(e.target.value)}
                placeholder={tr('searchWhat')}
                className="w-full min-w-0 min-h-[52px] rounded-full md:rounded-[8px] bg-transparent pl-10 pr-3 text-[16px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-secondary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-emerald-mid)]"
              />
            </div>

            <div className="relative z-10 flex items-center min-w-0 border-t md:border-t-0 md:border-l border-[var(--color-border)]">
              <label htmlFor="search-where" className="sr-only">
                {tr('searchWhereLabel')}
              </label>
              <MapPin className="h-4 w-4 text-[var(--color-ink-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                id="search-where"
                type="text"
                value={whereInput}
                onChange={(e) => setWhereInput(e.target.value)}
                placeholder={tr('searchWhere')}
                list="hirehunt-cities"
                className="w-full min-w-0 min-h-[52px] rounded-full md:rounded-[8px] bg-transparent pl-10 pr-3 text-[16px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-secondary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-emerald-mid)]"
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
              className="relative z-10 w-full md:w-auto min-h-[52px] px-8 rounded-full bg-[var(--color-primary-action)] hover:bg-[var(--color-primary-action-hover)] text-[var(--color-on-primary-action)] font-semibold text-[15px] transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-emerald-mid)] focus-visible:ring-offset-2"
            >
              {tr('searchJobs')}
            </button>
          </motion.form>

          {/* Corporate hero photo — right column on lg, below search on mobile */}
          <div className="mt-7 lg:mt-0 lg:col-start-2 lg:row-start-1">
            <figure className="hh-fade-up m-0" style={{ animationDelay: '200ms' }}>
              <Image
                src="/hero-corporate.webp"
                alt={tr('heroImageAlt')}
                width={1792}
                height={1344}
                sizes="(max-width: 1023px) 100vw, 440px"
                loading="lazy"
                className="w-full aspect-[1.38] rounded-[28px] border border-[var(--color-border)] object-cover shadow-[var(--shadow-lg)]"
              />
            </figure>
            <motion.div
              className="mt-4 flex gap-3"
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.16, ease: EASE_PREMIUM }}
            >
              <StatCountUp target={openJobs.length} label={tr('rolesInCatalog')} />
              <StatCountUp target={uniqueCompaniesCount} label={tr('companies')} />
              <StatCountUp target={uniqueLocationsCount} label={tr('locations')} />
            </motion.div>
          </div>

          <p className="mt-3 lg:col-span-2 text-[12px] text-[var(--color-ink-secondary)]">
            {hasRealJobs && hasSampleJobs ? trf('realJobsFirst', { n: realJobsCount }) : hasRealJobs ? tr('realJobsDaily') : tr('sampleCatalogSoon')}
            {lastUpdated ? ` · ${trf('lastUpdated', { date: new Date(lastUpdated).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) })}` : ''}
            {` · ${tr('estimatedNote')}`}
          </p>
          {professionChips.length > 0 && (
            <div className="mt-2 lg:col-span-2 flex flex-wrap items-center gap-2 pb-1" aria-label={tr('professionFilter')}>
              <span className="text-[13px] font-medium text-[var(--color-ink-secondary)] mr-1">{tr('profession')}</span>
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
            </div>
          )}
        </div>
      </section>


      <section ref={resultsRef} className="relative overflow-x-clip">
        <div className="container-hh pt-11 pb-2 scroll-mt-16 relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsFilterDrawerOpen(true)}
                className="lg:hidden inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full border border-[var(--color-border-strong)] hh-glass-card text-[14px] font-medium text-[var(--color-ink)] hover:border-[var(--color-emerald-mid)] cursor-pointer"
              >
                <SlidersHorizontal className="h-4 w-4 text-[var(--color-emerald-primary)]" aria-hidden="true" />
                <span>{tr('filters')}</span>
                {activeChips.length > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[var(--color-primary-action)] text-[var(--color-on-primary-action)] text-[11px] font-semibold tabular-nums">
                    {activeChips.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSavedOnly((s) => !s)}
                aria-pressed={savedOnly}
                className={cn(
                  'inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full border text-[13px] font-medium transition-colors cursor-pointer',
                  savedOnly
                    ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary-soft-ink)]'
                    : 'bg-[var(--color-surface-glass)] border-[var(--color-border-strong)] text-[var(--color-ink)] hover:border-[var(--color-emerald-mid)]'
                )}
              >
                <Bookmark className={cn('h-4 w-4 shrink-0', savedOnly && 'fill-current')} aria-hidden="true" />
                <span>{tr('saved')} ({savedJobIds.size})</span>
              </button>

              {/* Explicit Job-Type Filter */}
              <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-glass)] p-1" role="group" aria-label={tr('jobTypeFilter')}>
                {(['all', 'full-time', 'internship', 'contract'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={jobType === t}
                    onClick={() => handleJobTypeChange(t)}
                    className={cn(
                      'min-h-[44px] px-4 rounded-full text-[12px] font-semibold transition-colors cursor-pointer',
                      jobType === t
                        ? 'bg-[var(--color-primary-action)] text-[var(--color-on-primary-action)]'
                        : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
                    )}
                  >
                    {t === 'all' ? tr('allTypes') : t === 'full-time' ? tr('fullTime') : t === 'internship' ? tr('internship') : tr('contract')}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {syncNotice && (
            <div role="status" className="mb-4 rounded-[10px] border border-[var(--color-primary-border)] bg-[var(--color-emerald-pale)] px-4 py-2.5 text-[13px] font-medium text-[var(--color-emerald-base)] flex items-center justify-between gap-3 hh-slide-in">
              <span>{syncNotice}</span>
              <button type="button" onClick={() => setSyncNotice(null)} aria-label={tr('dismissNotice')} className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] -my-2 -mr-2 hover:opacity-75 cursor-pointer">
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
                {tr('retry')}
              </button>
            </div>
          )}

          {activeChips.length > 0 && (
            <div className="mb-5 flex flex-wrap items-center gap-2" aria-label={tr('activeFilters')}>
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
                {tr('clearAll')}
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[302px_1fr] gap-8 items-start">
            <div className="hidden lg:block hh-filter-sticky">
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
                    ? tr('noSavedJobs')
                    : tr('noJobsSearch')
                }
              />

              {remainingCount > 0 && (
                <div className="mt-6 text-center">
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  >
                    {trf('loadMore', { n: remainingCount })}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <Reveal><AiPanel jobs={openJobs} onSelectJob={setSelectedJob} /></Reveal>

      {/* Exact-preview sections: professions, tools, CTA — real counts/links */}
      <Reveal><section className="container-hh hh-preview-section" aria-label={tr('profession')}>
        <div className="flex flex-wrap items-end justify-between gap-[18px]">
          <h2 className="hh-preview-h2">{hi ? <>Har profession,<br /><em>ek hi jagah.</em></> : <>Every profession,<br /><em>one place.</em></>}</h2>
          <p className="text-[15.5px] leading-[1.72] text-[var(--color-ink-secondary)] max-w-[44ch]">{tr('heroSub')}</p>
        </div>
        <div className="mt-9 grid grid-cols-1 lg:grid-cols-2 gap-5">
          {allProfessionChips.slice(0, 10).map((chip, i) => (
            <button key={chip.label} type="button" className="hh-row-card text-left cursor-pointer"
              onClick={() => { setFilters((prev) => ({ ...prev, category: [chip.label] })); resultsRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }); }}>
              <span className="hh-row-num">{String(i + 1).padStart(2, '0')}</span>
              <span className="font-display text-[clamp(20px,2.2vw,26px)] font-semibold text-[var(--color-ink)]">{chip.label}</span>
              <span className="rounded-full bg-[var(--color-primary-soft)] px-[15px] py-2 text-[14px] font-bold text-[var(--color-emerald-primary)] whitespace-nowrap">{chip.count.toLocaleString('en-IN')} roles</span>
              <span aria-hidden="true" className="hh-row-arrow">↗</span>
            </button>
          ))}
        </div>
      </section></Reveal>

      <Reveal><section className="container-hh hh-preview-section" aria-label="Tools">
        <div className="flex flex-wrap items-end justify-between gap-[18px]">
          <h2 className="hh-preview-h2">{hi ? <>Apply se pehle,<br /><em>poori taiyaari.</em></> : <>Before you apply,<br /><em>be fully ready.</em></>}</h2>
          <p className="text-[15.5px] leading-[1.72] text-[var(--color-ink-secondary)] max-w-[44ch]">{hi ? 'Resume, tracker, salary aur scam check — sab ek jagah, free.' : 'Resume, tracker, salary and scam check — all in one place, free.'}</p>
        </div>
        <div className="mt-9 grid grid-cols-1 lg:grid-cols-2 gap-5">
          {[
            { href: '/resume', title: 'ATS Resume Builder', sub: hi ? 'Real job ke hisaab se resume score aur keywords.' : 'Resume score and keywords against a real job.' },
            { href: '/tracker', title: 'Application Tracker', sub: hi ? 'Saved, applied, interview — sab ek board par.' : 'Saved, applied, interview — all on one board.' },
            { href: '/salary', title: tr('salary'), sub: hi ? 'Disclosed salary se asli median, andaza nahi.' : 'Real medians from disclosed salaries, no guesswork.' },
            { href: '/scam-checker', title: tr('scamChecker'), sub: hi ? 'Fee, OTP ya WhatsApp-only offer — pehle check karo.' : 'Fee, OTP or WhatsApp-only offer — check it first.' },
            { href: '/interview', title: tr('interview'), sub: hi ? 'Practice sawal aur AI madad, apply se pehle.' : 'Practice questions and AI help before you apply.' },
            { href: '/alerts', title: tr('alerts'), sub: hi ? 'Apni search ke naye roles ki khabar sabse pehle.' : 'Be first to hear about new roles for your search.' },
          ].map((tool, i) => (
            <Link key={tool.href} href={tool.href} className="hh-row-card">
              <span className="hh-row-num">{String(i + 1).padStart(2, '0')}</span>
              <span><span className="block font-display text-[clamp(20px,2.2vw,26px)] font-semibold text-[var(--color-ink)]">{tool.title}</span>
              <span className="block mt-1.5 text-[14.5px] leading-[1.65] text-[var(--color-ink-secondary)] max-w-[52ch]">{tool.sub}</span></span>
              <span className="rounded-full bg-[var(--color-primary-soft)] px-[15px] py-2 text-[14px] font-bold text-[var(--color-emerald-primary)] whitespace-nowrap">Free</span>
              <span aria-hidden="true" className="hh-row-arrow">↗</span>
            </Link>
          ))}
        </div>
      </section></Reveal>

      <Reveal><section className="container-hh hh-preview-section pb-4">
        <div className="rounded-[36px] bg-[#0a3a28] text-[#f2efe4] p-[clamp(42px,6vw,74px)] grid lg:grid-cols-[1.4fr_.6fr] gap-9 items-center shadow-[var(--shadow-md)]">
          <div>
            <h2 className="font-display text-[clamp(40px,5vw,64px)] font-semibold leading-[1.05]">{hi ? <>Pehli naukri ka<br /><em className="italic text-[#8fd8b4]">sahi pehla kadam.</em></> : <>Your first job,<br /><em className="italic text-[#8fd8b4]">the right first step.</em></>}</h2>
            <p className="mt-5 text-[16px] leading-[1.75] text-[#cfe3d4] max-w-[52ch]">{openJobs.length.toLocaleString('en-IN')} {hi ? 'real roles, har profession, fresher first. Kabhi offer letter ke paise mat do.' : 'real roles, every profession, fresher first. Never pay for an offer letter.'}</p>
          </div>
          <div className="flex flex-col gap-3.5">
            <button type="button" onClick={() => resultsRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' })}
              className="inline-flex min-h-[56px] items-center justify-center rounded-full bg-[#8fd8b4] px-[26px] py-[17px] font-bold text-[#0b2a1c] hover:bg-[#a5e4c6] hover:-translate-y-[3px] transition cursor-pointer">{tr('searchJobs')}</button>
            <Link href="/resume" className="inline-flex min-h-[56px] items-center justify-center rounded-full border-[1.5px] border-[#3f7a5c] px-[26px] py-[17px] font-bold text-[#f2efe4] hover:border-[#8fd8b4] hover:-translate-y-[3px] transition">{tr('resume')}</Link>
          </div>
        </div>
      </section></Reveal>

      {/* Collections + industry news, compact strip below AI */}
      <Reveal><section className="container-hh pb-10 -mt-2" aria-label={tr('exploreMore')}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link href="/collections" className="hh-glass-card hh-collection-card p-6 flex items-center justify-between gap-3">
            <span><span className="block font-display text-[15px] font-semibold text-[var(--color-ink)]">{tr('jobCollections')}</span>
            <span className="block text-[13px] text-[var(--color-ink-secondary)] mt-0.5">{tr('jobCollectionsSub')}</span></span>
            <span aria-hidden="true" className="text-[var(--color-primary)] font-semibold">→</span>
          </Link>
          <Link href="/industry" className="hh-glass-card hh-collection-card p-6 flex items-center justify-between gap-3">
            <span><span className="block font-display text-[15px] font-semibold text-[var(--color-ink)]">{tr('industryNews')}</span>
            <span className="block text-[13px] text-[var(--color-ink-secondary)] mt-0.5">{tr('industryNewsSub')}</span></span>
            <span aria-hidden="true" className="text-[var(--color-primary)] font-semibold">→</span>
          </Link>
        </div>
      </section></Reveal>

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
