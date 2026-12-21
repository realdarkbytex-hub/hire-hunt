import type { Job } from '@/types/job';
import { normalizeLocation } from '@/lib/jobs/enrich';
import { salaryPeriod } from '@/lib/jobs/salary';

/* ---------- slugs ---------- */
export function slugify(value: string): string {
  return (value ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'company';
}
export const companySlug = (company: string) => slugify(company);
export const citySlug = (city: string) => slugify(normalizeLocation(city).split(',')[0]);
export const professionSlug = (p: string) => `${slugify(p)}-jobs`;
export function professionFromSlug(slug: string, professions: string[]): string | null {
  const clean = slug.replace(/-jobs$/, '');
  return professions.find((p) => slugify(p) === clean) ?? null;
}
export function cityFromSlug(slug: string, cities: string[]): string | null {
  return cities.find((c) => citySlug(c) === slug) ?? null;
}
/** Primary city label from a raw location string. */
export function primaryCity(location: string): string {
  const first = normalizeLocation(location ?? '').split(/[,;|/]/)[0].trim();
  return first || 'India';
}

/* ---------- companies ---------- */
export interface CompanyGroup {
  name: string; slug: string; jobs: Job[]; locations: string[];
  professions: string[]; salaryMin: number | null; salaryMax: number | null;
  disclosedCount: number; predictedCount: number;
}
export function annualSalary(job: Job): { min: number; max: number; predicted: boolean } | null {
  const s = job.salaryRange;
  if (!s || !Number.isFinite(s.min) || !Number.isFinite(s.max) || s.max <= 0) return null;
  const mult = salaryPeriod(job) === 'month' ? 12 : 1;
  return { min: s.min * mult, max: s.max * mult, predicted: Boolean(s.predicted) };
}
export function groupCompanies(jobs: Job[]): CompanyGroup[] {
  const map = new Map<string, Job[]>();
  for (const j of jobs) {
    const key = companySlug(j.company);
    map.set(key, [...(map.get(key) ?? []), j]);
  }
  return [...map.entries()].map(([slug, list]) => {
    const salaries = list.map(annualSalary).filter(Boolean) as NonNullable<ReturnType<typeof annualSalary>>[];
    const disclosed = salaries.filter((s) => !s.predicted);
    return {
      name: list[0].company, slug, jobs: list,
      locations: [...new Set(list.map((j) => primaryCity(j.location)))].sort(),
      professions: [...new Set(list.map((j) => j.category?.trim() || 'Other'))].sort(),
      salaryMin: disclosed.length ? Math.min(...disclosed.map((s) => s.min)) : null,
      salaryMax: disclosed.length ? Math.max(...disclosed.map((s) => s.max)) : null,
      disclosedCount: disclosed.length,
      predictedCount: salaries.length - disclosed.length,
    };
  }).sort((a, b) => b.jobs.length - a.jobs.length || a.name.localeCompare(b.name));
}

/* ---------- salary insights (disclosed only for headline stats) ---------- */
export interface SalaryStat {
  label: string; roles: number; disclosed: number; predicted: number;
  median: number | null; min: number | null; max: number | null;
}
export function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}
export function salaryStats(jobs: Job[], key: (j: Job) => string): SalaryStat[] {
  const map = new Map<string, Job[]>();
  for (const j of jobs) { const k = key(j); map.set(k, [...(map.get(k) ?? []), j]); }
  return [...map.entries()].map(([label, list]) => {
    const all = list.map(annualSalary).filter(Boolean) as NonNullable<ReturnType<typeof annualSalary>>[];
    const disclosed = all.filter((s) => !s.predicted);
    const mids = disclosed.map((s) => (s.min + s.max) / 2);
    return {
      label, roles: list.length, disclosed: disclosed.length,
      predicted: all.length - disclosed.length,
      median: median(mids),
      min: disclosed.length ? Math.min(...disclosed.map((s) => s.min)) : null,
      max: disclosed.length ? Math.max(...disclosed.map((s) => s.max)) : null,
    };
  }).sort((a, b) => (b.median ?? -1) - (a.median ?? -1));
}
export function formatLPA(value: number | null): string {
  if (value == null) return 'Not disclosed';
  const l = value / 100000;
  return `₹${l >= 10 ? l.toFixed(0) : l.toFixed(1).replace(/\.0$/, '')}L`;
}

/* ---------- job alerts (in-app) ---------- */
export interface JobAlert {
  id: string; profession: string; city: string; level: string; createdAt: string;
}
export const ALERTS_KEY = 'hirehunt_job_alerts_v1';
export function alertMatchesJob(alert: Pick<JobAlert, 'profession' | 'city' | 'level'>, job: Job): boolean {
  if (alert.profession && alert.profession !== 'All' &&
      (job.category?.trim() || 'Other').toLowerCase() !== alert.profession.toLowerCase()) return false;
  if (alert.city && alert.city !== 'All India') {
    const hay = normalizeLocation(job.location).toLowerCase();
    const city = normalizeLocation(alert.city).toLowerCase();
    const remoteOk = city === 'remote india' && (job.workMode === 'remote' || /remote/.test(hay));
    if (!remoteOk && !hay.includes(city)) return false;
  }
  if (alert.level && alert.level !== 'all' && job.experienceLevel !== alert.level) return false;
  return true;
}
export function newJobsForAlert(alert: JobAlert, jobs: Job[]): Job[] {
  const since = new Date(alert.createdAt).getTime();
  return jobs.filter((j) => alertMatchesJob(alert, j) && new Date(j.postedAt).getTime() > since);
}
export function parseAlerts(raw: string | null): JobAlert[] {
  try {
    const v = JSON.parse(raw ?? '[]');
    return Array.isArray(v) ? v.filter((a) => a && typeof a.id === 'string') : [];
  } catch { return []; }
}

/* ---------- interview prep fallback ---------- */
const COMMON = [
  'Tell me about yourself in 90 seconds.',
  'Why do you want this role, and why this company?',
  'What is your biggest strength, with a real example?',
  'Tell me about a difficult situation and how you handled it.',
  'Where do you see yourself in two years?',
  'Do you have any questions for us?',
];
const BY_PROFESSION: Record<string, string[]> = {
  Software: ['Explain a project you built — what was hard and how did you solve it?', 'How do you debug code that works on your machine but fails elsewhere?', 'What is the difference between SQL and NoSQL, and when would you use each?', 'Walk me through how a web request travels from browser to database.'],
  Sales: ['How would you sell this product to a reluctant customer?', 'How do you handle rejection and still hit target?', 'How do you qualify a lead before spending time on it?', 'Pitch yourself to me in 60 seconds.'],
  Healthcare: ['How do you ensure patient safety during a busy shift?', 'How do you handle a distressed patient or family member?', 'What infection-control steps do you follow daily?', 'How do you keep accurate patient records under pressure?'],
  Finance: ['Explain debit, credit and a trial balance.', 'How do you reconcile a bank statement mismatch?', 'What GST returns have you filed or studied?', 'How do you spot an error in a spreadsheet quickly?'],
  HR: ['How do you screen 100 resumes fairly?', 'How would you handle a conflict between two employees?', 'What does a good onboarding week look like?', 'How do you keep candidate data confidential?'],
  'Data & AI': ['How would you clean a messy dataset before analysis?', 'Explain overfitting to a non-technical manager.', 'SQL: how do you find duplicate rows?', 'How do you know if a model is actually useful?'],
  Support: ['An angry customer is shouting — what do you do first?', 'How do you explain a technical issue in simple words?', 'When do you escalate a ticket instead of solving it?', 'How do you keep response quality high on a busy day?'],
  Marketing: ['How would you grow a new Instagram page from zero?', 'What metrics tell you a campaign is working?', 'Write a headline for our product right now.', 'How do you research competitors?'],
  Design: ['Walk me through your portfolio — which piece are you proudest of?', 'How do you handle feedback you disagree with?', 'How do you design for users with low-end phones?', 'What makes a button look clickable?'],
  Education: ['How do you keep a restless class engaged?', 'How do you check if students actually understood?', 'How do you handle a parent complaint?', 'Plan a 40-minute lesson on a topic you love.'],
  Operations: ['How do you prioritise when everything is urgent?', 'Tell me about a process you improved.', 'How do you track work so nothing slips?', 'How do you handle a vendor delay?'],
};
export function interviewQuestions(profession: string): string[] {
  return [...(BY_PROFESSION[profession] ?? []), ...COMMON];
}

/* ---------- SEO ---------- */
export const SITE_URL = 'https://hire-hunt-app.vercel.app';
export function seoMetadata(title: string, description: string, path: string) {
  return {
    title, description,
    alternates: { canonical: `${SITE_URL}${path}` },
    openGraph: { title: `${title} | HireHunt`, description, url: `${SITE_URL}${path}`, type: 'website' as const },
  };
}
export function jobListJsonLd(jobs: Job[], name: string) {
  return {
    '@context': 'https://schema.org', '@type': 'ItemList', name,
    numberOfItems: jobs.length,
    itemListElement: jobs.slice(0, 20).map((j, i) => ({
      '@type': 'ListItem', position: i + 1, name: `${j.title} at ${j.company}`,
      url: `${SITE_URL}/jobs/${j.slug}`,
    })),
  };
}
