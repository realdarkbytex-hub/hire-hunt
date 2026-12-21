// @vitest-environment node
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Job } from '@/types/job';
import {
  DEFAULT_CANDIDATE_PROFILE,
  computeKeywordFitScore,
  findMatchingJobsFallback,
  summarizeJobFallback,
} from '@/lib/ai-fallback';

const mockCreate = vi.fn();

vi.mock('openai', () => {
  return {
    default: vi.fn().mockImplementation(function MockOpenAI() {
      return {
        chat: {
          completions: {
            create: mockCreate,
          },
        },
      };
    }),
  };
});

import {
  ASSISTANT_AI_BUDGET_MS,
  ASSISTANT_ROUTE_DEADLINE_MS,
  NVIDIA_MAX_TOKENS,
  NVIDIA_MODEL,
  askJobAssistantWithAi,
  clearAiCaches,
  rankJobsWithAi,
  summarizeJobWithAi,
} from '@/lib/ai';

const SAMPLE_JOBS: Job[] = [
  {
    id: 'job-py-1',
    slug: 'python-ai-automation-intern-delhi',
    title: 'Python AI Automation Intern',
    company: 'Acme Agents Lab',
    companyType: 'startup',
    location: 'New Delhi, India',
    workMode: 'hybrid',
    experienceLevel: 'internship',
    specialization: ['data-ai', 'backend'],
    techStack: ['Python', 'AI automation', 'agents', 'FastAPI'],
    description: 'Build Python automation agents and workflow pipelines.',
    requirements: ['Python scripting', 'Interest in AI automation and agents'],
    highlights: ['Work directly on AI agents and Python automation scripts'],
    postedAt: new Date().toISOString(),
    lastSeenAt: new Date().toISOString(),
    freshnessTag: '24h',
    ghostRiskScore: 5,
    ghostRiskLevel: 'verified',
    sourceBoard: 'Direct Career Page',
    applyUrl: 'https://example.com/jobs/python-ai-intern/apply',
    isRemoteIndia: false,
    status: 'open',
  },
  {
    id: 'job-java-2',
    slug: 'junior-java-platform-engineer-blr',
    title: 'Junior Java Platform Engineer',
    company: 'LegacyFin Systems',
    companyType: 'enterprise',
    location: 'Bengaluru, India',
    workMode: 'onsite',
    experienceLevel: 'junior',
    specialization: ['backend'],
    techStack: ['Java', 'Spring Boot', 'Kafka', 'Oracle'],
    description: 'Build high-throughput banking settlements in Java.',
    requirements: ['Java', 'Spring Boot'],
    highlights: ['Enterprise scale systems'],
    postedAt: new Date().toISOString(),
    lastSeenAt: new Date().toISOString(),
    freshnessTag: '24h',
    ghostRiskScore: 10,
    ghostRiskLevel: 'verified',
    sourceBoard: 'Direct Career Page',
    applyUrl: 'https://example.com/jobs/java-architect/apply',
    isRemoteIndia: false,
    status: 'open',
  },
];

describe('NVIDIA NIM AI integration & silent fallback', () => {
  it('defaults to working inkling model with 15s route / 8s AI budget', () => {
    expect(NVIDIA_MODEL).toBe(process.env.NVIDIA_MODEL?.trim() || 'thinkingmachines/inkling-2-mini');
    expect(ASSISTANT_ROUTE_DEADLINE_MS).toBe(15_000);
    expect(ASSISTANT_AI_BUDGET_MS).toBe(8_000);
  });

  const originalKey = process.env.NVIDIA_API_KEY;

  beforeEach(() => {
    clearAiCaches();
    mockCreate.mockReset();
    delete process.env.NVIDIA_API_KEY;
  });

  afterAll(() => {
    if (originalKey !== undefined) {
      process.env.NVIDIA_API_KEY = originalKey;
    } else {
      delete process.env.NVIDIA_API_KEY;
    }
  });

  it('computes higher keyword fit score for matching intern Python/AI role when key is missing', async () => {
    const pyScore = computeKeywordFitScore(SAMPLE_JOBS[0], DEFAULT_CANDIDATE_PROFILE);
    const javaScore = computeKeywordFitScore(SAMPLE_JOBS[1], DEFAULT_CANDIDATE_PROFILE);
    expect(pyScore.fitScore).toBeGreaterThan(javaScore.fitScore);

    const ranked = await rankJobsWithAi(SAMPLE_JOBS, DEFAULT_CANDIDATE_PROFILE);
    expect(ranked.source).toBe('fallback');
    expect(ranked.rankings).toHaveLength(2);
    expect(ranked.rankings[0].jobId).toBe('job-py-1');
  });

  it('uses NVIDIA NIM for AI Fit Score v2, caches for 1 hour, and drops hallucinated IDs', async () => {
    process.env.NVIDIA_API_KEY = 'test-only-dummy-value';
    mockCreate.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              rankings: [
                { jobId: 'job-py-1', fitScore: 91, reason: 'Strong Python and AI agent skill match.' },
                { jobId: 'invented-fake-id', fitScore: 99, reason: 'Fake job should be ignored.' },
              ],
            }),
          },
        },
      ],
    });

    const first = await rankJobsWithAi(SAMPLE_JOBS, DEFAULT_CANDIDATE_PROFILE, 'user-1');
    expect(first.source).toBe('ai');
    expect(first.cached).toBe(false);
    expect(first.rankings.map(r => r.jobId)).toEqual(['job-py-1', 'job-java-2']);
    expect(first.rankings[0].fitScore).toBe(91);

    const second = await rankJobsWithAi(SAMPLE_JOBS, DEFAULT_CANDIDATE_PROFILE, 'user-1');
    expect(second.source).toBe('ai');
    expect(second.cached).toBe(true);
    expect(mockCreate).toHaveBeenCalledTimes(1);
  });

  it('disables thinking and raises max_tokens so content is not empty', async () => {
    process.env.NVIDIA_API_KEY = 'test-only-dummy-value';
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify({ summary: 'Clean summary.', whyFits: 'Fits.' }) } }],
    });

    await summarizeJobWithAi(SAMPLE_JOBS[0], DEFAULT_CANDIDATE_PROFILE);

    expect(NVIDIA_MAX_TOKENS).toBe(1200);
    expect(mockCreate).toHaveBeenCalledTimes(1);
    const request = mockCreate.mock.calls[0][0];
    expect(request.max_tokens).toBe(1200);
    expect(request.chat_template_kwargs).toEqual({ enable_thinking: false });
  });

  it('falls back silently on NVIDIA errors or timeouts for summarizer', async () => {
    process.env.NVIDIA_API_KEY = 'test-only-dummy-value';
    mockCreate.mockRejectedValueOnce(new Error('Request timed out'));

    const res = await summarizeJobWithAi(SAMPLE_JOBS[0], DEFAULT_CANDIDATE_PROFILE);
    expect(res.source).toBe('fallback');
    expect(res.summary).toContain('Python AI Automation Intern');

    const directFallback = summarizeJobFallback(SAMPLE_JOBS[0], DEFAULT_CANDIDATE_PROFILE);
    expect(directFallback.matchedSkills).toContain('Python');
  });

  it('never hallucinates jobs in AI Job Assistant and filters to real DB/API jobs only', async () => {
    process.env.NVIDIA_API_KEY = 'test-only-dummy-value';
    mockCreate.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              message: 'Found a real Delhi AI automation internship for you.',
              picks: [
                { jobId: 'job-py-1', why: 'Python aur agents dono match karte hain.' },
                { jobId: 'non-existent-id', why: 'invented' },
              ],
            }),
          },
        },
      ],
    });

    const found = await askJobAssistantWithAi(
      'AI automation internships in Delhi',
      SAMPLE_JOBS,
      DEFAULT_CANDIDATE_PROFILE,
      'user-1'
    );
    expect(found.source).toBe('ai');
    expect(found.jobs).toHaveLength(1);
    expect(found.jobs[0].id).toBe('job-py-1');
    expect(found.reasons?.['job-py-1']).toContain('Python');
    expect(found.reasons?.['non-existent-id']).toBeUndefined();
    // AI was called with the working inkling model, never the EOL llama.
    expect(mockCreate.mock.calls[0][0].model).toBe('thinkingmachines/inkling-2-mini');

    const none = findMatchingJobsFallback(SAMPLE_JOBS, 'Blockchain Rust jobs in Mars');
    expect(none.message).toBe('No matching jobs found');
    expect(none.jobs).toHaveLength(0);
  });
});

import { parseAssistantPicks } from '@/lib/ai';
describe('parseAssistantPicks tolerant formats', () => {
  const valid = new Set(['a1', 'b2', '123']);
  it('accepts jobId/why, id/reason, string and numeric ids, reasons map', () => {
    expect(parseAssistantPicks({ picks: [{ jobId: 'a1', why: 'fits' }] }, valid)).toEqual({ ids: ['a1'], reasons: { a1: 'fits' } });
    expect(parseAssistantPicks({ picks: [{ id: 'b2', reason: 'good' }] }, valid).ids).toEqual(['b2']);
    expect(parseAssistantPicks({ jobIds: ['a1', 123, 'invented'] }, valid).ids).toEqual(['a1', '123']);
    expect(parseAssistantPicks({ picks: [' b2 '], reasons: { b2: 'map reason' } }, valid)).toEqual({ ids: ['b2'], reasons: { b2: 'map reason' } });
    expect(parseAssistantPicks({ results: [{ job_id: 'a1', explanation: 'x' }] }, valid).ids).toEqual(['a1']);
    expect(parseAssistantPicks({ picks: [{ jobId: 'nope' }] }, valid).ids).toEqual([]);
    expect(parseAssistantPicks(null, valid).ids).toEqual([]);
  });
});
