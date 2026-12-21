import { describe, expect, it } from 'vitest';
import {
  extractSkills,
  inferNewsTopic,
  normalizeLocation,
  professionCounts,
  stripHtmlText,
} from '@/lib/jobs/enrich';
import { normalizeGreenhouse } from '@/lib/jobs/real-ingestion';

describe('stripHtmlText', () => {
  it('strips entity-escaped Greenhouse HTML', () => {
    const raw = '&lt;div class=&quot;content-intro&quot;&gt;&lt;p&gt;GitLab is an open-core company.&lt;/p&gt;&lt;/div&gt;';
    expect(stripHtmlText(raw)).toBe('GitLab is an open-core company.');
  });
  it('strips raw HTML and scripts', () => {
    expect(stripHtmlText('<div><p>Hello <b>world</b></p><script>alert(1)</script></div>')).toBe('Hello world');
  });
  it('handles double-escaped HTML', () => {
    expect(stripHtmlText('&amp;lt;p&amp;gt;Hi&amp;lt;/p&amp;gt;')).toBe('Hi');
  });
  it('greenhouse normaliser stores clean text + skills', () => {
    const job = normalizeGreenhouse({
      id: 1, title: 'Backend Engineer (Python)',
      location: { name: 'Bangalore, India' },
      absolute_url: 'https://job-boards.greenhouse.io/x/jobs/1',
      content: '&lt;p&gt;Build APIs with Python, SQL and Docker on AWS.&lt;/p&gt;',
      updated_at: new Date().toISOString(), departments: [{ name: 'Engineering' }],
    }, 'Acme');
    expect(job?.description).toBe('Build APIs with Python, SQL and Docker on AWS.');
    expect(job?.techStack).toEqual(expect.arrayContaining(['Python', 'SQL', 'Docker', 'AWS']));
    expect(job?.location).toBe('Bengaluru, India');
  });
});

describe('extractSkills', () => {
  it('finds collection skills from title + description', () => {
    const skills = extractSkills('React Developer', 'Node.js, TypeScript and PostgreSQL. SQL a plus.');
    expect(skills).toEqual(expect.arrayContaining(['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'SQL']));
  });
  it('does not match substrings (JavaScript is not Java, said is not AI)', () => {
    expect(extractSkills('JavaScript Developer', '')).not.toContain('Java');
    expect(extractSkills('Manager', 'He said the role is available')).toEqual([]);
  });
});

describe('normalizeLocation', () => {
  it('canonicalises aliases', () => {
    expect(normalizeLocation('Bangalore, India')).toBe('Bengaluru, India');
    expect(normalizeLocation('Gurgaon')).toBe('Gurugram');
    expect(normalizeLocation('New Delhi')).toBe('Delhi');
  });
});

describe('professionCounts', () => {
  const jobs = [
    ...Array.from({ length: 5 }, () => ({ category: 'Software' })),
    ...Array.from({ length: 3 }, () => ({ category: 'Sales' })),
    { category: 'HR' }, { category: 'Finance' }, { category: undefined }, {},
  ];
  it('sums to total with all professions', () => {
    const counts = professionCounts(jobs, Infinity);
    expect(counts.reduce((s, c) => s + c.count, 0)).toBe(jobs.length);
    expect(counts.find((c) => c.label === 'Other')?.count).toBe(2);
  });
  it('collapsed view folds tail into Other and still sums to total', () => {
    const counts = professionCounts(jobs, 2);
    expect(counts).toHaveLength(3);
    expect(counts.reduce((s, c) => s + c.count, 0)).toBe(jobs.length);
  });
});

describe('inferNewsTopic', () => {
  it('word-boundary safe: "said/available" is not AI & Tech', () => {
    expect(inferNewsTopic('Company said hiring roles are available for graduates')).toBe('Hiring & Market');
  });
  it('maps topics', () => {
    expect(inferNewsTopic('AI hiring surges as LLM roles grow')).toBe('AI & Tech');
    expect(inferNewsTopic('How to crack the interview: resume tips')).toBe('Interview Prep');
    expect(inferNewsTopic('Layoffs hit IT sector, salary growth slows')).toBe('Hiring & Market');
    expect(inferNewsTopic('Building a long-term career in product')).toBe('Career Growth');
  });
});
