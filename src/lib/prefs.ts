import type { Application, ApplicationStatus, Job } from '@/types/job';

export type Theme = 'light' | 'dark';
export type Lang = 'en' | 'hi';
export const THEME_KEY = 'hirehunt_theme';
export const LANG_KEY = 'hirehunt_lang';

/** Stored choice wins; otherwise follow the OS. */
export function resolveTheme(stored: string | null, systemDark: boolean): Theme {
  if (stored === 'dark' || stored === 'light') return stored;
  return systemDark ? 'dark' : 'light';
}
export function resolveLang(stored: string | null): Lang {
  return stored === 'hi' ? 'hi' : 'en';
}

/** Main UI labels only — job data is never translated. Hinglish, as users speak. */
export const LABELS = {
  en: {
    jobs: 'Jobs', collections: 'Collections', industry: 'Industry', tracker: 'Tracker',
    resume: 'Resume', companies: 'Companies', salary: 'Salary', interview: 'Interview',
    dashboard: 'Dashboard', ai: 'AI', more: 'More', alerts: 'Alerts',
    heroTitle: 'Every profession. Fresher first.',
    heroSub: 'Real jobs across software, sales, healthcare, finance, HR and more in India — internships to full-time, 0–5 years. Salaries marked as estimated ranges where source pay is not disclosed.',
    searchJobs: 'Search jobs', searchWhat: 'Role, skill, or company (e.g. React, Intern)',
    searchWhere: 'City or Remote', apply: 'Apply', share: 'Share', saved: 'Saved',
    fresherFriendly: 'Fresher friendly', internship: 'Internship',
  },
  hi: {
    jobs: 'Jobs', collections: 'Collections', industry: 'Industry', tracker: 'Tracker',
    resume: 'Resume', companies: 'Companies', salary: 'Salary', interview: 'Interview',
    dashboard: 'Dashboard', ai: 'AI', more: 'Aur', alerts: 'Alerts',
    heroTitle: 'Har profession. Fresher pehle.',
    heroSub: 'Software, sales, healthcare, finance, HR aur baaki sab fields ki asli jobs India mein — internship se full-time, 0–5 saal. Jahan salary pakki nahi, wahan estimated likha hai.',
    searchJobs: 'Jobs khojo', searchWhat: 'Role, skill, ya company (jaise React, Intern)',
    searchWhere: 'City ya Remote', apply: 'Apply karo', share: 'Share karo', saved: 'Saved',
    fresherFriendly: 'Fresher friendly', internship: 'Internship',
  },
} as const;
export type LabelKey = keyof (typeof LABELS)['en'];
export const t = (lang: Lang, key: LabelKey): string => LABELS[lang][key];

/** Badge only from real signals on the listing itself — never inferred company behaviour. */
export function fresherBadge(job: Pick<Job, 'experienceLevel' | 'title'>): 'internship' | 'fresherFriendly' | null {
  if (job.experienceLevel === 'internship') return 'internship';
  if (job.experienceLevel === 'fresher') return 'fresherFriendly';
  if (/\b0\s*[–-]\s*1\s*(yr|year)/i.test(job.title)) return 'fresherFriendly';
  return null;
}

export function jobShareUrl(slug: string, origin = 'https://hire-hunt-app.vercel.app'): string {
  return `${origin}/jobs/${slug}`;
}
export function jobShareText(job: Pick<Job, 'title' | 'company' | 'location'>, url: string): string {
  return `${job.title} at ${job.company} (${job.location}) — HireHunt par dekho: ${url}`;
}
export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Upsert an Applied entry; never downgrades interview/offer. Returns undo info. */
export function markApplied(apps: Application[], job: Pick<Job, 'id' | 'slug'>, now = new Date().toISOString()):
  { apps: Application[]; previous: Application | null; changed: boolean } {
  const existing = apps.find((a) => a.jobId === job.id) ?? null;
  if (existing && ['applied', 'interview', 'offer'].includes(existing.status)) {
    return { apps, previous: existing, changed: false };
  }
  const entry: Application = existing
    ? { ...existing, status: 'applied', updatedAt: now }
    : { id: `applied-${job.id}`, jobId: job.id, jobSlug: job.slug, status: 'applied', appliedAt: now, updatedAt: now, notes: '' };
  return { apps: [entry, ...apps.filter((a) => a.jobId !== job.id)], previous: existing, changed: true };
}
export function undoApplied(apps: Application[], jobId: string, previous: Application | null): Application[] {
  const rest = apps.filter((a) => a.jobId !== jobId);
  return previous ? [previous, ...rest] : rest;
}

export interface DashboardSummary {
  total: number;
  byStatus: Record<ApplicationStatus, number>;
  resumeCompleteness: number; // 0-100
  alertCount: number;
  skillCount: number;
}
export function dashboardSummary(apps: Application[], resumeFields: boolean[], alertCount: number, skillCount: number): DashboardSummary {
  const byStatus: Record<ApplicationStatus, number> = { saved: 0, applied: 0, interview: 0, offer: 0, rejected: 0 };
  apps.forEach((a) => { if (a.status in byStatus) byStatus[a.status]++; });
  const resumeCompleteness = resumeFields.length
    ? Math.round((resumeFields.filter(Boolean).length / resumeFields.length) * 100) : 0;
  return { total: apps.length, byStatus, resumeCompleteness, alertCount, skillCount };
}

/** Recommended = real catalog jobs matching user skills, best fit first. */
export function recommendJobs(jobs: Job[], skills: string[], limit = 6): Job[] {
  const wanted = skills.map((s) => s.toLowerCase()).filter(Boolean);
  if (!wanted.length) return jobs.filter((j) => !j.isFulfilled).slice(0, limit);
  return jobs
    .filter((j) => !j.isFulfilled)
    .map((j) => ({ j, hits: (j.techStack ?? []).filter((s) => wanted.includes(s.toLowerCase())).length }))
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, limit)
    .map((x) => x.j);
}
