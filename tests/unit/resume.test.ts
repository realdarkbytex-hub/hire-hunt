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
