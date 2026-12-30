/**
 * H1+H2 (Astra 30-day plan): AI & Automation category, experience parsing,
 * fresher-first ranking. Pure functions — safe on server and client.
 *
 * Rules (do not weaken without updating tests):
 * - AI & Automation needs a specific AI/automation signal. Generic
 *   "automation" (QA/test/Python automation) alone never qualifies.
 * - Fresher-eligible only on explicit evidence: no experience required,
 *   freshers can apply, 0-1 / 0-2 years, internship/trainee, entry level.
 * - Unknown or conflicting experience = NOT fresher-eligible.
 * - Ranking is tier-first; small bonuses can never cross a tier.
 */

export const AI_AUTOMATION_CATEGORY = 'AI & Automation';

const AI_AUTOMATION_PATTERNS: RegExp[] = [
  /\bagentic ai\b/i,
  /\bai agents?\b/i,
  /\bai workflows?\b/i,
  /\bgenerative ai\b/i,
  /\bgenai\b/i,
  /\bllms?\b/i,
  /\blangchain\b/i,
  /\blanggraph\b/i,
  /\bllamaindex\b/i,
  /\brag\b/i,
  /\bai automation\b/i,
  /\bworkflow automation\b/i,
  /\brpa\b/i,
  /\bn8n\b/i,
  /\bzapier\b/i,
  /\bmake\.com\b/i,
  /\bpower automate\b/i,
  /\bprompt engineering\b/i,
  /\bai (?:engineer|developer)\b/i,
  /\bmachine learning\b/i,
];

/** True only on a specific AI/automation signal (title + category + desc head). */
export function isAiAutomationJob(title: string, categoryLabel = '', description = ''): boolean {
  const hay = `${title} ${categoryLabel} ${description.slice(0, 600)}`;
  return AI_AUTOMATION_PATTERNS.some((re) => re.test(hay));
}

/**
 * Multi-category: primary profession first, AI & Automation appended when it
 * qualifies and is not already primary. Primary stays the counting label so
 * profession counts still sum to the job total.
 */
export function jobCategories(
  primaryCategory: string | undefined,
  title: string,
  description = ''
): string[] {
  const primary = primaryCategory?.trim() || 'Other';
  if (primary === AI_AUTOMATION_CATEGORY) return [primary];
  return isAiAutomationJob(title, primary, description)
    ? [primary, AI_AUTOMATION_CATEGORY]
    : [primary];
}

export type ExperienceVerdict =
  | 'fresher-eligible' // explicit evidence a fresher can apply
  | 'internship-unclear' // internship/trainee, experience terms unclear
  | 'junior' // minimum experience under 3 years, above fresher
  | 'unknown' // no usable evidence
  | 'senior-or-conflict'; // senior signals or conflicting requirements

export interface ExperienceParse {
  verdict: ExperienceVerdict;
  fresherEligible: boolean;
  minYears: number | null;
}

const SENIOR_TITLE =
  /\b(senior|sr\.?|lead|principal|staff|manager|head|director|vp|vice president|architect|chief|supervisor)\b/i;

const FRESHER_EVIDENCE: RegExp[] = [
  /\bno (?:prior |previous )?experience (?:required|needed|necessary)\b/i,
  /\bfreshers? (?:can apply|welcome|eligible|preferred)\b/i,
  /\bfresher\b/i,
  /\bentry[- ]level\b/i,
  /\b0\s*[-–to]+\s*[12]\s*(?:yrs?|years?)\b/i,
  /\b0\s*[-–]\s*1\b/,
];

const HARD_REQUIREMENT: Array<[RegExp, number]> = [
  [/\b(\d+(?:\.\d+)?)\s*\+\s*(?:yrs?|years?)\b/i, -1], // N+ years
  [/\bminimum\s+(?:of\s+)?(\d+(?:\.\d+)?)\s*(?:yrs?|years?)\b/i, -1],
  [/\bat least\s+(\d+(?:\.\d+)?)\s*(?:yrs?|years?)\b/i, -1],
  [/\b(\d+(?:\.\d+)?)\s*(?:yrs?|years?)\s+(?:of\s+)?(?:relevant\s+)?experience\s+(?:is\s+)?(?:required|mandatory|must)\b/i, -1],
  [/\bexperience\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*[-–]\s*\d+(?:\.\d+)?\s*(?:yrs?|years?)\b/i, -1],
  [/\b(\d+(?:\.\d+)?)\s*[-–]\s*\d+(?:\.\d+)?\s*(?:yrs?|years?)\s+(?:of\s+)?experience\b/i, -1],
];

/**
 * Parse experience from title + description + stored level.
 * Conflicting signals (fresher wording + hard 1+ year requirement, or a
 * senior title) resolve to not-eligible, never to fresher.
 */
export function parseExperience(
  title: string,
  description = '',
  storedLevel?: string
): ExperienceParse {
  const text = `${title} ${description.slice(0, 4000)}`;
  const isInternship =
    storedLevel === 'internship' || /\b(internship|intern|trainee)\b/i.test(title);
  const seniorTitle = SENIOR_TITLE.test(title);

  let minYears: number | null = null;
  for (const [re] of HARD_REQUIREMENT) {
    const m = text.match(re);
    if (m) {
      const n = parseFloat(m[1]);
      if (Number.isFinite(n)) minYears = minYears === null ? n : Math.max(minYears, n);
    }
  }
  // "6 months experience mandatory/required" is a hard floor above fresher.
  const monthsMandatory = /\b(\d+)\s*months?\s+(?:of\s+)?experience\s+(?:is\s+)?(?:required|mandatory|must)\b/i.test(text)
    || /\bmandatory[^.]{0,40}\b\d+\s*months?\b/i.test(text);
  if (monthsMandatory && minYears === null) minYears = 0.5;

  const fresherEvidence =
    storedLevel === 'fresher' || FRESHER_EVIDENCE.some((re) => re.test(text));

  if (seniorTitle || storedLevel === 'senior') {
    return { verdict: 'senior-or-conflict', fresherEligible: false, minYears };
  }
  if (minYears !== null && minYears >= 1) {
    // Hard 1+ year floor beats any fresher wording (conflict -> not eligible).
    return {
      verdict: minYears < 3 ? 'junior' : 'senior-or-conflict',
      fresherEligible: false,
      minYears,
    };
  }
  if (monthsMandatory) {
    return { verdict: 'junior', fresherEligible: false, minYears };
  }
  if (fresherEvidence) {
    return { verdict: 'fresher-eligible', fresherEligible: true, minYears: 0 };
  }
  if (isInternship) {
    return { verdict: 'internship-unclear', fresherEligible: false, minYears };
  }
  if (minYears !== null && minYears < 3) {
    return { verdict: 'junior', fresherEligible: false, minYears };
  }
  return { verdict: 'unknown', fresherEligible: false, minYears };
}

export interface RankableJob {
  title: string;
  description?: string;
  experienceLevel?: string;
  postedAt: string;
  salaryRange?: { min: number; max: number } | undefined;
  applyUrl?: string;
  source?: string;
  isSample?: boolean;
}

const TIER_SCORE: Record<ExperienceVerdict, number> = {
  'fresher-eligible': 400,
  'internship-unclear': 300,
  junior: 200,
  unknown: 100,
  'senior-or-conflict': 0,
};

/** Tier-first score; bonuses (max +20) can never cross a 100-point tier. */
export function fresherRankScore(job: RankableJob, now: Date = new Date()): number {
  const { verdict } = parseExperience(job.title, job.description ?? '', job.experienceLevel);
  let score = TIER_SCORE[verdict];
  if (/\b(internship|intern|trainee)\b/i.test(job.title) || job.experienceLevel === 'internship') {
    score += 5;
  }
  const ageDays = (now.getTime() - new Date(job.postedAt).getTime()) / 86_400_000;
  if (Number.isFinite(ageDays)) {
    if (ageDays <= 1) score += 10;
    else if (ageDays <= 3) score += 6;
    else if (ageDays <= 7) score += 2;
  }
  if (job.salaryRange && (job.salaryRange.min > 0 || job.salaryRange.max > 0)) score += 3;
  // Direct employer apply (ATS boards) over aggregator redirects.
  if (job.source && ['greenhouse', 'lever', 'ashby'].includes(job.source)) score += 2;
  return score;
}

/**
 * Default-feed order: fresher tiers first, then score, then newest.
 * Sample listings always after real ones. Callers apply search/filters
 * first, then rank, then paginate — ranking never hides a match.
 */
export function rankJobsFresherFirst<T extends RankableJob>(jobs: T[], now: Date = new Date()): T[] {
  return [...jobs].sort((a, b) =>
    Number(Boolean(a.isSample)) - Number(Boolean(b.isSample)) ||
    fresherRankScore(b, now) - fresherRankScore(a, now) ||
    new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime()
  );
}
