import { extractSkills } from '@/lib/jobs/enrich';

export interface ResumeExperience { id: string; role: string; company: string; location: string; start: string; end: string; bullets: string[]; }
export interface ResumeEducation { id: string; degree: string; school: string; year: string; details: string; }
export interface ResumeProject { id: string; name: string; link: string; description: string; }
export interface ResumeData {
  name: string; headline: string; email: string; phone: string; location: string;
  linkedin: string; github: string; portfolio: string; summary: string;
  skills: string[]; experience: ResumeExperience[]; education: ResumeEducation[]; projects: ResumeProject[];
  template: 'classic' | 'emerald' | 'compact';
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
});
export function parseResume(raw: string | null): ResumeData {
  if (!raw) return emptyResume();
  try {
    const p = JSON.parse(raw) as Partial<ResumeData>;
    const base = emptyResume();
    return {
      ...base, ...p,
      skills: Array.isArray(p.skills) ? p.skills.filter(s => typeof s === 'string') : [],
      experience: Array.isArray(p.experience) && p.experience.length ? p.experience : base.experience,
      education: Array.isArray(p.education) && p.education.length ? p.education : base.education,
      projects: Array.isArray(p.projects) && p.projects.length ? p.projects : base.projects,
      template: p.template === 'classic' || p.template === 'compact' ? p.template : 'emerald',
    };
  } catch { return emptyResume(); }
}
export function resumePlainText(r: ResumeData): string {
  const lines: string[] = [];
  if (r.name) lines.push(r.name.toUpperCase());
  if (r.headline) lines.push(r.headline);
  const contact = [r.email, r.phone, r.location, r.linkedin, r.github, r.portfolio].filter(Boolean).join(' | ');
  if (contact) lines.push(contact);
  if (r.summary) lines.push('', 'SUMMARY', r.summary);
  if (r.skills.length) lines.push('', 'SKILLS', r.skills.join(', '));
  const exp = r.experience.filter(e => e.role || e.company);
  if (exp.length) {
    lines.push('', 'EXPERIENCE');
    for (const e of exp) {
      lines.push(`${e.role}${e.company ? ` — ${e.company}` : ''}${e.location ? `, ${e.location}` : ''}`);
      if (e.start || e.end) lines.push(`${e.start} – ${e.end || 'Present'}`);
      e.bullets.filter(Boolean).forEach(b => lines.push(`• ${b}`));
    }
  }
  const edu = r.education.filter(e => e.degree || e.school);
  if (edu.length) { lines.push('', 'EDUCATION'); edu.forEach(e => lines.push(`${e.degree}${e.school ? ` — ${e.school}` : ''}${e.year ? ` (${e.year})` : ''}${e.details ? `\n${e.details}` : ''}`)); }
  const proj = r.projects.filter(p => p.name);
  if (proj.length) { lines.push('', 'PROJECTS'); proj.forEach(p => lines.push(`${p.name}${p.link ? ` — ${p.link}` : ''}${p.description ? `\n${p.description}` : ''}`)); }
  return lines.join('\n');
}
export interface AtsResult { score: number; matched: string[]; missing: string[]; keywords: string[]; }
export function atsCheck(r: ResumeData, jobTitle: string, jobDescription: string, jobSkills: string[] = []): AtsResult {
  const fromText = extractSkills(jobTitle, jobDescription);
  const keywords = [...new Map([...jobSkills, ...fromText].map(s => [s.toLowerCase(), s])).values()].slice(0, 30);
  const hay = resumePlainText(r).toLowerCase();
  const matched = keywords.filter(k => hay.includes(k.toLowerCase()));
  const missing = keywords.filter(k => !hay.includes(k.toLowerCase()));
  const completeness = [r.name, r.email, r.summary, r.skills.length ? 'x' : '', r.experience.some(e => e.role) ? 'x' : '', r.education.some(e => e.degree) ? 'x' : ''].filter(Boolean).length / 6;
  const keywordScore = keywords.length ? matched.length / keywords.length : 0;
  const score = Math.round((keywordScore * 0.75 + completeness * 0.25) * 100);
  return { score, matched, missing, keywords };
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
