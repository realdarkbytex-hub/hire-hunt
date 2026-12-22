import type { Job } from '@/types/job';

export interface SalaryLabel {
  label: string;
  isDisclosed: boolean;
  isEstimate: boolean;
}

/**
 * Period comes from the source (`salaryRange.period`) whenever present.
 * Internship in the title never implies monthly pay: Adzuna intern roles
 * carry annual figures, which used to render as "₹1200k–₹3120k / mo".
 * Only a small figure with no period (sample stipend bands) reads monthly.
 */
export type SalaryPeriod = 'hour' | 'day' | 'week' | 'month' | 'year';

export function salaryPeriod(job: Pick<Job, 'salaryRange' | 'experienceLevel' | 'title'>): SalaryPeriod {
  const period = (job.salaryRange?.period ?? '').toLowerCase();
  // Explicit source period wins, including hourly/daily gig pay — those
  // must never be relabelled (or annualised) as yearly salary.
  if (/hour|hourly|\/hr|per hr/.test(period)) return 'hour';
  if (/day|daily|per diem/.test(period)) return 'day';
  if (/week|weekly/.test(period)) return 'week';
  if (/month|monthly/.test(period)) return 'month';
  if (/year|annual|annum/.test(period)) return 'year';
  const max = job.salaryRange?.max ?? job.salaryRange?.min ?? 0;
  const isIntern = job.experienceLevel === 'internship' || /intern/i.test(job.title);
  return isIntern && max > 0 && max <= 100000 ? 'month' : 'year';
}

function fmtINR(val: number): string {
  if (val >= 100000) {
    const lpa = val / 100000;
    return Number.isInteger(lpa) ? `${lpa}L` : `${lpa.toFixed(1)}L`;
  }
  if (val >= 1000) return `${Math.round(val / 1000)}k`;
  return val.toLocaleString('en-IN');
}

export function formatSalary(job: Job): SalaryLabel {
  const range = job.salaryRange;
  const min = range?.min || undefined;
  const max = range?.max || undefined;
  if (!range || (!min && !max)) {
    return { label: 'Salary not disclosed', isDisclosed: false, isEstimate: false };
  }
  const currency = (range.currency || 'INR').toUpperCase();
  const isEstimate = Boolean(job.isSample) || Boolean(range.predicted) || /^job-\d+$/.test(job.id);
  const unit = { hour: '/ hr', day: '/ day', week: '/ wk', month: '/ mo', year: '/ yr' }[salaryPeriod(job)];
  const prefix = range.predicted ? 'Estimated (Adzuna) ' : isEstimate ? 'Level-based est. ' : '';

  if (currency === 'INR') {
    if (min && max && min !== max) return { label: `${prefix}₹${fmtINR(min)}–${fmtINR(max)} ${unit}`, isDisclosed: true, isEstimate };
    if (min && max) return { label: `${prefix}₹${fmtINR(min)} ${unit}`, isDisclosed: true, isEstimate };
    if (min) return { label: `${prefix}₹${fmtINR(min)}+ ${unit}`, isDisclosed: true, isEstimate };
    return { label: `${prefix}Up to ₹${fmtINR(max!)} ${unit}`, isDisclosed: true, isEstimate };
  }

  const fmt = (v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v.toLocaleString('en-IN'));
  if (min && max && min !== max) return { label: `${prefix}${currency} ${fmt(min)}–${fmt(max)} ${unit}`, isDisclosed: true, isEstimate };
  if (min && max) return { label: `${prefix}${currency} ${fmt(min)} ${unit}`, isDisclosed: true, isEstimate };
  if (min) return { label: `${prefix}${currency} ${fmt(min)}+ ${unit}`, isDisclosed: true, isEstimate };
  return { label: `${prefix}Up to ${currency} ${fmt(max!)} ${unit}`, isDisclosed: true, isEstimate };
}
