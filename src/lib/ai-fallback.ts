import type { Job } from '@/types/job';

export interface CandidateProfile {
  education: string;
  skills: string[];
  locationPreference?: string;
}

export const DEFAULT_CANDIDATE_PROFILE: CandidateProfile = {
  education: 'BCA student',
  skills: ['AI automation', 'agents', 'Python', 'video editing', 'content'],
};

export interface AiRankItem {
  jobId: string;
  fitScore: number;
  reason: string;
}

export interface AiRankResult {
  source: 'ai' | 'fallback';
  cached: boolean;
  rankings: AiRankItem[];
}

export interface AiSummaryResult {
  source: 'ai' | 'fallback';
  cached: boolean;
  summary: string;
  matchedSkills: string[];
  missingSkills: string[];
}

export interface AiAssistantResult {
  source: 'ai' | 'fallback';
  cached: boolean;
  message: string;
  jobs: Job[];
}

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'find', 'for', 'from',
  'i', 'in', 'into', 'is', 'job', 'jobs', 'me', 'my', 'need', 'of', 'on',
  'open', 'or', 'please', 'role', 'roles', 'search', 'show', 'that', 'the',
  'to', 'want', 'with', 'work',
]);

const EXPERIENCE_KEYWORDS: Record<string, string[]> = {
  internship: ['intern', 'internship', 'internships', 'trainee', 'apprentice'],
  fresher: ['fresher', 'entry', 'graduate', 'associate'],
  junior: ['junior', 'early', '1yr', '2yr'],
};

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .map(token => token.trim())
    .filter(token => token.length > 1 && !STOP_WORDS.has(token));
}

function buildJobSearchCorpus(job: Job): string {
  return [
    job.title,
    job.company,
    job.location,
    job.workMode,
    job.experienceLevel,
    job.description,
    ...job.techStack,
    ...job.specialization,
    ...job.highlights,
  ]
    .join(' ')
    .toLowerCase();
}

function matchesSkillTerm(corpus: string, techLower: string[], skill: string): boolean {
  const normalized = skill.toLowerCase().trim();
  if (!normalized) return false;
  if (techLower.some(t => t === normalized || t.includes(normalized) || normalized.includes(t))) {
    return true;
  }
  if (corpus.includes(normalized)) return true;

  const words = normalized.split(/\s+/).filter(w => w.length > 2);
  return words.length > 1 && words.every(word => corpus.includes(word));
}

/**
 * Computes a deterministic 0-100 keyword fit score for a job against the user's profile.
 */
export function computeKeywordFitScore(
  job: Job,
  profile: CandidateProfile = DEFAULT_CANDIDATE_PROFILE
): {
  fitScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  reason: string;
} {
  const corpus = buildJobSearchCorpus(job);
  const techLower = job.techStack.map(t => t.toLowerCase());
  const matchedSkills: string[] = [];

  for (const skill of profile.skills) {
    if (matchesSkillTerm(corpus, techLower, skill)) {
      matchedSkills.push(skill);
    }
  }

  const normalizedUserSkills = profile.skills.map(s => s.toLowerCase());
  const missingSkills = Array.from(
    new Set(
      job.techStack.filter(tech => {
        const lower = tech.toLowerCase();
        return !normalizedUserSkills.some(
          skill => skill === lower || skill.includes(lower) || lower.includes(skill)
        );
      })
    )
  ).slice(0, 3);

  const skillRatio = profile.skills.length > 0 ? matchedSkills.length / profile.skills.length : 0;
  let score = 26 + Math.round(skillRatio * 54);

  if (job.experienceLevel === 'internship') score += 16;
  else if (job.experienceLevel === 'fresher') score += 12;
  else if (job.experienceLevel === 'junior') score += 8;

  if (matchedSkills.length > 0 && missingSkills.length === 0) {
    score += 6;
  }

  const fitScore = Math.max(12, Math.min(98, score));
  let reason: string;
  if (matchedSkills.length > 0) {
    reason = `Keyword match on ${matchedSkills.slice(0, 3).join(', ')} for this ${job.experienceLevel} role.`;
  } else if (job.experienceLevel === 'internship' || job.experienceLevel === 'fresher') {
    reason = `Entry-friendly ${job.experienceLevel} opening; focus on ${missingSkills.slice(0, 2).join(' & ') || 'core requirements'}.`;
  } else {
    reason = `Requires ${missingSkills.slice(0, 2).join(', ') || job.title}; fewer direct matches with your current skills.`;
  }

  return { fitScore, matchedSkills, missingSkills, reason };
}

export function rankJobsFallback(
  jobs: Job[],
  profile: CandidateProfile = DEFAULT_CANDIDATE_PROFILE
): AiRankResult {
  const rankings = jobs.slice(0, 10).map(job => {
    const { fitScore, reason } = computeKeywordFitScore(job, profile);
    return { jobId: job.id, fitScore, reason };
  });

  return {
    source: 'fallback',
    cached: false,
    rankings,
  };
}

export function summarizeJobFallback(
  job: Job,
  profile: CandidateProfile = DEFAULT_CANDIDATE_PROFILE
): AiSummaryResult {
  const { matchedSkills, missingSkills } = computeKeywordFitScore(job, profile);
  const needs = job.techStack.slice(0, 4).join(', ') || `${job.experienceLevel} execution`;

  const line1 = `${job.title} at ${job.company} mainly needs ${needs}.`;
  const line2 =
    matchedSkills.length > 0
      ? `Your skills in ${matchedSkills.join(', ')} directly fit this role.`
      : `None of your listed skills (${profile.skills.slice(0, 3).join(', ')}) match directly yet.`;
  const line3 =
    missingSkills.length > 0
      ? `You may need to brush up on ${missingSkills.slice(0, 2).join(' and ')} to be fully ready.`
      : `Your current background covers the main listed skills for this opening.`;

  return {
    source: 'fallback',
    cached: false,
    summary: `${line1} ${line2} ${line3}`,
    matchedSkills,
    missingSkills,
  };
}

/**
 * Deterministic fallback matcher that only returns real open jobs matching the query.
 */
export function findMatchingJobsFallback(
  jobs: Job[],
  query: string,
  profile: CandidateProfile = DEFAULT_CANDIDATE_PROFILE,
  limit = 6
): AiAssistantResult {
  const tokens = tokenize(query);
  if (tokens.length === 0) {
    return {
      source: 'fallback',
      cached: false,
      message: 'No matching jobs found',
      jobs: [],
    };
  }

  const queryLower = query.toLowerCase();
  const requestedLevels = Object.entries(EXPERIENCE_KEYWORDS)
    .filter(([, terms]) => terms.some(term => tokens.includes(term) || queryLower.includes(term)))
    .map(([level]) => level);

  const nonLevelTokens = tokens.filter(
    token => !Object.values(EXPERIENCE_KEYWORDS).some(terms => terms.includes(token))
  );

  const scored = jobs
    .filter(job => job.status !== 'filled' && job.status !== 'closed')
    .map(job => {
      const corpus = buildJobSearchCorpus(job);
      const locationLower = job.location.toLowerCase();
      let matchCount = 0;

      for (const token of nonLevelTokens) {
        if (
          corpus.includes(token) ||
          (token === 'ai' && (corpus.includes('ai') || corpus.includes('llm') || corpus.includes('ml')))
        ) {
          matchCount += locationLower.includes(token) ? 3 : 2;
        }
      }

      const levelMatched =
        requestedLevels.length === 0 ||
        requestedLevels.includes(job.experienceLevel) ||
        requestedLevels.some(level => job.title.toLowerCase().includes(level));

      if (requestedLevels.length > 0 && levelMatched) {
        matchCount += 2;
      }

      const hasTokenOverlap =
        nonLevelTokens.length === 0
          ? levelMatched
          : nonLevelTokens.some(token => corpus.includes(token));

      if (!hasTokenOverlap || (requestedLevels.length > 0 && !levelMatched)) {
        return { job, relevance: 0 };
      }

      const { fitScore } = computeKeywordFitScore(job, profile);
      return {
        job,
        relevance: matchCount * 20 + fitScore,
      };
    })
    .filter(item => item.relevance > 0)
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, limit);

  if (scored.length === 0) {
    return {
      source: 'fallback',
      cached: false,
      message: 'No matching jobs found',
      jobs: [],
    };
  }

  return {
    source: 'fallback',
    cached: false,
    message: `Found ${scored.length} matching open role${scored.length === 1 ? '' : 's'} using keyword search.`,
    jobs: scored.map(item => item.job),
  };
}

export interface RoadmapStep { skill: string; demand: number; have: boolean; }
export function buildSkillRoadmap(jobs: Job[], target: string, userSkills: string[]): { roleCount: number; steps: RoadmapStep[] } {
  const t = target.toLowerCase();
  const relevant = jobs.filter(j => j.status !== 'filled' && j.status !== 'closed' &&
    (j.title.toLowerCase().includes(t) || (j.category || '').toLowerCase().includes(t) ||
     j.specialization.some(s => s.toLowerCase().includes(t))));
  const counts = new Map<string, number>();
  for (const j of relevant) for (const s of new Set(j.techStack)) counts.set(s, (counts.get(s) || 0) + 1);
  const have = new Set(userSkills.map(s => s.toLowerCase()));
  const steps = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
    .map(([skill, demand]) => ({ skill, demand, have: have.has(skill.toLowerCase()) }));
  return { roleCount: relevant.length, steps };
}
