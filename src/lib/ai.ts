import OpenAI from 'openai';
import type { ChatCompletionCreateParamsNonStreaming } from 'openai/resources/chat/completions';
import type { Job } from '@/types/job';
import {
  DEFAULT_CANDIDATE_PROFILE,
  computeKeywordFitScore,
  dedupeSummary,
  findMatchingJobsFallback,
  jobMatchesCity,
  parseAssistantQuery,
  rankJobsFallback,
  summarizeJobFallback,
  type AiAssistantResult,
  type AiRankItem,
  type AiRankResult,
  type AiSummaryResult,
  type CandidateProfile,
} from '@/lib/ai-fallback';
import { isEngineeringTitle } from '@/lib/jobs/enrich';
import { formatSalary } from '@/lib/jobs/salary';

if (typeof window !== 'undefined') {
  throw new Error('src/lib/ai.ts must only be imported in server-side code.');
}

export const NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';
export const NVIDIA_MODEL =
  process.env.NVIDIA_MODEL?.trim() || 'thinkingmachines/inkling-2-mini';
export const NVIDIA_TEMPERATURE = 0.3;
// Reasoning models burn tokens thinking before emitting content;
// 500 truncated to empty content. Thinking is disabled below, and the
// higher cap leaves room for the full JSON reply.
export const NVIDIA_MAX_TOKENS = 1200;
export const AI_TIMEOUT_MS = 12_000;
export const ASSISTANT_ROUTE_DEADLINE_MS = 15_000;
export const AI_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const SEARCH_RATE_LIMIT_MS = 1_500;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const rankCache = new Map<string, CacheEntry<AiRankItem[]>>();
const summaryCache = new Map<string, CacheEntry<Omit<AiSummaryResult, 'source' | 'cached'>>>();
const assistantCache = new Map<string, CacheEntry<{ message: string; jobIds: string[]; reasons?: Record<string,string> }>>();
const inFlightRequests = new Map<string, Promise<unknown>>();
const lastSearchCallByKey = new Map<string, number>();

export function clearAiCaches(): void {
  rankCache.clear();
  summaryCache.clear();
  assistantCache.clear();
  inFlightRequests.clear();
  lastSearchCallByKey.clear();
}

function getCachedValue<T>(cache: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCachedValue<T>(cache: Map<string, CacheEntry<T>>, key: string, value: T): void {
  cache.set(key, {
    value,
    expiresAt: Date.now() + AI_CACHE_TTL_MS,
  });
}

function canInvokeSearchAi(rateLimitKey: string): boolean {
  const now = Date.now();
  const prev = lastSearchCallByKey.get(rateLimitKey) ?? 0;
  if (now - prev < SEARCH_RATE_LIMIT_MS) {
    return false;
  }
  lastSearchCallByKey.set(rateLimitKey, now);
  return true;
}

function logAiFailure(scope: string, error: unknown): void {
  const e = error as { status?: number; code?: string; name?: string; message?: string } | null;
  console.error('[ai] %s failed model=%s status=%s code=%s name=%s message=%s',
    scope, NVIDIA_MODEL, e?.status ?? '-', e?.code ?? '-', e?.name ?? '-',
    String(e?.message ?? error).slice(0, 300));
}

function getNvidiaClient(): OpenAI | null {
  const apiKey = process.env.NVIDIA_API_KEY?.trim();
  if (!apiKey) return null;

  return new OpenAI({
    apiKey,
    baseURL: NVIDIA_BASE_URL,
    timeout: AI_TIMEOUT_MS,
    maxRetries: 0,
  });
}

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const jsonCandidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  const start = jsonCandidate.indexOf('{');
  const end = jsonCandidate.lastIndexOf('}');
  if (start === -1 || end <= start) {
    throw new Error('AI response did not contain valid JSON');
  }
  return JSON.parse(jsonCandidate.slice(start, end + 1));
}

async function runChatCompletion(
  client: OpenAI,
  systemPrompt: string,
  userPrompt: string,
  budgetMs: number = AI_TIMEOUT_MS
): Promise<string> {
  const response = await client.chat.completions.create(
    {
      model: NVIDIA_MODEL,
      temperature: NVIDIA_TEMPERATURE,
      max_tokens: NVIDIA_MAX_TOKENS,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      // NVIDIA extension (not in OpenAI SDK types): without this the
      // model spends max_tokens on reasoning and returns empty content.
      chat_template_kwargs: { enable_thinking: false },
    } as ChatCompletionCreateParamsNonStreaming,
    { signal: AbortSignal.timeout(Math.max(1, budgetMs)) }
  );
  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error('Empty AI completion');
  return content;
}

function compactJobForPrompt(job: Job) {
  return {
    id: job.id,
    title: job.title,
    company: job.company,
    location: job.location,
    workMode: job.workMode,
    experienceLevel: job.experienceLevel,
    techStack: job.techStack.slice(0, 6),
    category: job.category,
    // Shared formatter so the model sees period + currency + estimate label.
    salary: formatSalary(job).label,
    skills: job.techStack.slice(0, 6),
    snippet: (job.description || '').replace(/\s+/g, ' ').slice(0, 120),
  };
}

/**
 * Ranks up to the top 10 jobs using NVIDIA NIM with 1-hour caching and silent fallback.
 */
export async function rankJobsWithAi(
  jobs: Job[],
  profile: CandidateProfile = DEFAULT_CANDIDATE_PROFILE,
  rateLimitKey = 'global'
): Promise<AiRankResult> {
  const topJobs = jobs.slice(0, 10);
  if (topJobs.length === 0) {
    return { source: 'fallback', cached: false, rankings: [] };
  }

  const profileKey = `${profile.education}|${profile.skills.join(',')}`;
  const cacheKey = `rank:${profileKey}:${topJobs.map(j => j.id).join(',')}`;
  const cached = getCachedValue(rankCache, cacheKey);
  if (cached) {
    return { source: 'ai', cached: true, rankings: cached };
  }

  const client = getNvidiaClient();
  if (!client || !canInvokeSearchAi(`rank:${rateLimitKey}`)) {
    return rankJobsFallback(topJobs, profile);
  }

  const existingInFlight = inFlightRequests.get(cacheKey) as Promise<AiRankResult> | undefined;
  if (existingInFlight) {
    return existingInFlight;
  }

  const task = (async (): Promise<AiRankResult> => {
    try {
      const systemPrompt = [
        'You evaluate job fit for a candidate.',
        'STRICT RULES:',
        '- ONLY score the jobs provided in the JSON input.',
        '- NEVER invent experience, skills, credentials, or jobs.',
        '- Output ONLY valid JSON: {"rankings":[{"jobId":"...","fitScore":0,"reason":"..."}]}.',
        '- Keep each reason under 16 words in plain English.',
      ].join('\n');

      const userPrompt = JSON.stringify({
        candidate: profile,
        jobs: topJobs.map(compactJobForPrompt),
      });

      const content = await runChatCompletion(client, systemPrompt, userPrompt);
      const parsed = extractJsonObject(content) as {
        rankings?: Array<{ jobId?: string; fitScore?: number; reason?: string }>;
      };

      const validIds = new Set(topJobs.map(j => j.id));
      const aiMap = new Map<string, AiRankItem>();

      for (const item of parsed.rankings ?? []) {
        if (!item?.jobId || !validIds.has(item.jobId)) continue;
        const score = Number(item.fitScore);
        const clampedScore = Number.isFinite(score)
          ? Math.max(0, Math.min(100, Math.round(score)))
          : computeKeywordFitScore(topJobs.find(j => j.id === item.jobId)!, profile).fitScore;
        const reason = typeof item.reason === 'string' && item.reason.trim().length > 0
          ? item.reason.trim().replace(/\s+/g, ' ').slice(0, 140)
          : computeKeywordFitScore(topJobs.find(j => j.id === item.jobId)!, profile).reason;

        aiMap.set(item.jobId, {
          jobId: item.jobId,
          fitScore: clampedScore,
          reason,
        });
      }

      if (aiMap.size === 0) {
        return rankJobsFallback(topJobs, profile);
      }

      const finalRankings = topJobs.map(job => {
        const aiRank = aiMap.get(job.id);
        if (aiRank) return aiRank;
        const fb = computeKeywordFitScore(job, profile);
        return { jobId: job.id, fitScore: fb.fitScore, reason: fb.reason };
      });

      setCachedValue(rankCache, cacheKey, finalRankings);
      return { source: 'ai', cached: false, rankings: finalRankings };
    } catch (error) {
      logAiFailure('rank', error);
      return rankJobsFallback(topJobs, profile);
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, task);
  return task;
}

/**
 * Generates a 2-3 line plain-English summary of why a role fits the candidate.
 */
export async function summarizeJobWithAi(
  job: Job,
  profile: CandidateProfile = DEFAULT_CANDIDATE_PROFILE
): Promise<AiSummaryResult> {
  const profileKey = `${profile.education}|${profile.skills.join(',')}`;
  const cacheKey = `summary:${job.id}:${profileKey}`;
  const cached = getCachedValue(summaryCache, cacheKey);
  if (cached) {
    return { source: 'ai', cached: true, ...cached };
  }

  const client = getNvidiaClient();
  if (!client) {
    return summarizeJobFallback(job, profile);
  }

  const existingInFlight = inFlightRequests.get(cacheKey) as Promise<AiSummaryResult> | undefined;
  if (existingInFlight) {
    return existingInFlight;
  }

  const task = (async (): Promise<AiSummaryResult> => {
    try {
      const systemPrompt = [
        'Explain in 2-3 short, plain-English sentences (no jargon, English only, never repeat a sentence) how well a job fits the student.',
        'Cover: (1) what the role needs, (2) which of the student skills match, (3) which skill is missing.',
        'STRICT RULES:',
        '- NEVER invent experience or skills the student does not have.',
        '- Output ONLY valid JSON: {"summary":"...","matchedSkills":["..."],"missingSkills":["..."]}.',
      ].join('\n');

      const userPrompt = JSON.stringify({
        candidate: profile,
        job: {
          ...compactJobForPrompt(job),
          description: job.description.slice(0, 700),
        },
      });

      const content = await runChatCompletion(client, systemPrompt, userPrompt);
      const parsed = extractJsonObject(content) as {
        summary?: string;
        matchedSkills?: string[];
        missingSkills?: string[];
      };

      const summary = typeof parsed.summary === 'string' ? dedupeSummary(parsed.summary.trim()) : '';
      if (!summary) {
        return summarizeJobFallback(job, profile);
      }

      const allowedSkillsLower = new Set(profile.skills.map(s => s.toLowerCase()));
      const matchedSkills = Array.isArray(parsed.matchedSkills)
        ? parsed.matchedSkills
            .filter((s): s is string => typeof s === 'string' && allowedSkillsLower.has(s.toLowerCase()))
            .slice(0, 6)
        : [];
      const missingSkills = Array.isArray(parsed.missingSkills)
        ? parsed.missingSkills
            .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
            .slice(0, 4)
        : [];

      const payload = { summary, matchedSkills, missingSkills };
      setCachedValue(summaryCache, cacheKey, payload);
      return { source: 'ai', cached: false, ...payload };
    } catch (error) {
      logAiFailure('summary', error);
      return summarizeJobFallback(job, profile);
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, task);
  return task;
}

/**
 * Finds real DB/API jobs matching a natural-language user prompt.
 * Never fabricates jobs, companies, salaries, or links.
 */
export const ASSISTANT_AI_BUDGET_MS = 8_000;

/** Tolerant parse: picks[{jobId|id,why|reason}], id strings/numbers,
 * jobIds[], jobs[]/results[]/matches[], reasons map. Invented IDs dropped. */
export function parseAssistantPicks(parsed: unknown, validIds: Set<string>): { ids: string[]; reasons: Record<string, string> } {
  const root = (parsed ?? {}) as Record<string, unknown>;
  const rawList: unknown[] = [root.picks, root.jobIds, root.jobs, root.results, root.matches]
    .find((v): v is unknown[] => Array.isArray(v) && v.length > 0) ?? [];
  const reasonsMap = (root.reasons ?? {}) as Record<string, unknown>;
  const ids: string[] = []; const reasons: Record<string, string> = {};
  for (const item of rawList) {
    let rawId: unknown; let why: unknown;
    if (typeof item === 'string' || typeof item === 'number') rawId = item;
    else if (item && typeof item === 'object') {
      const o = item as Record<string, unknown>;
      rawId = o.jobId ?? o.id ?? o.job_id;
      why = o.why ?? o.reason ?? o.explanation;
    }
    if (rawId === undefined || rawId === null) continue;
    const id = String(rawId).trim();
    if (!validIds.has(id) || ids.includes(id)) continue;
    ids.push(id);
    const reason = typeof why === 'string' && why.trim() ? why : reasonsMap[id];
    if (typeof reason === 'string' && reason.trim()) reasons[id] = reason.trim().replace(/\s+/g, ' ').slice(0, 180);
    if (ids.length >= 6) break;
  }
  return { ids, reasons };
}

export async function askJobAssistantWithAi(
  query: string,
  availableJobs: Job[],
  profile: CandidateProfile = DEFAULT_CANDIDATE_PROFILE,
  rateLimitKey = 'global',
  opts?: { deadlineAt?: number; aiBudgetMs?: number }
): Promise<AiAssistantResult> {
  const cleanQuery = query.trim();
  if (!cleanQuery || availableJobs.length === 0) {
    return {
      source: 'fallback',
      cached: false,
      message: 'No matching jobs found',
      jobs: [],
    };
  }

  const openJobs = availableJobs.filter(job => job.status !== 'filled' && job.status !== 'closed');
  const jobMap = new Map(openJobs.map(job => [job.id, job]));

  const normalizedQueryKey = cleanQuery.toLowerCase().replace(/\s+/g, ' ');
  const cacheKey = `assistant:${normalizedQueryKey}`;
  const cached = getCachedValue(assistantCache, cacheKey);
  if (cached) {
    const parsedCached = parseAssistantQuery(cleanQuery);
    const salesQuery = parsedCached.profession === 'Sales';
    const resolvedJobs = cached.jobIds
      .map(id => jobMap.get(id))
      .filter((job): job is Job => Boolean(job) && !(salesQuery && isEngineeringTitle(job!.title))
        && (!parsedCached.city || jobMatchesCity(job!, parsedCached.city)));
    return {
      source: 'ai',
      cached: true,
      message: resolvedJobs.length > 0 ? cached.message : 'No matching jobs found',
      jobs: resolvedJobs,
      reasons: cached.reasons,
    };
  }

  // Pre-filter real open jobs strictly from DB/API before passing to NIM so prompt stays bounded.
  const prefiltered = findMatchingJobsFallback(openJobs, cleanQuery, profile, 6);
  if (prefiltered.jobs.length === 0) {
    return {
      source: 'fallback',
      cached: false,
      message: 'No matching jobs found',
      jobs: [],
    };
  }

  const client = getNvidiaClient();
  if (!client) { console.error('[ai] assistant fallback: NVIDIA_API_KEY missing'); return findMatchingJobsFallback(openJobs, cleanQuery, profile, 6); }
  if (!canInvokeSearchAi(`assistant:${rateLimitKey}`)) { console.error('[ai] assistant fallback: rate limited'); return findMatchingJobsFallback(openJobs, cleanQuery, profile, 6); }

  const existingInFlight = inFlightRequests.get(cacheKey) as Promise<AiAssistantResult> | undefined;
  if (existingInFlight) {
    return existingInFlight;
  }

  const task = (async (): Promise<AiAssistantResult> => {
    try {
      const systemPrompt = [
        'You help a student find matching jobs strictly from the provided real database job list.',
        'STRICT RULES:',
        '- ONLY select job IDs that exist verbatim in the provided jobs array.',
        '- NEVER invent any job title, company, salary, or URL.',
        '- Rank the best matches for the query and candidate skills. Explain in simple plain English (easy words, English only) why each job fits.',
        '- If none genuinely match, return {"message":"No matching jobs found","picks":[]}.',
        '- Output ONLY valid JSON: {"message":"...","picks":[{"jobId":"...","why":"one short line"}]} with at most 6 picks.',
      ].join('\n');

      const userPrompt = JSON.stringify({
        query: cleanQuery,
        candidate: profile,
        jobs: prefiltered.jobs.map(compactJobForPrompt),
      });

      const aiBudget = opts?.aiBudgetMs ?? ASSISTANT_AI_BUDGET_MS; // catalog load must not eat AI budget (route deadline 15s)
      const content = await runChatCompletion(client, systemPrompt, userPrompt, aiBudget);
      const parsed = extractJsonObject(content) as { message?: string };
      const { ids: validIds, reasons } = parseAssistantPicks(parsed, new Set(prefiltered.jobs.map(j => j.id)));
      if (validIds.length === 0) console.error('[ai] assistant fallback: no valid picks: %s', content.slice(0, 300));
      if (validIds.length === 0) return findMatchingJobsFallback(openJobs, cleanQuery, profile, 6);

      const parsedAi = parseAssistantQuery(cleanQuery);
      const salesQuery = parsedAi.profession === 'Sales';
      const resolvedJobs = validIds
        .map(id => jobMap.get(id))
        .filter((job): job is Job => Boolean(job) && !(salesQuery && isEngineeringTitle(job!.title))
          && (!parsedAi.city || jobMatchesCity(job!, parsedAi.city)));
      // City hard filter emptied AI picks (prefilter was labelled closest):
      // return the honest labelled fallback instead of off-city AI picks.
      if (parsedAi.city && resolvedJobs.length === 0) return findMatchingJobsFallback(openJobs, cleanQuery, profile, 6);

      const finalMessage =
        resolvedJobs.length > 0 && typeof parsed.message === 'string' && parsed.message.trim().length > 0
          ? parsed.message.trim().slice(0, 240)
          : resolvedJobs.length > 0
            ? `Found ${resolvedJobs.length} matching open role${resolvedJobs.length === 1 ? '' : 's'} for you.`
            : 'No matching jobs found';

      setCachedValue(assistantCache, cacheKey, {
        message: finalMessage,
        jobIds: resolvedJobs.map(j => j.id),
        reasons,
      });

      return {
        source: 'ai',
        cached: false,
        message: finalMessage,
        jobs: resolvedJobs,
        reasons,
      };
    } catch (error) {
      logAiFailure('assistant', error);
      return findMatchingJobsFallback(openJobs, cleanQuery, profile, 6);
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, task);
  // Warm target <3s: keyword fallback wins if AI exceeds its budget or the
  // route-level deadline (which already covers catalog load) runs out.
  const budget = opts?.aiBudgetMs ?? ASSISTANT_AI_BUDGET_MS;
  return Promise.race([
    task,
    new Promise<AiAssistantResult>((resolve) =>
      setTimeout(() => { console.error('[ai] assistant fallback: budget %dms exceeded', budget); resolve(findMatchingJobsFallback(openJobs, cleanQuery, profile, 6)); }, budget)
    ),
  ]);
}

/** AI bullet improver: rewrites wording only, never invents facts/metrics. */
export async function improveBulletWithAi(bullet: string, role = ''): Promise<{ source: 'ai' | 'fallback'; suggestion: string }> {
  const { IMPROVE_BULLET_SYSTEM_PROMPT, polishBulletFallback } = await import('@/lib/resume');
  const clean = bullet.trim().slice(0, 600);
  if (!clean) return { source: 'fallback', suggestion: '' };
  const client = getNvidiaClient();
  if (!client) return { source: 'fallback', suggestion: polishBulletFallback(clean) };
  try {
    const raw = await runChatCompletion(client, IMPROVE_BULLET_SYSTEM_PROMPT,
      `${role ? `Role: ${role}\n` : ''}Bullet: ${clean}`, 8_000);
    const suggestion = raw.trim().replace(/^["']|["']$/g, '').split('\n')[0].trim();
    // Guard: reject if AI invented numbers not in original.
    const origNums = new Set(clean.match(/\d+(?:\.\d+)?%?/g) ?? []);
    const newNums = (suggestion.match(/\d+(?:\.\d+)?%?/g) ?? []).filter(n => !origNums.has(n));
    if (!suggestion || newNums.length) return { source: 'fallback', suggestion: polishBulletFallback(clean) };
    return { source: 'ai', suggestion };
  } catch (error) {
    logAiFailure('improve-bullet', error);
    return { source: 'fallback', suggestion: polishBulletFallback(clean) };
  }
}

export async function interviewQuestionsWithAi(profession: string): Promise<{ source: 'ai' | 'fallback'; questions: string[] }> {
  const { interviewQuestions } = await import('@/lib/phase5');
  const clean = profession.trim().slice(0, 60) || 'Software';
  const fallback = interviewQuestions(clean);
  const client = getNvidiaClient();
  if (!client) return { source: 'fallback', questions: fallback };
  try {
    const raw = await runChatCompletion(client,
      'You are an interview coach for Indian freshers. Reply with JSON only: {"questions":["..."]}. Exactly 8 practical interview questions for the profession, simple English, no numbering inside strings.',
      `Profession: ${clean}`, 8_000);
    const parsed = extractJsonObject(raw) as { questions?: unknown };
    const questions = Array.isArray(parsed.questions)
      ? parsed.questions.filter((q): q is string => typeof q === 'string' && q.trim().length > 8).map((q) => q.trim()).slice(0, 10)
      : [];
    if (questions.length < 4) return { source: 'fallback', questions: fallback };
    return { source: 'ai', questions };
  } catch (error) {
    logAiFailure('interview', error);
    return { source: 'fallback', questions: fallback };
  }
}
