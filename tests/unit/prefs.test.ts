import { describe, expect, it } from 'vitest';
import {
  dashboardSummary, fresherBadge, jobShareText, jobShareUrl, markApplied,
  recommendJobs, resolveLang, resolveTheme, t, undoApplied, whatsappShareUrl,
} from '@/lib/prefs';
import type { Application, Job } from '@/types/job';

const job = (over: Partial<Job>): Job => ({
  id: 'j1', slug: 'sales-exec', title: 'Sales Executive', company: 'Acme', companyType: 'startup',
  location: 'Bengaluru', workMode: 'onsite', experienceLevel: 'junior', specialization: [],
  techStack: ['Excel'], postedAt: new Date().toISOString(), freshnessTag: '24h',
  ghostRiskScore: 0, ghostRiskLevel: 'verified', sourceBoard: 'Adzuna', applyUrl: 'https://x',
  description: '', requirements: [], highlights: [], ...over,
});
const app = (over: Partial<Application>): Application => ({
  id: 'a1', jobId: 'j1', jobSlug: 'sales-exec', status: 'saved',
  appliedAt: '2026-12-22T00:00:00Z', updatedAt: '2026-12-22T00:00:00Z', notes: '', ...over,
});

describe('theme/lang prefs', () => {
  it('stored theme wins over OS, OS is default', () => {
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme(null, true)).toBe('dark');
    expect(resolveTheme('junk', false)).toBe('light');
  });
  it('lang defaults en, hi labels exist', () => {
    expect(resolveLang('hi')).toBe('hi');
    expect(resolveLang(null)).toBe('en');
    expect(t('hi', 'heroTitle')).toContain('Fresher');
    expect(t('en', 'apply')).toBe('Apply');
  });
});

describe('fresher badge — real signals only', () => {
  it('internship/fresher levels and 0-1yr title', () => {
    expect(fresherBadge(job({ experienceLevel: 'internship' }))).toBe('internship');
    expect(fresherBadge(job({ experienceLevel: 'fresher' }))).toBe('fresherFriendly');
    expect(fresherBadge(job({ title: 'Sales Executive 0-1 yr' }))).toBe('fresherFriendly');
  });
  it('junior with no signal gets no badge', () => {
    expect(fresherBadge(job({}))).toBeNull();
    expect(fresherBadge(job({ title: 'Senior Sales Manager' }))).toBeNull();
  });
});

describe('share', () => {
  it('builds job URL, text and WhatsApp link', () => {
    const url = jobShareUrl('sales-exec');
    expect(url).toBe('https://hire-hunt-app.vercel.app/jobs/sales-exec');
    expect(jobShareText(job({}), url)).toContain('Sales Executive at Acme');
    expect(whatsappShareUrl('a b&c')).toBe('https://wa.me/?text=a%20b%26c');
  });
});

describe('one-click apply tracking', () => {
  it('adds Applied, undo removes it', () => {
    const { apps, previous, changed } = markApplied([], job({}));
    expect(changed).toBe(true);
    expect(apps[0].status).toBe('applied');
    expect(undoApplied(apps, 'j1', previous)).toEqual([]);
  });
  it('upgrades Saved to Applied, undo restores Saved', () => {
    const { apps, previous } = markApplied([app({})], job({}));
    expect(apps).toHaveLength(1);
    expect(apps[0].status).toBe('applied');
    expect(undoApplied(apps, 'j1', previous)[0].status).toBe('saved');
  });
  it('never downgrades interview/offer', () => {
    const { apps, changed } = markApplied([app({ status: 'interview' })], job({}));
    expect(changed).toBe(false);
    expect(apps[0].status).toBe('interview');
  });
});

describe('dashboard', () => {
  it('summarises statuses and resume completeness', () => {
    const s = dashboardSummary(
      [app({}), app({ id: 'a2', jobId: 'j2', status: 'applied' }), app({ id: 'a3', jobId: 'j3', status: 'offer' })],
      [true, true, false, true, false, false], 2, 3);
    expect(s.total).toBe(3);
    expect(s.byStatus).toMatchObject({ saved: 1, applied: 1, offer: 1, interview: 0 });
    expect(s.resumeCompleteness).toBe(50);
    expect(s.alertCount).toBe(2);
  });
  it('recommends skill matches first, excludes fulfilled', () => {
    const jobs = [job({ id: 'a', techStack: ['Python'] }), job({ id: 'b', techStack: ['Excel', 'Python'] }),
      job({ id: 'c', techStack: ['Excel'], isFulfilled: true })];
    expect(recommendJobs(jobs, ['Excel', 'Python']).map((j) => j.id)).toEqual(['b', 'a']);
    expect(recommendJobs(jobs, []).map((j) => j.id)).toEqual(['a', 'b']);
  });
});
