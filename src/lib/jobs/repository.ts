import {
  FreshnessTag as PrismaFreshnessTag,
  Job as PrismaJob,
  JobListingStatus as PrismaJobListingStatus,
  Specialization as PrismaSpecialization,
} from '@prisma/client';
import { prisma } from '@/lib/db';
import { MOCK_JOBS } from '@/lib/jobs/mock-data';
import { filterJobs } from '@/lib/jobs/ingestion';
import {
  inferJobMetaFromSlug,
  InferredJobMeta,
  isJobFulfilled,
} from '@/lib/jobs/fulfilled';
import { checkApplyUrlIs404 } from '@/lib/jobs/apply-check';
import { clampPostedDate, extractSkills, inferExperience, inferProfession, normalizeLocation, stripHtmlText } from '@/lib/jobs/enrich';
import { jobCategories } from '@/lib/jobs/classification';
import type {
  FreshnessTag,
  Job,
  JobListingStatus,
  JobResolutionStatus,
  Specialization,
} from '@/types/job';

const PRISMA_SPECIALIZATION_TO_DOMAIN: Record<PrismaSpecialization, Specialization> = {
  frontend: 'frontend',
  backend: 'backend',
  fullstack: 'fullstack',
  data_ai: 'data-ai',
  qa_testing: 'qa-testing',
  devops_cloud: 'devops-cloud',
  ui_ux_design: 'ui-ux-design',
};

const PRISMA_FRESHNESS_TO_DOMAIN: Record<PrismaFreshnessTag, FreshnessTag> = {
  h24: '24h',
  d3: '3d',
  d7: '7d',
  d30: '30d',
  older: 'older',
};

const PRISMA_STATUS_TO_DOMAIN: Record<PrismaJobListingStatus, JobListingStatus> = {
  open: 'open',
  filled: 'filled',
  closed: 'closed',
};

export type CatalogPrismaJob = Omit<PrismaJob, 'description' | 'requirements' | 'highlights'> &
  Partial<Pick<PrismaJob, 'description' | 'requirements' | 'highlights'>>;

/**
 * Lightweight projection for catalog listings/counts/filters.
 * Omits full `description`, `requirements`, and `highlights` blobs (fetched only
 * on `/jobs/[slug]` detail) to cut database network egress by >90%.
 */
export const CATALOG_JOB_SELECT = {
  id: true,
  slug: true,
  title: true,
  company: true,
  companyType: true,
  location: true,
  workMode: true,
  experienceLevel: true,
  specialization: true,
  techStack: true,
  postedAt: true,
  freshnessTag: true,
  ghostRiskScore: true,
  ghostRiskLevel: true,
  sourceBoard: true,
  applyUrl: true,
  salaryMin: true,
  salaryMax: true,
  salaryCurrency: true,
  isRemoteIndia: true,
  source: true,
  externalId: true,
  sourceUrl: true,
  fingerprint: true,
  category: true,
  salaryPredicted: true,
  salaryPeriod: true,
  isSnippet: true,
  isSample: true,
  missedRuns: true,
  isActive: true,
  status: true,
  lastSeenAt: true,
  fulfilledAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export function mapPrismaJobToDomain(record: CatalogPrismaJob): Job {
  const status = PRISMA_STATUS_TO_DOMAIN[record.status];
  // Clamp future source dates to the ingestion date (createdAt), never to
  // request-time now — otherwise every read re-stamps them "just now".
  const postedAt = clampPostedDate(record.postedAt, record.createdAt).toISOString();
  const postedMs = record.postedAt?.getTime?.();
  const postedDateClamped =
    !Number.isFinite(postedMs) ||
    postedMs > record.createdAt.getTime() ||
    // Ingestion already clamped a future date to ~createdAt.
    Math.abs(record.createdAt.getTime() - postedMs) <= 15 * 60_000;
  const lastSeenAt = record.lastSeenAt.toISOString();
  const descriptionText = record.description ?? '';

  const mapped: Job = {
    id: record.id,
    slug: record.slug,
    title: record.title,
    company: record.company,
    companyType: record.companyType,
    location: normalizeLocation(record.location),
    workMode: record.workMode,
    // Read-layer guard: senior titles ingested as junior before the classifier fix.
    experienceLevel: inferExperience(record.title) === 'senior' ? 'senior' : record.experienceLevel,
    specialization: Array.from(
      new Set(record.specialization.map((s) => PRISMA_SPECIALIZATION_TO_DOMAIN[s]))
    ),
    // Existing rows may have empty techStack / raw HTML — enrich at read layer.
    techStack: Array.from(new Set([...record.techStack, ...extractSkills(record.title, descriptionText)])),
    postedAt,
    postedDateClamped,
    lastSeenAt,
    status,
    isActive: record.isActive,
    freshnessTag: PRISMA_FRESHNESS_TO_DOMAIN[record.freshnessTag],
    ghostRiskScore: record.ghostRiskScore,
    ghostRiskLevel: record.ghostRiskLevel,
    sourceBoard: record.sourceBoard,
    applyUrl: record.applyUrl,
    description: descriptionText ? stripHtmlText(descriptionText) : '',
    requirements: (record.requirements ?? []).map((r) => stripHtmlText(r)).filter(Boolean),
    highlights: record.highlights ?? [],
    salaryRange:
      record.salaryMin !== null || record.salaryMax !== null
        ? {
            min: record.salaryMin ?? 0,
            max: record.salaryMax ?? 0,
            currency: record.salaryCurrency,
            predicted: record.salaryPredicted,
            period: record.salaryPeriod ?? undefined,
          }
        : undefined,
    isRemoteIndia: record.isRemoteIndia,
    source: record.source,
    sourceUrl: record.sourceUrl ?? undefined,
    // Read-layer guard for rows ingested before the title guard existed.
    category: (() => { const fromTitle = inferProfession(record.title); return fromTitle !== 'Other' ? fromTitle : record.category ?? undefined; })(),
    categories: jobCategories((() => { const fromTitle = inferProfession(record.title); return fromTitle !== 'Other' ? fromTitle : record.category ?? undefined; })(), record.title, record.description),
    isSnippet: record.isSnippet,
    isSample: record.isSample,
  };

  mapped.isFulfilled = isJobFulfilled(mapped);
  return mapped;
}

/**
 * Deterministically deduplicates near-identical company + title + location listings,
 * keeping the most recently posted open copy.
 */
export function dedupeJobsBySignature(jobs: Job[]): Job[] {
  const sorted = [...jobs].sort(
    (a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime()
  );
  const seen = new Set<string>();
  const unique: Job[] = [];
  for (const job of sorted) {
    const key = `${job.company.trim().toLowerCase()}|${job.title.trim().toLowerCase()}|${job.location.trim().toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(job);
  }
  return unique;
}

/**
 * Loads jobs from PostgreSQL (preserving filled/closed status and ghost-aged jobs),
 * falling back to MOCK_JOBS if the database has not been seeded or is unreachable.
 * Returns one deterministic, deduplicated dataset so home, collections, and pipeline agree.
 */
/** Sample catalog leaves listings only once this many real jobs exist. */
export const REAL_JOBS_SAMPLE_THRESHOLD = 50;

/**
 * Below threshold: real jobs first + clearly-labelled sample after.
 * At/above threshold: real only. Counts stay honest either way.
 */
export function selectCatalogJobs(real: Job[], sample: Job[]): Job[] {
  const realUnique = dedupeJobsBySignature(real);
  if (realUnique.length >= REAL_JOBS_SAMPLE_THRESHOLD) return realUnique;
  const realKeys = new Set(realUnique.map((j) => `${j.company.toLowerCase()}|${j.title.toLowerCase()}|${j.location.toLowerCase()}`));
  const sampleUnique = dedupeJobsBySignature(sample).filter(
    (j) => !realKeys.has(`${j.company.toLowerCase()}|${j.title.toLowerCase()}|${j.location.toLowerCase()}`)
  );
  return [...realUnique, ...sampleUnique];
}

function mockSampleJobs(): Job[] {
  return MOCK_JOBS.map((job) => ({
    ...job,
    isSample: true,
    source: 'sample',
    status: job.status ?? 'open',
    isActive: job.isActive ?? true,
    lastSeenAt: job.lastSeenAt ?? job.postedAt,
    isFulfilled: isJobFulfilled(job),
  }));
}

export const CATALOG_CACHE_TTL_MS = 30 * 60_000;
const FALLBACK_CACHE_TTL_MS = 60_000;
let catalogCache: { jobs: Job[]; expiresAt: number } | null = null;
let catalogInFlight: Promise<Job[]> | null = null;

/** Last loaded catalog (possibly stale) for deadline fallbacks; null if never loaded. */
export function getCachedCatalogJobs(): Job[] | null {
  return catalogCache?.jobs ?? null;
}
export function clearCatalogCache(): void {
  catalogCache = null;
  catalogInFlight = null;
}

export const CATALOG_STALE_MAX_MS = 30 * 60_000;

/**
 * Catalog cached in module memory for 30 minutes: DB load (lightweight column
 * projection without description blobs) runs once per TTL per instance, not per
 * request. Concurrent callers share one in-flight load.
 * Past the TTL, callers get the stale catalog immediately while one
 * background refresh runs — bounded to CATALOG_STALE_MAX_MS, after which we block.
 * A refresh that falls back to sample-only never replaces a real catalog, and a
 * cold fallback caches for only 60s so DB recovery is immediate.
 */
export async function getJobsFromDbOrMock(): Promise<Job[]> {
  const now = Date.now();
  if (catalogCache && now < catalogCache.expiresAt) return catalogCache.jobs;
  if (!catalogInFlight) {
    catalogInFlight = loadJobsFromDbOrMock()
      .then(({ jobs, fromDb }) => {
        const cachedHasReal = catalogCache?.jobs.some((j) => !j.isSample);
        const freshHasReal = jobs.some((j) => !j.isSample);
        if (catalogCache && cachedHasReal && !freshHasReal) {
          // Transient DB failure -> mock fallback; keep serving real jobs.
          catalogCache = { jobs: catalogCache.jobs, expiresAt: Date.now() + FALLBACK_CACHE_TTL_MS };
          return catalogCache.jobs;
        }
        catalogCache = {
          jobs,
          expiresAt: Date.now() + (fromDb ? CATALOG_CACHE_TTL_MS : FALLBACK_CACHE_TTL_MS),
        };
        return jobs;
      })
      .finally(() => { catalogInFlight = null; });
  }
  if (catalogCache && now < catalogCache.expiresAt + CATALOG_STALE_MAX_MS) {
    // Serve stale; swallow refresh errors here (next caller retries).
    catalogInFlight.catch(() => undefined);
    return catalogCache.jobs;
  }
  return catalogInFlight;
}

async function loadJobsFromDbOrMock(): Promise<{ jobs: Job[]; fromDb: boolean }> {
  try {
    const dbJobs = await prisma.job.findMany({
      orderBy: { postedAt: 'desc' },
      select: CATALOG_JOB_SELECT,
    });

    if (dbJobs.length > 0) {
      const mapped = dbJobs.map(mapPrismaJobToDomain);
      const real = mapped.filter((j) => !j.isSample);
      const dbSample = mapped.filter((j) => j.isSample);
      // Real jobs lead; sample stays (labelled) until real >= threshold.
      return {
        jobs: selectCatalogJobs(real, dbSample.length > 0 ? dbSample : mockSampleJobs()),
        fromDb: true,
      };
    }
  } catch (error) {
    console.warn('Falling back to mock jobs (DB unavailable):', error);
  }

  return { jobs: dedupeJobsBySignature(mockSampleJobs()), fromDb: false };
}

/**
 * Selects 3-4 open similar jobs matching specialization and/or company.
 */
export function getSimilarOpenJobs(
  allJobs: Job[],
  options: {
    excludeId?: string;
    excludeSlug?: string;
    specialization?: Specialization[];
    company?: string;
    limit?: number;
  }
): Job[] {
  const limit = options.limit ?? 4;
  const openJobs = allJobs.filter(
    (j) =>
      j.id !== options.excludeId &&
      j.slug !== options.excludeSlug &&
      !isJobFulfilled(j)
  );

  const sameCompany = options.company
    ? openJobs.filter((j) => j.company.toLowerCase() === options.company?.toLowerCase())
    : [];

  const sameCategory =
    options.specialization && options.specialization.length > 0
      ? filterJobs(openJobs, { specialization: options.specialization })
      : [];

  const merged: Job[] = [];
  const seenIds = new Set<string>();

  for (const candidate of [...sameCategory, ...sameCompany, ...openJobs]) {
    if (seenIds.has(candidate.id)) continue;
    seenIds.add(candidate.id);
    merged.push(candidate);
    if (merged.length >= limit) break;
  }

  return merged;
}

export interface ResolvedJobResult {
  status: JobResolutionStatus;
  job: Job | null;
  inferredMeta: InferredJobMeta | null;
  similarJobs: Job[];
}

/**
 * Resolves a job detail page or API request by slug without ever triggering 404:
 * returns 'open', 'fulfilled', or 'not_found' with similar open jobs.
 */
export async function resolveJobDetailBySlug(slug: string): Promise<ResolvedJobResult> {
  const allJobs = await getJobsFromDbOrMock();

  let dbRecord: PrismaJob | null = null;
  try {
    dbRecord = await prisma.job.findUnique({ where: { slug } });
  } catch {
    dbRecord = null;
  }

  let job: Job | null = dbRecord
    ? mapPrismaJobToDomain(dbRecord)
    : allJobs.find((j) => j.slug === slug) ?? null;

  if (!job) {
    const inferredMeta = inferJobMetaFromSlug(slug);
    const similarJobs = getSimilarOpenJobs(allJobs, {
      excludeSlug: slug,
      specialization: inferredMeta.specialization,
      company: inferredMeta.company,
      limit: 4,
    });

    return {
      status: 'not_found',
      job: null,
      inferredMeta,
      similarJobs,
    };
  }

  let fulfilled = isJobFulfilled(job);

  // If still marked open, verify external Apply link is not returning 404/410
  if (!fulfilled && job.applyUrl) {
    const applyIs404 = await checkApplyUrlIs404(job.applyUrl);
    if (applyIs404) {
      fulfilled = true;
      job = {
        ...job,
        status: 'filled',
        isActive: false,
        isFulfilled: true,
      };

      // Keep the job in DB and mark it fulfilled so title/company remain available
      if (dbRecord) {
        await prisma.job
          .update({
            where: { id: dbRecord.id },
            data: {
              status: 'filled',
              isActive: false,
              fulfilledAt: dbRecord.fulfilledAt ?? new Date(),
            },
          })
          .catch(() => undefined);
      }
    }
  }

  const similarJobs = getSimilarOpenJobs(allJobs, {
    excludeId: job.id,
    excludeSlug: job.slug,
    specialization: job.specialization,
    company: job.company,
    limit: 4,
  });

  return {
    status: fulfilled ? 'fulfilled' : 'open',
    job,
    inferredMeta: null,
    similarJobs,
  };
}
