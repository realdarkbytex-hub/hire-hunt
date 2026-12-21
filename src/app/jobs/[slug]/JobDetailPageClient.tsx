'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Globe,
  MapPin,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { Job } from '@/types/job';
import {
  cn,
  formatRelativeTime,
  getWorkModeLabel,
  getExperienceLabel,
  getSpecializationLabel,
} from '@/lib/utils';
import { JobCard } from '@/components/jobs/JobCard';
import { Button } from '@/components/ui/Button';
import { stripHtmlText } from '@/lib/jobs/enrich';

interface JobDetailPageClientProps {
  job: Job;
  relatedJobs: Job[];
}

import { readSavedJobIds, toggleSavedJobInStore } from '@/lib/jobs/saved-store';

function formatSalaryINR(job: Job): { label: string; isDisclosed: boolean; isEstimate: boolean } {
  if (!job.salaryRange || (!job.salaryRange.min && !job.salaryRange.max)) {
    return { label: 'Salary not disclosed', isDisclosed: false, isEstimate: false };
  }
  const { min, max, currency = 'INR' } = job.salaryRange;
  const symbol = currency === 'INR' ? '₹' : `${currency} `;
  const isIntern = job.experienceLevel === 'internship' || /intern/i.test(job.title);
  const isEstimate = job.isSample === true || job.salaryRange?.predicted === true || /^job-\d+$/.test(job.id);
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
    const labelSuffix = isEstimate ? ' (Estimated range)' : '';
    if (min && max && min !== max) return { label: `${symbol}${fmt(min)}–${fmt(max)} ${unit}${labelSuffix}`, isDisclosed: true, isEstimate };
    if (min) return { label: `${symbol}${fmt(min)}+ ${unit}${labelSuffix}`, isDisclosed: true, isEstimate };
    if (max) return { label: `Up to ${symbol}${fmt(max)} ${unit}${labelSuffix}`, isDisclosed: true, isEstimate };
  }
  if (min && max && min !== max) return { label: `${symbol}${min.toLocaleString()}–${max.toLocaleString()}`, isDisclosed: true, isEstimate };
  return { label: 'Salary not disclosed', isDisclosed: false, isEstimate: false };
}

function getCompanyInitials(company: string): string {
  const words = company.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'CO';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function JobDetailPageClient({ job, relatedJobs }: JobDetailPageClientProps) {
  const [isSaved, setIsSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const salary = formatSalaryINR(job);
  const isFresher = job.experienceLevel === 'fresher' || job.experienceLevel === 'internship';

  useEffect(() => {
    setIsSaved(readSavedJobIds().has(job.id));
  }, [job.id]);

  const toggleSave = () => {
    const next = toggleSavedJobInStore(job);
    setIsSaved(next.has(job.id));
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg)] pb-24 lg:pb-12">
      {/* Sub-navigation bar */}
      <div className="bg-[var(--color-surface)] border-b border-[var(--color-border)]">
        <div className="container-hh py-3 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 min-h-[40px] text-[14px] font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to all jobs
          </Link>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-[8px] text-[13px] font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)] cursor-pointer transition-colors"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            {copied ? 'Link copied' : 'Share'}
          </button>
        </div>
      </div>

      <div className="container-hh py-7 sm:py-9">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
          {/* Main Job Content */}
          <article className="space-y-6 min-w-0">
            {/* Header Card */}
            <div className="rounded-[14px] hh-glass-card p-5 sm:p-7">
              <div className="flex items-start gap-4">
                <div
                  className="w-14 h-14 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] flex items-center justify-center font-display font-bold text-[18px] text-[var(--color-dark)] shrink-0"
                  aria-hidden="true"
                >
                  {getCompanyInitials(job.company)}
                </div>
                <div className="min-w-0 flex-1">
<div className="mb-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2.5 py-1 text-[12px] font-semibold text-[var(--color-ink-secondary)]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {job.isSample ? 'Sample catalog' : job.sourceBoard || 'Catalog listing'}
                    </span>
                  </div>
                  <h1 className="font-display text-[24px] sm:text-[28px] font-bold text-[var(--color-ink)] leading-tight">
                    {job.title}
                  </h1>
                  <p className="mt-1 text-[16px] font-medium text-[var(--color-ink-secondary)]">
                    {job.company}
                  </p>
                </div>
              </div>

              {/* Summary Strip */}
              <div className="mt-6 pt-5 border-t border-[var(--color-border)] grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <p className="text-[12px] font-medium text-[var(--color-ink-secondary)] mb-1">
                    Salary
                  </p>
                  <p
                    className={cn(
                      'text-[14px] font-semibold tabular-nums',
                      salary.isDisclosed ? 'text-[var(--color-ink)]' : 'text-[var(--color-ink-secondary)]'
                    )}
                  >
                    {salary.label}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] font-medium text-[var(--color-ink-secondary)] mb-1">
                    Experience
                  </p>
                  <p
                    className={cn(
                      'inline-flex items-center gap-1 text-[14px] font-semibold',
                      isFresher ? 'text-[var(--color-accent-ink)]' : 'text-[var(--color-ink)]'
                    )}
                  >
                    <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {getExperienceLabel(job.experienceLevel)}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] font-medium text-[var(--color-ink-secondary)] mb-1">
                    Location &amp; Mode
                  </p>
                  <p className="inline-flex items-center gap-1 text-[14px] font-semibold text-[var(--color-ink)]">
                    {job.workMode === 'remote' ? (
                      <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
                    ) : job.workMode === 'hybrid' ? (
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
                    ) : (
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
                    )}
                    <span>
                      {job.location} · {getWorkModeLabel(job.workMode)}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-[12px] font-medium text-[var(--color-ink-secondary)] mb-1">
                    Posted
                  </p>
                  <p className="inline-flex items-center gap-1 text-[14px] font-semibold text-[var(--color-ink)] tabular-nums">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--color-ink-secondary)]" aria-hidden="true" />
                    {formatRelativeTime(job.postedAt, new Date(), { dateOnly: job.postedDateClamped })}
                  </p>
                </div>
              </div>
            </div>

            {/* Description */}
            <section className="rounded-[14px] hh-glass-card p-5 sm:p-7 space-y-6">
              <div>
                <h2 className="font-display text-[18px] font-semibold text-[var(--color-ink)] mb-3">
                  Role overview
                </h2>
                <p className="text-[15px] text-[var(--color-ink)] leading-relaxed max-w-[70ch] whitespace-pre-line">
                  {stripHtmlText(job.description)}
                </p>
              </div>

              {job.requirements && job.requirements.length > 0 && (
                <div>
                  <h2 className="font-display text-[18px] font-semibold text-[var(--color-ink)] mb-3">
                    Requirements
                  </h2>
                  <ul className="space-y-2 text-[15px] text-[var(--color-ink)] max-w-[70ch] list-disc pl-5">
                    {job.requirements.map((req, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {stripHtmlText(req)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {!job.isSample && job.source && job.source !== 'sample' && (job.applyUrl || job.sourceUrl) && job.highlights && job.highlights.length > 0 && (
                <div>
                  <h2 className="font-display text-[18px] font-semibold text-[var(--color-ink)] mb-3">
                    Highlights
                  </h2>
                  <ul className="space-y-2 text-[15px] text-[var(--color-ink)] max-w-[70ch] list-disc pl-5">
                    {job.highlights.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Skills & Categories */}
              {(job.techStack?.length > 0 || job.specialization?.length > 0) && (
                <div className="pt-5 border-t border-[var(--color-border)] space-y-3">
                  <h2 className="font-display text-[15px] font-semibold text-[var(--color-ink)]">
                    Skills &amp; categories
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {Array.from(new Set(job.specialization || [])).map((spec, idx) => (
                      <span
                        key={`${spec}-${idx}`}
                        className="inline-flex items-center rounded-full bg-[var(--color-primary-soft)] border border-[#C8E2DC] px-3 py-1 text-[12px] font-semibold text-[var(--color-primary)]"
                      >
                        {getSpecializationLabel(spec)}
                      </span>
                    ))}
                    {Array.from(new Set(job.techStack || [])).map((tech, idx) => (
                      <span
                        key={`${tech}-${idx}`}
                        className="inline-flex items-center rounded-[6px] bg-[var(--color-bg)] border border-[var(--color-border)] px-2.5 py-1 text-[12px] font-medium text-[var(--color-ink-secondary)]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Similar Jobs */}
            {relatedJobs.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-display text-[20px] font-semibold text-[var(--color-ink)]">
                  Similar roles in catalog
                </h2>
                <div className="space-y-3">
                  {relatedJobs.map((rj) => (
                    <JobCard key={rj.id} job={rj} compact />
                  ))}
                </div>
              </section>
            )}
          </article>

          {/* Sticky Right Sidebar Actions */}
          <aside className="hidden lg:block sticky top-20 space-y-4">
            <div className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-5 space-y-3">
              {job.applyUrl ? (
                <a
                  href={job.applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-[8px] bg-[var(--color-emerald-primary)] hover:bg-[var(--color-emerald-mid)] text-white font-semibold text-[15px] transition-colors"
                >
                  <span>Apply on company site</span>
                  <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              ) : (
                <div className="w-full inline-flex items-center justify-center min-h-[46px] px-4 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-ink-secondary)] font-medium text-[14px]">
                  Apply link not available
                </div>
              )}

              <Button
                variant="secondary"
                fullWidth
                onClick={toggleSave}
                leftIcon={<Bookmark className={cn('h-4 w-4', isSaved && 'fill-current text-[var(--color-primary)]')} />}
              >
                {isSaved ? 'Saved' : 'Save job'}
              </Button>

{job.applyUrl && (
                <p className="text-[12px] text-[var(--color-ink-secondary)] text-center pt-1">
                  Opens the official application link in a new tab.
                </p>
              )}
            </div>

            <div className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-4 flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[12px] text-[var(--color-ink-secondary)] leading-relaxed">
                HireHunt never charges money for a job. Never pay anyone for an offer letter or interview.
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile Sticky Bottom Apply Bar */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 bg-[var(--color-surface)] border-t border-[var(--color-border)] p-3 flex items-center gap-2.5 shadow-[0_-4px_12px_rgba(20,32,29,0.06)]">
        <button
          type="button"
          onClick={toggleSave}
          aria-label={isSaved ? 'Remove from saved jobs' : 'Save job'}
          aria-pressed={isSaved}
          className={cn(
            'inline-flex items-center justify-center w-12 h-12 rounded-[8px] border shrink-0 cursor-pointer transition-colors',
            isSaved
              ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]'
              : 'bg-[var(--color-surface)] border-[var(--color-border-strong)] text-[var(--color-ink-secondary)]'
          )}
        >
          <Bookmark className={cn('h-5 w-5', isSaved && 'fill-current')} aria-hidden="true" />
        </button>
        {job.applyUrl ? (
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-[8px] bg-[var(--color-emerald-primary)] hover:bg-[var(--color-emerald-mid)] text-white font-semibold text-[15px]"
          >
            <span>Apply on company site</span>
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        ) : (
          <span className="flex-1 inline-flex items-center justify-center min-h-[48px] px-4 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-ink-secondary)] font-medium text-[14px]">
            Apply link not available
          </span>
        )}
      </div>
    </div>
  );
}
