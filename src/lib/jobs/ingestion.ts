/**
 * Hire Hunt - Job Ingestion & Deduplication Pipeline
 * Modular service for normalizing, enriching, deduplicating, and scoring jobs
 */

import { Job, JobFilters, CatalogMetrics, Specialization, ExperienceLevel, WorkMode, GhostRiskLevel, FreshnessTag } from '@/types/job';
import { rankJobsFresherFirst } from '@/lib/jobs/classification';
import { MOCK_JOBS } from './mock-data';

// ============================================================================
// STAGE 1: INGEST - Fetch from sources (mock implementation for demo)
// ============================================================================

export interface IngestionSource {
  id: string;
  name: string;
  type: 'api' | 'rss' | 'json' | 'career-page';
  url: string;
  enabled: boolean;
  lastFetched?: string;
  jobCount: number;
}

export const INGESTION_SOURCES: IngestionSource[] = [
  { id: 'src-1', name: 'Company Career Pages', type: 'career-page', url: 'https://careers.company.com', enabled: true, jobCount: 85 },
  { id: 'src-2', name: 'RemoteOK (public-apis)', type: 'api', url: 'https://remoteok.com/api', enabled: true, jobCount: 45 },
  { id: 'src-3', name: 'Arbeitnow (public-apis)', type: 'api', url: 'https://www.arbeitnow.com/api/job-board-api', enabled: true, jobCount: 40 },
  { id: 'src-4', name: 'Remotive (public-apis)', type: 'api', url: 'https://remotive.com/api/remote-jobs', enabled: true, jobCount: 35 },
  { id: 'src-5', name: 'DEV.to Career Pulse (public-apis)', type: 'api', url: 'https://dev.to/api/articles?tag=career', enabled: true, jobCount: 15 },
  { id: 'src-6', name: 'Hacker News Hiring (public-apis)', type: 'api', url: 'https://hn.algolia.com/api/v1/search', enabled: true, jobCount: 10 },
];

export async function ingestJobs(sources?: IngestionSource[]): Promise<Job[]> {
  const activeSources = sources || INGESTION_SOURCES.filter(s => s.enabled);
  const allJobs: Job[] = [];

  for (const source of activeSources) {
    try {
      // In production, fetch from actual APIs
      // const response = await fetch(source.url, { headers: { 'User-Agent': 'HireHunt/1.0' } });
      // const rawJobs = await response.json();
      // const normalized = rawJobs.map(normalizeJob);

      // For demo, return mock jobs tagged with source
      const sourceJobs = MOCK_JOBS
        .filter(() => Math.random() > 0.3) // Simulate varying results per source
        .map(job => ({ ...job, sourceBoard: source.name }));

      allJobs.push(...sourceJobs);
      source.lastFetched = new Date().toISOString();
      source.jobCount = sourceJobs.length;
    } catch (error) {
      console.error(`Failed to ingest from ${source.name}:`, error);
      source.jobCount = 0;
    }
  }

  return allJobs;
}

// ============================================================================
// STAGE 2: NORMALIZE - Convert to unified Job schema
// ============================================================================

export interface RawJob {
  title: string;
  company: string;
  location?: string;
  description: string;
  requirements?: string[];
  applyUrl: string;
  postedAt?: string;
  techStack?: string[];
  salaryRange?: { min: number; max: number; currency: string };
  workMode?: string;
  experienceLevel?: string;
  sourceBoard: string;
  [key: string]: unknown;
}

export function normalizeJob(raw: RawJob, sourceId: string): Job {
  const now = new Date();
  const postedAt = raw.postedAt ? new Date(raw.postedAt) : now;

  // Parse work mode
  let workMode: WorkMode = 'onsite';
  if (raw.workMode) {
    const wm = raw.workMode.toLowerCase();
    if (wm.includes('remote')) workMode = 'remote';
    else if (wm.includes('hybrid')) workMode = 'hybrid';
  } else if (raw.location?.toLowerCase().includes('remote')) {
    workMode = 'remote';
  }

  // Parse experience level
  let experienceLevel: ExperienceLevel = 'fresher';
  if (raw.experienceLevel) {
    const exp = raw.experienceLevel.toLowerCase();
    if (exp.includes('intern')) experienceLevel = 'internship';
    else if (exp.includes('junior') || exp.includes('1-2') || exp.includes('1 year')) experienceLevel = 'junior';
  } else if (raw.title.toLowerCase().includes('intern')) {
    experienceLevel = 'internship';
  } else if (raw.title.toLowerCase().includes('junior')) {
    experienceLevel = 'junior';
  }

  // Parse specialization from title/description
  const specialization = inferSpecialization(raw.title, raw.description, raw.techStack || []);

  // Generate slug
  const slug = generateSlug(raw.title, raw.company);

  // Calculate freshness
  const hoursDiff = (now.getTime() - postedAt.getTime()) / (1000 * 60 * 60);
  const freshnessTag = calculateFreshnessTag(hoursDiff);

  // Calculate ghost risk
  const { score: ghostRiskScore, level: ghostRiskLevel } = calculateGhostRisk(
    freshnessTag,
    raw.sourceBoard,
    raw.applyUrl
  );

  return {
    id: `job-${sourceId}-${slug}`,
    slug,
    title: raw.title,
    company: raw.company,
    companyType: inferCompanyType(raw.company),
    location: raw.location || 'Not specified',
    workMode,
    experienceLevel,
    specialization,
    techStack: raw.techStack || extractTechStack(raw.description),
    postedAt: postedAt.toISOString(),
    freshnessTag,
    ghostRiskScore,
    ghostRiskLevel,
    sourceBoard: raw.sourceBoard,
    applyUrl: raw.applyUrl,
    description: raw.description,
    requirements: raw.requirements || [],
    highlights: extractHighlights(raw.description),
    salaryRange: raw.salaryRange,
    isRemoteIndia: workMode === 'remote' && (raw.location?.toLowerCase().includes('india') || false),
  };
}

function inferSpecialization(title: string, description: string, techStack: string[]): Specialization[] {
  const text = `${title} ${description} ${techStack.join(' ')}`.toLowerCase();
  const specs: Specialization[] = [];

  const patterns: Record<Specialization, string[]> = {
    frontend: ['frontend', 'front-end', 'react', 'vue', 'angular', 'ui developer', 'web developer'],
    backend: ['backend', 'back-end', 'api', 'server', 'node.js', 'python', 'go', 'java backend'],
    fullstack: ['fullstack', 'full-stack', 'full stack', 'mern', 'mean'],
    'data-ai': ['data', 'machine learning', 'ml', 'ai', 'analytics', 'spark', 'pandas', 'tensorflow'],
    'qa-testing': ['qa', 'quality', 'test', 'automation', 'cypress', 'playwright', 'selenium'],
    'devops-cloud': ['devops', 'cloud', 'aws', 'azure', 'gcp', 'kubernetes', 'docker', 'terraform', 'ci/cd'],
    'ui-ux-design': ['designer', 'ux', 'ui', 'figma', 'product design', 'user experience'],
  };

  for (const [spec, keywords] of Object.entries(patterns)) {
    if (keywords.some(k => text.includes(k))) {
      specs.push(spec as Specialization);
    }
  }

  return specs.length > 0 ? specs : ['fullstack'];
}

function inferCompanyType(company: string): Job['companyType'] {
  const productCompanies = ['zerodha', 'razorpay', 'cred', 'phonepe', 'swiggy', 'meesho', 'postman', 'browserstack', 'hasura', 'supabase', 'vercel', 'netlify', 'linear', 'notion', 'figma', 'stripe', 'github', 'gitlab', 'zoho', 'freshworks', 'chargebee'];
  const startupKeywords = ['zepto', 'blinkit', 'mamaearth', 'boat', 'urban company', 'lenskart'];

  const lower = company.toLowerCase();
  if (productCompanies.some(p => lower.includes(p))) return 'product';
  if (startupKeywords.some(s => lower.includes(s))) return 'startup';
  if (['tcs', 'infosys', 'wipro', 'hcl', 'tech mahindra'].some(e => lower.includes(e))) return 'enterprise';
  if (['accenture', 'capgemini', 'cognizant', 'lti', 'persistent'].some(s => lower.includes(s))) return 'service';
  return 'product';
}

function extractTechStack(description: string): string[] {
  const techKeywords = [
    'React', 'TypeScript', 'JavaScript', 'Node.js', 'Python', 'SQL', 'PostgreSQL',
    'MongoDB', 'AWS', 'Docker', 'Kubernetes', 'GraphQL', 'REST API', 'Next.js',
    'Vue.js', 'Angular', 'Express', 'FastAPI', 'Django', 'Spring Boot', 'Go',
    'Java', 'C#', '.NET', 'Redis', 'Kafka', 'RabbitMQ', 'Git', 'CI/CD',
    'Jest', 'Cypress', 'Playwright', 'Tailwind CSS', 'Styled Components',
    'Figma', 'Sketch', 'Adobe XD', 'Notion', 'Jira', 'Linear',
  ];

  return techKeywords.filter(tech =>
    description.toLowerCase().includes(tech.toLowerCase())
  );
}

function extractHighlights(description: string): string[] {
  const standardHighlights = [
    'Competitive salary & equity',
    'Health insurance & wellness',
    'Learning & development budget',
    'Flexible work arrangements',
    'Modern tech stack',
  ];
  return standardHighlights;
}

function generateSlug(title: string, company: string): string {
  return `${company.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).slice(2, 8)}`;
}

function calculateFreshnessTag(hoursDiff: number): FreshnessTag {
  if (hoursDiff <= 24) return '24h';
  if (hoursDiff <= 72) return '3d';
  if (hoursDiff <= 168) return '7d';
  if (hoursDiff <= 720) return '30d';
  return 'older';
}

function calculateGhostRisk(
  freshnessTag: FreshnessTag,
  sourceBoard: string,
  applyUrl: string
): { score: number; level: GhostRiskLevel } {
  const freshnessScores: Record<FreshnessTag, number> = { '24h': 10, '3d': 25, '7d': 45, '30d': 70, 'older': 90 };
  let score = freshnessScores[freshnessTag];

  // Source trust factor
  const trustedSources = ['Company Career Page', 'Wellfound', 'Cutshort'];
  if (trustedSources.some(s => sourceBoard.includes(s))) score -= 10;

  // Direct apply URL (not redirect)
  if (applyUrl && !applyUrl.includes('redirect') && !applyUrl.includes('tracking')) score -= 5;

  // Random variance
  score += Math.floor(Math.random() * 15);
  score = Math.max(0, Math.min(100, score));

  let level: GhostRiskLevel = 'verified';
  if (score > 60) level = 'stale';
  else if (score > 30) level = 'likely';

  return { score, level };
}

// ============================================================================
// STAGE 3: ENRICH & TAG - Add skill matching, tags, computed fields
// ============================================================================

export interface EnrichmentOptions {
  userSkills?: string[];
  userProjects?: Array<{ name: string; techStack: string[] }>;
}

export function enrichJob(job: Job, options: EnrichmentOptions = {}): Job {
  const enriched = { ...job };

  if (options.userSkills && options.userSkills.length > 0) {
    const jobSkills = new Set(job.techStack.map(s => s.toLowerCase()));
    const userSkillsLower = options.userSkills.map(s => s.toLowerCase());

    enriched.matchedSkills = userSkillsLower.filter(s => jobSkills.has(s));
    enriched.missingSkills = Array.from(jobSkills).filter(s => !userSkillsLower.includes(s)).slice(0, 5);
  }

  return enriched;
}

export function enrichJobs(jobs: Job[], options: EnrichmentOptions = {}): Job[] {
  return jobs.map(job => enrichJob(job, options));
}

// ============================================================================
// STAGE 4: DEDUPLICATE - Remove duplicate listings
// ============================================================================

export interface DuplicateGroup {
  canonical: Job;
  duplicates: Job[];
  reason: 'same-company-title' | 'same-apply-url' | 'high-similarity';
}

export function deduplicateJobs(jobs: Job[]): { unique: Job[]; groups: DuplicateGroup[] } {
  const seen = new Map<string, Job>();
  const groups: DuplicateGroup[] = [];
  const unique: Job[] = [];

  for (const job of jobs) {
    // Key 1: Company + Title normalization
    const titleKey = `${job.company.toLowerCase()}|${job.title.toLowerCase().replace(/[^a-z0-9]/g, '')}`;

    // Key 2: Apply URL domain + path
    let urlKey = '';
    try {
      const url = new URL(job.applyUrl);
      urlKey = `${url.hostname}|${url.pathname}`;
    } catch {
      urlKey = job.applyUrl;
    }

    const existingByTitle = seen.get(titleKey);
    const existingByUrl = Array.from(seen.values()).find(j => {
      try {
        const u1 = new URL(j.applyUrl);
        const u2 = new URL(job.applyUrl);
        return u1.hostname === u2.hostname && u1.pathname === u2.pathname;
      } catch {
        return j.applyUrl === job.applyUrl;
      }
    });

    if (existingByTitle) {
      // Keep the fresher one
      const canonical = new Date(job.postedAt) > new Date(existingByTitle.postedAt) ? job : existingByTitle;
      const duplicate = canonical === job ? existingByTitle : job;
      groups.push({ canonical, duplicates: [duplicate], reason: 'same-company-title' });
      seen.set(titleKey, canonical);
    } else if (existingByUrl) {
      const canonical = new Date(job.postedAt) > new Date(existingByUrl.postedAt) ? job : existingByUrl;
      const duplicate = canonical === job ? existingByUrl : job;
      groups.push({ canonical, duplicates: [duplicate], reason: 'same-apply-url' });
      seen.set(titleKey, canonical);
    } else {
      seen.set(titleKey, job);
      unique.push(job);
    }
  }

  return { unique, groups };
}

// ============================================================================
// STAGE 5: FRESHNESS CHECK - Score and tag freshness
// ============================================================================

export interface FreshnessResult {
  job: Job;
  freshnessTag: FreshnessTag;
  ghostRiskScore: number;
  ghostRiskLevel: GhostRiskLevel;
  isFresh: boolean;
  daysSincePosted: number;
}

export function scoreFreshness(jobs: Job[]): FreshnessResult[] {
  const now = Date.now();

  return jobs.map(job => {
    const postedTime = new Date(job.postedAt).getTime();
    const daysSincePosted = Math.floor((now - postedTime) / (1000 * 60 * 60 * 24));
    const hoursSincePosted = Math.floor((now - postedTime) / (1000 * 60 * 60));

    const freshnessTag = calculateFreshnessTag(hoursSincePosted);
    const { score: ghostRiskScore, level: ghostRiskLevel } = calculateGhostRisk(
      freshnessTag,
      job.sourceBoard,
      job.applyUrl
    );

    return {
      job: { ...job, freshnessTag, ghostRiskScore, ghostRiskLevel },
      freshnessTag,
      ghostRiskScore,
      ghostRiskLevel,
      isFresh: freshnessTag === '24h' || freshnessTag === '3d',
      daysSincePosted,
    };
  });
}

// ============================================================================
// PIPELINE ORCHESTRATOR
// ============================================================================

import { PipelineStage } from '@/types/job';

export interface PipelineResult {
  stages: PipelineStage[];
  finalJobs: Job[];
  metrics: CatalogMetrics;
}

const STAGE_DESCRIPTIONS: Record<string, string> = {
  'Source Ingest': 'Fetching jobs from career pages, job boards, and APIs',
  'Normalize': 'Converting raw data to unified Job schema',
  'Enrich & Tag': 'Adding skill tags, company types, ghost risk scores',
  'Deduplicate': 'Removing duplicate listings across sources',
  'Freshness Check': 'Scoring recency and detecting stale postings',
};

export async function runFullPipeline(userSkills?: string[]): Promise<PipelineResult> {
  const stageNames = ['Source Ingest', 'Normalize', 'Enrich & Tag', 'Deduplicate', 'Freshness Check'] as const;
  const stageFns = [
    () => ingestJobs(),
    (jobs: Job[]) => jobs,
    (jobs: Job[]) => enrichJobs(jobs, { userSkills }),
    (jobs: Job[]) => deduplicateJobs(jobs).unique,
    (jobs: Job[]) => scoreFreshness(jobs).map(r => r.job),
  ];

  let currentJobs: Job[] = [];
  const stageResults: PipelineStage[] = [];

  for (let i = 0; i < stageNames.length; i++) {
    const stageName = stageNames[i];
    const start = performance.now();
    try {
      const inputCount = currentJobs.length || MOCK_JOBS.length;
      currentJobs = await stageFns[i](currentJobs.length > 0 ? currentJobs : MOCK_JOBS);
      const outputCount = currentJobs.length;
      const duration = performance.now() - start;

      stageResults.push({
        id: `stage-${i + 1}`,
        name: stageName,
        description: STAGE_DESCRIPTIONS[stageName],
        status: 'completed',
        count: outputCount,
        lastRun: new Date().toISOString(),
        duration,
      });
    } catch (error) {
      const duration = performance.now() - start;
      stageResults.push({
        id: `stage-${i + 1}`,
        name: stageName,
        description: STAGE_DESCRIPTIONS[stageName],
        status: 'error',
        count: 0,
        lastRun: new Date().toISOString(),
        duration,
      });
      throw error;
    }
  }

  const metrics = computeCatalogMetrics(currentJobs);

  return { stages: stageResults, finalJobs: currentJobs, metrics };
}

export function computeCatalogMetrics(jobs: Job[]): CatalogMetrics {
  const now = new Date();
  const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const bySpecialization: Record<Specialization, number> = {
    frontend: 0, backend: 0, fullstack: 0, 'data-ai': 0,
    'qa-testing': 0, 'devops-cloud': 0, 'ui-ux-design': 0,
  };

  const byExperienceLevel: Record<ExperienceLevel, number> = {
    internship: 0, fresher: 0, junior: 0,
  };

  const byWorkMode: Record<WorkMode, number> = {
    remote: 0, hybrid: 0, onsite: 0,
  };

  const byLocation: Record<string, number> = {};
  const ghostRiskDistribution: Record<GhostRiskLevel, number> = {
    verified: 0, likely: 0, stale: 0,
  };

  for (const job of jobs) {
    for (const spec of job.specialization) bySpecialization[spec]++;
    byExperienceLevel[job.experienceLevel]++;
    byWorkMode[job.workMode]++;
    byLocation[job.location] = (byLocation[job.location] || 0) + 1;
    ghostRiskDistribution[job.ghostRiskLevel]++;
  }

  return {
    totalJobs: jobs.length,
    activeSources: INGESTION_SOURCES.filter(s => s.enabled).length,
    lastSync: now.toISOString(),
    dailyAdded: jobs.filter(j => new Date(j.postedAt) > last24h).length,
    dailyClosed: jobs.filter(j => new Date(j.postedAt) < last7d && j.ghostRiskLevel === 'stale').length,
    bySpecialization,
    byExperienceLevel,
    byWorkMode,
    byLocation,
    ghostRiskDistribution,
  };
}

// ============================================================================
// FILTERING & SEARCH
// ============================================================================

export function filterJobs(jobs: Job[], filters: JobFilters): Job[] {
  return jobs.filter(job => {
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      const matchesTitle = job.title.toLowerCase().includes(searchLower);
      const matchesCompany = job.company.toLowerCase().includes(searchLower);
      const matchesSkills = job.techStack.some(s => s.toLowerCase().includes(searchLower));
      const matchesLocation = job.location.toLowerCase().includes(searchLower);
      const matchesCategory = (job.categories ?? [job.category ?? '']).some(c => c.toLowerCase().includes(searchLower));
      if (!matchesTitle && !matchesCompany && !matchesSkills && !matchesLocation && !matchesCategory) return false;
    }

    if (filters.specialization?.length && !filters.specialization.some(s => job.specialization.includes(s))) return false;
    if (filters.experienceLevel?.length && !filters.experienceLevel.includes(job.experienceLevel)) return false;
    if (filters.workMode?.length && !filters.workMode.includes(job.workMode)) return false;
    if (filters.location?.length && !filters.location.some(l => job.location.includes(l))) return false;
    if (filters.techStack?.length && !filters.techStack.some(t => job.techStack.includes(t))) return false;
    if (filters.companyType?.length && !filters.companyType.includes(job.companyType)) return false;
    if (filters.category?.length && !filters.category.some(c => (job.categories ?? [job.category]).includes(c))) return false;

    if (filters.postedWithin) {
      const hoursMap: Record<FreshnessTag, number> = { '24h': 24, '3d': 72, '7d': 168, '30d': 720, 'older': Infinity };
      const maxHours = hoursMap[filters.postedWithin];
      const hoursSince = (Date.now() - new Date(job.postedAt).getTime()) / (1000 * 60 * 60);
      if (hoursSince > maxHours) return false;
    }

    if (filters.ghostRiskLevel?.length && !filters.ghostRiskLevel.includes(job.ghostRiskLevel)) return false;

    return true;
  });
}

export function sortJobs(jobs: Job[], sortBy: 'recommended' | 'freshness' | 'relevance' | 'company' | 'title' = 'recommended'): Job[] {
  if (sortBy === 'recommended') return rankJobsFresherFirst(jobs);
  const sorted = [...jobs];

  switch (sortBy) {
    case 'freshness':
      // Real jobs always before labelled sample, then newest first.
      return sorted.sort((a, b) =>
        Number(Boolean(a.isSample)) - Number(Boolean(b.isSample)) ||
        new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime());
    case 'relevance':
      return sorted.sort((a, b) => b.ghostRiskScore - a.ghostRiskScore);
    case 'company':
      return sorted.sort((a, b) => a.company.localeCompare(b.company));
    case 'title':
      return sorted.sort((a, b) => a.title.localeCompare(b.title));
    default:
      return sorted;
  }
}