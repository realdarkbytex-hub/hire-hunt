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
  const clean = (slug ?? '').replace(/-jobs$/, '');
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
/**
 * Annualised INR salary for stats, or null when the figure must not enter
 * INR medians/ranges: non-INR currency (USD treated as rupees polluted
 * medians), hourly/daily/weekly pay, or a one-sided range (min-only or
 * max-only halved the midpoint and dragged min to ₹0).
 */
export function annualSalary(job: Job): { min: number; max: number; predicted: boolean } | null {
  const s = job.salaryRange;
  if (!s || !Number.isFinite(s.min) || !Number.isFinite(s.max) || s.min <= 0 || s.max <= 0) return null;
  const currency = (s.currency || 'INR').trim().toUpperCase();
  if (currency !== 'INR' && currency !== '₹' && currency !== 'RS') return null;
  const period = salaryPeriod(job);
  if (period !== 'month' && period !== 'year') return null;
  const mult = period === 'month' ? 12 : 1;
  const annual = { min: s.min * mult, max: s.max * mult, predicted: Boolean(s.predicted) };
  const mid = (annual.min + annual.max) / 2;
  // Nonsense guard: sub-₹0.6LPA annualised figures are stipend/period errors, not salaries.
  if (mid < 60_000 || mid > 30_000_000 || annual.max < annual.min) return null;
  return annual;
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
      // Minimum sample: a median from 1–2 disclosed salaries is not a market figure.
      median: disclosed.length >= 3 ? median(mids) : null,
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
  /** SavedSearch row id when signed in; DELETE needs it so alerts stay deleted. */
  serverId?: string;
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
/** Identity of an alert: profession + city + level (city/level used to be ignored). */
export function alertKey(alert: Pick<JobAlert, 'profession' | 'city' | 'level'>): string {
  const norm = (v: string | undefined, fallback: string) =>
    normalizeLocation((v ?? '').trim() || fallback).toLowerCase();
  return [
    norm(alert.profession, 'All'),
    norm(alert.city, 'All India'),
    (alert.level ?? 'all').trim().toLowerCase() || 'all',
  ].join('|');
}
export function dedupeAlerts(alerts: JobAlert[]): JobAlert[] {
  const seen = new Set<string>();
  return alerts.filter((a) => {
    const key = alertKey(a);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
export function parseAlerts(raw: string | null): JobAlert[] {
  try {
    const v = JSON.parse(raw ?? '[]');
    if (!Array.isArray(v)) return [];
    return dedupeAlerts(v
      .filter((a) => a && typeof a.id === 'string')
      .map((a) => ({
        id: a.id,
        profession: typeof a.profession === 'string' && a.profession ? a.profession : 'All',
        city: typeof a.city === 'string' && a.city ? a.city : 'All India',
        level: typeof a.level === 'string' && a.level ? a.level : 'all',
        createdAt: typeof a.createdAt === 'string' ? a.createdAt : new Date(0).toISOString(),
        ...(typeof a.serverId === 'string' ? { serverId: a.serverId } : {}),
      })));
  } catch { return []; }
}

export interface ServerSavedSearch {
  id: string; category?: string | null; location?: string | null;
  level?: string | null; createdAt: string;
}
/**
 * Merge server saved-searches into local alerts without duplicates:
 * a row matching a local alert by profession+city+level just attaches its
 * serverId (so delete can reach the API) instead of adding a second copy.
 */
export function mergeServerAlerts(local: JobAlert[], rows: ServerSavedSearch[]): JobAlert[] {
  const merged = dedupeAlerts([...local]);
  for (const row of rows) {
    const candidate: JobAlert = {
      id: `srv-${row.id}`,
      profession: row.category || 'All',
      city: row.location || 'All India',
      level: row.level || 'all',
      createdAt: row.createdAt,
      serverId: row.id,
    };
    const existing = merged.find((a) => a.serverId === row.id || alertKey(a) === alertKey(candidate));
    if (existing) {
      existing.serverId = row.id;
    } else {
      merged.push(candidate);
    }
  }
  return merged;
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
export const SITE_URL = 'https://gethirehunt.dev';
/** Generated PNG share card (src/app/opengraph-image.tsx); SVG OG images do not render on WhatsApp/LinkedIn. */
export const OG_IMAGE_URL = `${SITE_URL}/opengraph-image`;
export function seoMetadata(title: string, description: string, path: string) {
  const url = `${SITE_URL}${path}`;
  return {
    title, description,
    alternates: { canonical: url, languages: { 'en-IN': url, 'x-default': url } },
    openGraph: {
      title: `${title} | HireHunt`, description, url, type: 'website' as const,
      siteName: 'HireHunt', locale: 'en_IN',
      images: [{ url: OG_IMAGE_URL, width: 1200, height: 630, alt: 'HireHunt — Every Profession, Fresher First' }],
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: `${title} | HireHunt`, description, images: [OG_IMAGE_URL],
    },
  };
}
export function siteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': `${SITE_URL}/#organization`, name: 'HireHunt', url: SITE_URL, logo: `${SITE_URL}/icon.svg`, description: 'Fresher-first jobs in India across every profession.' },
      { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: 'HireHunt', url: SITE_URL, inLanguage: 'en-IN', publisher: { '@id': `${SITE_URL}/#organization` },
        potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/?q={search_term_string}` }, 'query-input': 'required name=search_term_string' } },
    ],
  };
}
export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: `${SITE_URL}${it.path}` })) };
}
export function jobListJsonLd(jobs: Job[], name: string) {
  // Sample-catalog roles are never presented to crawlers as real listings.
  const real = jobs.filter((j) => !j.isSample);
  return {
    '@context': 'https://schema.org', '@type': 'ItemList', name,
    numberOfItems: real.length,
    itemListElement: real.slice(0, 20).map((j, i) => ({
      '@type': 'ListItem', position: i + 1, name: `${j.title} at ${j.company}`,
      url: `${SITE_URL}/jobs/${j.slug}`,
    })),
  };
}

/**
 * schema.org JobPosting for a real, open listing; null for sample roles
 * (invented listings must never be submitted to Google Jobs). Salary is
 * included only when disclosed (not predicted) INR month/year — the same
 * exclusion rule as salary stats. No validThrough is invented.
 */
export function jobPostingJsonLd(job: Job) {
  if (job.isSample) return null;
  const url = `${SITE_URL}/jobs/${job.slug}`;
  const annual = annualSalary(job);
  const period = salaryPeriod(job);
  const baseSalary = annual && !annual.predicted && (period === 'month' || period === 'year')
    ? {
        '@type': 'MonetaryAmount', currency: 'INR',
        value: {
          '@type': 'QuantitativeValue',
          minValue: period === 'month' ? Math.round(annual.min / 12) : annual.min,
          maxValue: period === 'month' ? Math.round(annual.max / 12) : annual.max,
          unitText: period === 'month' ? 'MONTH' : 'YEAR',
        },
      }
    : undefined;
  const remote = job.workMode === 'remote';
  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: (job.description || job.title).slice(0, 5000),
    datePosted: job.postedAt,
    url,
    identifier: { '@type': 'PropertyValue', name: 'HireHunt', value: job.slug },
    hiringOrganization: { '@type': 'Organization', name: job.company },
    ...(job.experienceLevel === 'internship' ? { employmentType: 'INTERN' } : {}),
    ...(remote
      ? {
          jobLocationType: 'TELECOMMUTE',
          applicantLocationRequirements: { '@type': 'Country', name: 'India' },
        }
      : {
          jobLocation: {
            '@type': 'Place',
            address: {
              '@type': 'PostalAddress',
              addressLocality: primaryCity(job.location),
              addressCountry: 'IN',
            },
          },
        }),
    ...(baseSalary ? { baseSalary } : {}),
    directApply: false,
  };
}

export interface SitemapEntry {
  url: string;
  lastModified?: Date;
  changeFrequency: 'daily' | 'weekly';
  priority: number;
}

/**
 * Sitemap entries from the catalog. Only real, open jobs contribute —
 * sample roles, sample-only companies/cities/professions, private tool
 * pages (tracker/alerts/resume/pipeline/dashboard/profile/sign-in) and
 * the non-existent /collections/<slug> routes are all excluded.
 * Static pages carry no lastModified (no freshness theatre).
 */
export function sitemapEntries(jobs: Job[]): SitemapEntry[] {
  const real = jobs.filter((j) => !j.isSample);
  const page = (path: string, priority: number, freq: 'daily' | 'weekly' = 'daily'): SitemapEntry => ({
    url: `${SITE_URL}${path}`, changeFrequency: freq, priority,
  });
  const staticPages = [
    page('', 1), page('/collections', 0.9), page('/industry', 0.9), page('/companies', 0.9),
    page('/salary', 0.8), page('/interview', 0.8), page('/scam-checker', 0.8),
    page('/privacy', 0.3, 'weekly'), page('/terms', 0.3, 'weekly'),
  ];
  const professionCounts = new Map<string, number>();
  const cityCounts = new Map<string, number>();
  for (const j of real) {
    const profession = j.category?.trim() || 'Other';
    professionCounts.set(profession, (professionCounts.get(profession) ?? 0) + 1);
    const city = primaryCity(j.location);
    cityCounts.set(city, (cityCounts.get(city) ?? 0) + 1);
  }
  const professions = [...professionCounts.entries()]
    .filter(([label, n]) => label !== 'Other' && n >= 3)
    .map(([label]) => page(`/${professionSlug(label)}`, 0.85));
  const cities = [...cityCounts.entries()]
    .filter(([city, n]) => n >= 5 && !/^(india|remote.*|worldwide|anywhere)$/i.test(city.trim()))
    .map(([city]) => page(`/jobs-in/${citySlug(city)}`, 0.85));
  const companies = groupCompanies(real)
    .slice(0, 300)
    .map((c) => page(`/companies/${c.slug}`, 0.7, 'weekly'));
  const jobPages = real.slice(0, 1000).map((job) => {
    const modified = new Date(job.lastSeenAt ?? job.postedAt);
    return {
      url: `${SITE_URL}/jobs/${job.slug}`,
      ...(Number.isFinite(modified.getTime()) ? { lastModified: modified } : {}),
      changeFrequency: 'weekly' as const, priority: 0.7,
    };
  });
  return [...staticPages, ...professions, ...cities, ...companies, ...jobPages];
}
