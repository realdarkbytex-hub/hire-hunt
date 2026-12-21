'use client';

import { Job, WorkMode, GhostRiskLevel } from '@/types/job';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatRelativeTime, getWorkModeLabel, getExperienceLabel, getSpecializationLabel, cn } from '@/lib/utils';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { computeKeywordFitScore } from '@/lib/ai-fallback';
import { Bookmark, ExternalLink, Zap, Globe, Building2, MapPin, Calendar, Link2, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { SpotlightGlassCard, GlassCard, ShimmerButton } from '@/components/ui/ShineEffects';

export interface CardFitInfo {
  fitScore: number;
  reason: string;
  source: 'ai' | 'fallback';
}

interface JobCardProps {
  job: Job;
  onSave?: (job: Job) => void;
  onQuickMatch?: (job: Job) => void;
  onViewDetails?: (job: Job) => void;
  isSaved?: boolean;
  compact?: boolean;
  fitInfo?: CardFitInfo;
  isFitLoading?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export function JobCard({
  job,
  onSave,
  onQuickMatch,
  onViewDetails,
  isSaved = false,
  compact = false,
  fitInfo,
  isFitLoading = false,
  className,
  style
}: JobCardProps) {
  const router = useRouter();
  const fulfilled = isJobFulfilled(job);
  const keywordFit = computeKeywordFitScore(job);
  const resolvedFit: CardFitInfo = fitInfo ?? {
    fitScore: keywordFit.fitScore,
    reason: keywordFit.reason,
    source: 'fallback',
  };

  const openJobFulfilledOrDetails = () => {
    if (fulfilled) {
      router.push(`/jobs/${job.slug}`);
      return;
    }
    onViewDetails?.(job);
  };

  const ghostRiskColors: Record<GhostRiskLevel, 'success' | 'warning' | 'danger'> = {
    verified: 'success',
    likely: 'warning',
    stale: 'danger',
  };

  const renderWorkModeIcon = (mode: WorkMode) => {
    if (mode === 'remote') return <Globe className="h-3.5 w-3.5" aria-hidden="true" />;
    if (mode === 'hybrid') return <Building2 className="h-3.5 w-3.5" aria-hidden="true" />;
    return <MapPin className="h-3.5 w-3.5" aria-hidden="true" />;
  };

  const uniqueTechStack = Array.from(new Set(job.techStack.map(t => t.trim()).filter(Boolean)));
  const uniqueSpecializations = Array.from(new Set(job.specialization.map(s => s.trim()).filter(Boolean)));

  if (compact) {
    return (
      <GlassCard
        variant="default"
        hover
        onClick={openJobFulfilledOrDetails}
        className={cn(
          'group cursor-pointer',
          fulfilled && 'opacity-60 grayscale-[40%]',
          className
        )}
        style={style}
        padding="sm"
      >
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-heading-sm text-text-parchment truncate pr-2">
                  {job.title}
                </h3>
                <p className="text-body-sm text-muted-sage truncate">{job.company}</p>
              </div>
              {fulfilled ? (
                <span
                  className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold text-white shrink-0"
                  style={{ background: 'linear-gradient(90deg, #5A3B8C 0%, #8B7CC7 100%)' }}
                >
                  Filled
                </span>
              ) : (
                <Badge variant={ghostRiskColors[job.ghostRiskLevel]} size="sm" dot>
                  {job.ghostRiskLevel === 'verified' ? 'Fresh' : job.ghostRiskLevel === 'likely' ? 'Active' : 'Stale'}
                </Badge>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5 items-center">
              {!fulfilled && (
                isFitLoading ? (
                  <span
                    className="inline-flex h-5 w-16 animate-pulse rounded-full bg-[#5A3B8C]/40"
                    aria-label="Calculating AI fit"
                  />
                ) : (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold text-white"
                    style={{ backgroundColor: '#2A1E4D', border: '1px solid #8B7CC7' }}
                  >
                    <span>Fit {resolvedFit.fitScore}%</span>
                    {resolvedFit.source === 'ai' && (
                      <span
                        className="rounded px-1 text-[0.6rem] uppercase text-white"
                        style={{ backgroundColor: '#5A3B8C' }}
                      >
                        AI
                      </span>
                    )}
                  </span>
                )
              )}
              <Badge variant="moss" size="sm">{getWorkModeLabel(job.workMode)}</Badge>
              <Badge variant="outline" size="sm">{getExperienceLabel(job.experienceLevel)}</Badge>
              {Array.from(new Set(job.specialization.map(s => s.trim()).filter(Boolean))).slice(0, 2).map((spec, index) => (
                <Badge key={`${spec}-${index}`} variant="outline" size="sm">{getSpecializationLabel(spec)}</Badge>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-3 text-caption text-muted-sage">
              <span className="flex items-center gap-1">
                <span className="font-mono">{formatRelativeTime(job.postedAt)}</span>
              </span>
              <span className="flex items-center gap-1 font-mono">{job.location}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onSave?.(job)}
              aria-label={isSaved ? 'Remove from saved' : 'Save job'}
              className={cn(isSaved && 'text-blue-400')}
            >
              <Bookmark className={cn('h-5 w-5', isSaved && 'fill-current')} />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => onQuickMatch?.(job)} aria-label="Quick match">
              <Zap className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={openJobFulfilledOrDetails} aria-label="View details">
              <ExternalLink className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </GlassCard>
    );
  }

  return (
    <SpotlightGlassCard
      hoverable={!fulfilled}
      onClick={fulfilled ? openJobFulfilledOrDetails : undefined}
      className={cn(
        'group relative transition-all duration-300 ease-out hover:-translate-y-0.5 p-5',
        fulfilled && 'opacity-60 grayscale-[40%] cursor-pointer hover:translate-y-0',
        className
      )}
      style={style}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-display text-heading-md text-text-parchment truncate pr-2">
                {job.title}
              </h3>
              <p className="text-body text-muted-sage truncate mt-0.5">{job.company}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {fulfilled ? (
                <span
                  className="inline-flex items-center rounded-full px-3 py-0.5 text-xs font-semibold text-white whitespace-nowrap"
                  style={{ background: 'linear-gradient(90deg, #5A3B8C 0%, #8B7CC7 100%)' }}
                >
                  Filled
                </span>
              ) : (
                <>
                  {isFitLoading ? (
                    <span
                      className="inline-flex h-6 w-20 animate-pulse rounded-full bg-[#5A3B8C]/40"
                      aria-label="Calculating AI fit"
                    />
                  ) : (
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold text-white whitespace-nowrap"
                      style={{ backgroundColor: '#2A1E4D', border: '1px solid #8B7CC7' }}
                    >
                      <Sparkles className="h-3 w-3 text-[#8B7CC7]" aria-hidden="true" />
                      <span className="font-mono tabular-nums">Fit {resolvedFit.fitScore}%</span>
                      {resolvedFit.source === 'ai' && (
                        <span
                          className="rounded px-1 text-[0.625rem] font-bold uppercase text-white"
                          style={{ backgroundColor: '#5A3B8C' }}
                        >
                          AI
                        </span>
                      )}
                    </span>
                  )}
                  <Badge
                    variant={ghostRiskColors[job.ghostRiskLevel]}
                    dot
                    className="whitespace-nowrap"
                  >
                    {job.ghostRiskLevel === 'verified' ? 'Verified Fresh' : job.ghostRiskLevel === 'likely' ? 'Likely Active' : 'Stale Warning'}
                  </Badge>
                </>
              )}
              {job.salaryRange && (
                <Badge variant="success" dot className="whitespace-nowrap font-mono tabular-nums">
                  ₹{Math.round(job.salaryRange.min / 100000)}L–{Math.round(job.salaryRange.max / 100000)}L
                </Badge>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Badge variant="moss" className="gap-1.5">
              {renderWorkModeIcon(job.workMode)}
              {getWorkModeLabel(job.workMode)}
            </Badge>
            <Badge variant="outline">{getExperienceLabel(job.experienceLevel)}</Badge>
            {job.isRemoteIndia && (
              <Badge variant="info" className="gap-1.5">
                <MapPin className="h-3 w-3" aria-hidden="true" />
                Remote India
              </Badge>
            )}
            {uniqueSpecializations.map((spec, index) => (
              <Badge key={`${spec}-${index}`} variant="outline">{getSpecializationLabel(spec)}</Badge>
            ))}
          </div>

          <p className="text-body-sm text-text-parchment/80 clamp-2 mb-3">
            {job.description}
          </p>

          {!fulfilled && (
            <div
              className="mb-3 rounded-lg border px-3 py-1.5 text-xs flex items-center gap-2"
              style={{ backgroundColor: '#2A1E4D', borderColor: '#3A3A52', color: '#C9C2E3' }}
            >
              {isFitLoading ? (
                <div className="h-3.5 w-3/4 animate-pulse rounded bg-[#5A3B8C]/40" />
              ) : (
                <>
                  {resolvedFit.source === 'ai' && (
                    <span
                      className="rounded px-1.5 py-0.5 text-[0.625rem] font-semibold uppercase text-white shrink-0"
                      style={{ backgroundColor: '#5A3B8C' }}
                    >
                      AI
                    </span>
                  )}
                  <span className="truncate">{resolvedFit.reason}</span>
                </>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-1.5 mb-3" role="list" aria-label="Tech stack">
            {uniqueTechStack.slice(0, 6).map((tech) => (
              <Badge key={tech} variant="outline" size="sm" className="font-mono">
                {tech}
              </Badge>
            ))}
            {uniqueTechStack.length > 6 && (
              <Badge variant="outline" size="sm" className="text-muted-sage">
                +{uniqueTechStack.length - 6} more
              </Badge>
            )}
          </div>

          <div className="flex items-center justify-between text-caption text-muted-sage">
            <span className="flex items-center gap-1.5 font-mono tabular-nums">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {formatRelativeTime(job.postedAt)}
            </span>
            <span className="flex items-center gap-1.5 font-mono">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {job.location}
            </span>
            <span className="flex items-center gap-1.5 font-mono">
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              {job.sourceBoard}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onSave?.(job)}
            aria-label={isSaved ? 'Remove from saved' : 'Save job'}
            leftIcon={<Bookmark className={cn('h-4 w-4', isSaved && 'fill-current text-blue-400')} />}
            className={cn(
              'transition-colors',
              isSaved ? 'text-blue-300 border-[#2F6BFF]/45 bg-[#2F6BFF]/15' : 'text-white'
            )}
          >
            {isSaved ? 'Saved' : 'Save'}
          </Button>

          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Zap className="h-4 w-4" />}
              onClick={() => onQuickMatch?.(job)}
              className="hidden sm:inline-flex whitespace-nowrap"
            >
              Quick Match
            </Button>
            <ShimmerButton
              size="sm"
              onClick={openJobFulfilledOrDetails}
              leftIcon={<ExternalLink className="h-4 w-4" />}
              className="hidden sm:inline-flex whitespace-nowrap"
            >
              View Details
            </ShimmerButton>
            <ShimmerButton
              size="sm"
              onClick={openJobFulfilledOrDetails}
              leftIcon={<ExternalLink className="h-4 w-4" />}
              className="sm:hidden w-full whitespace-nowrap"
            >
              View Details
            </ShimmerButton>
          </div>
        </div>
      </div>
    </SpotlightGlassCard>
  );
}

export function JobCardSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <GlassCard variant="default" padding={compact ? 'sm' : 'md'} className="animate-pulse">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <div className="h-6 w-3/4 bg-surface-lichen rounded" />
              <div className="h-4 w-1/2 bg-surface-lichen rounded mt-1" />
            </div>
            <div className="h-5 w-24 bg-surface-lichen rounded-full shrink-0" />
          </div>
          <div className="flex flex-wrap gap-2 mb-3">
            <div className="h-5 w-20 bg-surface-lichen rounded-full" />
            <div className="h-5 w-24 bg-surface-lichen rounded-full" />
            <div className="h-5 w-20 bg-surface-lichen rounded-full" />
          </div>
          <div className="h-4 w-full bg-surface-lichen rounded mb-2" />
          <div className="h-4 w-5/6 bg-surface-lichen rounded mb-2" />
          <div className="flex flex-wrap gap-1.5 mb-3">
            <div className="h-5 w-16 bg-surface-lichen rounded-full" />
            <div className="h-5 w-20 bg-surface-lichen rounded-full" />
            <div className="h-5 w-16 bg-surface-lichen rounded-full" />
            <div className="h-5 w-20 bg-surface-lichen rounded-full" />
            <div className="h-5 w-16 bg-surface-lichen rounded-full" />
          </div>
          <div className="flex items-center justify-between">
            <div className="h-4 w-28 bg-surface-lichen rounded" />
            <div className="h-4 w-24 bg-surface-lichen rounded" />
            <div className="h-4 w-28 bg-surface-lichen rounded" />
          </div>
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          <div className="h-10 w-10 bg-surface-lichen rounded-lg" />
          <div className="flex items-center gap-2">
            <div className="h-8 w-24 bg-surface-lichen rounded-lg" />
            <div className="h-8 w-20 bg-surface-lichen rounded-lg" />
          </div>
        </div>
      </div>
    </GlassCard>
  );
}