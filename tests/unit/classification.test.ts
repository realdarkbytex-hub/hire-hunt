import { describe, expect, it } from 'vitest';
import {
  isAiAutomationJob,
  jobCategories,
  parseExperience,
  fresherRankScore,
  rankJobsFresherFirst,
} from '@/lib/jobs/classification';

describe('AI & Automation category (H1)', () => {
  it.each([
    'AI Automation Specialist',
    'Agentic AI Engineer',
    'AI Agent Developer',
    'Generative AI Intern',
    'LLM Engineer',
    'LangChain Developer',
    'RAG Engineer',
    'n8n Workflow Automation Specialist',
    'Prompt Engineering Associate',
    'Machine Learning Engineer',
    'RPA Developer',
    'AI Engineer',
  ])('qualifies: %s', (title) => {
    expect(isAiAutomationJob(title)).toBe(true);
  });

  it.each([
    'QA Automation Engineer',
    'Python Automation Tester',
    'Test Automation Lead',
    'Sales Executive',
    'Data Engineer',
    'Juice and Sandwich Maker',
  ])('generic automation does not qualify: %s', (title) => {
    expect(isAiAutomationJob(title)).toBe(false);
  });

  it('multi-category keeps primary and appends AI & Automation', () => {
    expect(jobCategories('Software', 'Backend Developer', 'Build LLM pipelines with LangGraph'))
      .toEqual(['Software', 'AI & Automation']);
    expect(jobCategories('AI & Automation', 'AI Engineer')).toEqual(['AI & Automation']);
    expect(jobCategories('Sales', 'Sales Executive')).toEqual(['Sales']);
  });
});

describe('experience parsing (H2)', () => {
  it.each([
    ['Fresher Sales Executive', ''],
    ['Customer Support Associate', 'No experience required. Training provided.'],
    ['Data Entry Operator', 'Freshers can apply.'],
    ['Junior Developer', 'Experience: 0-1 years'],
    ['Analyst', '0-2 years of experience'],
    ['Entry Level Recruiter', ''],
  ])('fresher-eligible: %s', (title, desc) => {
    expect(parseExperience(title, desc).fresherEligible).toBe(true);
  });

  it.each([
    ['Developer', 'Minimum 1 year experience required'],
    ['Developer', '1+ years of experience'],
    ['Fresher Developer', '2-4 years experience required'], // conflict
    ['Support Executive', '6 months experience mandatory'],
    ['Engineer', '3+ years experience'],
    ['Senior Developer', 'Freshers can apply'], // senior title wins
    ['Lead Engineer', ''],
    ['Principal Architect', ''],
    ['Data Engineer', 'Build pipelines at scale.'], // unknown
    ['HR Associate', 'Handle recruitment operations.'], // unknown
  ])('not fresher-eligible: %s / %s', (title, desc) => {
    expect(parseExperience(title, desc).fresherEligible).toBe(false);
  });

  it('stored senior level is never fresher-eligible', () => {
    expect(parseExperience('Developer', 'Freshers can apply', 'senior').verdict)
      .toBe('senior-or-conflict');
  });
});

describe('fresher-first ranking (H2)', () => {
  const now = new Date('2026-12-31T00:00:00Z');
  const job = (title: string, description = '', daysAgo = 0, extra = {}) => ({
    title, description,
    postedAt: new Date(now.getTime() - daysAgo * 86_400_000).toISOString(),
    ...extra,
  });

  it('tiers order: fresher > internship > junior > unknown > senior', () => {
    const ranked = rankJobsFresherFirst([
      job('Principal Engineer'),
      job('Data Engineer'),
      job('Developer', '1+ years experience'),
      job('Marketing Intern'),
      job('Fresher Sales Executive'),
    ], now);
    expect(ranked.map((j) => j.title)).toEqual([
      'Fresher Sales Executive',
      'Marketing Intern',
      'Developer',
      'Data Engineer',
      'Principal Engineer',
    ]);
  });

  it('bonuses never cross a tier', () => {
    const seniorFresh = job('Senior Developer', '', 0, {
      salaryRange: { min: 1, max: 2 }, source: 'greenhouse',
    });
    const unknownOld = job('Data Engineer', '', 30);
    expect(fresherRankScore(seniorFresh, now)).toBeLessThan(fresherRankScore(unknownOld, now));
  });

  it('sample jobs rank after real jobs', () => {
    const ranked = rankJobsFresherFirst([
      job('Fresher Role', '', 0, { isSample: true }),
      job('Principal Engineer'),
    ], now);
    expect(ranked[0].title).toBe('Principal Engineer');
  });
});
