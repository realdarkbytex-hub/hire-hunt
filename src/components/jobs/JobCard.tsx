'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bookmark,
  MapPin,
  Clock,
  Globe,
  Building2,
  Briefcase,
  CheckCircle2,
  ArrowRight,
  IndianRupee,
} from 'lucide-react';
import { Job, WorkMode } from '@/types/job';
import {
  formatRelativeTime,
  getWorkModeLabel,
  getExperienceLabel,
  cn,
} from '@/lib/utils';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { useUserSkills } from '@/lib/user-skills';
import { computeKeywordFitScore } from '@/lib/ai-fallback';
import { FitRing } from './AiPanel';
import { companySlug } from '@/lib/phase5';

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

function getCompanyInitials(company: string): string {
  const words = company.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'CO';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function formatSalaryINR(job: Job): { label: string; isDisclosed: boolean; isEstimate: boolean } {
  if (!job.salaryRange || (!job.salaryRange.min && !job.salaryRange.max)) {
    return { label: 'Salary not disclosed', isDisclosed: false, isEstimate: false };
  }
  const { min, max, currency = 'INR' } = job.salaryRange;
  const symbol = currency === 'INR' ? '₹' : `${currency} `;
  const isIntern = job.experienceLevel === 'internship' || /intern/i.test(job.title);
  // Seeded catalog entries use templated bands by experienceLevel; mark them clearly as estimates
  const isEstimate = /^job-\d+$/.test(job.id) || Boolean(job.isSample);

  if (currency === 'INR') {
    const fmt = (val: number) => {
      if (!isIntern && val >= 100000) {
        const lpa = val / 100000;
        return Number.isInteger(lpa) ? `${lpa}L` : `${lpa.toFixed(1)}L`;
      }
      if (val >= 1000) return `${Math.round(val / 1000)}k`;
      return val.toLocaleString('en-IN');
    };
    const unit = isIntern ? '/ mo' : '/ yr';
    const prefix = job.salaryRange.predicted ? 'Estimated (Adzuna) ' : isEstimate ? 'Level-based est. ' : '';
    if (min && max && min !== max) {
      return { label: `${prefix}${symbol}${fmt(min)}–${fmt(max)} ${unit}`, isDisclosed: true, isEstimate };
    }
    if (min) return { label: `${prefix}${symbol}${fmt(min)}+ ${unit}`, isDisclosed: true, isEstimate };
    if (max) return { label: `${prefix}Up to ${symbol}${fmt(max)} ${unit}`, isDisclosed: true, isEstimate };
  }

  const prefix = isEstimate ? 'Est. ' : '';
  if (min && max && min !== max) return { label: `${prefix}${symbol}${min.toLocaleString()}–${max.toLocaleString()}`, isDisclosed: true, isEstimate };
  if (min) return { label: `${prefix}${symbol}${min.toLocaleString()}+`, isDisclosed: true, isEstimate };
  return { label: 'Salary not disclosed', isDisclosed: false, isEstimate: false };
}

function renderWorkModeIcon(mode: WorkMode) {
  if (mode === 'remote') return <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  if (mode === 'hybrid') return <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  return <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
}

export function JobCard({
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
  const isFresherFriendly =
    job.experienceLevel === 'fresher' || job.experienceLevel === 'internship';
  const salary = formatSalaryINR(job);
  const { skills: userSkills } = useUserSkills();
  const fit = userSkills.length ? computeKeywordFitScore(job, { education: '', skills: userSkills }) : null;
  const initials = getCompanyInitials(job.company);

  const handleSave = (e: React.MouseEvent) => {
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
        'group rounded-[14px] hh-glass-card cursor-pointer',
        !fulfilled && 'hh-job-card',
        fulfilled && 'bg-[var(--color-surface-muted)] opacity-85',
        compact ? 'p-4' : 'p-4 sm:p-5',
        className
      )}
    >
      <div className="flex items-start gap-3.5 sm:gap-4">
        {/* Company Initial Tile (#174D38 -> #2E7D5B on hover) */}
        <div
          className={cn(
            'hh-company-tile shrink-0 rounded-[10px] flex items-center justify-center font-display font-bold select-none',
            compact ? 'w-10 h-10 text-[13px]' : 'w-11 h-11 sm:w-12 sm:h-12 text-[14px]'
          )}
          aria-hidden="true"
        >
          {initials}
        </div>

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          {/* Top Row: Title + Company + Save */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-[16px] sm:text-[17px] font-semibold text-[var(--color-ink)] leading-snug group-hover:text-[var(--color-primary)] transition-colors">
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
                    {job.title}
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

            {fit && <span className="flex flex-col items-center gap-0.5"><FitRing score={fit.fitScore} /><span className="text-[10px] font-semibold text-[var(--color-ink-secondary)]">{fit.hasSkillTags ? 'AI fit' : 'AI fit · no skill tags'}</span></span>}
            {/* Save Button (44x44px touch target) */}
            {onSave && (
              <button
                type="button"
                onClick={handleSave}
                aria-label={isSaved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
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

          {/* Scan Strip: Location + Work mode + Experience + Salary */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px]">
            <span className="inline-flex items-center gap-1.5 text-[var(--color-ink)] font-medium">
              {renderWorkModeIcon(job.workMode)}
              <span>
                {job.location}
                {job.workMode ? ` · ${getWorkModeLabel(job.workMode)}` : ''}
              </span>
            </span>

            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold border',
                isFresherFriendly
                  ? 'bg-[var(--color-emerald-mint)]/25 text-[var(--color-emerald-base)] border-[var(--color-emerald-mid)]/35'
                  : 'bg-[var(--color-surface-muted)] text-[var(--color-ink)] border-[var(--color-border)]'
              )}
            >
              <Briefcase className="h-3 w-3 shrink-0" aria-hidden="true" />
              {getExperienceLabel(job.experienceLevel)}
            </span>

            <span
              className={cn(
                'inline-flex items-center text-[13px] font-semibold tabular-nums',
                salary.isDisclosed
                  ? 'hh-salary-pill rounded-full px-3 py-1 text-[13.5px]'
                  : 'text-[var(--color-ink-secondary)] font-medium'
              )}
            >
              {salary.isDisclosed && <IndianRupee className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              {salary.label.replace(/^₹/, '')}
            </span>
          </div>

          {/* Skills (max 3 for quick scan) */}
          {!compact && job.techStack && job.techStack.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {Array.from(new Set(job.techStack.map((t) => t.trim()).filter(Boolean)))
                .slice(0, 4)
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
          <div className="mt-3.5 pt-3 border-t border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[var(--color-ink-secondary)]">
              <span className="hh-source-chip inline-flex items-center gap-1 font-medium text-[var(--color-ink)]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-emerald-mid)] shrink-0" aria-hidden="true" />
                {job.isSample ? 'Sample catalog' : job.sourceBoard || 'Catalog listing'}
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Posted {formatRelativeTime(job.postedAt, new Date(), { dateOnly: job.postedDateClamped })}
              </span>
              {job.category && (
                <span className="inline-flex items-center rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 font-medium">
                  {job.category}
                </span>
              )}
              {job.isSnippet && <span>Summary only — full details on apply page</span>}
            </div>

            <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
              {fulfilled ? (
                <Link
                  href={`/jobs/${job.slug}`}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-[8px] text-[13px] font-medium border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-emerald-mid)] transition-colors"
                >
                  View similar jobs
                </Link>
              ) : job.applyUrl ? (
                <a
                  href={job.applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hh-apply-cta inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 rounded-[10px] text-[13.5px] font-semibold text-white motion-safe:hover:scale-[1.03] active:scale-[0.97] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-emerald-mid)] focus-visible:ring-offset-2"
                >
                  <span>Apply</span>
                  <ArrowRight className="hh-apply-arrow h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              ) : (
                <span className="inline-flex items-center justify-center min-h-[44px] px-3.5 rounded-[10px] text-[12px] font-medium border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-ink-secondary)]">
                  Apply link not available
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export function JobCardSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        'rounded-[14px] hh-glass-card',
        compact ? 'p-4' : 'p-4 sm:p-5'
      )}
      aria-hidden="true"
    >
      <div className="flex items-start gap-3.5 sm:gap-4">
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
