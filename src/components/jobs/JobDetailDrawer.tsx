'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import {
  X,
  ExternalLink,
  Bookmark,
  MapPin,
  Briefcase,
  Clock,
  CheckCircle2,
  Globe,
  Building2,
} from 'lucide-react';
import { Job, ApplicationStatus } from '@/types/job';
import {
  cn,
  formatRelativeTime,
  getWorkModeLabel,
  getExperienceLabel,
  getSpecializationLabel,
} from '@/lib/utils';
import { Button } from '@/components/ui/Button';

interface JobDetailDrawerProps {
  job: Job | null;
  isOpen: boolean;
  onClose: () => void;
  onSave?: (job: Job) => void;
  onApply?: (job: Job) => void;
  onQuickMatch?: (job: Job) => void;
  onStatusChange?: (jobId: string, status: ApplicationStatus) => void;
  isSaved?: boolean;
  applicationStatus?: ApplicationStatus;
  applicationNotes?: string;
}

function formatSalaryINR(job: Job): string {
  if (!job.salaryRange || (!job.salaryRange.min && !job.salaryRange.max)) {
    return 'Salary not disclosed';
  }
  const { min, max, currency = 'INR' } = job.salaryRange;
  const symbol = currency === 'INR' ? '₹' : `${currency} `;
  const isIntern = job.experienceLevel === 'internship' || /intern/i.test(job.title);
  const isEstimate = /^job-\d+$/.test(job.id);
  if (currency === 'INR') {
    const fmt = (v: number) => {
      if (!isIntern && v >= 100000) {
        const lpa = v / 100000;
        return Number.isInteger(lpa) ? `${lpa}L` : `${lpa.toFixed(1)}L`;
      }
      if (v >= 1000) return `${Math.round(v / 1000)}k`;
      return v.toLocaleString('en-IN');
    };
    const unit = isIntern ? '/ mo' : '/ yr';
    const est = isEstimate ? ' (Estimated range)' : '';
    if (min && max && min !== max) return `${symbol}${fmt(min)}–${fmt(max)} ${unit}${est}`;
    if (min) return `${symbol}${fmt(min)}+ ${unit}${est}`;
    if (max) return `Up to ${symbol}${fmt(max)} ${unit}${est}`;
  }
  return 'Salary not disclosed';
}

export function JobDetailDrawer({
  job,
  isOpen,
  onClose,
  onSave,
  isSaved = false,
}: JobDetailDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !job) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={job.title}>
      <div
        className="fixed inset-0 hh-glass-overlay animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="fixed inset-y-0 right-0 w-full max-w-xl bg-[var(--color-surface)] border-l border-[var(--color-border)] shadow-[var(--shadow-lg)] flex flex-col animate-fade-in">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 p-5 border-b border-[var(--color-border)]">
          <div className="min-w-0">
{job.applyUrl && (
              <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--color-primary)] mb-1">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Company career page
              </span>
            )}
            <h2 className="font-display text-[20px] font-bold text-[var(--color-ink)] leading-snug">
              {job.title}
            </h2>
            <p className="text-[14px] font-medium text-[var(--color-ink-secondary)] mt-0.5">
              {job.company}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close job preview"
            className="inline-flex items-center justify-center w-11 h-11 rounded-[8px] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)] shrink-0 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 gap-3 rounded-[10px] bg-[var(--color-bg)] border border-[var(--color-border)] p-4 text-[13px]">
            <div>
              <p className="text-[var(--color-ink-secondary)] text-[12px] mb-0.5">Salary</p>
              <p className="font-semibold text-[var(--color-ink)] tabular-nums">{formatSalaryINR(job)}</p>
            </div>
            <div>
              <p className="text-[var(--color-ink-secondary)] text-[12px] mb-0.5">Experience</p>
              <p className="inline-flex items-center gap-1 font-semibold text-[var(--color-ink)]">
                <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {getExperienceLabel(job.experienceLevel)}
              </p>
            </div>
            <div>
              <p className="text-[var(--color-ink-secondary)] text-[12px] mb-0.5">Location</p>
              <p className="inline-flex items-center gap-1 font-semibold text-[var(--color-ink)]">
                {job.workMode === 'remote' ? (
                  <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
                ) : job.workMode === 'hybrid' ? (
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
                ) : (
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
                )}
                {job.location} · {getWorkModeLabel(job.workMode)}
              </p>
            </div>
            <div>
              <p className="text-[var(--color-ink-secondary)] text-[12px] mb-0.5">Posted</p>
              <p className="inline-flex items-center gap-1 font-semibold text-[var(--color-ink)] tabular-nums">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--color-ink-secondary)]" aria-hidden="true" />
                {formatRelativeTime(job.postedAt)}
              </p>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="font-display text-[15px] font-semibold text-[var(--color-ink)] mb-2">
              About the role
            </h3>
            <p className="text-[14px] text-[var(--color-ink)] leading-relaxed whitespace-pre-line">
              {job.description}
            </p>
          </div>

          {job.requirements?.length > 0 && (
            <div>
              <h3 className="font-display text-[15px] font-semibold text-[var(--color-ink)] mb-2">
                Requirements
              </h3>
              <ul className="space-y-1.5 text-[14px] text-[var(--color-ink)] list-disc pl-5">
                {job.requirements.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Skills */}
          {(job.techStack?.length > 0 || job.specialization?.length > 0) && (
            <div className="flex flex-wrap gap-1.5">
              {Array.from(new Set(job.specialization || [])).map((spec, idx) => (
                <span
                  key={`${spec}-${idx}`}
                  className="inline-flex items-center rounded-full bg-[var(--color-primary-soft)] border border-[#C8E2DC] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--color-primary)]"
                >
                  {getSpecializationLabel(spec)}
                </span>
              ))}
              {Array.from(new Set(job.techStack || [])).map((tech, idx) => (
                <span
                  key={`${tech}-${idx}`}
                  className="inline-flex items-center rounded-[6px] bg-[var(--color-bg)] border border-[var(--color-border)] px-2 py-0.5 text-[12px] font-medium text-[var(--color-ink-secondary)]"
                >
                  {tech}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-[var(--color-border)] bg-[var(--color-surface)] flex flex-wrap items-center gap-2.5">
          {onSave && (
            <Button
              variant="secondary"
              onClick={() => onSave(job)}
              leftIcon={<Bookmark className={cn('h-4 w-4', isSaved && 'fill-current text-[var(--color-primary)]')} />}
            >
              {isSaved ? 'Saved' : 'Save'}
            </Button>
          )}
          <Link
            href={`/jobs/${job.slug}`}
            className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-[8px] border border-[var(--color-border-strong)] text-[14px] font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)] transition-colors"
          >
            Full page
          </Link>
          {job.applyUrl ? (
            <a
              href={job.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-[8px] bg-[var(--color-emerald-primary)] hover:bg-[var(--color-emerald-mid)] text-white text-[14px] font-semibold transition-colors"
            >
              <span>Apply</span>
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          ) : (
            <span className="flex-1 inline-flex items-center justify-center min-h-[44px] px-4 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-ink-secondary)] text-[13px] font-medium">
              Apply link not available
            </span>
          )}
        </div>
      </aside>
    </div>
  );
}
