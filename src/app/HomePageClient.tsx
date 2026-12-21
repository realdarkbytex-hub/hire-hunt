'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { JobFilters, POPULAR_TECH_STACK } from '@/types/job';
import { filterJobs, sortJobs } from '@/lib/jobs/ingestion';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { JobList, JobListHeader } from '@/components/jobs/JobList';
import { type CardFitInfo } from '@/components/jobs/JobCard';
import { FilterPanel } from '@/components/jobs/FilterPanel';
import { JobDetailDrawer } from '@/components/jobs/JobDetailDrawer';
import {
  AiJobAssistant,
  AiChatbotFloatingWidget,
  type AssistantChatTurn,
} from '@/components/jobs/AiJobAssistant';
import { ThreeHeroCanvas } from '@/components/landing/ThreeHeroCanvas';
import { TaglineReveal } from '@/components/landing/TaglineReveal';
import { type AiRankResult } from '@/lib/ai-fallback';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import {
  Briefcase,
  Globe,
  Database,
  Target,
  Bookmark,
  Search,
  Bell,
  ArrowRight,
  Sparkles,
  SlidersHorizontal,
  X,
  TrendingUp,
  RefreshCw,
  Bot,
  ShieldCheck,
  Layers,
  ChevronDown,
} from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

interface HomePageClientProps {
  initialJobs: any[];
  metrics: any;
  allLocations: string[];
  allCompanies: string[];
}

const RECENT_QUERIES = [
  {
    label: 'Frontend Intern · React & TypeScript',
    time: '2m ago',
    filters: { specialization: ['frontend'], experienceLevel: ['internship'] },
  },
  {
    label: 'Remote Full Stack Engineer · India',
    time: '14h ago',
    filters: { isRemoteIndia: true, specialization: ['fullstack'] },
  },
  {
    label: 'Fresher Backend Developer · Node / Python',
    time: '1d ago',
    filters: { specialization: ['backend'], experienceLevel: ['fresher'] },
  },
  {
    label: 'Data & AI Analyst · Verified Fresh',
    time: '2d ago',
    filters: { specialization: ['data-ai'], ghostRisk: ['verified'] },
  },
] as const;

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Direct Company Discovery',
    description:
      'Every opening links directly to verified company career pages rather than recycled aggregator listings.',
  },
  {
    step: '02',
    title: 'Plain English Skill Fit',
    description:
      'See matched skills, missing requirements, and a transparent fit percentage grounded in your profile.',
  },
  {
    step: '03',
    title: 'Chatbot Search & Tracker',
    description:
      'Ask AI Chatbot Mode in plain words for matching active openings and save applications in one place.',
  },
] as const;

const FAQ_ITEMS = [
  {
    q: 'How does AI Chatbot Mode guarantee real jobs?',
    a: 'Every assistant reply passes candidate openings directly from the live HireHunt database and filters out any unknown IDs, links, or salaries.',
  },
  {
    q: 'What happens when a job posting closes or fills up?',
    a: 'Closed or stale postings show a clear Filled badge instead of a broken 404 page and recommend similar open roles immediately.',
  },
  {
    q: 'Does HireHunt still work if no AI API key is active?',
    a: 'Yes. Fit percentages, plain English summaries, and chatbot search automatically fall back to deterministic keyword matching.',
  },
  {
    q: 'Are listings updated from company career boards?',
    a: 'Catalog entries track freshness windows, last seen timestamps, and ghost risk signals alongside on demand public API sync.',
  },
  {
    q: 'Can I save roles and track applications as a guest?',
    a: 'Yes. Saved roles and search notifications work in your browser right away and sync cleanly when you sign in.',
  },
  {
    q: 'What skills are prioritized in default student matching?',
    a: 'Default matching evaluates BCA readiness across AI automation, agents, Python, video editing, content creation, and core web stacks.',
  },
] as const;

const INITIAL_CHAT_TURNS: AssistantChatTurn[] = [
  {
    id: 'welcome-turn',
    role: 'assistant',
    content:
      'Ask me for roles by skill, city, or experience level. I only recommend verified open roles currently in the HireHunt catalog.',
    source: 'ai',
    jobs: [],
  },
];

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
  const [isChatbotDrawerOpen, setIsChatbotDrawerOpen] = useState(false);
  const [chatTurns, setChatTurns] = useState<AssistantChatTurn[]>(INITIAL_CHAT_TURNS);
  const [freshOnly, setFreshOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'freshness' | 'relevance' | 'company' | 'title'>('freshness');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [selectedJob, setSelectedJob] = useState<any | null>(null);
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [liveJobs, setLiveJobs] = useState<any[]>([]);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [aiRankings, setAiRankings] = useState<Record<string, CardFitInfo>>({});
  const [aiLoadingIds, setAiLoadingIds] = useState<Set<string>>(new Set());
  const aiRankCacheRef = useRef<Map<string, Record<string, CardFitInfo>>>(new Map());

  const shellRef = useRef<HTMLDivElement>(null);
  const jobsFeedRef = useRef<HTMLElement>(null);

  // GSAP entrance stagger + ScrollTrigger reveals (honoring prefers-reduced-motion)
  useEffect(() => {
    const root = shellRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('[data-hero-reveal]', {
          y: 22,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });

        gsap.from('[data-bento-card]', {
          y: 26,
          opacity: 0,
          duration: 0.6,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '[data-bento-grid]',
            start: 'top 88%',
            once: true,
          },
        });

        gsap.from('[data-step-card]', {
          y: 28,
          opacity: 0,
          duration: 0.65,
          stagger: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '[data-steps-grid]',
            start: 'top 86%',
            once: true,
          },
        });
      }, shellRef);

      return () => ctx.revert();
    });

    return () => mm.revert();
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
    if (!topOpenJobsKey) return;

    const cachedBatch = aiRankCacheRef.current.get(topOpenJobsKey);
    if (cachedBatch) return;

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

  const effectiveAiLoadingIds = useMemo(
    () => (topOpenJobsKey ? aiLoadingIds : new Set<string>()),
    [topOpenJobsKey, aiLoadingIds]
  );

  const syncLivePublicApis = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/public-jobs');
      if (res.ok) {
        const data = await res.json();
        const incoming = Array.isArray(data.jobs) ? data.jobs : [];
        setLiveJobs(incoming);
        setSyncNotice(
          `Synced ${incoming.length} live roles via public APIs (RemoteOK, Remotive, Arbeitnow)`
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const scrollToJobs = useCallback(() => {
    jobsFeedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const activateChatMode = useCallback(() => {
    setViewTab('chat');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  const handleViewDetails = useCallback(
    (job: any) => {
      if (isJobFulfilled(job)) {
        router.push(`/jobs/${job.slug}`);
        return;
      }
      setSelectedJob(job);
    },
    [router]
  );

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

  const applyRecentQuery = useCallback(
    (presetFilters: Record<string, unknown>, label: string) => {
      setComposerQuery(label.split(' · ')[0]);
      setFilters(presetFilters as JobFilters);
      setViewTab('overview');
      scrollToJobs();
    },
    [scrollToJobs]
  );

  const handleSortChange = useCallback(
    (sort: 'freshness' | 'relevance' | 'company' | 'title') => {
      setSortBy(sort);
    },
    []
  );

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
    <div
      ref={shellRef}
      className="min-h-screen bg-[#0E0B1D] text-white flex relative overflow-x-clip"
    >
      {/* Left Workspace Rail (48px) */}
      <aside
        aria-label="Workspace navigation"
        className="hidden md:flex flex-col items-center justify-between w-[48px] shrink-0 py-3.5 border-r border-white/[0.08] bg-[#0B0914]/90 backdrop-blur-md sticky top-0 h-screen z-30"
      >
        <div className="flex flex-col items-center gap-4">
          <Link
            href="/"
            aria-label="Hire Hunt Home"
            className="w-8 h-8 rounded-lg bg-white text-[#0E0B1D] flex items-center justify-center font-semibold text-sm hover:scale-105 transition-transform"
          >
            H
          </Link>

          <nav className="flex flex-col items-center gap-2 pt-2">
            <button
              type="button"
              onClick={activateChatMode}
              aria-label="AI Job Assistant"
              title="AI Chatbot Mode"
              className={cn(
                'w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer',
                viewTab === 'chat'
                  ? 'bg-[#5A3B8C] border-[#8B7CC7] text-white'
                  : 'bg-[#161129] border-white/[0.08] text-[#C9C2E3] hover:text-white'
              )}
            >
              <Bot className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setViewTab('overview');
                scrollToJobs();
              }}
              aria-label="Browse Jobs"
              title="All Jobs Overview"
              className={cn(
                'w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer',
                viewTab === 'overview'
                  ? 'bg-[#5A3B8C] border-[#8B7CC7] text-white'
                  : 'bg-[#161129] border-white/[0.08] text-[#C9C2E3] hover:text-white'
              )}
            >
              <Briefcase className="w-4 h-4" />
            </button>

            <Link
              href="/collections"
              aria-label="Collections"
              title="Collections"
              className="w-8 h-8 rounded-lg bg-[#161129] border border-white/[0.08] text-[#C9C2E3] hover:text-white flex items-center justify-center transition-colors"
            >
              <Globe className="w-4 h-4" />
            </Link>

            <Link
              href="/pipeline"
              aria-label="Live Pipeline"
              title="Live Pipeline"
              className="w-8 h-8 rounded-lg bg-[#161129] border border-white/[0.08] text-[#C9C2E3] hover:text-white flex items-center justify-center transition-colors"
            >
              <Database className="w-4 h-4" />
            </Link>

            <Link
              href="/tracker"
              aria-label="Placement Toolkit"
              title="Placement Toolkit"
              className="w-8 h-8 rounded-lg bg-[#161129] border border-white/[0.08] text-[#C9C2E3] hover:text-white flex items-center justify-center transition-colors"
            >
              <Target className="w-4 h-4" />
            </Link>

            <Link
              href="/industry"
              aria-label="Industry & Career Growth"
              title="Industry & Career Growth"
              className="w-8 h-8 rounded-lg bg-[#161129] border border-white/[0.08] text-[#C9C2E3] hover:text-white flex items-center justify-center transition-colors"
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
                'w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer',
                savedOnly
                  ? 'bg-[#5A3B8C] border-[#8B7CC7] text-white'
                  : 'bg-[#161129] border-white/[0.08] text-[#C9C2E3] hover:text-white'
              )}
            >
              <Bookmark className="w-4 h-4" />
            </button>
          </nav>
        </div>

        <Link
          href="/profile"
          aria-label="Profile"
          title="Profile"
          className="w-8 h-8 rounded-lg bg-[#161129] border border-white/[0.08] text-[#C9C2E3] hover:text-white flex items-center justify-center text-xs font-semibold"
        >
          HH
        </Link>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        {/* Floating Translucent Top Navigation Bar */}
        <header className="sticky top-0 z-30 mx-3 sm:mx-6 mt-3 rounded-2xl border border-white/[0.08] bg-[#161129]/80 backdrop-blur-md px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 font-semibold text-white">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#5A3B8C] text-xs font-semibold text-white">
                H
              </span>
              <span className="text-sm tracking-tight">HireHunt</span>
            </Link>

            <nav aria-label="Primary destinations" className="hidden xl:flex items-center gap-1 ml-2">
              <Link href="/collections" className="px-2.5 py-1 rounded-lg text-xs font-medium text-[#C9C2E3] hover:text-white">
                Collections
              </Link>
              <Link href="/industry" className="px-2.5 py-1 rounded-lg text-xs font-medium text-[#C9C2E3] hover:text-white">
                Industry
              </Link>
              <Link href="/pipeline" className="px-2.5 py-1 rounded-lg text-xs font-medium text-[#C9C2E3] hover:text-white">
                Pipeline
              </Link>
              <Link href="/tracker" className="px-2.5 py-1 rounded-lg text-xs font-medium text-[#C9C2E3] hover:text-white">
                Tracker
              </Link>
            </nav>
          </div>

          {/* Segmented Mode Switch: Chat Mode vs Overview */}
          <div
            role="tablist"
            aria-label="Home workspace mode"
            className="inline-flex items-center p-1 rounded-xl bg-[#0E0B1D] border border-white/[0.08]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === 'chat'}
              onClick={activateChatMode}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                viewTab === 'chat'
                  ? 'bg-[#5A3B8C] text-white'
                  : 'text-[#C9C2E3] hover:text-white'
              )}
            >
              <Bot className="w-3.5 h-3.5" aria-hidden="true" />
              Chat Mode
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === 'overview'}
              onClick={() => {
                setViewTab('overview');
                scrollToJobs();
              }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                viewTab === 'overview'
                  ? 'bg-[#5A3B8C] text-white'
                  : 'text-[#C9C2E3] hover:text-white'
              )}
            >
              Overview ({filteredJobs.length})
            </button>
          </div>

          {/* Search Field, Fresh Bell, Chatbot Drawer Button & Sign In */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <div className="relative flex-1 sm:w-[220px] sm:flex-none">
              <Search className="w-3.5 h-3.5 text-[#8B7CC7] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={topSearch}
                onChange={e => handleTopSearchChange(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') scrollToJobs();
                }}
                placeholder="Search jobs, skills..."
                aria-label="Search Anything"
                className="w-full h-8 rounded-lg bg-[#0E0B1D] border border-white/[0.1] pl-8 pr-3 text-xs text-white placeholder:text-[#C9C2E3]/60 focus:outline-none focus:border-[#8B7CC7]"
              />
            </div>

            <button
              type="button"
              onClick={toggleFreshFilter}
              aria-label="Toggle 24h verified fresh jobs"
              title="Toggle Verified Fresh Filter"
              className={cn(
                'w-8 h-8 rounded-lg border flex items-center justify-center transition-colors shrink-0 cursor-pointer',
                freshOnly
                  ? 'bg-[#5A3B8C] border-[#8B7CC7] text-white'
                  : 'bg-[#0E0B1D] border-white/[0.1] text-[#C9C2E3] hover:text-white'
              )}
            >
              <Bell className="w-4 h-4" />
            </button>

            <Link
              href="/sign-in"
              aria-label="Sign in"
              className="px-3 h-8 rounded-lg border border-white/[0.12] bg-[#2A1E4D] hover:bg-[#5A3B8C] text-white text-xs font-semibold flex items-center justify-center shrink-0 transition-colors"
            >
              Sign in
            </Link>
          </div>
        </header>

        {/* Three.js 3D Spatial Landing Hero Stage */}
        <section className="relative overflow-hidden px-4 sm:px-6 pt-10 pb-12 sm:pt-14 sm:pb-16">
          {/* Interactive WebGL 3D Neural Orb & Particle Field */}
          <ThreeHeroCanvas />

          <div className="relative z-10 mx-auto max-w-5xl text-center">
            <div
              data-hero-reveal
              className="inline-flex items-center gap-2 rounded-full border border-[#3A3A52] bg-[#161129]/85 px-3 py-1 text-xs font-medium text-[#C9C2E3] backdrop-blur-md mb-5"
            >
              <span className="h-2 w-2 rounded-full bg-[#8B7CC7]" aria-hidden="true" />
              <span>{metrics?.totalJobs ?? initialJobs.length} verified roles indexed</span>
              <span>·</span>
              <span>{allCompanies.length} direct boards</span>
              <span>·</span>
              <span>{allLocations.length} locations</span>
            </div>

            <h1
              data-hero-reveal
              className="mx-auto max-w-[680px] text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-tight"
              style={{
                backgroundImage: 'linear-gradient(90deg, #FFFFFF 0%, #9B9B9B 100%)',
                WebkitBackgroundClip: 'text',
                color: 'transparent',
                textWrap: 'balance',
              }}
            >
              Direct Career Openings.
              <br />
              Verified for Your Skills.
            </h1>

            <p
              data-hero-reveal
              className="mx-auto mt-4 max-w-[680px] text-base sm:text-lg text-[#C9C2E3] leading-relaxed"
              style={{ textWrap: 'pretty' }}
            >
              Search active company career pages, run plain English fit breakdowns, and talk directly with our AI Assistant Chatbot Mode.
            </p>

            {/* Primary CTA Strip */}
            <div
              data-hero-reveal
              className="mt-6 flex flex-wrap items-center justify-center gap-3"
            >
              <button
                type="button"
                onClick={scrollToJobs}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                style={{ backgroundColor: '#5A3B8C' }}
              >
                <span>Browse {filteredJobs.length} Open Roles</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setViewTab('chat');
                  setIsChatbotDrawerOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-[#8B7CC7] bg-[#161129]/85 px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2A1E4D] transition-colors cursor-pointer"
              >
                <Bot className="w-4 h-4 text-[#C9C2E3]" aria-hidden="true" />
                <span>Open Chatbot Drawer</span>
              </button>
            </div>

            {/* Interactive Hero Workspace: Full AI Assistant Chatbot Mode OR Quick Filter Composer */}
            <div data-hero-reveal className="mt-8">
              {viewTab === 'chat' ? (
                <AiJobAssistant
                  variant="workspace"
                  turns={chatTurns}
                  onTurnsChange={setChatTurns}
                  onSelectJob={handleViewDetails}
                />
              ) : (
                <form
                  onSubmit={handleComposerSubmit}
                  className="mx-auto max-w-3xl rounded-2xl border border-[#3A3A52] bg-[#161129] p-4 text-left shadow-xl"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-medium text-[#C9C2E3]">
                      Catalog Filter Composer
                    </span>
                    <button
                      type="button"
                      onClick={() => setViewTab('chat')}
                      className="text-xs font-semibold text-[#C9C2E3] hover:text-white cursor-pointer"
                    >
                      Switch back to AI Chatbot Mode
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={composerQuery}
                      onChange={e => setComposerQuery(e.target.value)}
                      placeholder="Filter catalog (e.g. React fresher, Python, Bengaluru)..."
                      aria-label="Filter catalog roles"
                      className="flex-1 rounded-xl border border-[#3A3A52] bg-[#0E0B1D] px-3.5 py-2.5 text-sm text-white placeholder:text-[#C9C2E3]/60 focus:outline-none focus:ring-2 focus:ring-[#8B7CC7]"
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
                        className="rounded-lg border border-[#3A3A52] p-2 text-[#C9C2E3] hover:text-white cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="submit"
                      className="rounded-xl px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
                      style={{ backgroundColor: '#5A3B8C' }}
                    >
                      Filter Jobs
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Antigravity 3D Depth Bento Grid */}
            <div
              data-bento-grid
              className="mx-auto mt-8 grid max-w-4xl grid-cols-1 sm:grid-cols-3 gap-4 text-left"
            >
              <button
                type="button"
                data-bento-card
                onClick={activateChatMode}
                className="group rounded-2xl border border-[#3A3A52] bg-[#161129]/90 p-4 backdrop-blur-md transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#8B7CC7] text-left cursor-pointer"
              >
                <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#2A1E4D] border border-[#8B7CC7]/40 text-white">
                  <Bot className="h-4 w-4 text-[#C9C2E3]" aria-hidden="true" />
                </div>
                <div className="text-sm font-semibold text-white">AI Chatbot Mode</div>
                <p className="mt-1 text-xs text-[#C9C2E3]">
                  Multi turn search grounded strictly in live catalog jobs.
                </p>
              </button>

              <button
                type="button"
                data-bento-card
                onClick={() => {
                  setFilters({ experienceLevel: ['internship', 'fresher'] });
                  scrollToJobs();
                }}
                className="group rounded-2xl border border-[#3A3A52] bg-[#161129]/90 p-4 backdrop-blur-md transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#8B7CC7] text-left cursor-pointer"
              >
                <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#2A1E4D] border border-[#8B7CC7]/40 text-white">
                  <Sparkles className="h-4 w-4 text-[#C9C2E3]" aria-hidden="true" />
                </div>
                <div className="text-sm font-semibold text-white">Fresher &amp; Intern Roles</div>
                <p className="mt-1 text-xs text-[#C9C2E3]">
                  Jump straight to entry level tech openings and internships.
                </p>
              </button>

              <Link
                href="/tracker"
                data-bento-card
                className="group rounded-2xl border border-[#3A3A52] bg-[#161129]/90 p-4 backdrop-blur-md transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#8B7CC7]"
              >
                <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#2A1E4D] border border-[#8B7CC7]/40 text-white">
                  <Target className="h-4 w-4 text-[#C9C2E3]" aria-hidden="true" />
                </div>
                <div className="text-sm font-semibold text-white">Placement Tracker</div>
                <p className="mt-1 text-xs text-[#C9C2E3]">
                  Track saved listings, interviews, and offers in one board.
                </p>
              </Link>
            </div>

            {/* Quick Preset Pills */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {RECENT_QUERIES.map(item => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => applyRecentQuery(item.filters, item.label)}
                  className="rounded-full border border-white/[0.08] bg-[#161129]/80 px-3 py-1 text-xs text-[#C9C2E3] hover:border-[#8B7CC7] hover:text-white transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Full Live HireHunt Jobs Catalog & Batched AI Fit Score v2 */}
        <section
          id="jobs-feed"
          ref={jobsFeedRef}
          className="border-t border-white/[0.08] bg-[#0B0914] px-4 sm:px-6 lg:px-8 pt-10 pb-16"
        >
          <div className="max-w-[1260px] mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
                  All Direct Career Page Openings
                </h2>
                <p className="text-sm text-[#C9C2E3] mt-0.5">
                  Showing {filteredJobs.length} of {combinedJobs.length} verified roles — open any listing for skill fit breakdown and direct apply
                </p>
                {syncNotice && (
                  <p className="text-xs font-mono text-[#8B7CC7] mt-1">{syncNotice}</p>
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
                  aiLoadingIds={effectiveAiLoadingIds}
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

        {/* How HireHunt Works (GSAP ScrollTrigger Section) */}
        <section className="border-t border-white/[0.08] bg-[#0E0B1D] px-4 sm:px-6 lg:px-8 py-16">
          <div className="mx-auto max-w-5xl">
            <div className="max-w-[680px] mb-10">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#C9C2E3] mb-2">
                How HireHunt Works
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                Built for calm, accurate placement prep
              </h2>
            </div>

            <div
              data-steps-grid
              className="grid grid-cols-1 md:grid-cols-3 gap-5"
            >
              {HOW_IT_WORKS_STEPS.map((item, idx) => (
                <div
                  key={item.step}
                  data-step-card
                  className="rounded-2xl border border-[#3A3A52] bg-[#161129] p-6"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-xs font-semibold text-[#8B7CC7]">
                      STEP {item.step}
                    </span>
                    {idx === 0 ? (
                      <ShieldCheck className="w-4 h-4 text-[#8B7CC7]" aria-hidden="true" />
                    ) : idx === 1 ? (
                      <Layers className="w-4 h-4 text-[#8B7CC7]" aria-hidden="true" />
                    ) : (
                      <Bot className="w-4 h-4 text-[#8B7CC7]" aria-hidden="true" />
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-white mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#C9C2E3] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Mandatory Word-by-Word Scroll Tagline Reveal */}
        <TaglineReveal />

        {/* FAQ & Risk Reversal CTA */}
        <section className="border-t border-white/[0.08] bg-[#0E0B1D] px-4 sm:px-6 lg:px-8 py-16">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight mb-6 text-center">
              Frequently Asked Questions
            </h2>

            <div className="space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl border border-[#3A3A52] bg-[#161129] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left text-sm font-semibold text-white hover:bg-[#2A1E4D]/50 transition-colors cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={cn(
                          'w-4 h-4 text-[#C9C2E3] shrink-0 transition-transform duration-300',
                          isOpen && 'rotate-180'
                        )}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-[#C9C2E3] leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={activateChatMode}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-[1.02] cursor-pointer"
                style={{ backgroundColor: '#5A3B8C' }}
              >
                <Bot className="w-4 h-4" aria-hidden="true" />
                <span>Ask AI Chatbot Mode Now</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Persistent Floating Bottom-Right AI Chatbot Launcher & Slide-In Drawer */}
      <AiChatbotFloatingWidget
        isOpen={isChatbotDrawerOpen}
        onToggle={() => setIsChatbotDrawerOpen(prev => !prev)}
        turns={chatTurns}
        onTurnsChange={setChatTurns}
        onSelectJob={handleViewDetails}
      />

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
