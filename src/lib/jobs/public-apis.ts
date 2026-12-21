/**
 * Hire Hunt — Public APIs Integration (github.com/public-apis/public-apis)
 * Live zero-auth integrations for remote/global tech jobs and career/industry intelligence.
 */

import { Job } from '@/types/job';
import { normalizeJob, RawJob } from './ingestion';

export interface PublicApiDescriptor {
  id: string;
  name: string;
  category: 'Jobs' | 'Tech News' | 'Career & Learning';
  endpoint: string;
  docsUrl: string;
  auth: 'No';
  https: true;
  cors: 'Yes' | 'Unknown';
  description: string;
}

export const PUBLIC_API_CATALOG: PublicApiDescriptor[] = [
  {
    id: 'remoteok',
    name: 'RemoteOK',
    category: 'Jobs',
    endpoint: 'https://remoteok.com/api',
    docsUrl: 'https://remoteok.com/api',
    auth: 'No',
    https: true,
    cors: 'Yes',
    description: 'Live global remote engineering, product, and design listings from public-apis Jobs.',
  },
  {
    id: 'arbeitnow',
    name: 'Arbeitnow',
    category: 'Jobs',
    endpoint: 'https://www.arbeitnow.com/api/job-board-api',
    docsUrl: 'https://documenter.getpostman.com/view/18545278/UVJbJdKh',
    auth: 'No',
    https: true,
    cors: 'Yes',
    description: 'Open tech job board API featuring remote and relocation-friendly engineering roles.',
  },
  {
    id: 'remotive',
    name: 'Remotive',
    category: 'Jobs',
    endpoint: 'https://remotive.com/api/remote-jobs?category=software-dev&limit=20',
    docsUrl: 'https://remotive.com/api-documentation',
    auth: 'No',
    https: true,
    cors: 'Yes',
    description: 'Curated remote software engineering roles with stack tags and location scope.',
  },
  {
    id: 'devto',
    name: 'DEV Community',
    category: 'Career & Learning',
    endpoint: 'https://dev.to/api/articles?tag=career&per_page=10',
    docsUrl: 'https://developers.forem.com/api',
    auth: 'No',
    https: true,
    cors: 'Yes',
    description: 'Developer career growth guides, interview postmortems, and engineering advice.',
  },
  {
    id: 'hackernews',
    name: 'Hacker News (Algolia)',
    category: 'Tech News',
    endpoint: 'https://hn.algolia.com/api/v1/search?query=software+engineering+hiring&tags=story',
    docsUrl: 'https://hn.algolia.com/api',
    auth: 'No',
    https: true,
    cors: 'Yes',
    description: 'Real-time tech industry hiring discussions, startup news, and compensation threads.',
  },
];

export interface IndustryArticle {
  id: string;
  title: string;
  summary: string;
  url: string;
  source: 'DEV.to' | 'Hacker News';
  topic: 'Career Growth' | 'Interview Prep' | 'Hiring & Market' | 'AI & Tech';
  author: string;
  publishedAt: string;
  readingTimeMin?: number;
  reactions?: number;
  tags: string[];
}

export interface CareerTrackRoadmap {
  id: string;
  title: string;
  specialization: string;
  targetAudience: string;
  indiaCompBand: string;
  growthTrajectory: string;
  coreSkills: string[];
  nextLevelSkills: string[];
  milestones: Array<{ stage: string; focus: string; outcome: string }>;
  collectionHref: string;
}

export interface PublicJobsFetchResult {
  jobs: Job[];
  sources: Array<{
    id: string;
    name: string;
    ok: boolean;
    count: number;
    latencyMs: number;
  }>;
  fetchedAt: string;
}

export const CAREER_ROADMAPS: CareerTrackRoadmap[] = [
  {
    id: 'frontend',
    title: 'Frontend & UI Engineering',
    specialization: 'frontend',
    targetAudience: 'Interns & Freshers (0–2 yrs)',
    indiaCompBand: '₹6L – ₹18L LPA',
    growthTrajectory: 'Frontend Intern -> SDE-1 UI -> Senior Product Engineer',
    coreSkills: ['TypeScript', 'React', 'Next.js', 'Tailwind CSS', 'Accessibility'],
    nextLevelSkills: ['Web Vitals Optimization', 'Design Systems', 'Testing (Playwright)', 'State Machines'],
    milestones: [
      { stage: 'Months 0–3', focus: 'Semantic HTML, TypeScript strictness, responsive CSS & React state', outcome: 'Ship 2 accessible, Lighthouse 95+ web apps' },
      { stage: 'Months 4–8', focus: 'Next.js App Router, SSR/ISR, caching, and API contracts', outcome: 'Pass startup & product UI machine-coding rounds' },
      { stage: 'Year 1–2', focus: 'Design system primitives, motion choreography, bundle profiling', outcome: 'Own end-to-end feature surfaces in production' },
    ],
    collectionHref: '/collections/react',
  },
  {
    id: 'backend',
    title: 'Backend & Distributed Systems',
    specialization: 'backend',
    targetAudience: 'Freshers & Junior SDEs (0–2 yrs)',
    indiaCompBand: '₹8L – ₹24L LPA',
    growthTrajectory: 'Backend Trainee -> SDE-1 Systems -> Platform / Staff Track',
    coreSkills: ['Node.js', 'Go', 'PostgreSQL', 'Redis', 'REST / GraphQL'],
    nextLevelSkills: ['Kafka / Queues', 'Rate Limiting & Idempotency', 'Observability', 'Docker & K8s'],
    milestones: [
      { stage: 'Months 0–3', focus: 'SQL indexing, auth/JWT security, clean API error handling', outcome: 'Build a rate-limited multi-tenant REST API' },
      { stage: 'Months 4–8', focus: 'Caching strategies, background workers, transactions & locks', outcome: 'Clear LLD & database schema design interviews' },
      { stage: 'Year 1–2', focus: 'Distributed tracing, zero-downtime migrations, horizontal scaling', outcome: 'Operate high-throughput production services' },
    ],
    collectionHref: '/collections/nodejs',
  },
  {
    id: 'data-ai',
    title: 'Data & Applied AI Engineering',
    specialization: 'data-ai',
    targetAudience: 'Graduates & AI Builders (0–2 yrs)',
    indiaCompBand: '₹9L – ₹26L LPA',
    growthTrajectory: 'ML Intern -> Applied AI Engineer -> AI Systems Lead',
    coreSkills: ['Python', 'SQL', 'PyTorch', 'FastAPI', 'LLM Evals'],
    nextLevelSkills: ['RAG Pipelines', 'Vector Indexing', 'Prompt & Cost Evals', 'vLLM Serving'],
    milestones: [
      { stage: 'Months 0–3', focus: 'Python data workflows, SQL window functions, FastAPI services', outcome: 'Deploy a structured inference microservice' },
      { stage: 'Months 4–8', focus: 'Hybrid search (BM25 + embeddings), evaluation harnesses, guardrails', outcome: 'Demonstrate measurable retrieval & latency gains' },
      { stage: 'Year 1–2', focus: 'Fine-tuning workflows, streaming agents, GPU cost optimization', outcome: 'Ship reliable AI features with deterministic evals' },
    ],
    collectionHref: '/collections/python',
  },
  {
    id: 'devops-cloud',
    title: 'DevOps, SRE & Cloud Infrastructure',
    specialization: 'devops-cloud',
    targetAudience: 'Early-Career Infra Engineers (0–2 yrs)',
    indiaCompBand: '₹7L – ₹20L LPA',
    growthTrajectory: 'Cloud Intern -> SRE / DevOps I -> Infrastructure Architect',
    coreSkills: ['Linux', 'Docker', 'GitHub Actions', 'AWS / GCP', 'Terraform'],
    nextLevelSkills: ['Kubernetes', 'Prometheus & Grafana', 'Zero-Trust IAM', 'Incident Runbooks'],
    milestones: [
      { stage: 'Months 0–3', focus: 'Linux networking, containers, multi-stage Docker builds', outcome: 'Containerize and deploy a full-stack app with CI' },
      { stage: 'Months 4–8', focus: 'Terraform IaC modules, TLS/DNS, least-privilege IAM policies', outcome: 'Automate reproducible staging & prod environments' },
      { stage: 'Year 1–2', focus: 'SLO alerting, Kubernetes autoscaling, chaos & disaster recovery', outcome: 'Maintain 99.95%+ uptime across production clusters' },
    ],
    collectionHref: '/collections/remote-india',
  },
];

export const FALLBACK_INDUSTRY_ARTICLES: IndustryArticle[] = [
  {
    id: 'fallback-1',
    title: 'How Direct Company Career Pages Outperform Job Board Spam in 2026',
    summary: 'Why fresher and early-career engineers see 3x higher response rates when applying directly within 48 hours of role publication.',
    url: 'https://dev.to/t/career',
    source: 'DEV.to',
    topic: 'Hiring & Market',
    author: 'Hire Hunt Editorial',
    publishedAt: new Date().toISOString(),
    readingTimeMin: 5,
    reactions: 142,
    tags: ['career', 'hiring', 'india-tech'],
  },
  {
    id: 'fallback-2',
    title: 'Structuring TypeScript & System Design Projects That Pass Engineering Screens',
    summary: 'Practical portfolio benchmarks hiring managers look for in Bengaluru, NCR, and remote-first product teams.',
    url: 'https://dev.to/t/interview',
    source: 'DEV.to',
    topic: 'Interview Prep',
    author: 'Hire Hunt Editorial',
    publishedAt: new Date().toISOString(),
    readingTimeMin: 7,
    reactions: 98,
    tags: ['interview', 'typescript', 'portfolio'],
  },
];

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function inferTopic(title: string, tags: string[]): IndustryArticle['topic'] {
  const hay = `${title} ${tags.join(' ')}`.toLowerCase();
  if (hay.includes('interview') || hay.includes('resume') || hay.includes('dsa') || hay.includes('leetcode')) {
    return 'Interview Prep';
  }
  if (hay.includes('ai') || hay.includes('llm') || hay.includes('ml') || hay.includes('gpt')) {
    return 'AI & Tech';
  }
  if (hay.includes('hiring') || hay.includes('market') || hay.includes('salary') || hay.includes('layoff') || hay.includes('job')) {
    return 'Hiring & Market';
  }
  return 'Career Growth';
}

export async function fetchPublicJobs(): Promise<PublicJobsFetchResult> {
  const sourcesMeta: PublicJobsFetchResult['sources'] = [];
  const collected: Job[] = [];

  const fetchRemotive = async (): Promise<Job[]> => {
    const t0 = performance.now();
    try {
      const res = await fetch('https://remotive.com/api/remote-jobs?category=software-dev&limit=15', {
        headers: { 'User-Agent': 'HireHunt/1.0' },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rows = Array.isArray(data?.jobs) ? data.jobs.slice(0, 15) : [];
      const jobs = rows.map((row: Record<string, unknown>, idx: number) => {
        const raw: RawJob = {
          title: String(row.title || 'Software Engineer'),
          company: String(row.company_name || 'Remote Team'),
          location: String(row.candidate_required_location || 'Remote'),
          description: stripHtml(String(row.description || '')).slice(0, 1200) || 'Remote software engineering opportunity.',
          applyUrl: String(row.url || 'https://remotive.com'),
          postedAt: row.publication_date ? new Date(String(row.publication_date)).toISOString() : new Date().toISOString(),
          techStack: Array.isArray(row.tags) ? row.tags.map(String).slice(0, 6) : ['TypeScript', 'Remote'],
          workMode: 'remote',
          experienceLevel: String(row.title || '').toLowerCase().includes('intern') ? 'internship' : 'junior',
          sourceBoard: 'Remotive (Public API)',
        };
        const normalized = normalizeJob(raw, `remotive-${idx}`);
        return {
          ...normalized,
          id: `pub-remotive-${String(row.id ?? idx)}`,
          isRemoteIndia: /worldwide|anywhere|global|india|apac/i.test(raw.location || ''),
        };
      });
      sourcesMeta.push({ id: 'remotive', name: 'Remotive', ok: true, count: jobs.length, latencyMs: Math.round(performance.now() - t0) });
      return jobs;
    } catch {
      sourcesMeta.push({ id: 'remotive', name: 'Remotive', ok: false, count: 0, latencyMs: Math.round(performance.now() - t0) });
      return [];
    }
  };

  const fetchArbeitnow = async (): Promise<Job[]> => {
    const t0 = performance.now();
    try {
      const res = await fetch('https://www.arbeitnow.com/api/job-board-api', {
        headers: { 'User-Agent': 'HireHunt/1.0' },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rows = Array.isArray(data?.data) ? data.data.slice(0, 15) : [];
      const jobs = rows.map((row: Record<string, unknown>, idx: number) => {
        const isRemote = Boolean(row.remote);
        const raw: RawJob = {
          title: String(row.title || 'Software Developer'),
          company: String(row.company_name || 'Tech Company'),
          location: String(row.location || (isRemote ? 'Remote' : 'Europe')),
          description: stripHtml(String(row.description || '')).slice(0, 1200) || 'Engineering role from Arbeitnow open API.',
          applyUrl: String(row.url || 'https://www.arbeitnow.com'),
          postedAt: typeof row.created_at === 'number' ? new Date(row.created_at * 1000).toISOString() : new Date().toISOString(),
          techStack: Array.isArray(row.tags) && row.tags.length > 0 ? row.tags.map(String).slice(0, 6) : ['Engineering'],
          workMode: isRemote ? 'remote' : 'onsite',
          experienceLevel: String(row.title || '').toLowerCase().includes('intern') ? 'internship' : 'junior',
          sourceBoard: 'Arbeitnow (Public API)',
        };
        const normalized = normalizeJob(raw, `arbeitnow-${idx}`);
        return {
          ...normalized,
          id: `pub-arbeitnow-${String(row.slug ?? idx)}`,
          isRemoteIndia: isRemote,
        };
      });
      sourcesMeta.push({ id: 'arbeitnow', name: 'Arbeitnow', ok: true, count: jobs.length, latencyMs: Math.round(performance.now() - t0) });
      return jobs;
    } catch {
      sourcesMeta.push({ id: 'arbeitnow', name: 'Arbeitnow', ok: false, count: 0, latencyMs: Math.round(performance.now() - t0) });
      return [];
    }
  };

  const fetchRemoteOK = async (): Promise<Job[]> => {
    const t0 = performance.now();
    try {
      const res = await fetch('https://remoteok.com/api', {
        headers: { 'User-Agent': 'HireHunt/1.0' },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rows = Array.isArray(data) ? data.slice(1, 16) : [];
      const jobs = rows
        .filter((row: Record<string, unknown>) => row && row.position)
        .map((row: Record<string, unknown>, idx: number) => {
          const raw: RawJob = {
            title: String(row.position || 'Remote Engineer'),
            company: String(row.company || 'Remote Company'),
            location: String(row.location || 'Worldwide Remote'),
            description: stripHtml(String(row.description || '')).slice(0, 1200) || 'Global remote engineering role.',
            applyUrl: String(row.url || row.apply_url || 'https://remoteok.com'),
            postedAt: row.date ? new Date(String(row.date)).toISOString() : new Date().toISOString(),
            techStack: Array.isArray(row.tags) ? row.tags.map(String).slice(0, 6) : ['Remote'],
            workMode: 'remote',
            experienceLevel: String(row.position || '').toLowerCase().includes('intern') ? 'internship' : 'junior',
            sourceBoard: 'RemoteOK (Public API)',
          };
          const normalized = normalizeJob(raw, `remoteok-${idx}`);
          return {
            ...normalized,
            id: `pub-remoteok-${String(row.id ?? idx)}`,
            isRemoteIndia: /worldwide|anywhere|global|india/i.test(raw.location || ''),
          };
        });
      sourcesMeta.push({ id: 'remoteok', name: 'RemoteOK', ok: true, count: jobs.length, latencyMs: Math.round(performance.now() - t0) });
      return jobs;
    } catch {
      sourcesMeta.push({ id: 'remoteok', name: 'RemoteOK', ok: false, count: 0, latencyMs: Math.round(performance.now() - t0) });
      return [];
    }
  };

  const results = await Promise.allSettled([fetchRemotive(), fetchArbeitnow(), fetchRemoteOK()]);
  for (const res of results) {
    if (res.status === 'fulfilled') collected.push(...res.value);
  }

  return {
    jobs: collected,
    sources: sourcesMeta,
    fetchedAt: new Date().toISOString(),
  };
}

export async function fetchIndustryPulse(): Promise<IndustryArticle[]> {
  const articles: IndustryArticle[] = [];

  const fetchDevTo = async (tag: string, perPage: number): Promise<IndustryArticle[]> => {
    try {
      const res = await fetch(`https://dev.to/api/articles?tag=${encodeURIComponent(tag)}&per_page=${perPage}`, {
        headers: { 'User-Agent': 'HireHunt/1.0' },
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) return [];
      const rows = await res.json();
      if (!Array.isArray(rows)) return [];
      return rows.map((row: Record<string, unknown>) => {
        const tagList = Array.isArray(row.tag_list) ? row.tag_list.map(String) : [tag];
        const title = String(row.title || 'Tech Career Article');
        return {
          id: `devto-${String(row.id)}`,
          title,
          summary: String(row.description || ''),
          url: String(row.url || 'https://dev.to'),
          source: 'DEV.to' as const,
          topic: inferTopic(title, tagList),
          author: String((row.user as Record<string, unknown> | undefined)?.name || 'DEV Author'),
          publishedAt: String(row.published_timestamp || new Date().toISOString()),
          readingTimeMin: typeof row.reading_time_minutes === 'number' ? row.reading_time_minutes : 4,
          reactions: typeof row.public_reactions_count === 'number' ? row.public_reactions_count : 0,
          tags: tagList.slice(0, 4),
        };
      });
    } catch {
      return [];
    }
  };

  const fetchHN = async (): Promise<IndustryArticle[]> => {
    try {
      const res = await fetch(
        'https://hn.algolia.com/api/v1/search?query=software+engineering+hiring+career&tags=story&hitsPerPage=8',
        { signal: AbortSignal.timeout(4500) }
      );
      if (!res.ok) return [];
      const data = await res.json();
      const hits = Array.isArray(data?.hits) ? data.hits : [];
      return hits
        .filter((h: Record<string, unknown>) => h && h.title)
        .map((h: Record<string, unknown>) => {
          const title = String(h.title);
          const url = String(h.url || `https://news.ycombinator.com/item?id=${h.objectID}`);
          return {
            id: `hn-${String(h.objectID)}`,
            title,
            summary: `${Number(h.points || 0)} points · ${Number(h.num_comments || 0)} comments on Hacker News`,
            url,
            source: 'Hacker News' as const,
            topic: inferTopic(title, ['hiring', 'industry']),
            author: String(h.author || 'hn'),
            publishedAt: String(h.created_at || new Date().toISOString()),
            reactions: typeof h.points === 'number' ? h.points : 0,
            tags: ['industry', 'discussion'],
          };
        });
    } catch {
      return [];
    }
  };

  const [devCareer, devInterview, hnStories] = await Promise.allSettled([
    fetchDevTo('career', 8),
    fetchDevTo('interview', 6),
    fetchHN(),
  ]);

  if (devCareer.status === 'fulfilled') articles.push(...devCareer.value);
  if (devInterview.status === 'fulfilled') articles.push(...devInterview.value);
  if (hnStories.status === 'fulfilled') articles.push(...hnStories.value);

  // Deduplicate by id
  const seen = new Set<string>();
  const unique = articles.filter(item => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  return unique.length > 0 ? unique : FALLBACK_INDUSTRY_ARTICLES;
}

export function computeSkillDemand(jobs: Job[]): Array<{ skill: string; count: number; sharePct: number }> {
  const counts = new Map<string, number>();
  for (const job of jobs) {
    for (const tech of new Set(job.techStack.map((t) => t.trim()))) {
      const normalized = tech.trim();
      if (!normalized) continue;
      counts.set(normalized, (counts.get(normalized) || 0) + 1);
    }
  }
  const total = Math.max(jobs.length, 1);
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([skill, count]) => ({
      skill,
      count,
      sharePct: Math.round((count / total) * 100),
    }));
}
