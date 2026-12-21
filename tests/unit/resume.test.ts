import { describe, expect, it } from 'vitest';
import { atsCheck, emptyResume, parseResume, polishBulletFallback, resumePlainText, IMPROVE_BULLET_SYSTEM_PROMPT } from '@/lib/resume';

const filled = () => ({
  ...emptyResume(), name: 'Naitik Kashyap', headline: 'Sales Executive', email: 'a@b.com',
  summary: 'Fresher with Excel and communication skills.', skills: ['Excel', 'Communication'],
  experience: [{ id: '1', role: 'Sales Intern', company: 'ABC', location: 'Delhi', start: 'Jan 2026', end: '', bullets: ['Called customers daily'] }],
  education: [{ id: '1', degree: 'BCA', school: 'Invertis University', year: '2027', details: '' }],
});

describe('resume ATS check', () => {
  it('matched/missing from real job skills, score bounded', () => {
    const r = atsCheck(filled(), 'Sales Executive', 'Need Excel, Communication, CRM and Negotiation', ['Excel', 'CRM']);
    expect(r.matched).toContain('Excel');
    expect(r.missing).toContain('CRM');
    expect(r.score).toBeGreaterThan(0); expect(r.score).toBeLessThanOrEqual(100);
  });
  it('empty resume scores low, no keywords no crash', () => {
    expect(atsCheck(emptyResume(), '', '').score).toBeLessThan(30);
  });
});
describe('resume plain text (PDF text layer source)', () => {
  it('contains name, skills, bullets as selectable text lines', () => {
    const t = resumePlainText(filled());
    expect(t).toContain('NAITIK KASHYAP'); expect(t).toContain('Excel, Communication');
    expect(t).toContain('• Called customers daily'); expect(t).toContain('EDUCATION');
  });
});
describe('bullet improver safety', () => {
  it('prompt forbids inventing facts/metrics', () => {
    expect(IMPROVE_BULLET_SYSTEM_PROMPT).toMatch(/NEVER invent/);
    expect(IMPROVE_BULLET_SYSTEM_PROMPT).toMatch(/no numbers/i);
  });
  it('fallback polish adds no numbers or tools', () => {
    const out = polishBulletFallback('i called customers daily');
    expect(out).toBe('Called customers daily.');
    expect(out).not.toMatch(/\d/);
  });
});
describe('autosave parse', () => {
  it('round-trips and survives corrupt storage', () => {
    const r = filled();
    expect(parseResume(JSON.stringify(r)).name).toBe('Naitik Kashyap');
    expect(parseResume('{bad json').name).toBe('');
    expect(parseResume(null).template).toBe('emerald');
  });
});

import {
  normalizeResumeUrls, normalizeUrl, resolveResumeSync, resumeHasKeyword,
  sanitizeResume, validateResume,
} from '@/lib/resume';

describe('deep sanitize of malformed stored resume', () => {
  it('survives wrong types at every level without crashing', () => {
    const r = sanitizeResume({
      name: 42, email: null, skills: 'Excel', template: 'neon', updatedAt: 'yesterday',
      experience: [{ id: 7, role: ['x'], bullets: 'nope' }, 'junk', null],
      education: 'nope', projects: [{ name: 'P', link: 5 }],
    });
    expect(r.name).toBe(''); expect(r.skills).toEqual([]); expect(r.template).toBe('emerald');
    expect(r.updatedAt).toBe(0);
    expect(r.experience).toHaveLength(3);
    expect(r.experience[0].bullets).toEqual([]);
    expect(typeof r.experience[0].id).toBe('string');
    expect(r.education).toHaveLength(1); // missing field -> starter row
    expect(r.projects[0]).toMatchObject({ name: 'P', link: '' });
    expect(() => resumePlainText(r)).not.toThrow();
    expect(() => atsCheck(r, 'x', 'Excel')).not.toThrow();
  });
  it('keeps explicitly emptied arrays empty (remove-all does not resurrect)', () => {
    const r = parseResume(JSON.stringify({ ...filled(), education: [], projects: [], experience: [] }));
    expect(r.education).toEqual([]); expect(r.projects).toEqual([]); expect(r.experience).toEqual([]);
  });
  it('dedupes/caps skills and truncates overlong fields', () => {
    const r = sanitizeResume({ name: 'x'.repeat(500), skills: ['Excel', 'excel', ...Array(40).fill('SQL')] });
    expect(r.name).toHaveLength(120);
    expect(r.skills).toEqual(['Excel', 'SQL']);
  });
  it('parseResume handles arrays/primitives/null', () => {
    for (const raw of ['[]', '42', '"hi"', 'null', '{"experience":[null]}']) {
      expect(() => parseResume(raw)).not.toThrow();
    }
  });
});

describe('URL normalization + validation', () => {
  it('adds https:// to bare domains and upgrades http', () => {
    expect(normalizeUrl('linkedin.com/in/naitik')).toBe('https://linkedin.com/in/naitik');
    expect(normalizeUrl('www.github.com/x')).toBe('https://www.github.com/x');
    expect(normalizeUrl('http://example.com')).toBe('https://example.com');
    expect(normalizeUrl('https://example.com')).toBe('https://example.com');
    expect(normalizeUrl('  ')).toBe('');
    expect(normalizeResumeUrls({ ...filled(), linkedin: 'linkedin.com/in/x' }).linkedin)
      .toBe('https://linkedin.com/in/x');
  });
  it('bare linkedin passes validation; junk and bad email/phone fail with messages', () => {
    expect(validateResume({ ...filled(), linkedin: 'linkedin.com/in/x' })).toEqual([]);
    const issues = validateResume({ ...filled(), email: 'not-an-email', phone: '123', linkedin: 'javascript:alert(1)' });
    expect(issues.map(i => i.field)).toEqual(expect.arrayContaining(['email', 'phone', 'linkedin']));
    expect(validateResume({ ...filled(), phone: '+91 98765 43210' })).toEqual([]);
  });
});

describe('sync conflict resolution', () => {
  const local = { ...filled(), name: 'Local', updatedAt: 1000 };
  const server = { ...filled(), name: 'Server', updatedAt: 2000 };
  it('server newer wins; local newer wins', () => {
    expect(resolveResumeSync(local, server, false)).toMatchObject({ source: 'server', resume: { name: 'Server' } });
    expect(resolveResumeSync(server, local, false)).toMatchObject({ source: 'local', resume: { name: 'Server' } });
  });
  it('edits during GET are never clobbered, even by a newer server copy', () => {
    expect(resolveResumeSync(local, server, true)).toMatchObject({ source: 'local-edited-during-load', resume: { name: 'Local' } });
  });
  it('legacy copies without timestamps: server beats stale local, empty never wipes content', () => {
    const legacyLocal = { ...filled(), name: 'Stale local', updatedAt: 0 };
    const legacyServer = { ...filled(), name: 'Account copy', updatedAt: 0 };
    expect(resolveResumeSync(legacyLocal, legacyServer, false).resume.name).toBe('Account copy');
    expect(resolveResumeSync(legacyLocal, { ...emptyResume(), updatedAt: 0 }, false).resume.name).toBe('Stale local');
    expect(resolveResumeSync(emptyResume(), legacyServer, false).resume.name).toBe('Account copy');
    expect(resolveResumeSync(legacyLocal, null, false).resume.name).toBe('Stale local');
  });
});

describe('ATS word-boundary matching + honest no-job score', () => {
  it('Excel does not match excellent; Java does not match JavaScript', () => {
    expect(resumeHasKeyword('excellent communication', 'Excel')).toBe(false);
    expect(resumeHasKeyword('excel, communication', 'Excel')).toBe(true);
    expect(resumeHasKeyword('javascript developer', 'Java')).toBe(false);
    expect(resumeHasKeyword('java developer', 'Java')).toBe(true);
  });
  it('punctuated skills still match', () => {
    expect(resumeHasKeyword('built apis in node.js and c++', 'Node.js')).toBe(true);
    expect(resumeHasKeyword('built apis in node.js and c++', 'C++')).toBe(true);
    expect(resumeHasKeyword('c# .net', 'C#')).toBe(true);
  });
  it('atsCheck uses boundaries end-to-end', () => {
    const r = { ...filled(), skills: [], summary: 'Excellent communicator.' };
    const out = atsCheck(r, 'Analyst', 'Need Excel', ['Excel']);
    expect(out.matched).not.toContain('Excel');
    expect(out.missing).toContain('Excel');
  });
  it('no job -> no score, completeness reported separately', () => {
    const out = atsCheck(filled(), '', '');
    expect(out.hasJob).toBe(false);
    expect(out.score).toBe(0);
    expect(out.completeness).toBe(100);
    expect(atsCheck(emptyResume(), '', '').completeness).toBe(0);
  });
});

describe('bullet without role/company is never dropped', () => {
  const bulletOnly = () => ({
    ...emptyResume(), name: 'Naitik Kashyap',
    experience: [{ id: '1', role: '', company: '', location: '', start: '', end: '', bullets: ['Used Excel to track daily sales calls', '   '] }],
  });
  it('plain text (PDF/ATS source) keeps the bullet, invents no heading', () => {
    const t = resumePlainText(bulletOnly());
    expect(t).toContain('EXPERIENCE');
    expect(t).toContain('• Used Excel to track daily sales calls');
    expect(t).not.toContain('•    ');
    expect(t.split('\n')).not.toContain(' — ');
  });
  it('ATS matches keywords from a bullet-only entry and counts completeness', () => {
    const out = atsCheck(bulletOnly(), 'Sales Executive', 'Need Excel', ['Excel']);
    expect(out.matched).toContain('Excel');
    expect(out.completeness).toBeGreaterThan(0);
  });
  it('whitespace-only bullets alone do not create an experience section', () => {
    const r = { ...emptyResume(), experience: [{ id: '1', role: '', company: '', location: '', start: '', end: '', bullets: ['  '] }] };
    expect(resumePlainText(r)).not.toContain('EXPERIENCE');
  });
});
