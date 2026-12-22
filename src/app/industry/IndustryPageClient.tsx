'use client';

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  IndustryArticle,
  CareerTrackRoadmap,
  PublicApiDescriptor,
  PublicJobsFetchResult,
} from '@/lib/jobs/public-apis';
import { Job } from '@/types/job';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { formatRelativeTime, cn } from '@/lib/utils';
import {
  TrendingUp,
  Newspaper,
  Compass,
  Globe,
  RefreshCw,
  ExternalLink,
  Clock,
  ThumbsUp,
  ArrowUpRight,
  CheckCircle2,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useRequireAuth } from '@/components/auth/useRequireAuth';
import { Tr } from '@/components/providers/AppPrefs';

interface IndustryPageClientProps {
  initialArticles: IndustryArticle[];
  roadmaps: CareerTrackRoadmap[];
  apis: PublicApiDescriptor[];
  skillDemand: Array<{ skill: string; count: number; sharePct: number }>;
  catalogCount: number;
  isSampleCatalog: boolean;
}

const TOPICS: Array<'All' | IndustryArticle['topic']> = [
  'All',
  'Career Growth',
  'Interview Prep',
  'Hiring & Market',
  'AI & Tech',
];

export function IndustryPageClient({
  initialArticles,
  roadmaps,
  apis,
  skillDemand,
  catalogCount,
  isSampleCatalog,
}: IndustryPageClientProps) {
  const requireAuth = useRequireAuth();
  const [activeTab, setActiveTab] = useState<'pulse' | 'growth' | 'apis'>('pulse');
  const [articles, setArticles] = useState<IndustryArticle[]>(initialArticles);
  const [selectedTopic, setSelectedTopic] = useState<'All' | IndustryArticle['topic']>('All');
  const [isRefreshingPulse, setIsRefreshingPulse] = useState(false);
  const [visibleCount, setVisibleCount] = useState(12);

  const [publicJobsResult, setPublicJobsResult] = useState<PublicJobsFetchResult | null>(null);
  const [isSyncingJobs, setIsSyncingJobs] = useState(false);

  const recentArticles = useMemo(() => {
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recent = articles.filter((a) => {
      const ts = new Date(a.publishedAt).getTime();
      return !Number.isNaN(ts) && ts >= thirtyDaysAgo;
    });
    return recent.length > 0 ? recent : articles;
  }, [articles]);
  const topicCounts = useMemo(() => {
    const counts = new Map<string, number>([['All', recentArticles.length]]);
    for (const a of recentArticles) counts.set(a.topic, (counts.get(a.topic) || 0) + 1);
    return counts;
  }, [recentArticles]);
  const filteredArticles = useMemo(
    () => selectedTopic === 'All' ? recentArticles : recentArticles.filter(a => a.topic === selectedTopic),
    [recentArticles, selectedTopic]
  );
  const visibleArticles = filteredArticles.slice(0, visibleCount);

  const refreshPulse = useCallback(async () => {
    setIsRefreshingPulse(true);
    try {
      const res = await fetch('/api/industry-growth');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.articles)) setArticles(data.articles);
      }
    } finally {
      setIsRefreshingPulse(false);
    }
  }, []);

  const syncPublicJobs = useCallback(async () => {
    setIsSyncingJobs(true);
    try {
      const res = await fetch('/api/public-jobs');
      if (res.ok) {
        const data: PublicJobsFetchResult = await res.json();
        setPublicJobsResult(data);
      }
    } finally {
      setIsSyncingJobs(false);
    }
  }, []);

  const maxSkillCount = Math.max(...skillDemand.map(s => s.count), 1);

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-ink)] relative">
      

      {/* Page Header */}
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="container-hh py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--color-primary)] mb-1.5">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <Tr k="poweredBy" />
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--color-ink)]">
                <Tr k="industryTitle" />
              </h1>
              <p className="text-body text-[var(--color-ink-secondary)] mt-1.5">
                <Tr k="industrySub" />
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                onClick={refreshPulse}
                loading={isRefreshingPulse}
                leftIcon={<RefreshCw className="h-4 w-4" />}
              >
                <Tr k="refreshPulse" />
              </Button>
              <Link href="/">
                <Button variant="primary" size="sm" rightIcon={<ArrowUpRight className="h-4 w-4" />}>
                  <Tr k="exploreJobs" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="mt-5">
            <Tabs value={activeTab} onValueChange={v => setActiveTab(v as typeof activeTab)}>
              <TabsList className="grid grid-cols-3 w-full sm:w-auto sm:inline-grid">
                <TabsTrigger value="pulse" className="gap-2">
                  <Newspaper className="h-4 w-4" />
                  <span><Tr k="industryPulse" /></span>
                </TabsTrigger>
                <TabsTrigger value="growth" className="gap-2">
                  <TrendingUp className="h-4 w-4" />
                  <span><Tr k="careerGrowth" /></span>
                </TabsTrigger>
                <TabsTrigger value="apis" className="gap-2">
                  <Globe className="h-4 w-4" />
                  <span><Tr k="publicApis" /></span>
                </TabsTrigger>
              </TabsList>

              {/* TAB 1: INDUSTRY PULSE */}
              <TabsContent value="pulse" className="mt-6">
                <div className="flex flex-wrap items-center gap-2 mb-6">
                  {TOPICS.map(topic => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => { setSelectedTopic(topic); setVisibleCount(12); }}
                      aria-pressed={selectedTopic === topic}
                      className={cn(
                        'filter-pill',
                        selectedTopic === topic && 'filter-pill-active'
                      )}
                    >
                      {topic} ({topicCounts.get(topic) || 0})
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {visibleArticles.map((article, idx) => (
                    <motion.a
                      key={article.id}
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.24) }}
                      className="group block h-full"
                    >
                      <Card variant="default" padding="md" hover className="h-full flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <Badge variant={article.source === 'DEV.to' ? 'primary' : 'moss'} size="sm">
                              {article.source}
                            </Badge>
                            <Badge variant="outline" size="sm">
                              {article.topic}
                            </Badge>
                          </div>

                          <h2 className="font-display text-heading-sm text-[var(--color-ink)] group-hover:text-[var(--color-primary)] transition-colors line-clamp-2">
                            {article.title}
                          </h2>
                          {article.summary && (
                            <p className="text-body-sm text-[var(--color-ink-secondary)] mt-2 line-clamp-3">
                              {article.summary}
                            </p>
                          )}
                        </div>

                        <div className="mt-4 pt-3 border-t border-white/[0.07] flex items-center justify-between text-caption text-[#6E6E6E]">
                          <div className="flex items-center gap-3 font-mono">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" />
                              {formatRelativeTime(article.publishedAt)}
                            </span>
                            {typeof article.reactions === 'number' && article.reactions > 0 && (
                              <span className="flex items-center gap-1 text-[var(--color-primary)]">
                                <ThumbsUp className="h-3 w-3" />
                                {article.reactions}
                              </span>
                            )}
                          </div>
                          <ExternalLink className="h-3.5 w-3.5 text-[var(--color-ink-secondary)] group-hover:text-[var(--color-ink)] transition-colors" />
                        </div>
                      </Card>
                    </motion.a>
                  ))}
                </div>
                {filteredArticles.length === 0 && (
                  <p className="text-body text-[var(--color-ink-secondary)] py-10 text-center">
                    No {selectedTopic} stories in the last 30 days yet. Try another topic.
                  </p>
                )}
                {filteredArticles.length > 0 && (
                  <div className="mt-6 flex flex-col items-center gap-3">
                    <p className="text-caption text-[var(--color-ink-secondary)]">
                      Showing {visibleArticles.length} of {filteredArticles.length} stories
                    </p>
                    {visibleCount < filteredArticles.length && (
                      <Button variant="secondary" size="sm" onClick={() => setVisibleCount((c) => c + 12)}>
                        Load more ({filteredArticles.length - visibleCount} remaining)
                      </Button>
                    )}
                  </div>
                )}
              </TabsContent>

              {/* TAB 2: CAREER GROWTH ROADMAPS & SKILL DEMAND */}
              <TabsContent value="growth" className="mt-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Live Skill Demand Column */}
                  <Card variant="elevated" padding="lg" className="lg:col-span-1 h-fit">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5 text-[var(--color-primary)]" />
                        Top In-Demand Skills
                      </CardTitle>
                      <CardDescription>
                        Computed from the {catalogCount} roles in the HireHunt {isSampleCatalog ? 'sample catalog' : 'catalog'} shown in listings
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3.5">
                        {skillDemand.map(item => (
                          <div key={item.skill}>
                            <div className="flex items-center justify-between text-body-sm mb-1">
                              <span className="font-mono text-[var(--color-ink)]">{item.skill}</span>
                              <span className="font-mono text-caption text-[var(--color-primary)] tabular-nums">
                                {item.sharePct}% ({item.count})
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-[var(--color-surface-muted)] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[var(--color-primary)]"
                                style={{ width: `${Math.round((item.count / maxSkillCount) * 100)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Career Track Roadmaps */}
                  <div className="lg:col-span-2 grid grid-cols-1 gap-4">
                    {roadmaps.map(track => (
                      <Card key={track.id} variant="default" padding="lg" hover>
                        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <Compass className="h-4 w-4 text-[var(--color-primary)]" />
                              <span className="text-caption font-mono text-[var(--color-primary)]">
                                {track.targetAudience}
                              </span>
                            </div>
                            <h2 className="font-display text-heading-lg text-[var(--color-ink)]">{track.title}</h2>
                            <p className="text-caption text-[var(--color-ink-secondary)] mt-1 font-mono">{track.growthTrajectory}</p>
                          </div>

                          <div className="text-right">
                            <Badge variant="success" className="font-mono">
                              {track.indiaCompBand}
                            </Badge>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                          <div>
                            <div className="text-caption text-[#6E6E6E] uppercase tracking-wider mb-2">
                              Core Baseline Stack
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {track.coreSkills.map(s => (
                                <Badge key={s} variant="primary" size="sm" className="font-mono">
                                  {s}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          <div>
                            <div className="text-caption text-[#6E6E6E] uppercase tracking-wider mb-2">
                              Next-Level Differentiators
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {track.nextLevelSkills.map(s => (
                                <Badge key={s} variant="moss" size="sm" className="font-mono">
                                  {s}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2.5 border-t border-white/[0.07] pt-4">
                          {track.milestones.map(m => (
                            <div key={m.stage} className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3 text-body-sm">
                              <span className="font-mono text-caption text-[var(--color-primary)] shrink-0 w-24">
                                {m.stage}
                              </span>
                              <span className="text-[var(--color-ink)] flex-1">{m.focus}</span>
                              <span className="text-caption text-[var(--color-ink-secondary)] flex items-center gap-1">
                                <BookOpen className="h-3 w-3 shrink-0" />
                                {m.outcome}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="mt-4 pt-3 border-t border-white/[0.07] flex items-center justify-end">
                          <Link href={track.collectionHref}>
                            <Button variant="secondary" size="sm" rightIcon={<ArrowUpRight className="h-4 w-4" />}>
                              Browse {track.title} Roles
                            </Button>
                          </Link>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              </TabsContent>

              {/* TAB 3: PUBLIC APIS DIRECTORY & LIVE SYNC */}
              <TabsContent value="apis" className="mt-6">
                <Card variant="elevated" padding="lg" className="mb-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <h2 className="font-display text-heading-lg text-[var(--color-ink)]">
                        Integrated Open APIs (public-apis/public-apis)
                      </h2>
                      <p className="text-body-sm text-[var(--color-ink-secondary)] mt-1">
                        Zero-auth HTTPS endpoints for real remote/global engineering roles and career intelligence
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      onClick={syncPublicJobs}
                      loading={isSyncingJobs}
                      leftIcon={<RefreshCw className="h-4 w-4" />}
                    >
                      {isSyncingJobs ? 'Fetching Jobs...' : 'Fetch Public API Jobs'}
                    </Button>
                  </div>

                  {publicJobsResult && (
                    <div className="mt-4 pt-4 border-t border-[var(--color-border)] flex flex-wrap items-center gap-3">
                      {publicJobsResult.sources.map(src => (
                        <Badge key={src.id} variant={src.ok ? 'success' : 'danger'} className="font-mono gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {src.name}: {src.count} jobs ({src.latencyMs}ms)
                        </Badge>
                      ))}
                    </div>
                  )}
                </Card>

                {/* Catalog of Integrated APIs */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                  {apis.map(api => (
                    <Card key={api.id} variant="default" padding="md" hover>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <Badge variant="moss" size="sm">{api.category}</Badge>
                        <span className="font-mono text-[11px] text-[var(--color-primary)]">Auth: {api.auth} · CORS: {api.cors}</span>
                      </div>
                      <h3 className="font-display text-heading-md text-[var(--color-ink)]">{api.name}</h3>
                      <p className="text-body-sm text-[var(--color-ink-secondary)] mt-1.5">{api.description}</p>
                      <div className="mt-4 pt-3 border-t border-white/[0.07] flex items-center justify-between">
                        <span className="font-mono text-[11px] text-[#6E6E6E] truncate max-w-[200px]">
                          {api.endpoint}
                        </span>
                        <a
                          href={api.docsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-caption text-[var(--color-primary)] hover:text-[var(--color-ink)] inline-flex items-center gap-1"
                        >
                          Docs <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </Card>
                  ))}
                </div>

                {/* Live Fetched Public Jobs Preview */}
                {publicJobsResult && publicJobsResult.jobs.length > 0 && (
                  <div>
                    <h3 className="font-display text-heading-lg text-[var(--color-ink)] mb-4">
                      Normalized Roles ({publicJobsResult.jobs.length})
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {publicJobsResult.jobs.slice(0, 12).map((job: Job) => (
                        <Card key={job.id} variant="default" padding="md" hover>
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h4 className="font-display text-heading-sm text-[var(--color-ink)] truncate">{job.title}</h4>
                              <p className="text-body-sm text-[var(--color-ink-secondary)] truncate">{job.company} · {job.location}</p>
                            </div>
                            <Badge variant="primary" size="sm" className="shrink-0">
                              {(job.sourceBoard ?? '').replace(' (Public API)', '')}
                            </Badge>
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-3">
                            {Array.from(new Set(job.techStack)).slice(0, 4).map((t, index) => (
                              <Badge key={`${t}-${index}`} variant="outline" size="sm" className="font-mono">
                                {t}
                              </Badge>
                            ))}
                          </div>
                          <div className="mt-4 flex items-center justify-between text-caption text-[#6E6E6E]">
                            <span className="font-mono">{formatRelativeTime(job.postedAt, new Date(), { dateOnly: job.postedDateClamped })}</span>
                            <a
                              href={job.applyUrl}
                              onClick={(e) => { if (!requireAuth('apply')) e.preventDefault(); }}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[var(--color-primary)] hover:text-[var(--color-ink)] font-medium"
                            >
                              Apply Direct <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </header>
    </div>
  );
}
