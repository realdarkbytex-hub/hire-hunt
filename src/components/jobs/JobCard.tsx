'use client';

import { memo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bookmark,
  MapPin,
  Clock,
  Globe,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import { Job, WorkMode } from '@/types/job';
import { formatSalary } from '@/lib/jobs/salary';
import {
  formatRelativeTime,
  getExperienceLabel,
  cn,
} from '@/lib/utils';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { useUserSkills } from '@/lib/user-skills';
import { computeKeywordFitScore } from '@/lib/ai-fallback';
import { FitRing } from './FitRing';
import { companySlug } from '@/lib/phase5';
import { fresherBadge } from '@/lib/prefs';
import { usePrefs } from '@/components/providers/AppPrefs';
import { ApplyButton, ShareButton } from './JobActions';
import { CompanyLogo } from './CompanyLogo';
import { useRequireAuth } from '@/components/auth/useRequireAuth';
import { cleanJobTitle, formatLocationWorkMode } from '@/lib/jobs/display-title';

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

function renderWorkModeIcon(mode: WorkMode) {
  if (mode === 'remote') return <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  if (mode === 'hybrid') return <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  return <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
}

export const JobCard = memo(function JobCard({
  job,
  onSave,
  onViewDetails,
  isSaved = false,
  compact = false,
  className,
  style,
}: JobCardProps) {
  const router = useRouter();
  const [popKey, setPopKey] = useState(0);
  const fulfilled = isJobFulfilled(job);
  const salary = formatSalary(job);
  const { skills: userSkills } = useUserSkills();
  const fit = userSkills.length ? computeKeywordFitScore(job, { education: '', skills: userSkills }) : null;
  const { tr, trf } = usePrefs();
  const badge = fresherBadge(job);
  const displayTitle = cleanJobTitle(job.title);

  const requireAuth = useRequireAuth();
  const handleSave = (e: React.MouseEvent) => {
    if (!requireAuth('save')) { e.preventDefault(); e.stopPropagation(); return; }
    e.stopPropagation();
    e.preventDefault();
    setPopKey((k) => k + 1);
    onSave?.(job);
  };

  const handleCardOpen = () => {
    if (fulfilled) {
      router.push(`/jobs/${job.slug}`);
      return;
    }
    if (onViewDetails) {
      onViewDetails(job);
    } else {
      router.push(`/jobs/${job.slug}`);
    }
  };

  return (
    <article
      style={style}
      onClick={handleCardOpen}
      className={cn(
        'group flex h-full flex-col rounded-[var(--radius-lg)] hh-glass-card cursor-pointer',
        !fulfilled && 'hh-job-card',
        fulfilled && 'bg-[var(--color-surface-muted)] opacity-85',
        compact ? 'p-6' : 'p-6 sm:p-7',
        className
      )}
    >
      <div className="flex flex-1 items-start gap-3.5 sm:gap-4">
        {/* Company logo (favicon) with initials fallback */}
        <CompanyLogo
          company={job.company}
          applyUrl={job.applyUrl}
          sourceUrl={job.sourceUrl}
          className={compact ? 'w-10 h-10 text-[13px]' : 'w-11 h-11 sm:w-12 sm:h-12 text-[14px]'}
        />

        {/* Main Content */}
        <div className="flex flex-1 flex-col min-w-0">
          {/* Top Row: Title + Company + Save */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 title={displayTitle !== job.title ? `Listed as: ${job.title}` : undefined} className="font-display line-clamp-2 min-h-[2.6em] text-[20px] sm:text-[23px] font-semibold text-[var(--color-ink)] leading-snug group-hover:text-[var(--color-primary)] transition-colors">
                  <Link
                    href={`/jobs/${job.slug}`}
                    onClick={(e) => {
                      if (!fulfilled && onViewDetails) {
                        e.preventDefault();
                        e.stopPropagation();
                        onViewDetails(job);
                      } else {
                        e.stopPropagation();
                      }
                    }}
                    className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] rounded"
                  >
                    {displayTitle}
                  </Link>
                </h3>
                {fulfilled && (
                  <span className="inline-flex items-center rounded-full bg-[var(--color-danger-soft)] border border-[var(--color-danger-border)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-danger)]">
                    Closed
                  </span>
                )}
              </div>
              <p className="text-[14px] font-medium text-[var(--color-ink-secondary)] mt-0.5 truncate">
                <Link href={`/companies/${companySlug(job.company)}`} onClick={(e) => e.stopPropagation()} className="hover:text-[var(--color-primary)] hover:underline">{job.company}</Link>
              </p>
            </div>

            {fit && <span className="flex w-11 shrink-0 flex-col items-center gap-1 self-start pt-0.5"><FitRing score={fit.fitScore} size={34} /><span className="whitespace-nowrap text-center text-[10px] font-semibold leading-none text-[var(--color-ink-secondary)]">{tr('aiFit')}</span></span>}
            {/* Save Button (44x44px touch target) */}
            {onSave && (
              <button
                type="button"
                onClick={handleSave}
                aria-label={isSaved ? trf('removeSavedJob', { title: job.title }) : trf('saveJob', { title: job.title })}
                aria-pressed={isSaved}
                className={cn(
                  'shrink-0 inline-flex items-center justify-center w-11 h-11 -mt-1.5 -mr-1.5 rounded-[8px] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]',
                  isSaved
                    ? 'text-[var(--color-primary)] bg-[var(--color-primary-soft)]'
                    : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)]'
                )}
              >
                <Bookmark
                  key={popKey}
                  className={cn(
                    'h-[18px] w-[18px]',
                    isSaved && 'fill-current',
                    popKey > 0 && 'animate-save-pop'
                  )}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>

          {/* One-line meta: salary · city · experience */}
          <p className="mt-2 mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] text-[var(--color-ink-secondary)]">
            <span className="font-semibold text-[var(--color-ink)] tabular-nums">{salary.label}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">{renderWorkModeIcon(job.workMode)}{formatLocationWorkMode(job.location, job.workMode ? tr(job.workMode === 'remote' ? 'remote' : job.workMode === 'hybrid' ? 'hybrid' : 'onsite') : '')}</span>
            <span aria-hidden="true">·</span>
            <span>{job.experienceLevel === 'internship' ? tr('internship') : job.experienceLevel === 'fresher' ? tr('fresherYr') : job.experienceLevel === 'junior' ? tr('juniorYrs') : job.experienceLevel === 'senior' ? tr('seniorYrs') : getExperienceLabel(job.experienceLevel)}</span>
            {badge && <span className="text-[var(--color-emerald-primary)] font-medium">{tr(badge)}</span>}
          </p>

          {/* Skills (max 3 for quick scan) */}
          {!compact && job.techStack && job.techStack.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {Array.from(new Set(job.techStack.map((t) => t.trim()).filter(Boolean)))
                .slice(0, 3)
                .map((tech) => (
                  <span
                    key={tech}
                    className="hh-skill-chip inline-flex items-center rounded-full bg-[var(--color-bg)] border border-[var(--color-border)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--color-ink-secondary)]"
                  >
                    {tech}
                  </span>
                ))}
            </div>
          )}

          {/* Footer Row: Source + Posted + Single Clear Apply Action */}
          <div className="mt-auto pt-2.5 border-t border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[var(--color-ink-secondary)]">
              <span className="inline-flex items-center gap-1 font-normal text-[var(--color-ink-secondary)]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-emerald-mid)] shrink-0" aria-hidden="true" />
                {job.isSample ? tr('sampleCatalog') : `${tr('verifiedSource')}${job.sourceBoard ? ` · ${job.sourceBoard}` : ''}`}
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {tr('posted')} {formatRelativeTime(job.postedAt, new Date(), { dateOnly: job.postedDateClamped })}
              </span>
              {job.category && (
                <span className="inline-flex items-center rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 font-medium">
                  {job.category}
                </span>
              )}
              {job.isSnippet && <span>{tr('summaryOnly')}</span>}
            </div>

            <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
              {fulfilled ? (
                <Link
                  href={`/jobs/${job.slug}`}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 rounded-full text-[13px] font-medium border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-emerald-mid)] transition-colors"
                >
                  {tr('viewSimilar')}
                </Link>
              ) : job.applyUrl ? (
                <>
                  <ShareButton job={job} />
                  <ApplyButton job={job} />
                </>
              ) : (
                <span className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-full text-[12px] font-medium border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-ink-secondary)]">
                  Apply link not available
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
});

export function JobCardSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-lg)] hh-glass-card',
        compact ? 'p-6' : 'p-6 sm:p-7'
      )}
      aria-hidden="true"
    >
      <div className="flex flex-1 items-start gap-3.5 sm:gap-4">
        <div className="skeleton w-11 h-11 sm:w-12 sm:h-12 rounded-[10px] shrink-0" />
        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="skeleton h-5 w-3/5 max-w-[260px]" />
              <div className="skeleton h-4 w-2/5 max-w-[160px]" />
            </div>
            <div className="skeleton w-9 h-9 rounded-[8px] shrink-0" />
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="skeleton h-6 w-32 rounded-full" />
            <div className="skeleton h-6 w-24 rounded-full" />
            <div className="skeleton h-6 w-28 rounded-full" />
          </div>
          <div className="pt-3 mt-1 border-t border-[var(--color-border)] flex items-center justify-between gap-3">
            <div className="skeleton h-4 w-44" />
            <div className="skeleton h-11 w-28 rounded-[10px]" />
          </div>
        </div>
      </div>
    </div>
  );
}
