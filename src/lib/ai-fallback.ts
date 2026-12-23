import type { Job } from '@/types/job';
import { extractSkills, isEngineeringTitle, PROFESSION_SKILLS } from '@/lib/jobs/enrich';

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
  reasons?: Record<string, string>;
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

/** Skill tags for a job: stored stack + extracted from title/description at read layer. */
export function jobSkillTags(job: Job): string[] {
  return Array.from(new Set([...(job.techStack || []), ...extractSkills(job.title, job.description || '')]));
}

/**
 * Fit score driven primarily by skill overlap. Experience is a minor nudge.
 * Jobs with no skill tags get a lower, neutral score and are labelled as such.
 */
export function computeKeywordFitScore(
  job: Job,
  profile: CandidateProfile = DEFAULT_CANDIDATE_PROFILE
): {
  fitScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  reason: string;
  hasSkillTags: boolean;
  jobSkills: string[];
} {
  const jobSkills = jobSkillTags(job);
  const corpus = buildJobSearchCorpus(job);
  const tagsLower = jobSkills.map(t => t.toLowerCase());
  const matchedSkills = profile.skills.filter(skill => matchesSkillTerm(corpus, tagsLower, skill));
  const userLower = profile.skills.map(s => s.toLowerCase());
  const matchedTags = jobSkills.filter(tag =>
    userLower.some(skill => skill === tag.toLowerCase() || skill.includes(tag.toLowerCase()) || tag.toLowerCase().includes(skill)));
  const missingSkills = jobSkills.filter(tag => !matchedTags.includes(tag)).slice(0, 4);
  const expBonus = job.experienceLevel === 'internship' ? 8 : job.experienceLevel === 'fresher' ? 6 : job.experienceLevel === 'junior' ? 3 : 0;

  if (jobSkills.length === 0) {
    return {
      fitScore: 28 + expBonus,
      matchedSkills, missingSkills, hasSkillTags: false, jobSkills,
      reason: 'No skill tags on this listing — neutral score, check the description.',
    };
  }
  const jobCoverage = matchedTags.length / jobSkills.length;
  const userCoverage = profile.skills.length ? matchedSkills.length / profile.skills.length : 0;
  const score = 15 + Math.round(70 * (0.65 * jobCoverage + 0.35 * userCoverage)) + expBonus;
  const fitScore = Math.max(10, Math.min(98, score));
  const reason = matchedSkills.length > 0
    ? `Matches ${matchedTags.length} of ${jobSkills.length} listed skills: ${matchedTags.slice(0, 3).join(', ')}.`
    : `None of your skills match this role's listed skills (${jobSkills.slice(0, 3).join(', ')}).`;
  return { fitScore, matchedSkills, missingSkills, reason, hasSkillTags: true, jobSkills };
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

/** Drop repeated sentences (AI sometimes repeats the same line in Hinglish + English). */
export function dedupeSummary(summary: string): string {
  const seen = new Set<string>(); const out: string[] = [];
  for (const s of summary.split(/(?<=[.!?])\s+/)) {
    const key = s.trim().toLowerCase().replace(/[^a-z0-9 ]/g, '');
    if (!key || seen.has(key)) continue;
    seen.add(key); out.push(s.trim());
  }
  return out.join(' ');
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
      : profile.skills.length ? `None of your listed skills (${profile.skills.slice(0, 3).join(', ')}) match directly yet.` : 'Add your skills to see how well this role fits you.';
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

const PROFESSION_TERMS: Array<[string, string[]]> = [
  ['Healthcare', ['healthcare', 'nurse', 'nursing', 'doctor', 'medical', 'pharma', 'hospital', 'clinical']],
  ['Education', ['education', 'teacher', 'teaching', 'tutor', 'faculty']],
  ['Sales', ['sales', 'business development', 'telecaller', 'bde', 'account executive']],
  ['Marketing', ['marketing', 'seo', 'social media', 'content']],
  ['Finance', ['finance', 'accountant', 'accounting', 'banking', 'audit', 'tally']],
  ['HR', ['hr', 'human resource', 'recruiter', 'recruitment', 'talent acquisition']],
  ['Design', ['design', 'designer', 'ui/ux', 'graphic']],
  ['Data & AI', ['data analyst', 'data science', 'machine learning', 'analytics']],
  ['Software', ['software', 'developer', 'frontend', 'backend', 'full stack', 'fullstack', 'devops', 'programmer']],
  ['Core Engineering', ['mechanical', 'electrical', 'civil']],
  ['Operations', ['operations', 'supply chain', 'logistics', 'warehouse']],
  ['Support', ['customer support', 'customer service', 'bpo', 'helpdesk', 'support']],
  ['Hospitality', ['hospitality', 'hotel', 'chef', 'restaurant']],
  ['Admin', ['admin', 'data entry', 'back office', 'receptionist']],
];

export interface ParsedAssistantQuery {
  profession: string | null;
  remote: boolean;
  levels: string[];
  city: string | null;
}

/** Canonical city -> aliases as they appear in queries / job locations. */
export const CITY_ALIASES: Record<string, string[]> = {
  Bengaluru: ['bengaluru', 'bangalore'],
  Delhi: ['delhi', 'new delhi', 'delhi ncr'],
  Mumbai: ['mumbai', 'bombay'],
  Pune: ['pune'],
  Hyderabad: ['hyderabad'],
  Chennai: ['chennai', 'madras'],
  Kolkata: ['kolkata', 'calcutta'],
  Noida: ['noida', 'greater noida'],
  Gurugram: ['gurugram', 'gurgaon'],
  Ahmedabad: ['ahmedabad'],
  Indore: ['indore'],
  Jaipur: ['jaipur'],
  Lucknow: ['lucknow'],
  Kochi: ['kochi', 'cochin'],
  Coimbatore: ['coimbatore'],
  Chandigarh: ['chandigarh'],
  Bhubaneswar: ['bhubaneswar'],
  Nagpur: ['nagpur'],
  Surat: ['surat'],
  Vadodara: ['vadodara', 'baroda'],
  'Remote India': ['remote india'],
};

function cityInText(text: string): string | null {
  const t = ` ${text.toLowerCase()} `;
  // Longest alias first so "remote india"/"new delhi" win over substrings.
  const entries = Object.entries(CITY_ALIASES)
    .flatMap(([city, aliases]) => aliases.map(a => [city, a] as const))
    .sort((a, b) => b[1].length - a[1].length);
  for (const [city, alias] of entries) {
    if (new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(t)) return city;
  }
  return null;
}

/** True when the job location is in the canonical city (aliases included). */
export function jobMatchesCity(job: Job, city: string): boolean {
  if (city === 'Remote India') return jobIsRemote(job);
  return cityInText(job.location || '') === city;
}

/** Parse profession / remote / experience / city intent from a natural query. */
export function parseAssistantQuery(query: string): ParsedAssistantQuery {
  const q = ` ${query.toLowerCase()} `;
  let profession: string | null = null;
  for (const [label, terms] of PROFESSION_TERMS) {
    if (terms.some(t => new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?\\b`).test(q))) { profession = label; break; }
  }
  const levels = Object.entries(EXPERIENCE_KEYWORDS)
    .filter(([, terms]) => terms.some(term => q.includes(term)))
    .map(([level]) => level);
  return { profession, remote: /\bremote\b|work from home|\bwfh\b/.test(q), levels, city: cityInText(query) };
}

function jobMatchesProfession(job: Job, profession: string): boolean {
  // Engineer/developer/architect titles never count as Sales (Salesforce trap).
  if (profession === 'Sales' && isEngineeringTitle(job.title)) return false;
  if (job.category) return job.category.toLowerCase() === profession.toLowerCase();
  const terms = PROFESSION_TERMS.find(([l]) => l === profession)?.[1] ?? [];
  return terms.some(t => job.title.toLowerCase().includes(t));
}
function jobIsRemote(job: Job): boolean {
  return job.workMode === 'remote' || Boolean(job.isRemoteIndia) || /remote/i.test(job.location);
}
function jobMatchesLevels(job: Job, levels: string[]): boolean {
  if (levels.length === 0) return true;
  if (levels.includes(job.experienceLevel)) return true;
  // "fresher" intent also accepts internships and vice versa (entry-level).
  const entry = ['fresher', 'internship'];
  if (levels.some(l => entry.includes(l)) && entry.includes(job.experienceLevel)) return true;
  return levels.some(l => job.title.toLowerCase().includes(l));
}

/**
 * Deterministic fallback matcher. Profession/remote/experience parsed from the
 * query are HARD filters — off-profession jobs are never returned as matches.
 * If nothing matches exactly, closest same-profession roles are returned and
 * clearly labelled as not exact.
 */
export function findMatchingJobsFallback(
  jobs: Job[],
  query: string,
  profile: CandidateProfile = DEFAULT_CANDIDATE_PROFILE,
  limit = 6
): AiAssistantResult {
  const tokens = tokenize(query);
  const parsed = parseAssistantQuery(query);
  const open = jobs.filter(job => job.status !== 'filled' && job.status !== 'closed');
  if (tokens.length === 0 || open.length === 0) {
    return { source: 'fallback', cached: false, message: 'No matching jobs found', jobs: [] };
  }
  const hardFilter = (job: Job, relax: { remote?: boolean; levels?: boolean; city?: boolean } = {}) =>
    (!parsed.profession || jobMatchesProfession(job, parsed.profession)) &&
    (!parsed.remote || relax.remote || jobIsRemote(job)) &&
    (!parsed.city || relax.city || jobMatchesCity(job, parsed.city)) &&
    (relax.levels || jobMatchesLevels(job, parsed.levels));

  const intentWords = new Set(['remote', 'fresher', 'freshers', 'intern', 'internship', 'internships', 'entry', 'level', 'junior', 'graduate', 'india',
    ...(parsed.city ? (CITY_ALIASES[parsed.city] ?? []).flatMap(a => a.split(' ')) : []),
    ...(parsed.profession ? (PROFESSION_TERMS.find(([l]) => l === parsed.profession)?.[1].flatMap(t => t.split(' ')) ?? []) : [])]);
  const extraTokens = tokens.filter(t => !intentWords.has(t));
  const rank = (list: Job[]) => list
    .map(job => {
      const corpus = buildJobSearchCorpus(job);
      const tokenHits = extraTokens.filter(t => corpus.includes(t)).length;
      return { job, relevance: tokenHits * 20 + computeKeywordFitScore(job, profile).fitScore };
    })
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, limit)
    .map(x => x.job);

  const exact = open.filter(j => hardFilter(j));
  // Without parsed intent, require some token overlap so we never dump random jobs.
  const exactUsable = (!parsed.profession && !parsed.remote && !parsed.city && parsed.levels.length === 0)
    ? exact.filter(j => tokens.some(t => buildJobSearchCorpus(j).includes(t)))
    : exact;
  if (exactUsable.length > 0) {
    const picked = rank(exactUsable);
    const label = [parsed.remote ? 'remote' : '', parsed.profession ?? '', parsed.levels.includes('internship') ? 'internship' : parsed.levels.length ? 'fresher' : '', parsed.city ? `in ${parsed.city}` : '']
      .filter(Boolean).join(' ');
    return {
      source: 'fallback', cached: false, jobs: picked,
      message: `Found ${exactUsable.length} ${label ? label + ' ' : ''}role${exactUsable.length === 1 ? '' : 's'} in the catalog. Showing top ${picked.length}.`,
    };
  }
  // No exact match: closest = same profession, relax remote/level/city, labelled.
  if (parsed.profession || parsed.city) {
    const closest = open.filter(j => hardFilter(j, { remote: true, levels: true, city: true }));
    // City-only query: closest must still share some token, never random jobs.
    const usable = parsed.profession ? closest
      : closest.filter(j => extraTokens.length === 0 || extraTokens.some(t => buildJobSearchCorpus(j).includes(t)));
    if (usable.length > 0) {
      const picked = rank(usable);
      const what = parsed.profession ? `Closest ${parsed.profession} roles` : 'Closest roles';
      return {
        source: 'fallback', cached: false, jobs: picked,
        message: `No exact match for "${query.trim()}" right now. ${what} (not exact — check location and experience):`,
      };
    }
    if (parsed.profession) {
      return { source: 'fallback', cached: false, jobs: [], message: `No ${parsed.profession} roles in the catalog right now.` };
    }
  }
  return { source: 'fallback', cached: false, jobs: [], message: 'No matching jobs found' };
}

export interface RoadmapStep { skill: string; demand: number; have: boolean; }
export function buildSkillRoadmap(jobs: Job[], target: string, userSkills: string[]): { roleCount: number; steps: RoadmapStep[] } {
  const open = jobs.filter(j => j.status !== 'filled' && j.status !== 'closed');
  // Exact profession match so the count equals the profession chip count.
  let relevant = open.filter(j => (j.category || '').toLowerCase() === target.toLowerCase() && !(target === 'Sales' && isEngineeringTitle(j.title)));
  if (relevant.length === 0) {
    const t = target.toLowerCase();
    relevant = open.filter(j => j.title.toLowerCase().includes(t));
  }
  const ownSkills = PROFESSION_SKILLS[target] ? new Set(PROFESSION_SKILLS[target].map(s => s.toLowerCase())) : null;
  const counts = new Map<string, number>();
  for (const j of relevant) {
    for (const s of new Set(jobSkillTags(j))) {
      if (ownSkills && !ownSkills.has(s.toLowerCase())) continue;
      counts.set(s, (counts.get(s) || 0) + 1);
    }
  }
  const have = new Set(userSkills.map(s => s.toLowerCase()));
  const steps = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8)
    .map(([skill, demand]) => ({ skill, demand, have: have.has(skill.toLowerCase()) }));
  return { roleCount: relevant.length, steps };
}
