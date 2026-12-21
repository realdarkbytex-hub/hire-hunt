import type { Job, JobListingStatus, Specialization } from '@/types/job';

export const SAVED_SEARCHES_STORAGE_KEY = 'hire-hunt-saved-searches';

export const POSTED_FULFILLED_DAYS = 60;
export const LAST_SEEN_FULFILLED_DAYS = 7;

export interface SavedSearchEntry {
  id: string;
  query?: string;
  category?: string;
  company?: string;
  location?: string;
  jobSlug?: string;
  createdAt: string;
}

export interface InferredJobMeta {
  title: string;
  company?: string;
  location?: string;
  specialization: Specialization[];
}

/**
 * Determines whether a job is fulfilled/closed using explicit status/isActive
 * or the ghost-job aging rule (posted > 60 days AND last_seen > 7 days).
 */
export function isJobFulfilled(
  job: Pick<Job, 'status' | 'isActive' | 'isFulfilled' | 'postedAt' | 'lastSeenAt'>,
  nowMs: number = Date.now()
): boolean {
  if (job.isFulfilled) return true;

  const status: JobListingStatus | undefined = job.status;
  if (status === 'filled' || status === 'closed') return true;
  if (job.isActive === false) return true;

  const postedMs = new Date(job.postedAt).getTime();
  const lastSeenSource = job.lastSeenAt ?? job.postedAt;
  const lastSeenMs = new Date(lastSeenSource).getTime();

  if (Number.isNaN(postedMs) || Number.isNaN(lastSeenMs)) {
    return false;
  }

  const daysSincePosted = (nowMs - postedMs) / (1000 * 60 * 60 * 24);
  const daysSinceLastSeen = (nowMs - lastSeenMs) / (1000 * 60 * 60 * 24);

  return daysSincePosted > POSTED_FULFILLED_DAYS && daysSinceLastSeen > LAST_SEEN_FULFILLED_DAYS;
}

const KNOWN_MULTIWORD_COMPANIES = [
  'urban company',
  'tata 1mg',
  'tech mahindra',
  'persistent systems',
  'hcl tech',
];

function toTitleCase(input: string): string {
  return input
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const upper = word.toUpperCase();
      if (['QA', 'UI', 'UX', 'AI', 'ML', 'SRE', 'IT', 'TCS'].includes(upper)) {
        return upper;
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

function inferSpecializationFromText(text: string): Specialization[] {
  const lower = text.toLowerCase();
  const matches: Specialization[] = [];

  if (/(frontend|front-end|react|next|vue|angular)/.test(lower)) matches.push('frontend');
  if (/(backend|back-end|node|go|java|api|server)/.test(lower)) matches.push('backend');
  if (/(full-stack|fullstack|full stack)/.test(lower)) matches.push('fullstack');
  if (/(data|ml|ai|machine learning|analytics)/.test(lower)) matches.push('data-ai');
  if (/(qa|test|sdet|automation)/.test(lower)) matches.push('qa-testing');
  if (/(devops|cloud|sre|kubernetes|docker|aws)/.test(lower)) matches.push('devops-cloud');
  if (/(design|designer|ui\/ux|ux|figma)/.test(lower)) matches.push('ui-ux-design');

  return matches.length > 0 ? matches : ['fullstack'];
}

/**
 * Extracts best-effort title/company/specialization from a job slug when the
 * record is no longer present in DB/API (e.g. "supabase-backend-intern-00003o").
 */
export function inferJobMetaFromSlug(slug: string): InferredJobMeta {
  const withoutId = slug.replace(/-[0-9a-z]{5,8}$/i, '').trim();
  const normalized = withoutId.replace(/-/g, ' ').trim();

  if (!normalized) {
    return {
      title: 'Role',
      specialization: ['fullstack'],
    };
  }

  let company: string | undefined;
  let titlePart = normalized;

  const matchedMulti = KNOWN_MULTIWORD_COMPANIES.find((c) =>
    normalized.toLowerCase().startsWith(`${c} `)
  );

  if (matchedMulti) {
    company = toTitleCase(matchedMulti);
    titlePart = normalized.slice(matchedMulti.length).trim();
  } else {
    const parts = normalized.split(/\s+/);
    if (parts.length >= 2) {
      company = toTitleCase(parts[0]);
      titlePart = parts.slice(1).join(' ');
    }
  }

  const title = toTitleCase(titlePart || normalized);
  return {
    title,
    company,
    specialization: inferSpecializationFromText(`${title} ${company ?? ''}`),
  };
}
