import { extractSkills } from '@/lib/jobs/enrich';

export interface ResumeExperience { id: string; role: string; company: string; location: string; start: string; end: string; bullets: string[]; }
export interface ResumeEducation { id: string; degree: string; school: string; year: string; details: string; }
export interface ResumeProject { id: string; name: string; link: string; description: string; }
export interface ResumeData {
  name: string; headline: string; email: string; phone: string; location: string;
  linkedin: string; github: string; portfolio: string; summary: string;
  skills: string[]; experience: ResumeExperience[]; education: ResumeEducation[]; projects: ResumeProject[];
  template: 'classic' | 'emerald' | 'compact';
  /** ms epoch of last edit; 0/absent = legacy copy of unknown age. */
  updatedAt?: number;
}
export const RESUME_STORAGE_KEY = 'hirehunt_resume_v1';
export const uid = () => Math.random().toString(36).slice(2, 9);
export const emptyResume = (): ResumeData => ({
  name: '', headline: '', email: '', phone: '', location: '', linkedin: '', github: '', portfolio: '',
  summary: '', skills: [],
  experience: [{ id: uid(), role: '', company: '', location: '', start: '', end: '', bullets: [''] }],
  education: [{ id: uid(), degree: '', school: '', year: '', details: '' }],
  projects: [{ id: uid(), name: '', link: '', description: '' }],
  template: 'emerald',
  updatedAt: 0,
});

/* ---------- Deep sanitize: any malformed stored/server shape becomes safe ---------- */
const s = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '');
const idOf = (v: unknown): string => (typeof v === 'string' && v.trim() ? v.slice(0, 40) : uid());
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

export function sanitizeResume(input: unknown): ResumeData {
  const p = obj(input);
  const base = emptyResume();
  const seenSkills = new Set<string>();
  const skills = arr(p.skills)
    .map(v => s(v, 60).trim())
    .filter(v => v && !seenSkills.has(v.toLowerCase()) && seenSkills.add(v.toLowerCase()))
    .slice(0, 30);
  // An explicitly stored empty array means the user removed every entry — keep it
  // empty instead of resurrecting a blank row. Only a missing/non-array field
  // falls back to the one blank starter row.
  const experience = Array.isArray(p.experience)
    ? arr(p.experience).slice(0, 15).map(raw => {
        const e = obj(raw);
        return {
          id: idOf(e.id), role: s(e.role, 160), company: s(e.company, 160),
          location: s(e.location, 120), start: s(e.start, 40), end: s(e.end, 40),
          bullets: arr(e.bullets).map(b => s(b, 600)).slice(0, 12),
        };
      })
    : base.experience;
  const education = Array.isArray(p.education)
    ? arr(p.education).slice(0, 10).map(raw => {
        const e = obj(raw);
        return { id: idOf(e.id), degree: s(e.degree, 200), school: s(e.school, 200), year: s(e.year, 40), details: s(e.details, 600) };
      })
    : base.education;
  const projects = Array.isArray(p.projects)
    ? arr(p.projects).slice(0, 15).map(raw => {
        const e = obj(raw);
        return { id: idOf(e.id), name: s(e.name, 160), link: s(e.link, 300), description: s(e.description, 1000) };
      })
    : base.projects;
  const updatedAt = typeof p.updatedAt === 'number' && Number.isFinite(p.updatedAt) && p.updatedAt > 0
    ? Math.floor(p.updatedAt) : 0;
  return {
    name: s(p.name, 120), headline: s(p.headline, 160), email: s(p.email, 160),
    phone: s(p.phone, 40), location: s(p.location, 120),
    linkedin: s(p.linkedin, 300), github: s(p.github, 300), portfolio: s(p.portfolio, 300),
    summary: s(p.summary, 2000), skills, experience, education, projects,
    template: p.template === 'classic' || p.template === 'compact' ? p.template : 'emerald',
    updatedAt,
  };
}

export function parseResume(raw: string | null): ResumeData {
  if (!raw) return emptyResume();
  try { return sanitizeResume(JSON.parse(raw)); } catch { return emptyResume(); }
}

/* ---------- URL normalization + validation (shared client/server) ---------- */
/** "linkedin.com/in/x" / "www.x.com" / "http://x.com" -> "https://…". Empty stays empty.
 *  Non-http(s) schemes (javascript:, data:) are returned untouched so validation rejects them. */
export function normalizeUrl(v: string): string {
  const t = (v ?? '').trim();
  if (!t) return '';
  if (/^https:\/\//i.test(t)) return t;
  if (/^http:\/\//i.test(t)) return `https://${t.slice(7)}`;
  if (/^[a-z][a-z0-9+.-]*:/i.test(t)) return t; // other scheme — validation will reject
  if (!/\s/.test(t) && t.includes('.')) return `https://${t.replace(/^\/+/, '')}`;
  return t;
}
export function normalizeResumeUrls(r: ResumeData): ResumeData {
  return {
    ...r,
    linkedin: normalizeUrl(r.linkedin), github: normalizeUrl(r.github), portfolio: normalizeUrl(r.portfolio),
    projects: r.projects.map(p => ({ ...p, link: normalizeUrl(p.link) })),
  };
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function isValidResumeUrl(v: string): boolean {
  if (!v) return true;
  try {
    const u = new URL(normalizeUrl(v));
    return u.protocol === 'https:' && u.hostname.includes('.') && !/\s/.test(v.trim());
  } catch { return false; }
}
export interface ResumeIssue { field: string; message: string; }
export function validateResume(r: ResumeData): ResumeIssue[] {
  const issues: ResumeIssue[] = [];
  if (r.email.trim() && !EMAIL_RE.test(r.email.trim()))
    issues.push({ field: 'email', message: 'Email looks invalid — check it before saving to your account.' });
  const digits = r.phone.replace(/\D/g, '');
  if (r.phone.trim() && (digits.length < 7 || digits.length > 15))
    issues.push({ field: 'phone', message: 'Phone number should have 7–15 digits.' });
  for (const [field, label, v] of [
    ['linkedin', 'LinkedIn', r.linkedin], ['github', 'GitHub', r.github], ['portfolio', 'Portfolio', r.portfolio],
  ] as const) {
    if (v.trim() && !isValidResumeUrl(v))
      issues.push({ field, message: `${label} link looks invalid — paste the full profile URL.` });
  }
  r.projects.forEach((p, i) => {
    if (p.link.trim() && !isValidResumeUrl(p.link))
      issues.push({ field: `projects.${i}.link`, message: `Project ${i + 1} link looks invalid.` });
  });
  if (r.skills.length > 30) issues.push({ field: 'skills', message: 'Keep skills to 30 or fewer.' });
  return issues;
}

/** An experience entry is worth showing if it has a role, a company, OR any
 *  bullet — a bullet typed before role/company must not vanish from the
 *  preview, the PDF text layer, or the ATS keyword haystack. */
export const experienceHasContent = (e: ResumeExperience): boolean =>
  !!(e.role.trim() || e.company.trim() || e.bullets.some(b => b.trim()));

/* ---------- Sync conflict resolution ---------- */
export function isEmptyResume(r: ResumeData): boolean {
  return !r.name.trim() && !r.headline.trim() && !r.email.trim() && !r.summary.trim()
    && r.skills.length === 0
    && !r.experience.some(experienceHasContent)
    && !r.education.some(e => e.degree.trim() || e.school.trim())
    && !r.projects.some(p => p.name.trim());
}
export type ResumeSyncSource = 'local' | 'server' | 'local-edited-during-load';
/**
 * Decide which copy wins on load. Newer updatedAt wins. Legacy copies with no
 * timestamp: a non-empty server copy beats a non-empty local one (the account
 * copy is the shared truth; the old bug was stale local silently overwriting
 * it), while an empty server copy never wipes local work. Edits made while
 * the GET was in flight always win — they are the user's newest intent and
 * get saved right after.
 */
export function resolveResumeSync(
  local: ResumeData, server: ResumeData | null, editedDuringLoad: boolean,
): { resume: ResumeData; source: ResumeSyncSource } {
  if (!server) return { resume: local, source: 'local' };
  if (editedDuringLoad) return { resume: local, source: 'local-edited-during-load' };
  const lt = local.updatedAt ?? 0, st = server.updatedAt ?? 0;
  if (st > lt) return { resume: server, source: 'server' };
  if (lt > st) return { resume: local, source: 'local' };
  if (isEmptyResume(local) && !isEmptyResume(server)) return { resume: server, source: 'server' };
  if (!isEmptyResume(local) && isEmptyResume(server)) return { resume: local, source: 'local' };
  if (!isEmptyResume(server)) return { resume: server, source: 'server' };
  return { resume: local, source: 'local' };
}

export function resumePlainText(r: ResumeData): string {
  const lines: string[] = [];
  if (r.name) lines.push(r.name.toUpperCase());
  if (r.headline) lines.push(r.headline);
  const contact = [r.email, r.phone, r.location, r.linkedin, r.github, r.portfolio].filter(Boolean).join(' | ');
  if (contact) lines.push(contact);
  if (r.summary) lines.push('', 'SUMMARY', r.summary);
  if (r.skills.length) lines.push('', 'SKILLS', r.skills.join(', '));
  const exp = r.experience.filter(experienceHasContent);
  if (exp.length) {
    lines.push('', 'EXPERIENCE');
    for (const e of exp) {
      // Bullet-only entry: no fake role/company heading line, bullets still count.
      if (e.role.trim() || e.company.trim() || e.location.trim())
        lines.push(`${e.role}${e.company ? ` — ${e.company}` : ''}${e.location ? `, ${e.location}` : ''}`);
      if (e.start || e.end) lines.push(`${e.start} – ${e.end || 'Present'}`);
      e.bullets.filter(b => b.trim()).forEach(b => lines.push(`• ${b.trim()}`));
    }
  }
  const edu = r.education.filter(e => e.degree || e.school);
  if (edu.length) { lines.push('', 'EDUCATION'); edu.forEach(e => lines.push(`${e.degree}${e.school ? ` — ${e.school}` : ''}${e.year ? ` (${e.year})` : ''}${e.details ? `\n${e.details}` : ''}`)); }
  const proj = r.projects.filter(p => p.name);
  if (proj.length) { lines.push('', 'PROJECTS'); proj.forEach(p => lines.push(`${p.name}${p.link ? ` — ${p.link}` : ''}${p.description ? `\n${p.description}` : ''}`)); }
  return lines.join('\n');
}

export interface AtsResult {
  /** 0 when no job is selected — there is no ATS score without a job. UI shows "—". */
  score: number; matched: string[]; missing: string[]; keywords: string[];
  hasJob: boolean; completeness: number;
}
const escapeRe = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Whole-token keyword match: "Excel" must not match "excellent", "Java" not "JavaScript".
 *  Boundaries tolerate skill punctuation (C++, C#, Node.js, .NET). */
export function resumeHasKeyword(haystackLower: string, keyword: string): boolean {
  const k = keyword.trim().toLowerCase();
  if (!k) return false;
  const re = new RegExp(`(?<![a-z0-9+#])${escapeRe(k)}(?![a-z0-9+#])`, 'i');
  return re.test(haystackLower);
}
export function atsCheck(r: ResumeData, jobTitle: string, jobDescription: string, jobSkills: string[] = []): AtsResult {
  const fromText = extractSkills(jobTitle, jobDescription);
  const keywords = [...new Map([...jobSkills, ...fromText].map(s => [s.toLowerCase(), s])).values()].slice(0, 30);
  const hay = resumePlainText(r).toLowerCase();
  const matched = keywords.filter(k => resumeHasKeyword(hay, k));
  const missing = keywords.filter(k => !resumeHasKeyword(hay, k));
  const completeness = Math.round(
    [r.name, r.email, r.summary, r.skills.length ? 'x' : '', r.experience.some(experienceHasContent) ? 'x' : '', r.education.some(e => e.degree) ? 'x' : '']
      .filter(Boolean).length / 6 * 100,
  );
  const hasJob = keywords.length > 0;
  const score = hasJob ? Math.round((matched.length / keywords.length) * 0.75 * 100 + completeness * 0.25) : 0;
  return { score, matched, missing, keywords, hasJob, completeness };
}
/** Rule fallback: grammar polish only — never adds facts, numbers or tools. */
export function polishBulletFallback(bullet: string): string {
  let s = bullet.trim().replace(/\s+/g, ' ');
  if (!s) return s;
  s = s.replace(/^(i|we)\s+/i, '');
  s = s.charAt(0).toUpperCase() + s.slice(1);
  if (!/[.!]$/.test(s)) s += '.';
  return s;
}
export const IMPROVE_BULLET_SYSTEM_PROMPT =
  'You rewrite one resume bullet for clarity and strong verbs. NEVER invent experience, metrics, numbers, tools, employers, or results not present in the original. Keep every fact from the original, add nothing new. If the original has no numbers, add none. Reply with only the rewritten bullet, one line, no quotes.';
