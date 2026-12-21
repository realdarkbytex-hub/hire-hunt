'use client';

import { PipelineStage, CatalogMetrics } from '@/types/job';
import { IngestionSource, computeCatalogMetrics } from '@/lib/jobs/ingestion';
import { PipelineView } from '@/components/jobs/PipelineView';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import {
  RefreshCw,
  Database,
  Layers,
  Zap,
  Filter,
  Clock,
  Server,
  Activity,
  CheckCircle,
  AlertCircle,
  Loader2,
  ExternalLink
} from 'lucide-react';
import { useState, useCallback, useEffect } from 'react';

interface PipelinePageClientProps {
  initialStages: PipelineStage[];
  initialMetrics: CatalogMetrics;
  sources: IngestionSource[];
  allJobs: any[];
}

export function PipelinePageClient({
  initialStages,
  initialMetrics,
  sources,
  allJobs
}: PipelinePageClientProps) {
  const [stages, setStages] = useState<PipelineStage[]>(initialStages);
  const [metrics, setMetrics] = useState<CatalogMetrics>(initialMetrics);
  const [isRunning, setIsRunning] = useState(false);
  const [lastRun, setLastRun] = useState<Date>(new Date());
  const [autoRefresh, setAutoRefresh] = useState(false);

  const runPipeline = useCallback(async () => {
    setIsRunning(true);
    // Simulate pipeline run
    const newStages = initialStages.map((stage, index) => ({
      ...stage,
      status: 'pending' as const,
    }));
    setStages(newStages);

    // Simulate each stage
    for (let i = 0; i < newStages.length; i++) {
      const stage = { ...newStages[i], status: 'running' as const };
      setStages(prev => prev.map((s, idx) => idx === i ? stage : s));

      // Simulate work
      await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 500));

      const completedStage = {
        ...stage,
        status: 'completed' as const,
        count: Math.floor(Math.random() * 50) + 100,
        lastRun: new Date().toISOString(),
        duration: Math.floor(Math.random() * 200) + 50,
      };
      setStages(prev => prev.map((s, idx) => idx === i ? completedStage : s));
    }

    // Update metrics
    const newMetrics = computeCatalogMetrics(allJobs);
    setMetrics(newMetrics);
    setLastRun(new Date());
    setIsRunning(false);
  }, [initialStages, allJobs]);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(runPipeline, 30000);
    return () => clearInterval(interval);
  }, [autoRefresh, runPipeline]);

  const STAGE_ICONS = {
    'Source Ingest': Database,
    'Normalize': Layers,
    'Enrich & Tag': Zap,
    'Deduplicate': Filter,
    'Freshness Check': Clock,
  };

  const STAGE_DESCRIPTIONS: Record<string, string> = {
    'Source Ingest': 'Fetching jobs from career pages, job boards, and APIs',
    'Normalize': 'Converting raw data to unified Job schema',
    'Enrich & Tag': 'Adding skill tags, company types, ghost risk scores',
    'Deduplicate': 'Removing duplicate listings across sources',
    'Freshness Check': 'Scoring recency and detecting stale postings',
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="container-hh py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--color-ink)]">Live Data Pipeline</h1>
              <p className="text-body text-[var(--color-ink-secondary)] mt-1.5">Real-time ingestion → normalization → enrichment → deduplication → freshness scoring</p>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={autoRefresh ? 'success' : 'outline'} className="gap-1.5">
                <Activity className="h-3 w-3" />
                {autoRefresh ? 'Auto-refresh ON' : 'Auto-refresh OFF'}
              </Badge>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setAutoRefresh(!autoRefresh)}
                leftIcon={autoRefresh ? <Activity className="h-4 w-4" /> : <Activity className="h-4 w-4" />}
              >
                {autoRefresh ? 'Disable' : 'Enable'} Auto
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={runPipeline}
                disabled={isRunning}
                leftIcon={isRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              >
                {isRunning ? 'Running...' : 'Run Pipeline'}
              </Button>
            </div>
          </div>

          {/* Last run timestamp */}
          <div className="mt-4 flex items-center gap-4 text-caption text-muted-sage">
            <span className="flex items-center gap-1">
              <Activity className="h-3 w-3" />
              Last run: {lastRun.toLocaleString()}
            </span>
            <span className="flex items-center gap-1">
              <Server className="h-3 w-3" />
              {sources.filter(s => s.enabled).length} active sources
            </span>
            <span className="flex items-center gap-1">
              <Database className="h-3 w-3" />
              {metrics.totalJobs} total roles
            </span>
          </div>
        </div>
      </header>

      <main className="container-hh py-8 pb-16">
        {/* Pipeline Visualization */}
        <PipelineView
          stages={stages}
          metrics={metrics}
          isLoading={isRunning}
        />

        {/* Sources Detail */}
        <section className="mt-12">
          <h2 className="font-display text-heading-lg text-text-parchment mb-6">Ingestion Sources</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sources.map(source => (
              <Card key={source.id} variant="default" padding="md" hover>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center',
                      source.enabled ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[#C8E2DC]' : 'bg-[var(--color-surface-muted)] text-[var(--color-ink-secondary)]'
                    )}>
                      <Database className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-display text-heading-sm text-text-parchment">{source.name}</h3>
                      <p className="text-caption text-muted-sage">{source.type} · {source.url}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant={source.enabled ? 'success' : 'outline'} className="gap-1">
                      {source.enabled ? (
                        <>
                          <CheckCircle className="h-3 w-3" />
                          Active
                        </>
                      ) : (
                        <>
                          <AlertCircle className="h-3 w-3" />
                          Disabled
                        </>
                      )}
                    </Badge>
                    <div className="font-mono text-metric text-text-parchment mt-1">{source.jobCount} jobs</div>
                    {source.lastFetched && (
                      <div className="text-caption text-muted-sage mt-1">
                        Last: {new Date(source.lastFetched).toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Raw Metrics */}
        <section className="mt-12">
          <h2 className="font-display text-heading-lg text-text-parchment mb-6">Catalog Metrics Detail</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* By Specialization */}
            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>By Specialization</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(metrics.bySpecialization)
                    .sort(([, a], [, b]) => b - a)
                    .map(([spec, count]) => (
                      <div key={spec} className="flex items-center justify-between">
                        <span className="text-body text-text-parchment capitalize">{spec.replace(/-/g, ' ')}</span>
                        <div className="flex items-center gap-3">
                          <div className="w-32 h-2 bg-surface-lichen rounded-full overflow-hidden">
                            <div
                              className="h-full bg-accent-moss rounded-full"
                              style={{ width: `${metrics.totalJobs > 0 ? (count / metrics.totalJobs) * 100 : 0}%` }}
                            />
                          </div>
                          <span className="font-mono text-metric text-text-parchment w-12 text-right">{count}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>

            {/* By Experience Level */}
            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>By Experience Level</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(metrics.byExperienceLevel)
                    .sort(([, a], [, b]) => b - a)
                    .map(([level, count]) => (
                      <div key={level} className="flex items-center justify-between">
                        <span className="text-body text-text-parchment capitalize">{level}</span>
                        <div className="flex items-center gap-3">
                          <div className="w-32 h-2 bg-surface-lichen rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[var(--color-accent)] rounded-full"
                              style={{ width: `${metrics.totalJobs > 0 ? (count / metrics.totalJobs) * 100 : 0}%` }}
                            />
                          </div>
                          <span className="font-mono text-metric text-text-parchment w-12 text-right">{count}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>

            {/* By Work Mode */}
            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>By Work Mode</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(metrics.byWorkMode)
                    .sort(([, a], [, b]) => b - a)
                    .map(([mode, count]) => (
                      <div key={mode} className="flex items-center justify-between">
                        <span className="text-body text-text-parchment capitalize">{mode}</span>
                        <div className="flex items-center gap-3">
                          <div className="w-32 h-2 bg-surface-lichen rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[var(--color-primary)] rounded-full"
                              style={{ width: `${metrics.totalJobs > 0 ? (count / metrics.totalJobs) * 100 : 0}%` }}
                            />
                          </div>
                          <span className="font-mono text-metric text-text-parchment w-12 text-right">{count}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>

            {/* By Location (Top 10) */}
            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>Top Locations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(metrics.byLocation)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 10)
                    .map(([location, count]) => (
                      <div key={location} className="flex items-center justify-between">
                        <span className="text-body text-text-parchment truncate max-w-[200px]">{location}</span>
                        <div className="flex items-center gap-3">
                          <div className="w-32 h-2 bg-surface-lichen rounded-full overflow-hidden">
                            <div
                              className="h-full bg-green-500 rounded-full"
                              style={{ width: `${metrics.totalJobs > 0 ? (count / metrics.totalJobs) * 100 : 0}%` }}
                            />
                          </div>
                          <span className="font-mono text-metric text-text-parchment w-12 text-right">{count}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
    </div>
  );
}