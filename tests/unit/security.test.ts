import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { aiRateLimitOk, clientIp, escapeJsonLd, rateLimit, safeHttpsUrl, timingSafeEqualStr } from '@/lib/security';

describe('security hardening', () => {
  it('rate limit blocks after limit, window resets', () => {
    const k = `t-${Math.random()}`;
    expect(rateLimit(k, 2, 1000, 0)).toBe(true);
    expect(rateLimit(k, 2, 1000, 1)).toBe(true);
    expect(rateLimit(k, 2, 1000, 2)).toBe(false);
    expect(rateLimit(k, 2, 1000, 2000)).toBe(true);
  });
  it('ai daily/burst cap per ip', () => {
    const ip = `1.2.3.${Math.floor(Math.random() * 200)}`;
    let ok = 0;
    for (let i = 0; i < 15; i++) if (aiRateLimitOk(ip)) ok++;
    expect(ok).toBe(10);
  });
  it('clientIp prefers x-real-ip', () => {
    expect(clientIp(new Headers({ 'x-real-ip': '9.9.9.9', 'x-forwarded-for': '1.1.1.1' }))).toBe('9.9.9.9');
  });
  it('timing safe compare', () => {
    expect(timingSafeEqualStr('abc', 'abc')).toBe(true);
    expect(timingSafeEqualStr('abc', 'abd')).toBe(false);
    expect(timingSafeEqualStr('abc', 'abcd')).toBe(false);
  });
  it('only https apply urls pass', () => {
    expect(safeHttpsUrl('https://example.com/job')).toContain('https://');
    expect(safeHttpsUrl('javascript:alert(1)')).toBeNull();
    expect(safeHttpsUrl('http://example.com')).toBeNull();
    expect(safeHttpsUrl('not a url')).toBeNull();
  });
  it('json-ld escape blocks script breakout', () => {
    const out = escapeJsonLd({ title: '</script><script>alert(1)</script>' });
    expect(out).not.toContain('</script>');
    expect(out).toContain('\\u003c');
  });
  it('headers, health, register, sw, resume guards present in source', () => {
    const cfg = readFileSync('next.config.ts', 'utf8');
    expect(cfg).toContain('Content-Security-Policy');
    expect(cfg).toContain('Strict-Transport-Security');
    expect(cfg).not.toContain("hostname: '**'");
    expect(readFileSync('src/app/api/health/route.ts', 'utf8')).not.toContain('error.message');
    const reg = readFileSync('src/app/api/auth/register/route.ts', 'utf8');
    expect(reg).not.toContain('already exists');
    expect(reg).toContain('rateLimit');
    expect(readFileSync('src/auth.ts', 'utf8')).toContain('login:');
    expect(readFileSync('public/sw.js', 'utf8')).toContain("'/dashboard'");
    const resume = readFileSync('src/app/api/resume/route.ts', 'utf8');
    expect(resume).toContain('ResumeSchema');
    expect(resume).toContain('50_000');
    for (const route of ['assistant', 'rank', 'summarize', 'improve-bullet', 'interview']) {
      expect(readFileSync(`src/app/api/ai/${route}/route.ts`, 'utf8')).toContain('aiRateLimitOk');
    }
    for (const page of ['src/app/companies/[slug]/page.tsx', 'src/app/jobs-in/[city]/page.tsx', 'src/app/[profession]/page.tsx']) {
      expect(readFileSync(page, 'utf8')).toContain('escapeJsonLd(jobListJsonLd');
    }
    expect(readFileSync('src/lib/jobs/real-ingestion.ts', 'utf8')).toContain('safeHttpsUrl(job.applyUrl)');
    expect(readFileSync('src/app/api/cron/[source]/route.ts', 'utf8')).toContain('timingSafeEqualStr');
  });
});
