import { describe, expect, it } from 'vitest';
import { buildDailyShareText, getChannelLinks, pickDailyJobs, telegramShareUrl, validateChannelUrl } from '@/lib/channels';
import type { Job } from '@/types/job';

const job = (over: Partial<Job>): Job => ({
  id: 'j1', slug: 'sales-exec', title: 'Sales Executive', company: 'Acme', companyType: 'startup',
  location: 'Bengaluru', workMode: 'onsite', experienceLevel: 'fresher', specialization: [],
  techStack: [], postedAt: '2026-12-22T00:00:00Z', freshnessTag: '24h',
  ghostRiskScore: 0, ghostRiskLevel: 'verified', sourceBoard: 'Adzuna', applyUrl: 'https://x',
  description: '', requirements: [], highlights: [], ...over,
});

describe('channel link config — env only, no fake links', () => {
  it('unset / blank / placeholder values hide the channel', () => {
    expect(getChannelLinks({ whatsapp: '', telegram: undefined })).toEqual({ whatsapp: null, telegram: null });
    expect(validateChannelUrl('https://example.com/channel', 'whatsapp')).toBeNull();
    expect(validateChannelUrl('not a url', 'telegram')).toBeNull();
  });

  it('only https on real WhatsApp/Telegram hosts passes', () => {
    expect(validateChannelUrl('https://whatsapp.com/channel/0029VaExample', 'whatsapp'))
      .toContain('whatsapp.com/channel/');
    expect(validateChannelUrl('https://t.me/hirehuntjobs', 'telegram')).toContain('t.me/hirehuntjobs');
    expect(validateChannelUrl('http://t.me/hirehuntjobs', 'telegram')).toBeNull();
    expect(validateChannelUrl('https://t.me.evil.com/hirehunt', 'telegram')).toBeNull();
    expect(validateChannelUrl('javascript:alert(1)', 'whatsapp')).toBeNull();
    expect(validateChannelUrl('https://t.me/', 'telegram')).toBeNull();
    // Cross-kind hosts are rejected.
    expect(validateChannelUrl('https://t.me/hirehuntjobs', 'whatsapp')).toBeNull();
  });
});

describe('daily share text from real catalog jobs', () => {
  it('picks freshest real open jobs, max 2 per company, skips sample/fulfilled', () => {
    const jobs = [
      job({ id: 'a', slug: 'a', company: 'Acme', postedAt: '2026-12-22T10:00:00Z' }),
      job({ id: 'b', slug: 'b', company: 'Acme', postedAt: '2026-12-22T09:00:00Z' }),
      job({ id: 'c', slug: 'c', company: 'Acme', postedAt: '2026-12-22T08:00:00Z' }),
      job({ id: 'd', slug: 'd', company: 'Beta', postedAt: '2026-12-21T08:00:00Z' }),
      job({ id: 'e', slug: 'e', company: 'SampleCo', isSample: true, postedAt: '2026-12-22T11:00:00Z' }),
      job({ id: 'f', slug: 'f', company: 'DoneCo', isFulfilled: true, postedAt: '2026-12-22T12:00:00Z' }),
    ];
    expect(pickDailyJobs(jobs, 5).map((j) => j.id)).toEqual(['a', 'b', 'd']);
  });

  it('builds WhatsApp-ready text with job links; estimated salary never shown', () => {
    const text = buildDailyShareText([
      job({ salaryRange: { min: 300000, max: 500000, currency: 'INR' } }),
      job({ id: 'j2', slug: 'support', title: 'Support Associate', company: 'Beta', salaryRange: { min: 200000, max: 300000, currency: 'INR', predicted: true } }),
    ], { dateLabel: '22 Dec 2026' });
    expect(text).toContain('Aaj ki fresher jobs (22 Dec 2026)');
    expect(text).toContain('*Sales Executive* — Acme');
    expect(text).toContain('https://gethirehunt.dev/jobs/sales-exec');
    expect(text).toContain('https://gethirehunt.dev/scam-checker');
    expect(text).not.toMatch(/estimated/i);
  });

  it('empty catalog produces an honest no-jobs message, telegram share URL encodes', () => {
    expect(buildDailyShareText([], { dateLabel: '22 Dec 2026' })).toMatch(/koi nayi listing/i);
    expect(telegramShareUrl('a b&c')).toContain('text=a%20b%26c');
  });
});
