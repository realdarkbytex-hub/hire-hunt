/**
 * Read/ingest enrichment shared by ingestion, repository and UI helpers.
 * Pure functions only — safe on server and client.
 */

/** Decode HTML entities (incl. numeric) one pass. */
function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&');
}

/**
 * Strip HTML to clean text. Greenhouse returns entity-escaped HTML
 * (&lt;div&gt;…), so decode first, then strip, and repeat until stable
 * (double-escaped payloads). Existing DB rows are cleaned at read layer.
 */
export function stripHtmlText(input: string): string {
  let s = input ?? '';
  for (let i = 0; i < 3; i++) {
    const next = decodeEntities(s)
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, ' ')
      .replace(/<[^>]+>/g, ' ');
    if (next === s) break;
    s = next;
  }
  return decodeEntities(s).replace(/\s+/g, ' ').trim();
}

const SKILL_PATTERNS: Array<[string, RegExp]> = [
  ['React', /\breact(?:\.js|js)?\b/i],
  ['Node.js', /\bnode(?:\.js|js)?\b/i],
  ['Python', /\bpython\b/i],
  ['TypeScript', /\btypescript\b/i],
  ['JavaScript', /\bjavascript\b/i],
  ['SQL', /\bsql\b/i],
  ['PostgreSQL', /\bpostgres(?:ql)?\b/i],
  ['MySQL', /\bmysql\b/i],
  ['MongoDB', /\bmongodb\b/i],
  ['Java', /\bjava\b(?!script)/i],
  ['Spring Boot', /\bspring(?:\s*boot)?\b/i],
  ['Go', /\bgolang\b|\bgo\s+(?:developer|engineer|programming)\b/i],
  ['C++', /\bc\+\+/i],
  ['C#', /\bc#/i],
  ['.NET', /\b\.net\b|asp\.net/i],
  ['PHP', /\bphp\b/i],
  ['Laravel', /\blaravel\b/i],
  ['Django', /\bdjango\b/i],
  ['FastAPI', /\bfastapi\b/i],
  ['Next.js', /\bnext(?:\.js|js)\b/i],
  ['Vue.js', /\bvue(?:\.js|js)?\b/i],
  ['Angular', /\bangular\b/i],
  ['Express', /\bexpress(?:\.js|js)?\b/i],
  ['AWS', /\baws\b|amazon web services/i],
  ['Azure', /\bazure\b/i],
  ['GCP', /\bgcp\b|google cloud/i],
  ['Docker', /\bdocker\b/i],
  ['Kubernetes', /\bkubernetes\b|\bk8s\b/i],
  ['Terraform', /\bterraform\b/i],
  ['CI/CD', /\bci\/cd\b/i],
  ['Git', /\bgit\b/i],
  ['Linux', /\blinux\b/i],
  ['Redis', /\bredis\b/i],
  ['Kafka', /\bkafka\b/i],
  ['GraphQL', /\bgraphql\b/i],
  ['REST API', /\brest(?:ful)?\s*apis?\b/i],
  ['Machine Learning', /\bmachine learning\b|\bml engineer\b/i],
  ['Data Analysis', /\bdata analysis\b|\bdata analyst\b/i],
  ['Excel', /\bexcel\b/i],
  ['Power BI', /\bpower\s*bi\b/i],
  ['Tableau', /\btableau\b/i],
  ['Selenium', /\bselenium\b/i],
  ['Cypress', /\bcypress\b/i],
  ['Playwright', /\bplaywright\b/i],
  ['Figma', /\bfigma\b/i],
  ['Tailwind CSS', /\btailwind\b/i],
  ['HTML', /\bhtml5?\b/i],
  ['CSS', /\bcss3?\b/i],
  ['Android', /\bandroid\b/i],
  ['iOS', /\bios\b/i],
  ['Flutter', /\bflutter\b/i],
  ['React Native', /\breact native\b/i],
  ['Salesforce', /\bsalesforce\b/i],
  ['SAP', /\bsap\b/i],
  ['Tally', /\btally\b/i],
  // Non-tech professions — Sales / Support
  ['Communication', /\bcommunication(?: skills)?\b/i],
  ['CRM', /\bcrm\b/i],
  ['Negotiation', /\bnegotiat\w*\b/i],
  ['Lead Generation', /\blead generation\b|\bgenerate leads\b/i],
  ['Target Achievement', /\btarget achievement\b|\bachiev\w+ (?:sales )?targets?\b|\bsales targets?\b/i],
  ['Telecalling', /\btelecall\w*\b|\bcold calling\b/i],
  ['Customer Service', /\bcustomer (?:service|support|care)\b/i],
  ['BPO', /\bbpo\b|\bcall cent(?:er|re)\b/i],
  ['Hindi', /\bhindi\b/i],
  ['English', /\benglish(?: speaking| fluency| communication)?\b/i],
  ['Field Sales', /\bfield sales\b|\bdoor.to.door\b/i],
  ['B2B Sales', /\bb2b\b/i],
  ['B2C Sales', /\bb2c\b/i],
  // Healthcare
  ['Patient Care', /\bpatient care\b/i],
  ['Nursing', /\bnursing\b|\bnurse\b|\bgnm\b|\banm\b/i],
  ['Pharmacy', /\bpharmacy\b|\bpharmacist\b|\bb\.?pharm\b|\bd\.?pharm\b/i],
  ['Medical Coding', /\bmedical coding\b|\bicd[- ]?10\b/i],
  ['Clinical Care', /\bclinical\b/i],
  ['Physiotherapy', /\bphysiotherap\w*\b/i],
  ['Lab Technology', /\blab(?:oratory)? technician\b|\bdmlt\b|\bpathology\b/i],
  ['Medical Records', /\bmedical records?\b|\bpatient records?\b/i],
  // Finance
  ['GST', /\bgst\b/i],
  ['Accounting', /\baccounting\b|\baccounts payable\b|\baccounts receivable\b|\bbookkeeping\b/i],
  ['Taxation', /\btaxation\b|\bincome tax\b|\btds\b/i],
  ['Auditing', /\baudit(?:ing)?\b/i],
  ['Banking', /\bbanking\b|\bloans?\b|\bcredit\b/i],
  ['Financial Analysis', /\bfinancial analysis\b|\bfinancial modelling\b|\bfinancial modeling\b/i],
  ['Payroll', /\bpayroll\b/i],
  // HR
  ['Recruitment', /\brecruitment\b|\btalent acquisition\b|\bsourcing candidates\b/i],
  ['Onboarding', /\bonboarding\b/i],
  ['HR Operations', /\bhr operations\b|\bemployee relations\b|\bhr policies\b/i],
  ['Interviewing', /\binterview(?:ing|s)? candidates\b|\bscreening candidates\b/i],
  // Marketing / Design / Education
  ['SEO', /\bseo\b|\bsearch engine optimization\b/i],
  ['Social Media', /\bsocial media\b/i],
  ['Content Writing', /\bcontent writ\w*\b|\bcopywriting\b/i],
  ['Digital Marketing', /\bdigital marketing\b|\bperformance marketing\b/i],
  ['Teaching', /\bteaching\b|\blesson plans?\b|\bclassroom\b/i],
  ['Tutoring', /\btutoring\b|\btutor\b/i],
  // Operations / Admin / Hospitality
  ['Supply Chain', /\bsupply chain\b/i],
  ['Logistics', /\blogistics\b/i],
  ['Warehouse', /\bwarehouse\b/i],
  ['Procurement', /\bprocurement\b|\bpurchase orders?\b/i],
  ['Inventory', /\binventory\b/i],
  ['Data Entry', /\bdata entry\b/i],
  ['MS Office', /\bms office\b|\bmicrosoft office\b|\bms word\b/i],
  ['Typing', /\btyping\b/i],
  ['Front Office', /\bfront office\b|\bfront desk\b/i],
  ['Housekeeping', /\bhousekeeping\b/i],
  ['Food & Beverage', /\bfood (?:and|&) beverage\b|\bf&b\b/i],
];

/** Extract canonical skills from title + description (word-boundary safe). */
export function extractSkills(title: string, description = ''): string[] {
  const hay = `${title} ${stripHtmlText(description).slice(0, 4000)}`;
  const out: string[] = [];
  for (const [skill, re] of SKILL_PATTERNS) {
    if (re.test(hay)) out.push(skill);
  }
  return out;
}

const LOCATION_ALIASES: Array<[RegExp, string]> = [
  [/\bbangalore\b/i, 'Bengaluru'],
  [/\bgurgaon\b/i, 'Gurugram'],
  [/\bnew delhi\b/i, 'Delhi'],
  [/\bbombay\b/i, 'Mumbai'],
  [/\bmadras\b/i, 'Chennai'],
  [/\bcalcutta\b/i, 'Kolkata'],
];

/** Normalize aliases and clean duplicate segments ("Bengaluru, Bengaluru, India"). */
export function normalizeLocation(location: string): string {
  let out = (location ?? '').trim();
  for (const [re, canonical] of LOCATION_ALIASES) out = out.replace(re, canonical);
  const seen = new Set<string>(); const parts: string[] = [];
  for (const raw of out.split(/[,;|]/)) {
    const part = raw.replace(/\s+/g, ' ').trim();
    const key = part.toLowerCase();
    if (!part || seen.has(key)) continue;
    // Drop a trailing country segment when a city is present; keep bare "India".
    if (key === 'india' && parts.length > 0) continue;
    seen.add(key); parts.push(part);
  }
  return parts.join(', ') || out.replace(/\s+/g, ' ');
}

/**
 * Profession counts that always sum to the job total: jobs without a
 * category fall into "Other"; labels beyond `limit` fold into "Other" too
 * unless expanded by the caller (pass limit = Infinity to show all).
 */
export function professionCounts(
  jobs: Array<{ category?: string }>,
  limit = 10
): Array<{ label: string; count: number }> {
  const counts = new Map<string, number>();
  for (const job of jobs) {
    const label = job.category?.trim() || 'Other';
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  const sorted = [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  if (sorted.length <= limit) return sorted;
  const head = sorted.filter((c) => c.label !== 'Other').slice(0, limit);
  const restCount = sorted
    .filter((c) => !head.includes(c))
    .reduce((sum, c) => sum + c.count, 0);
  return [...head, { label: 'Other', count: restCount }];
}

export type NewsTopic = 'Career Growth' | 'Interview Prep' | 'Hiring & Market' | 'AI & Tech';

/** Topic from title/summary/tags with word boundaries ("said" ≠ AI). */
export function inferNewsTopic(text: string): NewsTopic {
  const hay = ` ${text.toLowerCase()} `;
  if (/\b(interview|resume|dsa|leetcode|aptitude)\b/.test(hay)) return 'Interview Prep';
  if (/\b(ai|llm|ml|gpt|machine learning|artificial intelligence|genai|chatgpt)\b/.test(hay)) return 'AI & Tech';
  if (/\b(hiring|layoffs?|salary|salaries|jobs?|recruitment|workforce|unemployment|market)\b/.test(hay)) return 'Hiring & Market';
  return 'Career Growth';
}

/** Clamp a posted date to now — sources sometimes send future timestamps (tz offsets). */
export function clampPostedDate(date: Date, now: Date = new Date()): Date {
  const t = date?.getTime?.();
  if (!Number.isFinite(t) || t > now.getTime()) return now;
  return date;
}

const ENGINEERING_TITLE = /\b(engineer|engineering|developer|architect|programmer|software|sde|devops|full[ -]?stack|front[ -]?end|back[ -]?end)\b/i;
/** Engineering titles are never Sales, even with a Salesforce/CRM keyword. */
export function isEngineeringTitle(title: string): boolean {
  return ENGINEERING_TITLE.test(title ?? '');
}

/** Canonical skills per profession — roadmap/fit use the profession's own set. */
export const PROFESSION_SKILLS: Record<string, string[]> = {
  Sales: ['Communication', 'CRM', 'Negotiation', 'Lead Generation', 'Target Achievement', 'Telecalling', 'Field Sales', 'B2B Sales', 'B2C Sales', 'Hindi', 'English', 'Excel', 'Salesforce'],
  Healthcare: ['Patient Care', 'Nursing', 'Pharmacy', 'Medical Coding', 'Clinical Care', 'Physiotherapy', 'Lab Technology', 'Medical Records', 'Communication', 'Hindi', 'English'],
  Finance: ['Tally', 'Excel', 'GST', 'Accounting', 'Taxation', 'Auditing', 'Banking', 'Financial Analysis', 'Payroll', 'SAP'],
  HR: ['Recruitment', 'Payroll', 'Onboarding', 'HR Operations', 'Interviewing', 'Communication', 'Excel', 'MS Office'],
  Marketing: ['SEO', 'Social Media', 'Content Writing', 'Digital Marketing', 'Communication', 'Excel'],
  Education: ['Teaching', 'Tutoring', 'Communication', 'English', 'Hindi'],
  Support: ['Customer Service', 'BPO', 'Telecalling', 'Communication', 'Hindi', 'English', 'CRM'],
  Operations: ['Supply Chain', 'Logistics', 'Warehouse', 'Procurement', 'Inventory', 'Excel'],
  Admin: ['Data Entry', 'MS Office', 'Typing', 'Excel', 'Communication'],
  Hospitality: ['Front Office', 'Housekeeping', 'Food & Beverage', 'Customer Service', 'Communication', 'English'],
  Design: ['Figma', 'HTML', 'CSS'],
  'Data & AI': ['Python', 'SQL', 'Excel', 'Machine Learning', 'Data Analysis', 'Power BI', 'Tableau'],
};

import type { ExperienceLevel } from '@/types/job';
import { AI_AUTOMATION_CATEGORY, isAiAutomationJob } from '@/lib/jobs/classification';
/** Senior titles/years must never read as Junior (QA 23 Dec). */
export function inferExperience(title: string, description = ''): ExperienceLevel {
  const titleLower = title.toLowerCase();
  const t = `${title} ${description.slice(0, 400)}`.toLowerCase();
  if (/\bintern(ship)?\b|trainee/.test(titleLower)) return 'internship';
  const years = [...t.matchAll(/(\d+)\s*(?:\+|[-–]\s*\d+)?\s*(?:yrs?|years?)\b/g)].map((m) => Number(m[1]));
  if (/\b(senior|sr\.?|lead|principal|staff|head of|director|vp|vice president|chief|manager)\b/.test(titleLower) || years.some((y) => y >= 3)) return 'senior';
  if (/\bintern(ship)?\b|trainee/.test(t)) return 'internship';
  if (/fresher|entry[- ]level|graduate|0\s*[-–]\s*[12]\s*(yr|year)/.test(t)) return 'fresher';
  return 'junior';
}
const PROFESSIONS: Array<[string, string[]]> = [
  ['Healthcare', ['nurse', 'nursing', 'doctor', 'medical', 'pharma', 'healthcare', 'clinical', 'hospital', 'physiotherapist', 'pharmacist']],
  ['Education', ['teacher', 'tutor', 'faculty', 'education', 'trainer', 'professor']],
  ['Sales', ['sales', 'business development', 'account executive', 'telecaller', 'bde']],
  ['Marketing', ['marketing', 'seo', 'content', 'social media', 'brand', 'growth']],
  ['Finance', ['accountant', 'finance', 'audit', 'tax', 'banking', 'tally']],
  ['HR', ['human resource', 'recruiter', 'hr executive', 'talent acquisition', ' hr ']],
  ['Design', ['designer', 'ui/ux', 'graphic', 'product design', 'figma']],
  ['Data & AI', ['data analyst', 'data scientist', 'data engineer', 'machine learning', 'analytics']],
  ['Software', ['developer', 'engineer', 'software', 'frontend', 'backend', 'full stack', 'fullstack', 'devops', 'qa', 'testing']],
  ['Core Engineering', ['mechanical', 'electrical', 'civil engineer', 'production engineer']],
  ['Operations', ['operations', 'supply chain', 'logistics', 'warehouse', 'procurement']],
  ['Support', ['customer support', 'customer service', 'bpo', 'support executive', 'helpdesk']],
  ['Hospitality', ['hotel', 'hospitality', 'chef', 'restaurant', 'front office']],
  ['Admin', ['admin', 'data entry', 'back office', 'receptionist', 'clerk']],
];
/** Title wins over source category: a Sales role at a hospital is Sales, not Healthcare. */
export function inferProfession(title: string, categoryLabel = ''): string {
  if (isAiAutomationJob(title, categoryLabel)) return AI_AUTOMATION_CATEGORY;
  if (isEngineeringTitle(title)) {
    return /\b(mechanical|electrical|civil|production)\b/i.test(title) ? 'Core Engineering' : 'Software';
  }
  for (const hay of [` ${title.toLowerCase()} `, ` ${categoryLabel.toLowerCase()} `]) {
    for (const [label, keys] of PROFESSIONS) if (keys.some((k) => hay.includes(k))) return label;
  }
  return 'Other';
}
