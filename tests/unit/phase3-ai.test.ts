import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { computeKeywordFitScore, findMatchingJobsFallback, buildSkillRoadmap } from '@/lib/ai-fallback';
import type { Job } from '@/types/job';
const job = (o: Partial<Job>): Job => ({ id:'1', slug:'a', title:'Sales Executive', company:'Acme', location:'Delhi', workMode:'remote', experienceLevel:'fresher', description:'sales excel crm', techStack:['Excel','CRM'], specialization:[], highlights:[], requirements:[], postedAt:new Date().toISOString(), status:'open', category:'Sales', ...o } as Job);
describe('phase3', () => {
  it('copy has no tech-only headline', () => {
    for (const f of ['src/app/HomePageClient.tsx','src/app/layout.tsx','src/app/page.tsx','src/components/layout/Footer.tsx'])
      expect(readFileSync(f,'utf8')).not.toMatch(/tech jobs|early-career tech/i);
    expect(readFileSync('src/app/HomePageClient.tsx','utf8')).toContain('Every profession. Fresher first.');
  });
  it('fit score fallback matches skills', () => {
    const r = computeKeywordFitScore(job({}), { education:'', skills:['Excel'] });
    expect(r.fitScore).toBeGreaterThan(50); expect(r.matchedSkills).toContain('Excel'); expect(r.missingSkills).toContain('CRM');
  });
  it('assistant returns only real jobs', () => {
    const jobs=[job({}), job({id:'2',slug:'b',title:'Nurse',category:'Healthcare',description:'patient care',techStack:[]})];
    const r=findMatchingJobsFallback(jobs,'remote sales fresher');
    expect(r.jobs.length).toBeGreaterThan(0); expect(r.jobs.every(j=>jobs.includes(j))).toBe(true);
  });
  it('roadmap from real demand', () => {
    const r=buildSkillRoadmap([job({}),job({id:'2'})],'Sales',['Excel']);
    expect(r.roleCount).toBe(2); expect(r.steps.find(s=>s.skill==='Excel')?.have).toBe(true);
  });
  it('no-key fallback source', () => {
    expect(findMatchingJobsFallback([job({})],'sales').source).toBe('fallback');
  });
});
