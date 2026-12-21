/**
 * Phase 2 — real jobs ingestion.
 * Sources: Adzuna India (all professions, key in env), curated ATS boards
 * (Greenhouse/Lever/Ashby public JSON, no key), Jobicy/Himalayas remote
 * feeds (no key), Jooble India (no-op without JOOBLE_API_KEY), RSS news.
 * Every source no-ops/fails in isolation; nothing here runs per page view.
 * No scraping. Attribution labels are stored on each row (sourceBoard).
 */
import { createHash } from 'crypto';
import { prisma } from '@/lib/db';
import type { ExperienceLevel, Specialization, WorkMode } from '@/types/job';

export type IngestionSourceId = 'adzuna' | 'ats' | 'remote' | 'jooble' | 'news';

export interface NormalizedJob {
  source: string; // adzuna | greenhouse | lever | ashby | jobicy | himalayas | jooble
  externalId: string;
  title: string;
  company: string;
  location: string;
  workMode: WorkMode;
  experienceLevel: ExperienceLevel;
  category: string; // profession taxonomy label
  specialization: Specialization[];
  description: string;
  isSnippet: boolean;
  applyUrl: string;
  sourceUrl?: string;
  sourceBoard: string; // attribution label shown in UI
  postedAt: Date;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency: string;
  salaryPredicted: boolean;
  salaryPeriod?: string;
  isRemoteIndia: boolean;
  fingerprint: string;
}

type FetchFn = typeof fetch;
const UA = { 'User-Agent': 'HireHunt/1.0 (+https://hire-hunt-app.vercel.app)' };

// ---------------------------------------------------------------- helpers
export function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export function fingerprintFor(title: string, company: string, location: string): string {
  const norm = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const city = norm(location).split(' ')[0] ?? '';
  return createHash('sha256').update(`${norm(title)}|${norm(company)}|${city}`).digest('hex');
}

const INDIA_TERMS = [
  'india', 'bengaluru', 'bangalore', 'mumbai', 'delhi', 'gurgaon', 'gurugram',
  'noida', 'hyderabad', 'pune', 'chennai', 'kolkata', 'ahmedabad', 'jaipur',
  'kochi', 'coimbatore', 'indore', 'lucknow', 'chandigarh', 'remote - india',
  'remote, india', 'india - remote',
];
export function isIndiaLocation(location: string): boolean {
  const l = location.toLowerCase();
  return INDIA_TERMS.some((t) => l.includes(t));
}

export function inferWorkMode(text: string): WorkMode {
  const t = text.toLowerCase();
  if (t.includes('hybrid')) return 'hybrid';
  if (t.includes('remote') || t.includes('work from home') || t.includes('wfh')) return 'remote';
  return 'onsite';
}

export function inferExperience(title: string, description = ''): ExperienceLevel {
  const t = `${title} ${description.slice(0, 400)}`.toLowerCase();
  if (/\bintern(ship)?\b|trainee/.test(t)) return 'internship';
  if (/fresher|entry[- ]level|graduate|0\s*[-–]\s*[12]\s*(yr|year)/.test(t)) return 'fresher';
  return 'junior';
}

const PROFESSIONS: Array<[string, string[]]> = [
  ['Healthcare', ['nurse', 'doctor', 'medical', 'pharma', 'healthcare', 'clinical', 'hospital']],
  ['Education', ['teacher', 'tutor', 'faculty', 'education', 'trainer', 'professor']],
  ['Sales', ['sales', 'business development', 'account executive', 'telecaller', 'bde']],
  ['Marketing', ['marketing', 'seo', 'content', 'social media', 'brand', 'growth']],
  ['Finance', ['accountant', 'finance', 'audit', 'tax', 'banking', 'tally', 'ca ']],
  ['HR', ['human resource', 'recruiter', 'hr executive', 'talent acquisition', ' hr ']],
  ['Design', ['designer', 'ui/ux', 'graphic', 'product design', 'figma']],
  ['Data & AI', ['data ', 'machine learning', ' ai ', 'analytics', 'data scientist']],
  ['Software', ['developer', 'engineer', 'software', 'frontend', 'backend', 'full stack', 'fullstack', 'devops', 'qa', 'testing']],
  ['Core Engineering', ['mechanical', 'electrical', 'civil engineer', 'production engineer']],
  ['Operations', ['operations', 'supply chain', 'logistics', 'warehouse', 'procurement']],
  ['Support', ['customer support', 'customer service', 'bpo', 'support executive', 'helpdesk']],
  ['Hospitality', ['hotel', 'hospitality', 'chef', 'restaurant', 'front office']],
  ['Admin', ['admin', 'data entry', 'back office', 'receptionist', 'clerk']],
];
export function inferProfession(title: string, categoryLabel = ''): string {
  const t = ` ${title.toLowerCase()} ${categoryLabel.toLowerCase()} `;
  for (const [label, keys] of PROFESSIONS) {
    if (keys.some((k) => t.includes(k))) return label;
  }
  return 'Other';
}

export function inferSpecialization(title: string, description: string): Specialization[] {
  const t = `${title} ${description.slice(0, 600)}`.toLowerCase();
  const out: Specialization[] = [];
  if (/frontend|front-end|react|vue|angular/.test(t)) out.push('frontend');
  if (/backend|back-end|node|django|spring|api developer/.test(t)) out.push('backend');
  if (/full ?stack|mern|mean/.test(t)) out.push('fullstack');
  if (/data|machine learning|\bai\b|analytics/.test(t)) out.push('data-ai');
  if (/\bqa\b|testing|selenium|cypress|playwright/.test(t)) out.push('qa-testing');
  if (/devops|cloud|kubernetes|aws|azure|gcp/.test(t)) out.push('devops-cloud');
  if (/ui\/ux|designer|figma/.test(t)) out.push('ui-ux-design');
  return out;
}

/** Expiry: posted >45d (30d internships) or missed >=2 full runs. */
export function isExpired(
  job: { postedAt: Date; experienceLevel: ExperienceLevel; missedRuns?: number },
  now: Date = new Date()
): boolean {
  if ((job.missedRuns ?? 0) >= 2) return true;
  const maxDays = job.experienceLevel === 'internship' ? 30 : 45;
  return now.getTime() - job.postedAt.getTime() > maxDays * 86_400_000;
}

const SOURCE_PRIORITY: Record<string, number> = {
  greenhouse: 5, lever: 5, ashby: 5, adzuna: 4, jooble: 3, jobicy: 2, himalayas: 2,
};
/** Cross-source dedupe by fingerprint; direct-employer (ATS) copy wins. */
export function dedupeNormalized(jobs: NormalizedJob[]): NormalizedJob[] {
  const byFp = new Map<string, NormalizedJob>();
  for (const job of jobs) {
    const existing = byFp.get(job.fingerprint);
    if (!existing) { byFp.set(job.fingerprint, job); continue; }
    const p = (j: NormalizedJob) => SOURCE_PRIORITY[j.source] ?? 1;
    if (p(job) > p(existing) || (p(job) === p(existing) && job.postedAt > existing.postedAt)) {
      byFp.set(job.fingerprint, job);
    }
  }
  return [...byFp.values()];
}

function baseJob(p: Omit<NormalizedJob, 'fingerprint' | 'specialization' | 'experienceLevel' | 'category'> & {
  categoryLabel?: string;
}): NormalizedJob {
  return {
    ...p,
    category: inferProfession(p.title, p.categoryLabel ?? ''),
    experienceLevel: inferExperience(p.title, p.description),
    specialization: inferSpecialization(p.title, p.description),
    fingerprint: fingerprintFor(p.title, p.company, p.location),
  };
}

async function getJson(fetchFn: FetchFn, url: string, init?: RequestInit): Promise<unknown> {
  const res = await fetchFn(url, { ...init, headers: { ...UA, ...(init?.headers ?? {}) } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url.split('?')[0]}`);
  return res.json();
}
const asRecord = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const asStr = (v: unknown): string => (typeof v === 'string' ? v : v == null ? '' : String(v));
const asNum = (v: unknown): number | undefined => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
};

// ---------------------------------------------------------------- Adzuna
export const ADZUNA_CATEGORIES = [
  'it-jobs', 'engineering-jobs', 'healthcare-nursing-jobs', 'sales-jobs',
  'accounting-finance-jobs', 'hr-jobs', 'teaching-jobs', 'hospitality-catering-jobs',
  'customer-services-jobs', 'retail-jobs', 'logistics-warehouse-jobs',
  'creative-design-jobs', 'admin-jobs', 'graduate-jobs',
];
export function normalizeAdzuna(raw: unknown): NormalizedJob | null {
  const r = asRecord(raw);
  const title = asStr(r.title).trim();
  const company = asStr(asRecord(r.company).display_name).trim() || 'Company not disclosed';
  const applyUrl = asStr(r.redirect_url);
  if (!title || !applyUrl) return null;
  const location = asStr(asRecord(r.location).display_name) || 'India';
  const contract = `${asStr(r.contract_type)} ${asStr(r.contract_time)}`;
  return baseJob({
    source: 'adzuna',
    externalId: asStr(r.id) || applyUrl,
    title, company, location,
    workMode: inferWorkMode(`${title} ${location} ${contract}`),
    description: stripHtml(asStr(r.description)),
    isSnippet: true,
    applyUrl, sourceUrl: applyUrl,
    sourceBoard: 'Jobs by Adzuna',
    postedAt: r.created ? new Date(asStr(r.created)) : new Date(),
    salaryMin: asNum(r.salary_min),
    salaryMax: asNum(r.salary_max),
    salaryCurrency: 'INR',
    salaryPredicted: r.salary_is_predicted === '1' || r.salary_is_predicted === 1,
    salaryPeriod: 'year',
    isRemoteIndia: inferWorkMode(location) === 'remote',
    categoryLabel: asStr(asRecord(r.category).label),
  });
}

export async function fetchAdzunaJobs(
  fetchFn: FetchFn = fetch,
  env: Record<string, string | undefined> = process.env
): Promise<{ jobs: NormalizedJob[]; skipped: boolean; calls: number }> {
  const appId = env.ADZUNA_APP_ID;
  const appKey = env.ADZUNA_APP_KEY;
  if (!appId || !appKey) return { jobs: [], skipped: true, calls: 0 };
  const jobs: NormalizedJob[] = [];
  let calls = 0;
  const queries: Array<Record<string, string>> = [
    ...ADZUNA_CATEGORIES.map((category) => ({ category })),
    { what: 'fresher' }, { what: 'internship' },
  ];
  for (const q of queries) {
    const params = new URLSearchParams({
      app_id: appId, app_key: appKey, results_per_page: '50',
      sort_by: 'date', max_days_old: '45', 'content-type': 'application/json', ...q,
    });
    calls++;
    const data = asRecord(await getJson(fetchFn, `https://api.adzuna.com/v1/api/jobs/in/search/1?${params}`));
    for (const raw of asArray(data.results)) {
      const job = normalizeAdzuna(raw);
      if (job) jobs.push(job);
    }
  }
  return { jobs: dedupeNormalized(jobs), skipped: false, calls };
}

// ---------------------------------------------------------------- ATS boards
export interface AtsCompany { name: string; provider: 'greenhouse' | 'lever' | 'ashby'; slug: string }
/** Curated India-hiring boards; extend freely. Failures are isolated per board. */
export const ATS_COMPANIES: AtsCompany[] = [
  { name: 'Stripe', provider: 'greenhouse', slug: 'stripe' },
  { name: 'GitLab', provider: 'greenhouse', slug: 'gitlab' },
  { name: 'Cloudflare', provider: 'greenhouse', slug: 'cloudflare' },
  { name: 'Datadog', provider: 'greenhouse', slug: 'datadog' },
  { name: 'MongoDB', provider: 'greenhouse', slug: 'mongodb' },
  { name: 'Elastic', provider: 'greenhouse', slug: 'elastic' },
  { name: 'Coinbase', provider: 'greenhouse', slug: 'coinbase' },
  { name: 'Airbnb', provider: 'greenhouse', slug: 'airbnb' },
  { name: 'Pinterest', provider: 'greenhouse', slug: 'pinterest' },
  { name: 'Reddit', provider: 'greenhouse', slug: 'reddit' },
  { name: 'Postman', provider: 'greenhouse', slug: 'postman' },
  { name: 'BrowserStack', provider: 'greenhouse', slug: 'browserstack' },
  { name: 'Razorpay', provider: 'greenhouse', slug: 'razorpay' },
  { name: 'Freshworks', provider: 'greenhouse', slug: 'freshworks' },
  { name: 'Chargebee', provider: 'greenhouse', slug: 'chargebee' },
  { name: 'Atlassian', provider: 'lever', slug: 'atlassian' },
  { name: 'Netflix', provider: 'lever', slug: 'netflix' },
  { name: 'Spotify', provider: 'lever', slug: 'spotify' },
  { name: 'Meesho', provider: 'lever', slug: 'meesho' },
  { name: 'CRED', provider: 'lever', slug: 'cred' },
  { name: 'Linear', provider: 'ashby', slug: 'linear' },
  { name: 'Ramp', provider: 'ashby', slug: 'ramp' },
  { name: 'Mercury', provider: 'ashby', slug: 'mercury' },
  { name: 'Deel', provider: 'ashby', slug: 'deel' },
  { name: 'Notion', provider: 'ashby', slug: 'notion' },
  { name: 'Vercel', provider: 'ashby', slug: 'vercel' },
  { name: 'Supabase', provider: 'ashby', slug: 'supabase' },
  { name: 'Figma', provider: 'greenhouse', slug: 'figma' },
  { name: 'HubSpot', provider: 'greenhouse', slug: 'hubspot' },
  { name: 'Zendesk', provider: 'greenhouse', slug: 'zendesk' },
];

export function normalizeGreenhouse(raw: unknown, company: string): NormalizedJob | null {
  const r = asRecord(raw);
  const title = asStr(r.title).trim();
  const location = asStr(asRecord(r.location).name);
  const applyUrl = asStr(r.absolute_url);
  if (!title || !applyUrl || !isIndiaLocation(location)) return null;
  const dept = asArray(r.departments).map((d) => asStr(asRecord(d).name)).join(' ');
  return baseJob({
    source: 'greenhouse', externalId: asStr(r.id), title, company, location,
    workMode: inferWorkMode(location),
    description: stripHtml(asStr(r.content)).slice(0, 6000),
    isSnippet: false, applyUrl, sourceUrl: applyUrl,
    sourceBoard: 'Company career page',
    postedAt: r.updated_at ? new Date(asStr(r.updated_at)) : new Date(),
    salaryCurrency: 'INR', salaryPredicted: false,
    isRemoteIndia: inferWorkMode(location) === 'remote',
    categoryLabel: dept,
  });
}
export function normalizeLever(raw: unknown, company: string): NormalizedJob | null {
  const r = asRecord(raw);
  const cats = asRecord(r.categories);
  const title = asStr(r.text).trim();
  const location = asStr(cats.location);
  const applyUrl = asStr(r.applyUrl) || asStr(r.hostedUrl);
  if (!title || !applyUrl || !isIndiaLocation(location)) return null;
  return baseJob({
    source: 'lever', externalId: asStr(r.id), title, company, location,
    workMode: inferWorkMode(`${location} ${asStr(r.workplaceType)}`),
    description: stripHtml(asStr(r.descriptionPlain) || asStr(r.description)).slice(0, 6000),
    isSnippet: false, applyUrl, sourceUrl: asStr(r.hostedUrl) || applyUrl,
    sourceBoard: 'Company career page',
    postedAt: r.createdAt ? new Date(Number(r.createdAt)) : new Date(),
    salaryCurrency: 'INR', salaryPredicted: false,
    isRemoteIndia: inferWorkMode(location) === 'remote',
    categoryLabel: `${asStr(cats.team)} ${asStr(cats.department)}`,
  });
}
export function normalizeAshby(raw: unknown, company: string): NormalizedJob | null {
  const r = asRecord(raw);
  const title = asStr(r.title).trim();
  const location = asStr(r.location);
  const applyUrl = asStr(r.applyUrl) || asStr(r.jobUrl);
  if (!title || !applyUrl || !isIndiaLocation(location)) return null;
  const comp = asRecord(r.compensation);
  return baseJob({
    source: 'ashby', externalId: asStr(r.id), title, company, location,
    workMode: r.isRemote ? 'remote' : inferWorkMode(location),
    description: stripHtml(asStr(r.descriptionHtml) || asStr(r.descriptionPlain)).slice(0, 6000),
    isSnippet: false, applyUrl, sourceUrl: asStr(r.jobUrl) || applyUrl,
    sourceBoard: 'Company career page',
    postedAt: r.publishedAt ? new Date(asStr(r.publishedAt)) : new Date(),
    salaryMin: asNum(comp.minValue), salaryMax: asNum(comp.maxValue),
    salaryCurrency: asStr(comp.currencyCode) || 'INR', salaryPredicted: false,
    salaryPeriod: asStr(comp.interval) || undefined,
    isRemoteIndia: Boolean(r.isRemote),
    categoryLabel: `${asStr(r.departmentName)} ${asStr(r.teamName)}`,
  });
}

export async function fetchAtsJobs(fetchFn: FetchFn = fetch): Promise<NormalizedJob[]> {
  const jobs: NormalizedJob[] = [];
  await Promise.all(ATS_COMPANIES.map(async (c) => {
    try {
      if (c.provider === 'greenhouse') {
        const data = asRecord(await getJson(fetchFn, `https://boards-api.greenhouse.io/v1/boards/${c.slug}/jobs?content=true`));
        for (const raw of asArray(data.jobs)) { const j = normalizeGreenhouse(raw, c.name); if (j) jobs.push(j); }
      } else if (c.provider === 'lever') {
        const data = await getJson(fetchFn, `https://api.lever.co/v0/postings/${c.slug}?mode=json`);
        for (const raw of asArray(data)) { const j = normalizeLever(raw, c.name); if (j) jobs.push(j); }
      } else {
        const data = asRecord(await getJson(fetchFn, `https://api.ashbyhq.com/posting-api/job-board/${c.slug}?includeCompensation=true`));
        for (const raw of asArray(data.jobs)) { const j = normalizeAshby(raw, c.name); if (j) jobs.push(j); }
      }
    } catch { /* one board failing never blocks others */ }
  }));
  return dedupeNormalized(jobs);
}

// ---------------------------------------------------------------- remote feeds
export function normalizeJobicy(raw: unknown): NormalizedJob | null {
  const r = asRecord(raw);
  const geo = asStr(r.jobGeo);
  if (!/india|worldwide|asia|anywhere/i.test(geo)) return null;
  const title = asStr(r.jobTitle).trim();
  const applyUrl = asStr(r.url);
  if (!title || !applyUrl) return null;
  return baseJob({
    source: 'jobicy', externalId: asStr(r.id), title,
    company: asStr(r.companyName) || 'Company not disclosed',
    location: geo ? `Remote (${geo})` : 'Remote', workMode: 'remote',
    description: stripHtml(asStr(r.jobDescription)).slice(0, 4000),
    isSnippet: false, applyUrl, sourceUrl: applyUrl, sourceBoard: 'via Jobicy',
    postedAt: r.pubDate ? new Date(asStr(r.pubDate)) : new Date(),
    salaryMin: asNum(r.annualSalaryMin), salaryMax: asNum(r.annualSalaryMax),
    salaryCurrency: asStr(r.salaryCurrency) || 'USD', salaryPredicted: false,
    salaryPeriod: 'year', isRemoteIndia: true,
    categoryLabel: asArray(r.jobIndustry).join(' '),
  });
}
export function normalizeHimalayas(raw: unknown): NormalizedJob | null {
  const r = asRecord(raw);
  const restrictions = asArray(r.locationRestrictions).map(asStr);
  if (restrictions.length > 0 && !restrictions.some((x) => /india/i.test(x))) return null;
  const title = asStr(r.title).trim();
  const applyUrl = asStr(r.applicationLink) || asStr(r.guid);
  if (!title || !applyUrl) return null;
  return baseJob({
    source: 'himalayas', externalId: asStr(r.guid) || applyUrl, title,
    company: asStr(r.companyName) || 'Company not disclosed',
    location: restrictions.length ? `Remote (${restrictions.join(', ')})` : 'Remote (Worldwide)',
    workMode: 'remote',
    description: stripHtml(asStr(r.description)).slice(0, 4000),
    isSnippet: false, applyUrl, sourceUrl: asStr(r.guid) || applyUrl,
    sourceBoard: 'via Himalayas',
    postedAt: r.pubDate ? new Date(Number(r.pubDate) * 1000) : new Date(),
    salaryMin: asNum(r.minSalary), salaryMax: asNum(r.maxSalary),
    salaryCurrency: asStr(r.currency) || 'USD', salaryPredicted: false,
    salaryPeriod: asStr(r.salaryPeriod) || undefined, isRemoteIndia: true,
    categoryLabel: asArray(r.categories).join(' '),
  });
}
export async function fetchRemoteJobs(fetchFn: FetchFn = fetch): Promise<NormalizedJob[]> {
  const jobs: NormalizedJob[] = [];
  try {
    const data = asRecord(await getJson(fetchFn, 'https://jobicy.com/api/v2/remote-jobs?count=50'));
    for (const raw of asArray(data.jobs)) { const j = normalizeJobicy(raw); if (j) jobs.push(j); }
  } catch { /* isolated */ }
  try {
    const data = asRecord(await getJson(fetchFn, 'https://himalayas.app/jobs/api?limit=20'));
    for (const raw of asArray(data.jobs)) { const j = normalizeHimalayas(raw); if (j) jobs.push(j); }
  } catch { /* isolated */ }
  return dedupeNormalized(jobs);
}

// ---------------------------------------------------------------- Jooble
export async function fetchJoobleJobs(
  fetchFn: FetchFn = fetch,
  env: Record<string, string | undefined> = process.env
): Promise<{ jobs: NormalizedJob[]; skipped: boolean }> {
  const key = env.JOOBLE_API_KEY;
  if (!key) return { jobs: [], skipped: true };
  const jobs: NormalizedJob[] = [];
  for (const keywords of ['fresher', 'internship', 'sales executive', 'staff nurse', 'accountant', 'teacher']) {
    const data = asRecord(await getJson(fetchFn, `https://jooble.org/api/${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keywords, location: 'India', page: 1 }),
    }));
    for (const raw of asArray(data.jobs)) {
      const r = asRecord(raw);
      const title = asStr(r.title).trim();
      const applyUrl = asStr(r.link);
      if (!title || !applyUrl) continue;
      const location = asStr(r.location) || 'India';
      jobs.push(baseJob({
        source: 'jooble', externalId: asStr(r.id) || applyUrl, title,
        company: asStr(r.company) || 'Company not disclosed', location,
        workMode: inferWorkMode(`${title} ${location}`),
        description: stripHtml(asStr(r.snippet)), isSnippet: true,
        applyUrl, sourceUrl: applyUrl, sourceBoard: 'via Jooble',
        postedAt: r.updated ? new Date(asStr(r.updated)) : new Date(),
        salaryCurrency: 'INR', salaryPredicted: false,
        isRemoteIndia: inferWorkMode(location) === 'remote',
      }));
    }
  }
  return { jobs: dedupeNormalized(jobs), skipped: false };
}

// ---------------------------------------------------------------- RSS news
export const NEWS_FEEDS = [
  { name: 'Economic Times Jobs', url: 'https://economictimes.indiatimes.com/jobs/rssfeeds/107115.cms', category: 'jobs' },
  { name: 'Business Standard', url: 'https://www.business-standard.com/rss/economy-102.rss', category: 'economy' },
  { name: 'Hindu BusinessLine', url: 'https://www.thehindubusinessline.com/economy/feeder/default.rss', category: 'economy' },
];
export interface NormalizedNews { sourceName: string; title: string; summary?: string; url: string; category: string; publishedAt: Date }
export function parseRss(xml: string, feed: { name: string; category: string }, now = new Date()): NormalizedNews[] {
  const items: NormalizedNews[] = [];
  const pick = (block: string, tag: string) => {
    const m = block.match(new RegExp(`<${tag}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`, 'i'));
    return m ? stripHtml(m[1]) : '';
  };
  for (const m of xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)) {
    const block = m[0];
    const title = pick(block, 'title');
    const url = pick(block, 'link');
    const publishedAt = new Date(pick(block, 'pubDate') || now);
    if (!title || !url || Number.isNaN(publishedAt.getTime())) continue;
    if (now.getTime() - publishedAt.getTime() > 30 * 86_400_000) continue;
    items.push({ sourceName: feed.name, title, summary: pick(block, 'description').slice(0, 500), url, category: feed.category, publishedAt });
  }
  return items;
}

// ---------------------------------------------------------------- persistence
function slugFor(job: NormalizedJob): string {
  const base = `${job.company}-${job.title}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);
  return `${base}-${job.fingerprint.slice(0, 8)}`;
}
const SPEC_TO_PRISMA: Record<Specialization, 'frontend' | 'backend' | 'fullstack' | 'data_ai' | 'qa_testing' | 'devops_cloud' | 'ui_ux_design'> = {
  frontend: 'frontend', backend: 'backend', fullstack: 'fullstack', 'data-ai': 'data_ai',
  'qa-testing': 'qa_testing', 'devops-cloud': 'devops_cloud', 'ui-ux-design': 'ui_ux_design',
};
function freshnessTag(postedAt: Date): 'h24' | 'd3' | 'd7' | 'd30' | 'older' {
  const h = (Date.now() - postedAt.getTime()) / 3_600_000;
  return h <= 24 ? 'h24' : h <= 72 ? 'd3' : h <= 168 ? 'd7' : h <= 720 ? 'd30' : 'older';
}

export interface RunResult {
  source: string; status: 'success' | 'skipped' | 'error';
  fetched: number; inserted: number; updated: number; expired: number; deduped: number; error?: string;
}

async function persistJobs(jobs: NormalizedJob[]): Promise<{ inserted: number; updated: number; deduped: number }> {
  let inserted = 0, updated = 0, deduped = 0;
  for (const job of jobs) {
    if (isExpired(job)) continue;
    const data = {
      title: job.title, company: job.company, companyType: 'product' as const,
      location: job.location, workMode: job.workMode, experienceLevel: job.experienceLevel,
      specialization: job.specialization.map((s) => SPEC_TO_PRISMA[s]),
      techStack: [] as string[], postedAt: job.postedAt, freshnessTag: freshnessTag(job.postedAt),
      ghostRiskScore: 10, ghostRiskLevel: 'verified' as const,
      sourceBoard: job.sourceBoard, applyUrl: job.applyUrl, description: job.description,
      requirements: [] as string[], highlights: [] as string[],
      salaryMin: job.salaryMin ?? null, salaryMax: job.salaryMax ?? null,
      salaryCurrency: job.salaryCurrency, isRemoteIndia: job.isRemoteIndia,
      source: job.source, externalId: job.externalId, sourceUrl: job.sourceUrl ?? null,
      fingerprint: job.fingerprint, category: job.category,
      salaryPredicted: job.salaryPredicted, salaryPeriod: job.salaryPeriod ?? null,
      isSnippet: job.isSnippet, isSample: false, missedRuns: 0,
      isActive: true, status: 'open' as const, lastSeenAt: new Date(), fulfilledAt: null,
    };
    const existing = await prisma.job.findUnique({
      where: { source_externalId: { source: job.source, externalId: job.externalId } },
      select: { id: true },
    });
    if (existing) {
      await prisma.job.update({ where: { id: existing.id }, data });
      updated++;
      continue;
    }
    const dupe = await prisma.job.findFirst({
      where: { fingerprint: job.fingerprint, isSample: false },
      select: { id: true, source: true },
    });
    if (dupe) {
      const p = (s: string) => SOURCE_PRIORITY[s] ?? 1;
      if (p(job.source) <= p(dupe.source)) { deduped++; continue; }
      await prisma.job.update({ where: { id: dupe.id }, data });
      updated++;
      continue;
    }
    await prisma.job.create({ data: { slug: slugFor(job), ...data } });
    inserted++;
  }
  return { inserted, updated, deduped };
}

export async function expireStaleJobs(now = new Date()): Promise<number> {
  const active = await prisma.job.findMany({
    where: { isSample: false, status: 'open' },
    select: { id: true, postedAt: true, experienceLevel: true, missedRuns: true },
  });
  const staleIds = active.filter((j) => isExpired(j, now)).map((j) => j.id);
  if (staleIds.length === 0) return 0;
  const res = await prisma.job.updateMany({
    where: { id: { in: staleIds } },
    data: { status: 'closed', isActive: false, fulfilledAt: now },
  });
  return res.count;
}

export async function runIngestion(source: IngestionSourceId, fetchFn: FetchFn = fetch): Promise<RunResult> {
  const run = await prisma.ingestionRun.create({ data: { source, status: 'running' } }).catch(() => null);
  const finish = async (r: RunResult) => {
    if (run) {
      await prisma.ingestionRun.update({
        where: { id: run.id },
        data: { status: r.status, finishedAt: new Date(), fetched: r.fetched, inserted: r.inserted, updated: r.updated, expired: r.expired, deduped: r.deduped, error: r.error ?? null },
      }).catch(() => undefined);
    }
    return r;
  };
  try {
    if (source === 'news') {
      let fetched = 0, inserted = 0;
      for (const feed of NEWS_FEEDS) {
        try {
          const res = await fetchFn(feed.url, { headers: UA });
          if (!res.ok) continue;
          const items = parseRss(await res.text(), feed);
          fetched += items.length;
          for (const item of items) {
            const created = await prisma.newsItem.upsert({
              where: { url: item.url }, update: {}, create: item, select: { fetchedAt: true },
            });
            if (Date.now() - created.fetchedAt.getTime() < 60_000) inserted++;
          }
        } catch { /* isolated per feed */ }
      }
      const expired = await expireStaleJobs();
      return finish({ source, status: 'success', fetched, inserted, updated: 0, expired, deduped: 0 });
    }
    let jobs: NormalizedJob[] = [];
    let skipped = false;
    if (source === 'adzuna') { const r = await fetchAdzunaJobs(fetchFn); jobs = r.jobs; skipped = r.skipped; }
    else if (source === 'ats') jobs = await fetchAtsJobs(fetchFn);
    else if (source === 'remote') jobs = await fetchRemoteJobs(fetchFn);
    else { const r = await fetchJoobleJobs(fetchFn); jobs = r.jobs; skipped = r.skipped; }
    if (skipped) return finish({ source, status: 'skipped', fetched: 0, inserted: 0, updated: 0, expired: 0, deduped: 0, error: 'API key not configured in env' });
    const persisted = await persistJobs(jobs);
    return finish({ source, status: 'success', fetched: jobs.length, ...persisted, expired: 0 });
  } catch (error) {
    return finish({
      source, status: 'error', fetched: 0, inserted: 0, updated: 0, expired: 0, deduped: 0,
      error: error instanceof Error ? error.message.slice(0, 500) : 'Unknown error',
    });
  }
}

export async function getLastIngestionAt(): Promise<string | null> {
  try {
    const run = await prisma.ingestionRun.findFirst({
      where: { status: 'success' }, orderBy: { finishedAt: 'desc' }, select: { finishedAt: true },
    });
    return run?.finishedAt?.toISOString() ?? null;
  } catch { return null; }
}
