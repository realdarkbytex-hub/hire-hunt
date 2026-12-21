'use client';

import { PipelineStage, CatalogMetrics } from '@/types/job';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import {
  Database,
  Layers,
  Zap,
  Filter,
  Clock,
  TrendingUp,
  TrendingDown,
  Server,
  Users,
  Globe,
  BarChart2,
  Activity,
  Shield,
  Briefcase
} from 'lucide-react';
import { motion } from 'motion/react';

interface PipelineViewProps {
  stages: PipelineStage[];
  metrics: CatalogMetrics;
  isLoading?: boolean;
}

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

const INGESTION_SOURCES_TOTAL = 6;

export function PipelineView({ stages, metrics, isLoading = false }: PipelineViewProps) {
  const stageKeys = ['Source Ingest', 'Normalize', 'Enrich & Tag', 'Deduplicate', 'Freshness Check'] as const;

  return (
    <div className="space-y-6">
      {/* Pipeline Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-heading-xl text-text-parchment">Data Pipeline</h2>
          <p className="text-body-sm text-muted-sage mt-1">Real-time ingestion → normalization → enrichment → deduplication → freshness scoring</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="moss" className="gap-1.5">
            <Activity className="h-3 w-3" />
            Live
          </Badge>
          <span className="text-caption text-muted-sage">Last sync: {new Date(metrics.lastSync).toLocaleString()}</span>
        </div>
      </div>

      {/* Pipeline Stages Visualization */}
      <Card variant="elevated" padding="lg">
        <div className="relative">
          {/* Connecting line */}
          <div className="absolute left-10 top-0 bottom-0 w-0.5 bg-accent-moss/30 hidden lg:block" aria-hidden="true" />

          <div className="space-y-8">
            {stageKeys.map((stageName, index) => {
              const stage = stages.find(s => s.name === stageName);
              const Icon = STAGE_ICONS[stageName as keyof typeof STAGE_ICONS];
              const isLast = index === stageKeys.length - 1;
              const status = stage?.status || 'pending';

              const statusColors = {
                pending: 'text-[var(--color-ink-secondary)] bg-[var(--color-surface-muted)] border-[var(--color-border)]',
                running: 'text-[var(--color-primary)] bg-[var(--color-primary-soft)] border-[#C8E2DC] animate-pulse',
                completed: 'text-[var(--color-primary)] bg-[var(--color-primary-soft)] border-[#C8E2DC]',
                error: 'text-[var(--color-danger)] bg-[var(--color-danger-soft)] border-[var(--color-danger-border)]',
              };

              const statusLabels = {
                pending: 'Pending',
                running: 'Running',
                completed: 'Completed',
                error: 'Error',
              };

              return (
                <motion.div
                  key={stageName}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1], delay: index * 0.06 }}
                  className="relative flex items-start gap-4"
                >
                  {/* Stage indicator */}
                  <div className="relative flex-shrink-0 lg:absolute lg:left-0">
                    <div className={cn(
                      'w-20 h-20 rounded-2xl flex items-center justify-center border-2 transition-all duration-normal',
                      statusColors[status]
                    )}>
                      <Icon className="h-10 w-10" aria-hidden="true" />
                    </div>
                    {/* Step number */}
                    <div className="absolute -bottom-2 -right-2 w-6 h-6 rounded-full bg-text-parchment text-bg-obsidian font-mono font-bold text-caption flex items-center justify-center">
                      {index + 1}
                    </div>
                  </div>

                  {/* Stage content */}
                  <div className="flex-1 lg:pl-28 pt-1">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h3 className="font-display text-heading-md text-text-parchment">{stageName}</h3>
                        <p className="text-body-sm text-muted-sage mt-1">{STAGE_DESCRIPTIONS[stageName]}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <Badge variant={status === 'completed' ? 'success' : status === 'running' ? 'warning' : status === 'error' ? 'danger' : 'outline'}>
                          {statusLabels[status]}
                        </Badge>
                        {stage && (
                          <span className="font-mono text-metric text-text-parchment">
                            {stage.count.toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Progress bar for running stages */}
                    {status === 'running' && (
                      <div className="mt-3 h-2 bg-surface-lichen rounded-full overflow-hidden">
                        <div className="h-full bg-yellow-400 rounded-full animate-pulse" style={{ width: '60%' }} />
                      </div>
                    )}

                    {/* Stage stats */}
                    {stage && stage.duration && (
                      <p className="mt-2 text-caption text-muted-sage">
                        Completed in {stage.duration.toFixed(0)}ms · Last run: {new Date(stage.lastRun).toLocaleTimeString()}
                      </p>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Catalog Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Roles"
          value={metrics.totalJobs.toLocaleString()}
          icon={Briefcase}
          trend={{ value: metrics.dailyAdded, label: 'added today' }}
          trendUp
        />
        <MetricCard
          title="Active Sources"
          value={metrics.activeSources}
          icon={Server}
          subtitle={`${metrics.activeSources} of ${INGESTION_SOURCES_TOTAL} enabled`}
        />
        <MetricCard
          title="Daily Added"
          value={metrics.dailyAdded}
          icon={TrendingUp}
          trend={{ value: metrics.dailyAdded, label: 'today' }}
          trendUp
        />
        <MetricCard
          title="Daily Closed"
          value={metrics.dailyClosed}
          icon={TrendingDown}
          trend={{ value: metrics.dailyClosed, label: 'today' }}
          trendDown
        />
      </div>

      {/* Detailed Metrics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* By Specialization */}
        <Card variant="default" padding="md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart2 className="h-5 w-5" />
              By Specialization
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(metrics.bySpecialization)
                .sort(([, a], [, b]) => b - a)
                .map(([spec, count]) => (
                  <MetricRow key={spec} label={spec} value={count} total={metrics.totalJobs} />
                ))}
            </div>
          </CardContent>
        </Card>

        {/* By Experience Level */}
        <Card variant="default" padding="md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              By Experience
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(metrics.byExperienceLevel)
                .sort(([, a], [, b]) => b - a)
                .map(([level, count]) => (
                  <MetricRow key={level} label={level} value={count} total={metrics.totalJobs} />
                ))}
            </div>
          </CardContent>
        </Card>

        {/* By Work Mode */}
        <Card variant="default" padding="md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              By Work Mode
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(metrics.byWorkMode)
                .sort(([, a], [, b]) => b - a)
                .map(([mode, count]) => (
                  <MetricRow key={mode} label={mode} value={count} total={metrics.totalJobs} />
                ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Ghost Risk Distribution */}
      <Card variant="default" padding="md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Posting Reality Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            {Object.entries(metrics.ghostRiskDistribution).map(([level, count]) => (
              <div key={level} className="text-center p-4 bg-surface-lichen rounded-xl">
                <div className="font-mono text-metric-lg text-text-parchment">{count}</div>
                <div className="text-caption text-muted-sage mt-1 capitalize">{level}</div>
                <div className="mt-2 h-2 bg-surface-pine rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${metrics.totalJobs > 0 ? (count / metrics.totalJobs) * 100 : 0}%`,
                      backgroundColor: level === 'verified' ? '#22c55e' : level === 'likely' ? '#eab308' : '#ef4444',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  subtitle?: string;
  trend?: { value: number; label: string };
  trendUp?: boolean;
  trendDown?: boolean;
}

function MetricCard({ title, value, icon: Icon, subtitle, trend, trendUp, trendDown }: MetricCardProps) {
  return (
    <Card variant="default" padding="md" className="text-center">
      <Icon className="h-6 w-6 text-muted-sage mx-auto mb-2" aria-hidden="true" />
      <div className="font-mono text-metric-lg text-text-parchment">{value}</div>
      <div className="text-caption text-muted-sage mt-1">{title}</div>
      {subtitle && <div className="text-caption text-muted-sage mt-1">{subtitle}</div>}
      {trend && (
        <div className={cn(
          'mt-2 flex items-center justify-center gap-1 text-caption font-medium',
          trendUp ? 'text-blue-400' : trendDown ? 'text-violet-400' : 'text-[var(--color-ink-secondary)]'
        )}>
          {trendUp && <TrendingUp className="h-3 w-3" />}
          {trendDown && <TrendingDown className="h-3 w-3" />}
          <span>+{trend.value} {trend.label}</span>
        </div>
      )}
    </Card>
  );
}

interface MetricRowProps {
  label: string;
  value: number;
  total: number;
}

function MetricRow({ label, value, total }: MetricRowProps) {
  const percentage = total > 0 ? (value / total) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="text-body-sm text-text-parchment min-w-[140px] capitalize">{label.replace(/-/g, ' ')}</div>
      <div className="flex-1 h-2 bg-surface-lichen rounded-full overflow-hidden">
        <div
          className="h-full bg-accent-moss rounded-full transition-all duration-500"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <div className="font-mono text-metric text-text-parchment w-16 text-right">{value}</div>
    </div>
  );
}