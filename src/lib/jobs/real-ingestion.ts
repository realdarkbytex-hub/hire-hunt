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
import { safeHttpsUrl } from '@/lib/security';
import { clampPostedDate, extractSkills, inferNewsTopic, isEngineeringTitle, normalizeLocation, stripHtmlText } from '@/lib/jobs/enrich';

export type IngestionSourceId = 'adzuna' | 'ats' | 'remote' | 'jooble' | 'news';

export interface NormalizedJob {
  source: string; // adzuna | greenhouse | lever | ashby | smartrecruiters | workable | jobicy | himalayas | jooble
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
  techStack: string[];
}

type FetchFn = typeof fetch;
const UA = { 'User-Agent': 'HireHunt/1.0 (+https://gethirehunt.dev)' };

// ---------------------------------------------------------------- helpers
export const stripHtml = stripHtmlText;

export function fingerprintFor(title: string, company: string, location: string): string {
  const norm = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const city = norm(location).split(' ')[0] ?? '';
  return createHash('sha256').update(`${norm(title)}|${norm(company)}|${city}`).digest('hex');
}

// Word-boundary match: plain substring made "Indianapolis, IN" an India
// job (found live on the Block board, 22 Dec 2026).
const INDIA_LOCATION_RE =
  /\b(india|bengaluru|bangalore|mumbai|delhi|gurgaon|gurugram|noida|hyderabad|pune|chennai|kolkata|ahmedabad|jaipur|kochi|coimbatore|indore|lucknow|chandigarh|mysuru|mysore|vadodara|surat|nagpur|bhopal|patna|guwahati|bhubaneswar|visakhapatnam|vizag|thiruvananthapuram|trivandrum|madurai|kanpur|nashik|rajkot|varanasi|dehradun|mohali|panchkula|kozhikode|thrissur|ranchi|raipur|jodhpur|udaipur|ludhiana|amritsar|agra|meerut|gandhinagar|thane|worldwide)\b/i;
export function isIndiaLocation(location: string): boolean {
  return INDIA_LOCATION_RE.test(location);
}
/** First India location in a list (primary + secondary offices), if any. */
export function pickIndiaLocation(locations: string[]): string | null {
  return locations.find((l) => l && isIndiaLocation(l)) ?? null;
}

export function inferWorkMode(text: string): WorkMode {
  const t = text.toLowerCase();
  if (t.includes('hybrid')) return 'hybrid';
  if (t.includes('remote') || t.includes('work from home') || t.includes('wfh') || t.includes('home based') || t.includes('home-based')) return 'remote';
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
  // Title guard first: "Salesforce Developer" / "Technical Staff Engineer"
  // are engineering roles, not Sales, whatever the source category says.
  if (isEngineeringTitle(title)) {
    return /\b(mechanical|electrical|civil|production)\b/i.test(title) ? 'Core Engineering' : 'Software';
  }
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
  greenhouse: 5, lever: 5, ashby: 5, smartrecruiters: 5, workable: 5, adzuna: 4, jooble: 3, jobicy: 2, himalayas: 2,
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

function baseJob(p: Omit<NormalizedJob, 'fingerprint' | 'specialization' | 'experienceLevel' | 'category' | 'techStack'> & {
  categoryLabel?: string;
}): NormalizedJob {
  const location = normalizeLocation(p.location);
  return {
    ...p,
    postedAt: clampPostedDate(p.postedAt),
    location,
    description: stripHtmlText(p.description),
    techStack: extractSkills(p.title, p.description),
    category: inferProfession(p.title, p.categoryLabel ?? ''),
    experienceLevel: inferExperience(p.title, p.description),
    specialization: inferSpecialization(p.title, p.description),
    fingerprint: fingerprintFor(p.title, p.company, location),
  };
}

export const FETCH_TIMEOUT_MS = 10_000;
export function timeoutSignal(ms = FETCH_TIMEOUT_MS): AbortSignal | undefined {
  return typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal
    ? AbortSignal.timeout(ms) : undefined;
}
/** Bounded-concurrency map; results keep input order, failures are caller's job. */
export async function mapWithConcurrency<T, R>(
  items: T[], limit: number, fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getJson(
  fetchFn: FetchFn, url: string, init?: RequestInit, retries = 0
): Promise<unknown> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetchFn(url, {
        ...init,
        // Fresh timeout per attempt; a shared signal would already be aborted.
        signal: init?.signal ?? timeoutSignal(),
        headers: { ...UA, ...(init?.headers ?? {}) },
      });
      if (!res.ok) {
        const err = new Error(`HTTP ${res.status} for ${url.split('?')[0]}`);
        // 4xx (dead slug, bad key) will not heal on retry; 429/5xx might.
        if (res.status !== 429 && res.status < 500) throw err;
        lastError = err;
      } else {
        return await res.json();
      }
    } catch (err) {
      if (err instanceof Error && /^HTTP 4(?!29)/.test(err.message)) throw err;
      lastError = err; // timeout / network: transient, retry below
    }
    if (attempt < retries) await sleep(300 * (attempt + 1) + Math.random() * 200);
  }
  throw lastError instanceof Error ? lastError : new Error(`fetch failed for ${url.split('?')[0]}`);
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
// 10 categories + fresher + internship = 12 calls/run max (25-call test plan safe).
export const ADZUNA_CATEGORIES = [
  'it-jobs', 'engineering-jobs', 'healthcare-nursing-jobs', 'sales-jobs',
  'accounting-finance-jobs', 'hr-jobs', 'teaching-jobs', 'hospitality-catering-jobs',
  'customer-services-jobs', 'creative-design-jobs',
];
export const ADZUNA_MAX_CALLS = 12;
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
  const queries: Array<Record<string, string>> = [
    ...ADZUNA_CATEGORIES.map((category) => ({ category })),
    { what: 'fresher' }, { what: 'internship' },
  ].slice(0, ADZUNA_MAX_CALLS);
  const perQuery = await mapWithConcurrency(queries, 5, async (q) => {
    try {
      const params = new URLSearchParams({
        app_id: appId, app_key: appKey, results_per_page: '50',
        sort_by: 'date', max_days_old: '45', 'content-type': 'application/json', ...q,
      });
      const data = asRecord(await getJson(fetchFn, `https://api.adzuna.com/v1/api/jobs/in/search/1?${params}`));
      return asArray(data.results)
        .map((raw) => normalizeAdzuna(raw))
        .filter((j): j is NormalizedJob => j !== null);
    } catch { return []; /* one slow/failed query never kills the run */ }
  });
  return { jobs: dedupeNormalized(perQuery.flat()), skipped: false, calls: queries.length };
}
// ---------------------------------------------------------------- ATS boards
export interface AtsCompany { name: string; provider: 'greenhouse' | 'lever' | 'ashby' | 'smartrecruiters' | 'workable'; slug: string }
/**
 * Curated India-hiring boards (208). Every slug was verified live against
 * the provider's public API on 22-23 Dec 2026; most had India-location roles
 * open that day, the rest are global/remote boards whose India roles
 * rotate. Removed that day after 404 on all three providers: Postman,
 * BrowserStack, Razorpay, Chargebee, Atlassian, Netflix, Deel, HubSpot,
 * Zendesk (Freshworks moved Greenhouse -> Lever). Failures are isolated
 * per board, so a board going dark never breaks the run.
 */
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
  { name: 'Figma', provider: 'greenhouse', slug: 'figma' },
  { name: 'Meesho', provider: 'lever', slug: 'meesho' },
  { name: 'CRED', provider: 'lever', slug: 'cred' },
  { name: 'Spotify', provider: 'lever', slug: 'spotify' },
  { name: 'Freshworks', provider: 'smartrecruiters', slug: 'freshworks' }, // lever board empty 23 Dec 2026; SR: 113 postings, 22 India
  { name: 'Linear', provider: 'ashby', slug: 'linear' },
  { name: 'Ramp', provider: 'ashby', slug: 'ramp' },
  { name: 'Mercury', provider: 'ashby', slug: 'mercury' },
  { name: 'Notion', provider: 'ashby', slug: 'notion' },
  { name: 'Vercel', provider: 'ashby', slug: 'vercel' },
  { name: 'Supabase', provider: 'ashby', slug: 'supabase' },
  { name: 'Paytm', provider: 'lever', slug: 'paytm' },
  { name: 'Okta', provider: 'greenhouse', slug: 'okta' },
  { name: 'Zscaler', provider: 'greenhouse', slug: 'zscaler' },
  { name: 'Databricks', provider: 'greenhouse', slug: 'databricks' },
  { name: 'Rubrik', provider: 'greenhouse', slug: 'rubrik' },
  { name: 'HighRadius', provider: 'greenhouse', slug: 'highradius' },
  { name: 'Zeta', provider: 'lever', slug: 'zeta' },
  { name: 'Roblox', provider: 'greenhouse', slug: 'roblox' },
  { name: 'Mindtickle', provider: 'lever', slug: 'mindtickle' },
  { name: 'Airwallex', provider: 'ashby', slug: 'airwallex' },
  { name: 'Deliveroo', provider: 'greenhouse', slug: 'deliveroo' },
  { name: 'Scopely', provider: 'greenhouse', slug: 'scopely' },
  { name: 'JFrog', provider: 'greenhouse', slug: 'jfrog' },
  { name: 'Sumo Logic', provider: 'greenhouse', slug: 'sumologic' },
  { name: 'OpenAI', provider: 'ashby', slug: 'openai' },
  { name: 'Snowflake', provider: 'ashby', slug: 'snowflake' },
  { name: 'Twilio', provider: 'greenhouse', slug: 'twilio' },
  { name: 'Sauce Labs', provider: 'greenhouse', slug: 'saucelabs' },
  { name: 'Groww', provider: 'greenhouse', slug: 'groww' },
  { name: 'Anthropic', provider: 'greenhouse', slug: 'anthropic' },
  { name: 'Turing', provider: 'greenhouse', slug: 'turing' },
  { name: 'Handshake', provider: 'ashby', slug: 'handshake' },
  { name: 'Druva', provider: 'greenhouse', slug: 'druva' },
  { name: 'New Relic', provider: 'greenhouse', slug: 'newrelic' },
  { name: 'ElevenLabs', provider: 'ashby', slug: 'elevenlabs' },
  { name: 'Black Duck', provider: 'greenhouse', slug: 'blackduck' },
  { name: 'Showpad', provider: 'greenhouse', slug: 'showpad' },
  { name: 'Agoda', provider: 'greenhouse', slug: 'agoda' },
  { name: 'Together AI', provider: 'greenhouse', slug: 'togetherai' },
  { name: 'Sonatype', provider: 'lever', slug: 'sonatype' },
  { name: 'Cerebras', provider: 'ashby', slug: 'cerebras' },
  { name: 'Kenko', provider: 'lever', slug: 'kenko' },
  { name: 'Mixpanel', provider: 'greenhouse', slug: 'mixpanel' },
  { name: 'LaunchDarkly', provider: 'greenhouse', slug: 'launchdarkly' },
  { name: 'GoDaddy', provider: 'greenhouse', slug: 'godaddy' },
  { name: 'Outreach', provider: 'lever', slug: 'outreach' },
  { name: 'Observe.AI', provider: 'greenhouse', slug: 'observeai' },
  { name: 'Wrike', provider: 'greenhouse', slug: 'wrike' },
  { name: 'Adyen', provider: 'greenhouse', slug: 'adyen' },
  { name: 'Binance', provider: 'greenhouse', slug: 'binance' },
  { name: 'Vonage', provider: 'greenhouse', slug: 'vonage' },
  { name: 'Redis', provider: 'ashby', slug: 'redis' },
  { name: 'Sama', provider: 'greenhouse', slug: 'samainc' },
  { name: 'Duolingo', provider: 'greenhouse', slug: 'duolingo' },
  { name: 'Scale AI', provider: 'greenhouse', slug: 'scaleai' },
  { name: 'Salesloft', provider: 'greenhouse', slug: 'salesloft' },
  { name: 'Fastly', provider: 'greenhouse', slug: 'fastly' },
  { name: 'Labelbox', provider: 'greenhouse', slug: 'labelbox' },
  { name: 'Appen', provider: 'greenhouse', slug: 'appen' },
  { name: 'Zapier', provider: 'ashby', slug: 'zapier' },
  { name: 'Thoughtworks', provider: 'ashby', slug: 'thoughtworks' },
  { name: 'Fivetran', provider: 'greenhouse', slug: 'fivetran' },
  { name: 'Plane', provider: 'ashby', slug: 'plane' },
  { name: 'ClickHouse', provider: 'ashby', slug: 'clickhouse' },
  { name: 'Bitwarden', provider: 'greenhouse', slug: 'bitwarden' },
  { name: 'Harvey', provider: 'ashby', slug: 'harvey' },
  { name: 'Canonical', provider: 'greenhouse', slug: 'canonical' },
  { name: 'Asana', provider: 'greenhouse', slug: 'asana' },
  { name: 'PagerDuty', provider: 'greenhouse', slug: 'pagerduty' },
  { name: 'Perplexity', provider: 'ashby', slug: 'perplexity' },
  { name: 'Snyk', provider: 'ashby', slug: 'snyk' },
  { name: 'Amplitude', provider: 'ashby', slug: 'amplitude' },
  { name: 'ClickUp', provider: 'ashby', slug: 'clickup' },
  // --- 23 Dec 2026 expansion (more-jobs): slug sweep of 1,152 candidate
  // companies x 5 providers; every board below returned live postings
  // that day. India counts are first-page for SmartRecruiters.
  { name: 'Swiggy', provider: 'smartrecruiters', slug: 'swiggy' }, // verified 23 Dec 2026: 133 postings, 100 India (first page)
  { name: 'Exponent Energy', provider: 'workable', slug: 'exponent-energy' }, // verified 23 Dec 2026: 70 postings, 70 India (first page)
  { name: 'Pure Storage', provider: 'greenhouse', slug: 'purestorage' }, // verified 23 Dec 2026: 462 postings, 69 India (first page)
  { name: 'NICE', provider: 'greenhouse', slug: 'nice' }, // verified 23 Dec 2026: 159 postings, 31 India (first page)
  { name: 'Smartsheet', provider: 'greenhouse', slug: 'smartsheet' }, // verified 23 Dec 2026: 76 postings, 27 India (first page)
  { name: 'ConnectWise', provider: 'greenhouse', slug: 'connectwise' }, // verified 23 Dec 2026: 60 postings, 27 India (first page)
  { name: 'Kaseya', provider: 'greenhouse', slug: 'kaseya' }, // verified 23 Dec 2026: 70 postings, 21 India (first page)
  { name: 'Five9', provider: 'greenhouse', slug: 'five9' }, // verified 23 Dec 2026: 96 postings, 17 India (first page)
  { name: 'Saviynt', provider: 'lever', slug: 'saviynt' }, // verified 23 Dec 2026: 63 postings, 17 India (first page)
  { name: 'HackerRank', provider: 'greenhouse', slug: 'hackerrank' }, // verified 23 Dec 2026: 28 postings, 17 India (first page)
  { name: 'Appian', provider: 'greenhouse', slug: 'appian' }, // verified 23 Dec 2026: 159 postings, 12 India (first page)
  { name: 'Wise', provider: 'smartrecruiters', slug: 'wise' }, // verified 23 Dec 2026: 288 postings, 11 India (first page)
  { name: 'ZoomInfo', provider: 'greenhouse', slug: 'zoominfo' }, // verified 23 Dec 2026: 80 postings, 11 India (first page)
  { name: 'Commvault', provider: 'greenhouse', slug: 'commvault' }, // verified 23 Dec 2026: 56 postings, 10 India (first page)
  { name: 'ixigo', provider: 'smartrecruiters', slug: 'ixigo' }, // verified 23 Dec 2026: 10 postings, 10 India (first page)
  { name: 'Vultr', provider: 'ashby', slug: 'vultr' }, // verified 23 Dec 2026: 72 postings, 8 India (first page)
  { name: 'Zuora', provider: 'greenhouse', slug: 'zuora' }, // verified 23 Dec 2026: 42 postings, 8 India (first page)
  { name: '6sense', provider: 'greenhouse', slug: '6sense' }, // verified 23 Dec 2026: 34 postings, 8 India (first page)
  { name: 'Ui Path', provider: 'ashby', slug: 'uipath' }, // verified 23 Dec 2026: 105 postings, 7 India (first page)
  { name: 'Verint', provider: 'ashby', slug: 'verint' }, // verified 23 Dec 2026: 43 postings, 7 India (first page)
  { name: 'Apollo', provider: 'ashby', slug: 'apollo' }, // verified 23 Dec 2026: 27 postings, 4 India (first page)
  { name: 'Unacademy', provider: 'smartrecruiters', slug: 'unacademy' }, // verified 23 Dec 2026: 3 postings, 3 India (first page)
  { name: 'Continental', provider: 'smartrecruiters', slug: 'continental' }, // verified 23 Dec 2026: 545 postings, 2 India (first page)
  { name: 'PingIdentity', provider: 'greenhouse', slug: 'pingidentity' }, // verified 23 Dec 2026: 66 postings, 2 India (first page)
  { name: 'Narayana Health', provider: 'smartrecruiters', slug: 'narayanahealth' }, // verified 23 Dec 2026: 2 postings, 2 India (first page)
  { name: 'NinjaOne', provider: 'greenhouse', slug: 'ninjaone' }, // verified 23 Dec 2026: 159 postings, 1 India (first page)
  { name: 'Demandbase', provider: 'ashby', slug: 'demandbase' }, // verified 23 Dec 2026: 11 postings, 1 India (first page)
  { name: 'Amity University', provider: 'smartrecruiters', slug: 'amityuniversity' }, // verified 23 Dec 2026: 1 postings, 1 India (first page)
  { name: 'FreeCharge', provider: 'smartrecruiters', slug: 'freecharge' }, // verified 23 Dec 2026: 1 postings, 1 India (first page)
  { name: 'GripInvest', provider: 'smartrecruiters', slug: 'gripinvest' }, // verified 23 Dec 2026: 1 postings, 1 India (first page)
  { name: 'InterviewBit', provider: 'smartrecruiters', slug: 'interviewbit' }, // verified 23 Dec 2026: 1 postings, 1 India (first page)
  { name: 'Lendingkart', provider: 'smartrecruiters', slug: 'lendingkart' }, // verified 23 Dec 2026: 1 postings, 1 India (first page)
  { name: 'MedPlus', provider: 'smartrecruiters', slug: 'medplus' }, // verified 23 Dec 2026: 1 postings, 1 India (first page)
  { name: 'NoBroker', provider: 'smartrecruiters', slug: 'nobroker' }, // verified 23 Dec 2026: 1 postings, 1 India (first page)
  { name: 'Statiq', provider: 'smartrecruiters', slug: 'statiq' }, // verified 23 Dec 2026: 1 postings, 1 India (first page)
  { name: 'Upstox', provider: 'smartrecruiters', slug: 'upstox' }, // verified 23 Dec 2026: 1 postings, 1 India (first page)
  { name: 'Accor', provider: 'smartrecruiters', slug: 'accor' }, // verified 23 Dec 2026: 441 postings, 0 India (first page)
  { name: 'Braze', provider: 'greenhouse', slug: 'braze' }, // verified 23 Dec 2026: 388 postings, 0 India (first page)
  { name: 'Palantir', provider: 'lever', slug: 'palantir' }, // verified 23 Dec 2026: 315 postings, 0 India (first page)
  { name: 'Robinhood', provider: 'greenhouse', slug: 'robinhood' }, // verified 23 Dec 2026: 216 postings, 0 India (first page)
  { name: 'Affirm', provider: 'greenhouse', slug: 'affirm' }, // verified 23 Dec 2026: 211 postings, 0 India (first page)
  { name: 'Block', provider: 'greenhouse', slug: 'block' }, // verified 23 Dec 2026: 175 postings, 0 India (first page)
  { name: 'Intercom', provider: 'greenhouse', slug: 'intercom' }, // verified 23 Dec 2026: 159 postings, 0 India (first page)
  { name: 'Lyft', provider: 'greenhouse', slug: 'lyft' }, // verified 23 Dec 2026: 158 postings, 0 India (first page)
  { name: 'Cohere', provider: 'ashby', slug: 'cohere' }, // verified 23 Dec 2026: 138 postings, 0 India (first page)
  { name: 'Klaviyo', provider: 'greenhouse', slug: 'klaviyo' }, // verified 23 Dec 2026: 110 postings, 0 India (first page)
  { name: 'Gusto', provider: 'greenhouse', slug: 'gusto' }, // verified 23 Dec 2026: 83 postings, 0 India (first page)
  { name: 'Instacart', provider: 'greenhouse', slug: 'instacart' }, // verified 23 Dec 2026: 71 postings, 0 India (first page)
  { name: 'Monzo', provider: 'greenhouse', slug: 'monzo' }, // verified 23 Dec 2026: 64 postings, 0 India (first page)
  { name: 'Ashby', provider: 'ashby', slug: 'ashby' }, // verified 23 Dec 2026: 60 postings, 0 India (first page)
  { name: 'Braintrust', provider: 'ashby', slug: 'braintrust' }, // verified 23 Dec 2026: 41 postings, 0 India (first page)
  { name: 'Render', provider: 'ashby', slug: 'render' }, // verified 23 Dec 2026: 41 postings, 0 India (first page)
  { name: 'Snorkel AI', provider: 'greenhouse', slug: 'snorkelai' }, // verified 23 Dec 2026: 41 postings, 0 India (first page)
  { name: 'Optimizely', provider: 'smartrecruiters', slug: 'optimizely' }, // verified 23 Dec 2026: 40 postings, 0 India (first page)
  { name: 'Bandwidth', provider: 'greenhouse', slug: 'bandwidth' }, // verified 23 Dec 2026: 39 postings, 0 India (first page)
  { name: 'Canva', provider: 'smartrecruiters', slug: 'canva' }, // verified 23 Dec 2026: 38 postings, 0 India (first page)
  { name: 'Scaleway', provider: 'lever', slug: 'scaleway' }, // verified 23 Dec 2026: 38 postings, 0 India (first page)
  { name: 'Sentry', provider: 'ashby', slug: 'sentry' }, // verified 23 Dec 2026: 36 postings, 0 India (first page)
  { name: 'Surge AI', provider: 'ashby', slug: 'surge-ai' }, // verified 23 Dec 2026: 35 postings, 0 India (first page)
  { name: 'Dataiku', provider: 'greenhouse', slug: 'dataiku' }, // verified 23 Dec 2026: 32 postings, 0 India (first page)
  { name: 'AngelList', provider: 'lever', slug: 'angellist' }, // verified 23 Dec 2026: 31 postings, 0 India (first page)
  { name: 'Hostinger', provider: 'ashby', slug: 'hostinger' }, // verified 23 Dec 2026: 29 postings, 0 India (first page)
  { name: 'Mendix', provider: 'lever', slug: 'mendix' }, // verified 23 Dec 2026: 29 postings, 0 India (first page)
  { name: 'Squarespace', provider: 'greenhouse', slug: 'squarespace' }, // verified 23 Dec 2026: 27 postings, 0 India (first page)
  { name: 'Tripadvisor', provider: 'greenhouse', slug: 'tripadvisor' }, // verified 23 Dec 2026: 25 postings, 0 India (first page)
  { name: 'Iterable', provider: 'ashby', slug: 'iterable' }, // verified 23 Dec 2026: 23 postings, 0 India (first page)
  { name: 'Substack', provider: 'ashby', slug: 'substack' }, // verified 23 Dec 2026: 22 postings, 0 India (first page)
  { name: 'Greenhouse', provider: 'greenhouse', slug: 'greenhouse' }, // verified 23 Dec 2026: 21 postings, 0 India (first page)
  { name: 'N26', provider: 'greenhouse', slug: 'n26' }, // verified 23 Dec 2026: 21 postings, 0 India (first page)
  { name: 'Pendo', provider: 'greenhouse', slug: 'pendo' }, // verified 23 Dec 2026: 21 postings, 0 India (first page)
  { name: 'Bitpanda', provider: 'greenhouse', slug: 'bitpanda' }, // verified 23 Dec 2026: 20 postings, 0 India (first page)
  { name: 'Contentsquare', provider: 'lever', slug: 'contentsquare' }, // verified 23 Dec 2026: 18 postings, 0 India (first page)
  { name: 'Toptal', provider: 'lever', slug: 'toptal' }, // verified 23 Dec 2026: 18 postings, 0 India (first page)
  { name: 'Dialpad', provider: 'greenhouse', slug: 'dialpad' }, // verified 23 Dec 2026: 16 postings, 0 India (first page)
  { name: 'Otter.ai', provider: 'greenhouse', slug: 'otterai' }, // verified 23 Dec 2026: 16 postings, 0 India (first page)
  { name: 'Webflow', provider: 'ashby', slug: 'webflow' }, // verified 23 Dec 2026: 16 postings, 0 India (first page)
  { name: 'Oyster', provider: 'ashby', slug: 'oyster' }, // verified 23 Dec 2026: 15 postings, 0 India (first page)
  { name: 'FullStory', provider: 'ashby', slug: 'fullstory' }, // verified 23 Dec 2026: 14 postings, 0 India (first page)
  { name: 'Synthesia', provider: 'ashby', slug: 'synthesia' }, // verified 23 Dec 2026: 14 postings, 0 India (first page)
  { name: 'Customer.io', provider: 'greenhouse', slug: 'customerio' }, // verified 23 Dec 2026: 13 postings, 0 India (first page)
  { name: 'Descript', provider: 'greenhouse', slug: 'descript' }, // verified 23 Dec 2026: 13 postings, 0 India (first page)
  { name: 'Honeycomb', provider: 'greenhouse', slug: 'honeycomb' }, // verified 23 Dec 2026: 13 postings, 0 India (first page)
  { name: 'Airtable', provider: 'greenhouse', slug: 'airtable' }, // verified 23 Dec 2026: 11 postings, 0 India (first page)
  { name: 'Miro', provider: 'ashby', slug: 'miro' }, // verified 23 Dec 2026: 11 postings, 0 India (first page)
  { name: 'Patreon', provider: 'ashby', slug: 'patreon' }, // verified 23 Dec 2026: 11 postings, 0 India (first page)
  { name: 'Airbyte', provider: 'ashby', slug: 'airbyte' }, // verified 23 Dec 2026: 10 postings, 0 India (first page)
  { name: 'Lightspeed', provider: 'ashby', slug: 'lightspeed' }, // verified 23 Dec 2026: 10 postings, 0 India (first page)
  { name: 'Midjourney', provider: 'ashby', slug: 'midjourney' }, // verified 23 Dec 2026: 10 postings, 0 India (first page)
  { name: 'Paddle', provider: 'ashby', slug: 'paddle' }, // verified 23 Dec 2026: 10 postings, 0 India (first page)
  { name: 'Help Scout', provider: 'ashby', slug: 'helpscout' }, // verified 23 Dec 2026: 8 postings, 0 India (first page)
  { name: 'LogRocket', provider: 'lever', slug: 'logrocket' }, // verified 23 Dec 2026: 8 postings, 0 India (first page)
  { name: 'Atera', provider: 'smartrecruiters', slug: 'atera' }, // verified 23 Dec 2026: 7 postings, 0 India (first page)
  { name: 'Cockroach Labs', provider: 'greenhouse', slug: 'cockroachlabs' }, // verified 23 Dec 2026: 7 postings, 0 India (first page)
  { name: 'Contra', provider: 'ashby', slug: 'contra' }, // verified 23 Dec 2026: 7 postings, 0 India (first page)
  { name: 'Gong', provider: 'smartrecruiters', slug: 'gong' }, // verified 23 Dec 2026: 7 postings, 0 India (first page)
  { name: 'Railway', provider: 'ashby', slug: 'railway' }, // verified 23 Dec 2026: 7 postings, 0 India (first page)
  { name: 'Neon', provider: 'lever', slug: 'neon' }, // verified 23 Dec 2026: 6 postings, 0 India (first page)
  { name: 'PlanetScale', provider: 'greenhouse', slug: 'planetscale' }, // verified 23 Dec 2026: 6 postings, 0 India (first page)
  { name: 'Recurly', provider: 'workable', slug: 'recurly' }, // verified 23 Dec 2026: 6 postings, 0 India (first page)
  { name: 'Gemini', provider: 'greenhouse', slug: 'gemini' }, // verified 23 Dec 2026: 5 postings, 0 India (first page)
  { name: 'Hugging Face', provider: 'workable', slug: 'huggingface' }, // verified 23 Dec 2026: 5 postings, 0 India (first page)
  { name: 'Khan Academy', provider: 'greenhouse', slug: 'khanacademy' }, // verified 23 Dec 2026: 5 postings, 0 India (first page)
  { name: 'Sequoia', provider: 'ashby', slug: 'sequoia' }, // verified 23 Dec 2026: 5 postings, 0 India (first page)
  { name: 'Stability AI', provider: 'greenhouse', slug: 'stabilityai' }, // verified 23 Dec 2026: 5 postings, 0 India (first page)
  { name: 'Tata Consumer Products', provider: 'workable', slug: 'tata-consumer-products' }, // verified 23 Dec 2026: 5 postings, 0 India (first page)
  { name: 'Chromatic', provider: 'ashby', slug: 'chromatic' }, // verified 23 Dec 2026: 4 postings, 0 India (first page)
  { name: 'Four Seasons', provider: 'greenhouse', slug: 'fourseasons' }, // verified 23 Dec 2026: 4 postings, 0 India (first page)
  { name: 'Ghost', provider: 'greenhouse', slug: 'ghost' }, // verified 23 Dec 2026: 4 postings, 0 India (first page)
  { name: 'Influx Data', provider: 'ashby', slug: 'influxdata' }, // verified 23 Dec 2026: 4 postings, 0 India (first page)
  { name: 'Jobvite', provider: 'lever', slug: 'jobvite' }, // verified 23 Dec 2026: 4 postings, 0 India (first page)
  { name: 'Thinkific', provider: 'ashby', slug: 'thinkific' }, // verified 23 Dec 2026: 4 postings, 0 India (first page)
  { name: 'FastSpring', provider: 'greenhouse', slug: 'fastspring' }, // verified 23 Dec 2026: 3 postings, 0 India (first page)
  { name: 'Runway', provider: 'ashby', slug: 'runway' }, // verified 23 Dec 2026: 3 postings, 0 India (first page)
  { name: 'Sisense', provider: 'ashby', slug: 'sisense' }, // verified 23 Dec 2026: 3 postings, 0 India (first page)
  { name: 'BigCommerce', provider: 'smartrecruiters', slug: 'bigcommerce' }, // verified 23 Dec 2026: 2 postings, 0 India (first page)
  { name: 'Khosla Ventures', provider: 'ashby', slug: 'khoslaventures' }, // verified 23 Dec 2026: 2 postings, 0 India (first page)
  { name: 'Netlify', provider: 'greenhouse', slug: 'netlify' }, // verified 23 Dec 2026: 2 postings, 0 India (first page)
  { name: 'Remote', provider: 'greenhouse', slug: 'remote' }, // verified 23 Dec 2026: 2 postings, 0 India (first page)
  { name: 'Y Combinator', provider: 'ashby', slug: 'ycombinator' }, // verified 23 Dec 2026: 2 postings, 0 India (first page)
  { name: 'Battery Ventures', provider: 'greenhouse', slug: 'batteryventures' }, // verified 23 Dec 2026: 1 postings, 0 India (first page)
  { name: 'Disney', provider: 'greenhouse', slug: 'disney' }, // verified 23 Dec 2026: 1 postings, 0 India (first page)
  { name: 'First Round', provider: 'ashby', slug: 'firstround' }, // verified 23 Dec 2026: 1 postings, 0 India (first page)
  { name: 'ServiceNow', provider: 'smartrecruiters', slug: 'servicenow' }, // verified 23 Dec 2026: 1 postings, 0 India (first page)
  { name: 'SmartRecruiters', provider: 'smartrecruiters', slug: 'smartrecruiters' }, // verified 23 Dec 2026: 1 postings, 0 India (first page)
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
    // first_published is the real posting date; updated_at bumps on any
    // edit and would keep stale roles "fresh" forever.
    postedAt: r.first_published
      ? new Date(asStr(r.first_published))
      : r.updated_at ? new Date(asStr(r.updated_at)) : new Date(),
    salaryCurrency: 'INR', salaryPredicted: false,
    isRemoteIndia: inferWorkMode(location) === 'remote',
    categoryLabel: dept,
  });
}
export function normalizeLever(raw: unknown, company: string): NormalizedJob | null {
  const r = asRecord(raw);
  const cats = asRecord(r.categories);
  const title = asStr(r.text).trim();
  // Multi-office postings list every office in allLocations; the primary
  // location alone drops India roles filed under a US HQ (e.g. Paytm).
  const location = pickIndiaLocation([
    asStr(cats.location),
    ...asArray(cats.allLocations).map(asStr),
  ]);
  const applyUrl = asStr(r.applyUrl) || asStr(r.hostedUrl);
  if (!title || !applyUrl || !location) return null;
  const salary = asRecord(r.salaryRange);
  return baseJob({
    source: 'lever', externalId: asStr(r.id), title, company, location,
    workMode: inferWorkMode(`${location} ${asStr(r.workplaceType)}`),
    description: stripHtml(asStr(r.descriptionPlain) || asStr(r.description)).slice(0, 6000),
    isSnippet: false, applyUrl, sourceUrl: asStr(r.hostedUrl) || applyUrl,
    sourceBoard: 'Company career page',
    postedAt: r.createdAt ? new Date(Number(r.createdAt)) : new Date(),
    salaryMin: asNum(salary.min), salaryMax: asNum(salary.max),
    salaryCurrency: asStr(salary.currency) || 'INR', salaryPredicted: false,
    salaryPeriod: asStr(salary.interval) || undefined,
    isRemoteIndia: inferWorkMode(location) === 'remote',
    categoryLabel: `${asStr(cats.team)} ${asStr(cats.department)}`,
  });
}
export function normalizeAshby(raw: unknown, company: string): NormalizedJob | null {
  const r = asRecord(raw);
  const title = asStr(r.title).trim();
  // India office is often only a secondaryLocation (e.g. OpenAI Delhi/Mumbai).
  const location = pickIndiaLocation([
    asStr(r.location),
    ...asArray(r.secondaryLocations).map((x) => asStr(asRecord(x).location)),
  ]);
  const applyUrl = asStr(r.applyUrl) || asStr(r.jobUrl);
  if (!title || !applyUrl || !location) return null;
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
    categoryLabel: `${asStr(r.department)} ${asStr(r.team)}`,
  });
}

export function normalizeSmartRecruiters(raw: unknown, company: string, slug: string): NormalizedJob | null {
  const r = asRecord(raw);
  const title = asStr(r.name).trim();
  const loc = asRecord(r.location);
  const city = asStr(loc.city).trim();
  const isIndia = asStr(loc.country).toLowerCase() === 'in' || isIndiaLocation(asStr(loc.fullLocation));
  const id = asStr(r.id);
  if (!title || !id || !isIndia) return null;
  const location = city ? `${city}, India` : 'India';
  const applyUrl = `https://jobs.smartrecruiters.com/${slug}/${id}`;
  return baseJob({
    source: 'smartrecruiters', externalId: id, title, company, location,
    workMode: loc.remote ? 'remote' : loc.hybrid ? 'hybrid' : 'onsite',
    // List endpoint carries no description; honest snippet, full JD on apply page.
    description: '', isSnippet: true, applyUrl, sourceUrl: applyUrl,
    sourceBoard: 'Company career page',
    postedAt: r.releasedDate ? new Date(asStr(r.releasedDate)) : new Date(),
    salaryCurrency: 'INR', salaryPredicted: false,
    isRemoteIndia: Boolean(loc.remote),
    categoryLabel: `${asStr(asRecord(r.function).label)} ${asStr(asRecord(r.department).label)} ${asStr(asRecord(r.industry).label)}`,
  });
}
export function normalizeWorkable(raw: unknown, company: string): NormalizedJob | null {
  const r = asRecord(raw);
  const title = asStr(r.title).trim();
  const locs = [
    `${asStr(r.city)} ${asStr(r.country)}`.trim(),
    ...asArray(r.locations).map((x) => { const l = asRecord(x); return `${asStr(l.city)} ${asStr(l.country)}`.trim(); }),
  ];
  const location = pickIndiaLocation(locs);
  const applyUrl = asStr(r.application_url) || asStr(r.url) || asStr(r.shortlink);
  if (!title || !applyUrl || !location) return null;
  return baseJob({
    source: 'workable', externalId: asStr(r.shortcode) || applyUrl, title, company, location,
    workMode: r.telecommuting ? 'remote' : inferWorkMode(location),
    description: stripHtml(asStr(r.description)).slice(0, 6000),
    isSnippet: !asStr(r.description), applyUrl, sourceUrl: asStr(r.url) || applyUrl,
    sourceBoard: 'Company career page',
    postedAt: r.published_on ? new Date(asStr(r.published_on)) : r.created_at ? new Date(asStr(r.created_at)) : new Date(),
    salaryCurrency: 'INR', salaryPredicted: false,
    isRemoteIndia: Boolean(r.telecommuting),
    categoryLabel: `${asStr(r.department)} ${asStr(r.function)} ${asStr(r.industry)}`,
  });
}

export const ATS_CONCURRENCY = 8;
export interface AtsFetchStats {
  boards: number;
  boardsOk: number;
  boardsFailed: number;
  /** "provider/slug" for each failed board, for cron logs. */
  failures: string[];
}

/**
 * Fetch every curated board with bounded concurrency, a per-attempt
 * timeout and one retry on transient (429/5xx/network) failure.
 * Error isolation: one dead/slow board never blocks or fails the run —
 * it is counted in stats.failures instead of throwing.
 */
export async function fetchAtsJobsWithStats(
  fetchFn: FetchFn = fetch,
  companies: AtsCompany[] = ATS_COMPANIES
): Promise<{ jobs: NormalizedJob[]; stats: AtsFetchStats }> {
  const perBoard = await mapWithConcurrency(companies, ATS_CONCURRENCY, async (c) => {
    try {
      const out: NormalizedJob[] = [];
      if (c.provider === 'greenhouse') {
        const data = asRecord(await getJson(fetchFn, `https://boards-api.greenhouse.io/v1/boards/${c.slug}/jobs?content=true`, undefined, 1));
        for (const raw of asArray(data.jobs)) { const j = normalizeGreenhouse(raw, c.name); if (j) out.push(j); }
      } else if (c.provider === 'lever') {
        const data = await getJson(fetchFn, `https://api.lever.co/v0/postings/${c.slug}?mode=json`, undefined, 1);
        for (const raw of asArray(data)) { const j = normalizeLever(raw, c.name); if (j) out.push(j); }
      } else if (c.provider === 'ashby') {
        const data = asRecord(await getJson(fetchFn, `https://api.ashbyhq.com/posting-api/job-board/${c.slug}?includeCompensation=true`, undefined, 1));
        for (const raw of asArray(data.jobs)) { const j = normalizeAshby(raw, c.name); if (j) out.push(j); }
      } else if (c.provider === 'smartrecruiters') {
        // Public list API, 100/page; cap 10 pages/board so one huge board
        // cannot stall the run. Unknown slugs return 200/totalFound 0.
        for (let offset = 0; offset < 1000; offset += 100) {
          const data = asRecord(await getJson(fetchFn, `https://api.smartrecruiters.com/v1/companies/${c.slug}/postings?limit=100&offset=${offset}`, undefined, 1));
          const page = asArray(data.content);
          for (const raw of page) { const j = normalizeSmartRecruiters(raw, c.name, c.slug); if (j) out.push(j); }
          if (page.length < 100) break;
        }
      } else {
        const data = asRecord(await getJson(fetchFn, `https://apply.workable.com/api/v1/widget/accounts/${c.slug}?details=true`, undefined, 1));
        for (const raw of asArray(data.jobs)) { const j = normalizeWorkable(raw, c.name); if (j) out.push(j); }
      }
      return { jobs: out, failure: null as string | null };
    } catch {
      return { jobs: [] as NormalizedJob[], failure: `${c.provider}/${c.slug}` };
    }
  });
  const failures = perBoard.flatMap((r) => (r.failure ? [r.failure] : []));
  if (failures.length > 0) {
    console.warn(`[ats] ${failures.length}/${companies.length} boards failed: ${failures.join(', ')}`);
  }
  return {
    jobs: dedupeNormalized(perBoard.flatMap((r) => r.jobs)),
    stats: {
      boards: companies.length,
      boardsOk: companies.length - failures.length,
      boardsFailed: failures.length,
      failures,
    },
  };
}

export async function fetchAtsJobs(fetchFn: FetchFn = fetch): Promise<NormalizedJob[]> {
  return (await fetchAtsJobsWithStats(fetchFn)).jobs;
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
  const [jobicy, himalayas] = await Promise.all([
    (async () => {
      try {
        const data = asRecord(await getJson(fetchFn, 'https://jobicy.com/api/v2/remote-jobs?count=50'));
        return asArray(data.jobs).map(normalizeJobicy).filter((j): j is NormalizedJob => j !== null);
      } catch { return []; }
    })(),
    (async () => {
      try {
        const data = asRecord(await getJson(fetchFn, 'https://himalayas.app/jobs/api?limit=20'));
        return asArray(data.jobs).map(normalizeHimalayas).filter((j): j is NormalizedJob => j !== null);
      } catch { return []; }
    })(),
  ]);
  return dedupeNormalized([...jobicy, ...himalayas]);
}
// ---------------------------------------------------------------- Jooble
export async function fetchJoobleJobs(
  fetchFn: FetchFn = fetch,
  env: Record<string, string | undefined> = process.env
): Promise<{ jobs: NormalizedJob[]; skipped: boolean }> {
  const key = env.JOOBLE_API_KEY;
  if (!key) return { jobs: [], skipped: true };
  const keywordsList = ['fresher', 'internship', 'sales executive', 'staff nurse', 'accountant', 'teacher'];
  const perKeyword = await mapWithConcurrency(keywordsList, 3, async (keywords) => {
    const out: NormalizedJob[] = [];
    try {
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
        out.push(baseJob({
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
    } catch { /* isolated per keyword */ }
    return out;
  });
  return { jobs: dedupeNormalized(perKeyword.flat()), skipped: false };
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

export interface ExistingJobRow { id: string; source: string; externalId: string | null; fingerprint: string | null }
export interface PersistPlan {
  inserts: NormalizedJob[];
  updates: Array<{ id: string; job: NormalizedJob }>;
  deduped: number;
}
/** Pure in-memory plan: fingerprint/source dedupe first, no DB round trips. */
export function planPersist(jobs: NormalizedJob[], existing: ExistingJobRow[]): PersistPlan {
  const bySourceKey = new Map<string, ExistingJobRow>();
  const byFingerprint = new Map<string, ExistingJobRow>();
  for (const row of existing) {
    if (row.externalId) bySourceKey.set(`${row.source}|${row.externalId}`, row);
    if (row.fingerprint && !byFingerprint.has(row.fingerprint)) byFingerprint.set(row.fingerprint, row);
  }
  const inserts: NormalizedJob[] = [];
  const updates: Array<{ id: string; job: NormalizedJob }> = [];
  const claimed = new Set<string>(); // row ids / fingerprints already handled this batch
  const unique = dedupeNormalized(jobs);
  let deduped = jobs.length - unique.length;
  const priority = (src: string) => SOURCE_PRIORITY[src] ?? 1;
  for (const job of unique) {
    if (isExpired(job)) continue;
    if (!safeHttpsUrl(job.applyUrl)) continue; // never store non-https apply links
    const sameSource = bySourceKey.get(`${job.source}|${job.externalId}`);
    if (sameSource) {
      if (claimed.has(sameSource.id)) { deduped++; continue; }
      claimed.add(sameSource.id);
      updates.push({ id: sameSource.id, job });
      continue;
    }
    const dupe = byFingerprint.get(job.fingerprint);
    if (dupe) {
      if (claimed.has(dupe.id) || priority(job.source) <= priority(dupe.source)) { deduped++; continue; }
      claimed.add(dupe.id);
      updates.push({ id: dupe.id, job });
      continue;
    }
    if (claimed.has(`fp:${job.fingerprint}`)) { deduped++; continue; }
    claimed.add(`fp:${job.fingerprint}`);
    inserts.push(job);
  }
  return { inserts, updates, deduped };
}

function jobData(job: NormalizedJob) {
  return {
    title: job.title, company: job.company, companyType: 'product' as const,
    location: job.location, workMode: job.workMode, experienceLevel: job.experienceLevel,
    specialization: job.specialization.map((s) => SPEC_TO_PRISMA[s]),
    techStack: job.techStack, postedAt: job.postedAt, freshnessTag: freshnessTag(job.postedAt),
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
}
const chunk = <T,>(arr: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(arr.length / size) }, (_, i) => arr.slice(i * size, (i + 1) * size));

async function persistJobs(jobs: NormalizedJob[]): Promise<{ inserted: number; updated: number; deduped: number }> {
  const fresh = dedupeNormalized(jobs).filter((j) => !isExpired(j));
  if (fresh.length === 0) return { inserted: 0, updated: 0, deduped: 0 };
  // ONE lookup query for the whole batch (was up to 2 per job).
  const existing = await prisma.job.findMany({
    where: {
      isSample: false,
      OR: [
        { externalId: { in: fresh.map((j) => j.externalId) } },
        { fingerprint: { in: fresh.map((j) => j.fingerprint) } },
      ],
    },
    select: { id: true, source: true, externalId: true, fingerprint: true },
  });
  const plan = planPersist(fresh, existing);
  let inserted = 0;
  for (const batch of chunk(plan.inserts, 100)) {
    const res = await prisma.job.createMany({
      data: batch.map((job) => ({ slug: slugFor(job), ...jobData(job) })),
      skipDuplicates: true,
    });
    inserted += res.count;
  }
  for (const batch of chunk(plan.updates, 50)) {
    await prisma.$transaction(
      batch.map(({ id, job }) => prisma.job.update({ where: { id }, data: jobData(job) }))
    );
  }
  return { inserted, updated: plan.updates.length, deduped: plan.deduped };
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
      const perFeed = await mapWithConcurrency(NEWS_FEEDS, 3, async (feed) => {
        try {
          const res = await fetchFn(feed.url, { headers: UA, signal: timeoutSignal() });
          if (!res.ok) return [];
          return parseRss(await res.text(), feed);
        } catch { return []; /* isolated per feed */ }
      });
      const items = perFeed.flat();
      let inserted = 0;
      for (const batch of chunk(items, 100)) {
        const res = await prisma.newsItem.createMany({ data: batch, skipDuplicates: true });
        inserted += res.count;
      }
      const expired = await expireStaleJobs();
      return finish({ source, status: 'success', fetched: items.length, inserted, updated: 0, expired, deduped: 0 });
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

export interface DbNewsArticle {
  id: string; title: string; summary: string; url: string; source: string;
  topic: 'Career Growth' | 'Interview Prep' | 'Hiring & Market' | 'AI & Tech';
  author: string; publishedAt: string; tags: string[];
}
/** Ingested RSS news (news_items), newest first, topic inferred from text. */
export async function getDbNewsArticles(limit = 90): Promise<DbNewsArticle[]> {
  try {
    const rows = await prisma.newsItem.findMany({
      orderBy: { publishedAt: 'desc' }, take: limit,
    });
    return rows.map((r) => ({
      id: `news-${r.id}`,
      title: r.title,
      summary: r.summary ?? '',
      url: r.url,
      source: r.sourceName,
      topic: inferNewsTopic(`${r.title} ${r.summary ?? ''} ${r.category ?? ''}`),
      author: r.sourceName,
      publishedAt: r.publishedAt.toISOString(),
      tags: r.category ? [r.category] : [],
    }));
  } catch { return []; }
}
