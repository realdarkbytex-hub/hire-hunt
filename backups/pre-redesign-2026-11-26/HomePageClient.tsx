'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { JobFilters, POPULAR_TECH_STACK } from '@/types/job';
import { filterJobs, sortJobs } from '@/lib/jobs/ingestion';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { JobList, JobListHeader } from '@/components/jobs/JobList';
import { type CardFitInfo } from '@/components/jobs/JobCard';
import { FilterPanel } from '@/components/jobs/FilterPanel';
import { JobDetailDrawer } from '@/components/jobs/JobDetailDrawer';
import { AiJobAssistant } from '@/components/jobs/AiJobAssistant';
import { type AiRankResult } from '@/lib/ai-fallback';
import { GlassIrisOrb } from '@/components/GlassIrisOrb';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import {
  Briefcase,
  Globe,
  Database,
  Target,
  Bookmark,
  Settings,
  User,
  ChevronLeft,
  ChevronRight,
  Search,
  Bell,
  Plus,
  ChevronDown,
  Mic,
  ArrowUp,
  ArrowRight,
  Sparkles,
  SlidersHorizontal,
  X,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';

interface HomePageClientProps {
  initialJobs: any[];
  metrics: any;
  allLocations: string[];
  allCompanies: string[];
}

const RECENT_QUERIES = [
  { label: 'Frontend Intern · React & TypeScript', time: '2m ago', filters: { specialization: ['frontend'], experienceLevel: ['internship'] } },
  { label: 'Remote Full Stack Engineer · India', time: '14h ago', filters: { isRemoteIndia: true, specialization: ['fullstack'] } },
  { label: 'Fresher Backend Developer · Node / Go', time: '1d ago', filters: { specialization: ['backend'], experienceLevel: ['fresher'] } },
  { label: 'Data & AI Analyst · Verified Fresh', time: '2d ago', filters: { specialization: ['data-ai'], ghostRisk: ['verified'] } },
] as const;

export function HomePageClient({
  initialJobs,
  metrics,
  allLocations,
  allCompanies,
}: HomePageClientProps) {
  const router = useRouter();
  const [filters, setFilters] = useState<JobFilters>({});
  const [composerQuery, setComposerQuery] = useState('');
  const [topSearch, setTopSearch] = useState('');
  const [viewTab, setViewTab] = useState<'chat' | 'overview'>('chat');
  const [freshOnly, setFreshOnly] = useState(false);
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'freshness' | 'relevance' | 'company' | 'title'>('freshness');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [selectedJob, setSelectedJob] = useState<any | null>(null);
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [liveJobs, setLiveJobs] = useState<any[]>([]);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [aiRankings, setAiRankings] = useState<Record<string, CardFitInfo>>({});
  const [aiLoadingIds, setAiLoadingIds] = useState<Set<string>>(new Set());
  const aiRankCacheRef = useRef<Map<string, Record<string, CardFitInfo>>>(new Map());

  const shellRef = useRef<HTMLDivElement>(null);
  const jobsFeedRef = useRef<HTMLElement>(null);

  // Glass Iris Web Animations entrance timeline (one run, skipped on prefers-reduced-motion)
  useEffect(() => {
    const rm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const root = shellRef.current;
    if (!root || rm) return;

    const easing = 'cubic-bezier(0.16, 1, 0.3, 1)';
    const animateSelector = (sel: string, from: Keyframe, to: Keyframe, delay: number, duration: number) => {
      root.querySelectorAll(sel).forEach(el => {
        if (typeof (el as HTMLElement).animate === 'function') {
          (el as HTMLElement).animate([from, to], { duration, delay, easing, fill: 'backwards' });
        }
      });
    };

    animateSelector('[data-iris-rail]', { opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }, 0, 500);
    animateSelector('[data-iris-top]', { opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }, 80, 500);
    animateSelector('[data-iris-orb]', { opacity: 0, transform: 'scale(0.92)' }, { opacity: 1, transform: 'scale(1)' }, 140, 650);
    animateSelector('[data-iris-greet]', { opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }, 220, 500);
    animateSelector('[data-iris-title]', { opacity: 0, transform: 'translateY(100%)' }, { opacity: 1, transform: 'none' }, 280, 600);
    animateSelector('[data-iris-sub]', { opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }, 360, 520);
    animateSelector('[data-iris-composer]', { opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }, 420, 580);
    animateSelector('[data-iris-cards]', { opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }, 500, 580);
    animateSelector('[data-iris-history]', { opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }, 580, 580);
  }, []);

  const combinedJobs = useMemo(() => {
    if (liveJobs.length === 0) return initialJobs;
    return [...liveJobs, ...initialJobs];
  }, [liveJobs, initialJobs]);

  const filteredJobs = useMemo(() => {
    let result = filterJobs(combinedJobs, filters);
    if (savedOnly) {
      result = result.filter(job => savedJobIds.has(job.id));
    }
    result = sortJobs(result, sortBy);
    return result;
  }, [combinedJobs, filters, sortBy, savedOnly, savedJobIds]);

  const topOpenJobIds = useMemo(
    () =>
      filteredJobs
        .filter(job => !isJobFulfilled(job))
        .slice(0, 10)
        .map(job => job.id),
    [filteredJobs]
  );

  const topOpenJobsKey = topOpenJobIds.join(',');

  // Batch AI Fit Score v2 once per search for the top 10 open jobs (cached client + server side)
  useEffect(() => {
    if (!topOpenJobsKey) {
      setAiLoadingIds(new Set());
      return;
    }

    const cachedBatch = aiRankCacheRef.current.get(topOpenJobsKey);
    if (cachedBatch) {
      setAiRankings(prev => ({ ...prev, ...cachedBatch }));
      setAiLoadingIds(new Set());
      return;
    }

    const ids = topOpenJobsKey.split(',');
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setAiLoadingIds(new Set(ids));
      try {
        const res = await fetch('/api/ai/rank', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jobIds: ids }),
          signal: controller.signal,
        });
        if (!res.ok) return;

        const data = (await res.json()) as AiRankResult;
        if (!Array.isArray(data.rankings)) return;

        const mapped: Record<string, CardFitInfo> = {};
        for (const item of data.rankings) {
          mapped[item.jobId] = {
            fitScore: item.fitScore,
            reason: item.reason,
            source: data.source,
          };
        }
        aiRankCacheRef.current.set(topOpenJobsKey, mapped);
        setAiRankings(prev => ({ ...prev, ...mapped }));
      } catch {
        // Silent fallback: JobCard already computes deterministic keyword fit score
      } finally {
        setAiLoadingIds(new Set());
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
      setAiLoadingIds(new Set());
    };
  }, [topOpenJobsKey]);

  const syncLivePublicApis = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/public-jobs');
      if (res.ok) {
        const data = await res.json();
        const incoming = Array.isArray(data.jobs) ? data.jobs : [];
        setLiveJobs(incoming);
        setSyncNotice(`Synced ${incoming.length} live roles via public-apis (RemoteOK, Remotive, Arbeitnow)`);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const scrollToJobs = useCallback(() => {
    jobsFeedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleSave = useCallback((job: any) => {
    setSavedJobIds(prev => {
      const next = new Set(prev);
      if (next.has(job.id)) next.delete(job.id);
      else next.add(job.id);
      return next;
    });
  }, []);

  const handleQuickMatch = useCallback((job: any) => {
    setSelectedJob(job);
  }, []);

  const handleViewDetails = useCallback((job: any) => {
    if (isJobFulfilled(job)) {
      router.push(`/jobs/${job.slug}`);
      return;
    }
    setSelectedJob(job);
  }, [router]);

  const handleFilterChange = useCallback((newFilters: JobFilters) => {
    setFilters(newFilters);
  }, []);

  const handleComposerSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const q = composerQuery.trim();
      setTopSearch(q);
      setFilters(prev => ({ ...prev, search: q || undefined }));
      setViewTab('overview');
      scrollToJobs();
    },
    [composerQuery, scrollToJobs]
  );

  const handleTopSearchChange = useCallback((value: string) => {
    setTopSearch(value);
    setComposerQuery(value);
    setFilters(prev => ({ ...prev, search: value.trim() || undefined }));
  }, []);

  const toggleFreshFilter = useCallback(() => {
    setFreshOnly(prev => {
      const next = !prev;
      setFilters(f => ({
        ...f,
        freshness: next ? ['24h', '3d'] : undefined,
        ghostRisk: next ? ['verified'] : undefined,
      }));
      return next;
    });
  }, []);

  const toggleRemoteFilter = useCallback(() => {
    setRemoteOnly(prev => {
      const next = !prev;
      setFilters(f => ({
        ...f,
        isRemoteIndia: next ? true : undefined,
      }));
      return next;
    });
  }, []);

  const applyRecentQuery = useCallback(
    (presetFilters: Record<string, unknown>, label: string) => {
      setComposerQuery(label.split(' · ')[0]);
      setFilters(presetFilters as JobFilters);
      setViewTab('overview');
      scrollToJobs();
    },
    [scrollToJobs]
  );

  const handleSortChange = useCallback((sort: 'freshness' | 'relevance' | 'company' | 'title') => {
    setSortBy(sort);
  }, []);

  const handleViewModeChange = useCallback((mode: 'list' | 'grid') => {
    setViewMode(mode);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setSelectedJob(null);
  }, []);

  const handleStatusChange = useCallback((_jobId: string, _status: any) => {
    // Tracked in ApplicationTracker
  }, []);

  return (
    <div ref={shellRef} className="min-h-screen bg-[#0E0E0E] text-white flex relative overflow-x-clip">
      {/* Cool Electric-Blue & Violet Top Radial Light */}
      <div className="iris-top-glow" aria-hidden="true" />

      {/* Left Icon Rail (48px) */}
      <aside
        data-iris-rail
        aria-label="Workspace navigation"
        className="hidden md:flex flex-col items-center justify-between w-[48px] shrink-0 py-3.5 border-r border-white/[0.07] bg-[#0E0E0E]/80 backdrop-blur-md sticky top-0 h-screen z-30"
      >
        <div className="flex flex-col items-center gap-4">
          {/* White Logo Tile */}
          <Link
            href="/"
            aria-label="Hire Hunt Home"
            className="w-8 h-8 rounded-[9px] bg-white text-[#0E0E0E] flex items-center justify-center font-semibold text-sm shadow-[0_4px_16px_rgba(47,107,255,0.35)] hover:scale-105 transition-transform"
          >
            H
          </Link>

          {/* Grouped 32px Icon Tiles */}
          <nav className="flex flex-col items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setSavedOnly(false);
                setViewTab('chat');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-label="AI Job Assistant"
              title="AI Job Explorer"
              className="w-8 h-8 rounded-[9px] bg-[#1D1D1D] border border-[#2F6BFF]/45 text-white flex items-center justify-center shadow-[0_0_16px_rgba(47,107,255,0.28)] cursor-pointer"
            >
              <Briefcase className="w-4 h-4 text-[#60A5FA]" />
            </button>

            <Link
              href="/collections"
              aria-label="Collections"
              title="Collections"
              className="w-8 h-8 rounded-[9px] bg-[#151515] hover:bg-[#1D1D1D] border border-white/[0.06] text-[#8C8C8C] hover:text-white flex items-center justify-center transition-colors"
            >
              <Globe className="w-4 h-4" />
            </Link>

            <Link
              href="/pipeline"
              aria-label="Live Pipeline"
              title="Live Pipeline"
              className="w-8 h-8 rounded-[9px] bg-[#151515] hover:bg-[#1D1D1D] border border-white/[0.06] text-[#8C8C8C] hover:text-white flex items-center justify-center transition-colors"
            >
              <Database className="w-4 h-4" />
            </Link>

            <Link
              href="/tracker"
              aria-label="Placement Toolkit"
              title="Placement Toolkit"
              className="w-8 h-8 rounded-[9px] bg-[#151515] hover:bg-[#1D1D1D] border border-white/[0.06] text-[#8C8C8C] hover:text-white flex items-center justify-center transition-colors"
            >
              <Target className="w-4 h-4" />
            </Link>

            <Link
              href="/industry"
              aria-label="Industry & Career Growth"
              title="Industry & Career Growth"
              className="w-8 h-8 rounded-[9px] bg-[#151515] hover:bg-[#1D1D1D] border border-white/[0.06] text-[#8C8C8C] hover:text-white flex items-center justify-center transition-colors"
            >
              <TrendingUp className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={() => {
                setSavedOnly(v => !v);
                scrollToJobs();
              }}
              aria-label="Filter saved roles"
              title="Saved Roles"
              className={cn(
                'w-8 h-8 rounded-[9px] border flex items-center justify-center transition-colors cursor-pointer',
                savedOnly
                  ? 'bg-[#2F6BFF]/20 border-[#2F6BFF]/50 text-[#93C5FD]'
                  : 'bg-[#151515] hover:bg-[#1D1D1D] border-white/[0.06] text-[#8C8C8C] hover:text-white'
              )}
            >
              <Bookmark className="w-4 h-4" />
            </button>
          </nav>
        </div>

        {/* Bottom User & Settings Tiles */}
        <div className="flex flex-col items-center gap-2">
          <Link
            href="/sign-in"
            aria-label="Account Sign In"
            title="Sign In"
            className="w-8 h-8 rounded-[9px] bg-[#151515] hover:bg-[#1D1D1D] border border-white/[0.06] text-[#8C8C8C] hover:text-white flex items-center justify-center transition-colors"
          >
            <User className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => setIsFilterDrawerOpen(true)}
            aria-label="Open job filters"
            title="Filters & Preferences"
            className="w-8 h-8 rounded-[9px] bg-[#151515] hover:bg-[#1D1D1D] border border-white/[0.06] text-[#8C8C8C] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Fluid Stretch Column */}
      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        {/* Top Bar (wraps on phone) */}
        <header
          data-iris-top
          className="px-4 sm:px-6 pt-3.5 pb-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.05]"
        >
          {/* Left: Back tile, Forward arrow, Breadcrumbs */}
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="md:hidden w-8 h-8 rounded-[8px] bg-white text-[#0E0E0E] flex items-center justify-center font-semibold text-sm"
              aria-label="Hire Hunt Home"
            >
              H
            </Link>
            <button
              type="button"
              onClick={() => window.history.back()}
              aria-label="Go back"
              className="w-8 h-8 rounded-[8px] bg-[#151515] hover:bg-[#1D1D1D] border border-white/[0.08] flex items-center justify-center text-[#8C8C8C] hover:text-white transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => window.history.forward()}
              aria-label="Go forward"
              className="w-8 h-8 rounded-[8px] bg-transparent hover:bg-[#151515] flex items-center justify-center text-[#6E6E6E] hover:text-white transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px]">
              <Link href="/" className="text-[#8C8C8C] hover:text-white transition-colors">
                Home
              </Link>
              <span className="text-[#6E6E6E]">›</span>
              <span className="text-white font-medium">Hire Hunt AI</span>
            </nav>
          </div>

          {/* Right: Glass Search Field, Bell, Avatar */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <div className="relative flex-1 sm:w-[240px] sm:flex-none">
              <Search className="w-3.5 h-3.5 text-[#7E8BB0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={topSearch}
                onChange={e => handleTopSearchChange(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') scrollToJobs();
                }}
                placeholder="Search Anything..."
                aria-label="Search Anything"
                className="w-full h-8 rounded-[9px] bg-[#151515]/90 border border-white/[0.08] pl-8 pr-3 text-[12.5px] text-[#B8C4E6] placeholder:text-[#7E8BB0] focus:outline-none focus:border-[#2F6BFF]/70 transition-colors"
              />
            </div>

            <button
              type="button"
              onClick={toggleFreshFilter}
              aria-label="Toggle 24h verified fresh jobs"
              title="Toggle Verified Fresh Filter"
              className={cn(
                'w-8 h-8 rounded-[9px] border flex items-center justify-center transition-colors shrink-0 cursor-pointer',
                freshOnly
                  ? 'bg-[#2F6BFF]/20 border-[#2F6BFF]/50 text-[#93C5FD]'
                  : 'bg-[#151515] hover:bg-[#1D1D1D] border-white/[0.08] text-[#8C8C8C] hover:text-white'
              )}
            >
              <Bell className="w-4 h-4" />
            </button>

            <Link
              href="/sign-in"
              aria-label="Sign in"
              className="w-8 h-8 rounded-[9px] bg-gradient-to-br from-[#2F6BFF] to-[#5A4CF5] text-white text-[11px] font-semibold flex items-center justify-center shrink-0 shadow-[0_0_14px_rgba(47,107,255,0.35)]"
            >
              HH
            </Link>
          </div>
        </header>

        {/* Sub-bar: Segmented Toggle & AI Agents Status Pill */}
        <div
          data-iris-top
          className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          {/* Left: Segmented Toggle */}
          <div className="inline-flex items-center p-1 rounded-[10px] bg-[#151515] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setViewTab('chat')}
              className={cn(
                'px-3.5 py-1.5 rounded-[7px] text-[12.5px] font-medium transition-colors cursor-pointer',
                viewTab === 'chat'
                  ? 'bg-white text-[#0E0E0E]'
                  : 'text-[#8C8C8C] hover:text-white'
              )}
            >
              Chat Mode
            </button>
            <button
              type="button"
              onClick={() => {
                setViewTab('overview');
                scrollToJobs();
              }}
              className={cn(
                'px-3.5 py-1.5 rounded-[7px] text-[12.5px] font-medium transition-colors cursor-pointer',
                viewTab === 'overview'
                  ? 'bg-white text-[#0E0E0E]'
                  : 'text-[#8C8C8C] hover:text-white'
              )}
            >
              Overview ({filteredJobs.length})
            </button>
          </div>

          {/* Right: Glass Status Pill */}
          <button
            type="button"
            onClick={scrollToJobs}
            className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#151515]/85 backdrop-blur-md border border-white/[0.09] hover:border-[#2F6BFF]/45 transition-colors cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-[#2F6BFF] shadow-[0_0_10px_#2F6BFF]" aria-hidden="true" />
            <span className="text-[12.5px] font-medium text-white/90">AI Agents Indexing</span>
            <span className="px-2 py-0.5 rounded-full bg-[#1D1D1D] border border-white/10 font-mono text-[11px] text-[#93C5FD] tabular-nums">
              {metrics?.totalJobs ?? initialJobs.length}
            </span>
          </button>
        </div>

        {/* Centered Hero Column (708px wide) */}
        <section className="w-full max-w-[708px] mx-auto px-4 sm:px-6 pt-4 pb-10 text-center">
          {/* Living Swirling Glass Iris Orb */}
          <div data-iris-orb>
            <GlassIrisOrb />
          </div>

          {/* Greeting */}
          <p data-iris-greet className="text-[17px] text-[#8C8C8C] font-normal mt-2">
            Good Morning, Job Seeker
          </p>

          {/* Uppercase Headline rising out of mask */}
          <div className="overflow-hidden mt-1.5">
            <h1
              data-iris-title
              className="text-[24px] sm:text-[30px] font-medium uppercase tracking-[-0.01em] text-white leading-tight"
            >
              WHAT ROLE ARE YOU HUNTING?
            </h1>
          </div>

          {/* Subline */}
          <p data-iris-sub className="text-[14.5px] text-[#8C8C8C] mt-2 mb-6">
            Get direct career-page listings, AI skill-gap matching, and verified roles across India.
          </p>

          {/* Composer (114px tall, #151515, 14px radius, 1.2px blue->indigo->violet->blue hairline) */}
          <form data-iris-composer onSubmit={handleComposerSubmit} className="iris-composer-border text-left mb-5">
            <div className="iris-composer-inner min-h-[114px] px-4 py-3.5 flex flex-col justify-between gap-3">
              <div className="flex items-start gap-2">
                <input
                  type="text"
                  value={composerQuery}
                  onChange={e => setComposerQuery(e.target.value)}
                  placeholder="Ask Anything... (e.g., 'React remote fresher', 'Zerodha backend', 'Bengaluru')"
                  aria-label="Ask Anything or search jobs"
                  className="w-full bg-transparent text-[14.5px] text-white placeholder:text-[#6E6E6E] focus:outline-none"
                />
                {composerQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setComposerQuery('');
                      setTopSearch('');
                      setFilters(prev => ({ ...prev, search: undefined }));
                    }}
                    aria-label="Clear prompt"
                    className="text-[#6E6E6E] hover:text-white p-1 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsFilterDrawerOpen(true)}
                    aria-label="More filters"
                    className="w-7 h-7 rounded-lg bg-[#1D1D1D] hover:bg-[#262626] border border-white/[0.08] flex items-center justify-center text-[#8C8C8C] hover:text-white transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={toggleFreshFilter}
                    className={cn(
                      'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium border transition-colors cursor-pointer',
                      freshOnly
                        ? 'bg-[#2F6BFF]/20 border-[#2F6BFF]/50 text-[#93C5FD]'
                        : 'bg-[#1D1D1D] border-white/[0.08] text-[#A1A1AA] hover:text-white'
                    )}
                  >
                    <span>Verified Fresh</span>
                    <ChevronDown className="w-3 h-3 opacity-70" />
                  </button>

                  <button
                    type="button"
                    onClick={toggleRemoteFilter}
                    className={cn(
                      'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium border transition-colors cursor-pointer',
                      remoteOnly
                        ? 'bg-[#5A4CF5]/20 border-[#5A4CF5]/50 text-[#C4B5FD]'
                        : 'bg-[#1D1D1D] border-white/[0.08] text-[#A1A1AA] hover:text-white'
                    )}
                  >
                    <Sparkles className="w-3 h-3 text-[#7C48F0]" />
                    <span>Remote India</span>
                    <ChevronDown className="w-3 h-3 opacity-70" />
                  </button>
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setFilters({});
                      setComposerQuery('');
                      setTopSearch('');
                      setFreshOnly(false);
                      setRemoteOnly(false);
                      setSavedOnly(false);
                    }}
                    aria-label="Reset filters"
                    title="Reset all filters"
                    className="w-8 h-8 rounded-lg bg-[#1D1D1D] hover:bg-[#262626] border border-white/[0.08] flex items-center justify-center text-[#8C8C8C] hover:text-white transition-colors cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="submit"
                    aria-label="Search roles"
                    className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#2F6BFF] to-[#5A4CF5] hover:brightness-110 flex items-center justify-center text-white shadow-[0_4px_14px_rgba(47,107,255,0.4)] transition-all active:scale-95 cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </form>

          {/* AI Job Assistant (grounded strictly in real DB/API jobs) */}
          <AiJobAssistant onSelectJob={handleViewDetails} />

          {/* Three Quick-Action Cards (Blue, Violet, Indigo) */}
          <div data-iris-cards className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left mt-6 mb-7">
            <Link
              href="/tracker"
              className="group p-3.5 rounded-[12px] bg-[#151515] hover:bg-[#19191D] border border-white/[0.08] hover:border-[#2F6BFF]/40 transition-all"
            >
              <div className="w-8 h-8 rounded-lg bg-[#2F6BFF]/15 border border-[#2F6BFF]/30 flex items-center justify-center mb-2.5">
                <Target className="w-4 h-4 text-[#2F6BFF]" />
              </div>
              <div className="text-[13.5px] font-medium text-white">Smart Skill Match</div>
              <div className="text-[12px] text-[#8C8C8C] mt-0.5">Match my stack to JDs</div>
            </Link>

            <button
              type="button"
              onClick={() => {
                setFilters({ experienceLevel: ['internship', 'fresher'] });
                scrollToJobs();
              }}
              className="group p-3.5 rounded-[12px] bg-[#151515] hover:bg-[#19191D] border border-white/[0.08] hover:border-[#7C48F0]/40 transition-all text-left cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-[#7C48F0]/15 border border-[#7C48F0]/30 flex items-center justify-center mb-2.5">
                <Sparkles className="w-4 h-4 text-[#A78BFA]" />
              </div>
              <div className="text-[13.5px] font-medium text-white">Fresher &amp; Intern Roles</div>
              <div className="text-[12px] text-[#8C8C8C] mt-0.5">Filter 0–1 yr openings</div>
            </button>

            <Link
              href="/industry"
              className="group p-3.5 rounded-[12px] bg-[#151515] hover:bg-[#19191D] border border-white/[0.08] hover:border-[#5A4CF5]/40 transition-all"
            >
              <div className="w-8 h-8 rounded-lg bg-[#5A4CF5]/15 border border-[#5A4CF5]/30 flex items-center justify-center mb-2.5">
                <TrendingUp className="w-4 h-4 text-[#818CF8]" />
              </div>
              <div className="text-[13.5px] font-medium text-white">Industry &amp; Growth</div>
              <div className="text-[12px] text-[#8C8C8C] mt-0.5">Live news, roadmaps &amp; APIs</div>
            </Link>
          </div>

          {/* Recent Job Prompts Tree fading downwards */}
          <div data-iris-history className="text-left max-w-[660px] mx-auto">
            <div className="text-[11.5px] uppercase tracking-[0.12em] text-[#6E6E6E] font-medium mb-2.5">
              Recent Searches
            </div>
            <div
              className="relative pl-4 border-l border-white/[0.09] space-y-2.5"
              style={{
                WebkitMaskImage: 'linear-gradient(to bottom, #000 45%, transparent 100%)',
                maskImage: 'linear-gradient(to bottom, #000 45%, transparent 100%)',
              }}
            >
              {RECENT_QUERIES.map(item => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => applyRecentQuery(item.filters, item.label)}
                  className="w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 text-left py-1 hover:text-white text-[#A1A1AA] transition-colors cursor-pointer"
                >
                  <span className="text-[13px] truncate">{item.label}</span>
                  <span className="text-[11.5px] font-mono text-[#6E6E6E] shrink-0">{item.time}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={scrollToJobs}
              className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#93C5FD] hover:text-white transition-colors cursor-pointer"
            >
              <span>Browse all {filteredJobs.length} listed jobs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Full Hire Hunt Jobs Catalog integrated directly in the Glass Iris Workspace */}
        <section
          id="jobs-feed"
          ref={jobsFeedRef}
          className="border-t border-white/[0.07] bg-[#0E0E0E]/90 px-4 sm:px-6 lg:px-8 pt-10 pb-20"
        >
          <div className="max-w-[1260px] mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
                  All Direct Career-Page Openings
                </h2>
                <p className="text-[13.5px] text-[#8C8C8C] mt-0.5">
                  Showing {filteredJobs.length} of {combinedJobs.length} verified roles — click any listing for skill-gap analysis &amp; direct apply
                </p>
                {syncNotice && (
                  <p className="text-[12px] font-mono text-[#93C5FD] mt-1">{syncNotice}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={syncLivePublicApis}
                  loading={isLoading}
                  leftIcon={<RefreshCw className="h-4 w-4" />}
                >
                  Sync Live Public APIs
                </Button>
                <Link href="/industry">
                  <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Industry &amp; Growth
                  </Button>
                </Link>
                <div className="lg:hidden">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setIsFilterDrawerOpen(true)}
                    leftIcon={<SlidersHorizontal className="h-4 w-4" />}
                  >
                    Filters
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 lg:gap-8">
              <div className="min-w-0">
                <JobListHeader
                  count={filteredJobs.length}
                  sortBy={sortBy}
                  onSortChange={handleSortChange}
                  viewMode={viewMode}
                  onViewModeChange={handleViewModeChange}
                />

                <JobList
                  jobs={filteredJobs}
                  isLoading={isLoading}
                  onSave={handleSave}
                  onQuickMatch={handleQuickMatch}
                  onViewDetails={handleViewDetails}
                  savedJobIds={savedJobIds}
                  aiRankings={aiRankings}
                  aiLoadingIds={aiLoadingIds}
                  compact={viewMode === 'grid'}
                  emptyMessage="No jobs match your current filters. Try resetting or broadening your query."
                />
              </div>

              <aside className="hidden lg:block">
                <FilterPanel
                  mode="desktop"
                  filters={filters}
                  onFiltersChange={handleFilterChange}
                  jobCount={filteredJobs.length}
                  isLoading={isLoading}
                  availableTechStack={POPULAR_TECH_STACK}
                  availableLocations={allLocations}
                  availableCompanies={allCompanies}
                />
              </aside>
            </div>
          </div>
        </section>
      </div>

      {/* Mobile Filter Panel Drawer */}
      <div className="lg:hidden">
        <FilterPanel
          mode="mobile"
          filters={filters}
          onFiltersChange={handleFilterChange}
          jobCount={filteredJobs.length}
          isLoading={isLoading}
          availableTechStack={POPULAR_TECH_STACK}
          availableLocations={allLocations}
          availableCompanies={allCompanies}
          onClose={() => setIsFilterDrawerOpen(false)}
          isOpen={isFilterDrawerOpen}
        />
      </div>

      {/* Job Detail Drawer */}
      <JobDetailDrawer
        job={selectedJob}
        isOpen={!!selectedJob}
        onClose={handleCloseDrawer}
        onSave={handleSave}
        onQuickMatch={handleQuickMatch}
        onStatusChange={handleStatusChange}
        isSaved={savedJobIds.has(selectedJob?.id)}
      />
    </div>
  );
}
