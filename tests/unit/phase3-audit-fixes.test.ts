import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { computeKeywordFitScore, findMatchingJobsFallback, buildSkillRoadmap, parseAssistantQuery } from '@/lib/ai-fallback';
import { extractSkills, professionCounts } from '@/lib/jobs/enrich';
import { formatRelativeTime } from '@/lib/utils';
import type { Job } from '@/types/job';

const job = (o: Partial<Job>): Job => ({
  id: '1', slug: 'a', title: 'Sales Executive', company: 'Acme', location: 'Delhi',
  workMode: 'remote', experienceLevel: 'fresher', description: 'sales crm negotiation hindi',
  techStack: [], specialization: [], highlights: [], requirements: [],
  postedAt: new Date().toISOString(), status: 'open', category: 'Sales', ...o,
} as Job);

describe('trending all-profession', () => {
  it('home trending derives from profession counts, not specialization', () => {
    const src = readFileSync('src/app/HomePageClient.tsx', 'utf8');
    expect(src).toContain('professionCounts(openJobs, Infinity)');
    expect(src).not.toContain('SPECIALIZATION_OPTIONS');
    const jobs = [job({}), job({ id: '2', category: 'Healthcare' }), job({ id: '3', category: 'Healthcare' })];
    expect(professionCounts(jobs, Infinity)[0]).toEqual({ label: 'Healthcare', count: 2 });
  });
});

describe('fit score skill-driven', () => {
  const profile = { education: '', skills: ['Python', 'Excel'] };
  it('matching job scores visibly higher than non-matching', () => {
    const match = computeKeywordFitScore(job({ title: 'Python Developer', category: 'Software', description: 'python excel sql' }), profile);
    const noMatch = computeKeywordFitScore(job({ description: 'crm negotiation telecalling hindi' }), profile);
    expect(match.fitScore).toBeGreaterThan(noMatch.fitScore + 25);
    expect(match.matchedSkills).toEqual(expect.arrayContaining(['Python', 'Excel']));
  });
  it('extracts skills from description at read layer when techStack empty', () => {
    const r = computeKeywordFitScore(job({ description: 'must know python and excel well' }), profile);
    expect(r.jobSkills).toEqual(expect.arrayContaining(['Python', 'Excel']));
    expect(r.fitScore).toBeGreaterThan(60);
  });
  it('no skill tags -> lower neutral labelled score', () => {
    const r = computeKeywordFitScore(job({ title: 'Helper', description: 'general duties as assigned' }), profile);
    expect(r.hasSkillTags).toBe(false);
    expect(r.fitScore).toBeLessThan(45);
    expect(r.reason).toMatch(/No skill tags/);
  });
});

describe('assistant hard filters', () => {
  const jobs = [
    job({ id: 's1', title: 'Remote Sales Executive', workMode: 'remote', experienceLevel: 'fresher' }),
    job({ id: 's2', title: 'Sales Manager', workMode: 'onsite', location: 'Mumbai', experienceLevel: 'junior' }),
    job({ id: 'h1', title: 'Staff Nurse', category: 'Healthcare', workMode: 'remote', experienceLevel: 'fresher', description: 'patient care nursing' }),
    job({ id: 'd1', title: 'React Developer', category: 'Software', workMode: 'remote', experienceLevel: 'fresher', description: 'react sales dashboard' }),
  ];
  it('parses profession/remote/fresher', () => {
    expect(parseAssistantQuery('remote sales jobs for fresher')).toEqual({ profession: 'Sales', remote: true, levels: ['fresher'], city: null });
  });
  it('returns only remote sales fresher roles', () => {
    const r = findMatchingJobsFallback(jobs, 'remote sales jobs for fresher');
    expect(r.jobs.map(j => j.id)).toEqual(['s1']);
  });
  it('no exact match -> closest same profession, labelled not exact', () => {
    const r = findMatchingJobsFallback(jobs.filter(j => j.id !== 's1'), 'remote sales jobs for fresher');
    expect(r.jobs.every(j => j.category === 'Sales')).toBe(true);
    expect(r.message).toMatch(/No exact match/);
    expect(r.message).toMatch(/not exact/);
  });
  it('profession absent -> none, never off-profession', () => {
    const r = findMatchingJobsFallback(jobs, 'hospitality jobs');
    expect(r.jobs).toEqual([]);
    expect(r.message).toMatch(/No Hospitality roles/);
  });
});

describe('non-tech skills + roadmap', () => {
  it('extracts sales/healthcare/finance/hr skills', () => {
    expect(extractSkills('Sales Executive', 'CRM, negotiation, lead generation, Hindi and English, target achievement'))
      .toEqual(expect.arrayContaining(['CRM', 'Negotiation', 'Lead Generation', 'Hindi', 'English', 'Target Achievement', 'Communication'].filter(s => s !== 'Communication')));
    expect(extractSkills('Staff Nurse', 'patient care, nursing, medical coding')).toEqual(expect.arrayContaining(['Patient Care', 'Nursing', 'Medical Coding']));
    expect(extractSkills('Accountant', 'Tally, GST, accounting, Excel')).toEqual(expect.arrayContaining(['Tally', 'GST', 'Accounting', 'Excel']));
    expect(extractSkills('HR Executive', 'recruitment, payroll, onboarding')).toEqual(expect.arrayContaining(['Recruitment', 'Payroll', 'Onboarding']));
  });
  it('sales roadmap uses sales skills only, count = profession chip count', () => {
    const jobs = [
      job({ id: '1', description: 'crm negotiation python mentioned in passing' }),
      job({ id: '2', description: 'crm lead generation hindi' }),
      job({ id: '3', category: 'Software', title: 'Dev', description: 'python react' }),
    ];
    const r = buildSkillRoadmap(jobs, 'Sales', ['CRM']);
    expect(r.roleCount).toBe(professionCounts(jobs, Infinity).find(c => c.label === 'Sales')?.count);
    expect(r.steps.map(s => s.skill)).not.toContain('Python');
    expect(r.steps.find(s => s.skill === 'CRM')).toMatchObject({ demand: 2, have: true });
  });
  it('healthcare roadmap has no tech skills', () => {
    const jobs = [job({ category: 'Healthcare', title: 'Nurse', description: 'patient care nursing excel sheet' })];
    const r = buildSkillRoadmap(jobs, 'Healthcare', []);
    expect(r.steps.map(s => s.skill)).toEqual(expect.arrayContaining(['Patient Care', 'Nursing']));
    expect(r.steps.map(s => s.skill)).not.toContain('Excel');
  });
});

describe('counts + copy', () => {
  it('footer count uses same catalog source as home', () => {
    const src = readFileSync('src/components/layout/Footer.tsx', 'utf8');
    expect(src).toContain('getJobsFromDbOrMock');
    expect(src).not.toContain('prisma.job.count');
  });
  it('relative time has no "about"', () => {
    const fourHoursAgo = new Date(Date.now() - 4 * 3600_000).toISOString();
    expect(formatRelativeTime(fourHoursAgo)).toBe('4 hours ago');
  });
  it('singular role copy in AiPanel', () => {
    const src = readFileSync('src/components/jobs/AiPanel.tsx', 'utf8');
    expect(src).toContain("roadmap.roleCount === 1 ? 'role' : 'roles'");
    expect(src).toContain("s.demand === 1 ? 'role' : 'roles'");
  });
});
