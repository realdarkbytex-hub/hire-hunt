// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Job } from '@/types/job';
import { formatRelativeTime } from '@/lib/utils';

const { mockCreate, mockFindMany } = vi.hoisted(() => ({ mockCreate: vi.fn(), mockFindMany: vi.fn() }));

vi.mock('openai', () => ({
  default: vi.fn().mockImplementation(function MockOpenAI() {
    return { chat: { completions: { create: mockCreate } } };
  }),
}));
vi.mock('@/lib/db', () => ({ prisma: { job: { findMany: mockFindMany } } }));

import { askJobAssistantWithAi, clearAiCaches, ASSISTANT_AI_BUDGET_MS } from '@/lib/ai';
import {
  clearCatalogCache,
  getCachedCatalogJobs,
  getJobsFromDbOrMock,
  mapPrismaJobToDomain,
} from '@/lib/jobs/repository';

const job = (o: Partial<Job>): Job => ({
  id: 's1', slug: 'a', title: 'Remote Sales Executive', company: 'Acme', location: 'Delhi',
  workMode: 'remote', experienceLevel: 'fresher', description: 'sales crm negotiation',
  techStack: [], specialization: [], highlights: [], requirements: [],
  postedAt: new Date().toISOString(), status: 'open', category: 'Sales', ...o,
} as Job);

afterEach(() => { vi.unstubAllEnvs(); clearAiCaches(); clearCatalogCache(); vi.clearAllMocks(); });

describe('assistant latency budget', () => {
  it('AI budget is 8s (inkling fast, route 15s)', () => {
    expect(ASSISTANT_AI_BUDGET_MS).toBe(8000);
  });
  it('slow AI loses to keyword fallback within budget', async () => {
    vi.stubEnv('NVIDIA_API_KEY', 'test-key');
    mockCreate.mockImplementation(() => new Promise(() => {})); // never resolves
    const start = Date.now();
    const r = await askJobAssistantWithAi(
      'remote sales jobs for fresher', [job({})], undefined, 'latency-test', { aiBudgetMs: 120 }
    );
    expect(Date.now() - start).toBeLessThan(1000);
    expect(r.source).toBe('fallback');
    expect(r.jobs.map((j) => j.id)).toEqual(['s1']);
  });
  it('catalog eating route deadline does not eat AI budget; fallback after budget', async () => {
    vi.stubEnv('NVIDIA_API_KEY', 'test-key');
    mockCreate.mockImplementation(() => new Promise(() => {}));
    const start = Date.now();
    const r = await askJobAssistantWithAi(
      'remote sales jobs for fresher', [job({})], undefined, 'deadline-test',
      { deadlineAt: Date.now() - 1, aiBudgetMs: 120 }
    );
    expect(Date.now() - start).toBeLessThan(1000);
    expect(r.jobs.map((j) => j.id)).toEqual(['s1']);
  });
});

describe('catalog cache', () => {
  it('loads DB once per TTL; concurrent + repeat calls reuse enriched catalog', async () => {
    mockFindMany.mockImplementation(async () => {
      await new Promise((r) => setTimeout(r, 30));
      return [];
    });
    const [a, b] = await Promise.all([getJobsFromDbOrMock(), getJobsFromDbOrMock()]);
    const c = await getJobsFromDbOrMock();
    expect(mockFindMany).toHaveBeenCalledTimes(1);
    expect(a).toBe(b);
    expect(c).toBe(a);
    expect(getCachedCatalogJobs()).toBe(a);
  });
});

describe('future-clamped posted dates', () => {
  const base = {
    id: '1', slug: 'a', title: 'Sales Executive', company: 'Acme', companyType: 'startup',
    location: 'Delhi', workMode: 'remote', experienceLevel: 'fresher', specialization: [],
    techStack: [], lastSeenAt: new Date('2026-12-21T10:00:00Z'), status: 'open', isActive: true,
    freshnessTag: 'h24', ghostRiskScore: 0, ghostRiskLevel: 'verified', sourceBoard: 'Adzuna',
    applyUrl: 'https://example.com', description: 'sales', requirements: [], highlights: [],
    salaryMin: null, salaryMax: null, salaryCurrency: 'INR', salaryPredicted: false,
    salaryPeriod: null, isRemoteIndia: false, source: 'adzuna', sourceUrl: null,
    category: 'Sales', isSnippet: false, isSample: false,
    createdAt: new Date('2026-12-21T10:00:00Z'),
  };
  it('clamps to ingestion date, not request now, and flags it', () => {
    const mapped = mapPrismaJobToDomain({
      ...base, postedAt: new Date('2026-12-22T04:00:00Z'),
    } as never);
    expect(mapped.postedAt).toBe('2026-12-21T10:00:00.000Z');
    expect(mapped.postedDateClamped).toBe(true);
  });
  it('genuine older posted date is not flagged', () => {
    const mapped = mapPrismaJobToDomain({
      ...base, postedAt: new Date('2026-12-18T10:00:00Z'),
    } as never);
    expect(mapped.postedAt).toBe('2026-12-18T10:00:00.000Z');
    expect(mapped.postedDateClamped).toBe(false);
  });
  it('dateOnly format: today / yesterday / N days, never minutes', () => {
    const now = new Date('2026-12-21T18:00:00');
    expect(formatRelativeTime('2026-12-21T10:00:00', now, { dateOnly: true })).toBe('today');
    expect(formatRelativeTime('2026-12-22T04:00:00', now, { dateOnly: true })).toBe('today');
    expect(formatRelativeTime('2026-12-20T10:00:00', now, { dateOnly: true })).toBe('yesterday');
    expect(formatRelativeTime('2026-12-18T10:00:00', now, { dateOnly: true })).toBe('3 days ago');
  });
});
