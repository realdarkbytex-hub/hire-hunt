import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { GATED_PATHS, GATE_COPY, gateReasonForPath, isGatedPath, signInUrl } from '@/lib/gate';
const read=(p:string)=>readFileSync(p,'utf8');
describe('sign-in gate: browsing free, actions gated',()=>{
  it('gated pages redirect via proxy with callback',()=>{
    for(const p of ['/resume','/tracker','/alerts','/dashboard','/profile']) expect(isGatedPath(p)).toBe(true);
    for(const p of ['/','/companies','/salary','/interview','/collections','/jobs/x']) expect(isGatedPath(p)).toBe(false);
    expect(GATED_PATHS).toContain('/pipeline');
    const proxy=read('src/proxy.ts');
    expect(proxy).toContain('isGatedPath(pathname)');
    expect(proxy).toContain("matcher: ['/sign-in', '/resume/:path*'");
    expect(signInUrl('/tracker?x=1','tracker')).toBe('/sign-in?callbackUrl=%2Ftracker%3Fx%3D1&reason=tracker');
    expect(gateReasonForPath('/resume')).toBe('resume');
  });
  it('apply/save/AI actions require auth, share free',()=>{
    expect(read('src/components/jobs/JobActions.tsx')).toContain("requireAuth('apply')");
    expect(read('src/components/jobs/JobActions.tsx')).not.toContain("requireAuth('share'");
    expect(read('src/components/jobs/JobCard.tsx')).toContain("requireAuth('save')");
    expect(read('src/app/jobs/[slug]/JobDetailPageClient.tsx')).toContain("requireAuth('apply')");
    expect(read('src/components/jobs/AiJobAssistant.tsx')).toContain("requireAuth('ai')");
    expect(read('src/components/jobs/AiPanel.tsx')).toContain("requireAuth('ai')");
    expect(read('src/components/phase5/InterviewClient.tsx')).toContain("requireAuth('interview')");
  });
  it('AI APIs reject guests server-side',()=>{
    for(const r of ['assistant','rank','summarize','improve-bullet','interview']){
      const s=read(`src/app/api/ai/${r}/route.ts`);
      expect(s,r).toContain('await auth()'); expect(s,r).toContain('status: 401');
    }
  });
  it('header sign-in prominent + Hinglish gate copy on sign-in',()=>{
    expect(read('src/components/auth/UserMenu.tsx')).toContain('bg-[var(--color-emerald-mint)]');
    expect(GATE_COPY.apply).toContain('Apply karne ke liye sign in karo');
    expect(read('src/app/sign-in/SignInClient.tsx')).toContain('GATE_COPY[reason]');
    expect(existsSync('src/app/profile/GuestProfile.tsx')).toBe(false);
  });
});
