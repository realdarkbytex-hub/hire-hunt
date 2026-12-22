import { describe, expect, it } from 'vitest';
import { checkJobPost } from '@/lib/scam-checker';

const ids = (text: string) => checkJobPost(text).signals.map((s) => s.id);

describe('scam checker — risk signals only, never a verdict', () => {
  it('flags fee ask, WhatsApp-only, unrealistic pay, docs and urgency together', () => {
    const r = checkJobPost(
      'Urgent hiring! Data entry work from home, fresher, earn ₹1 lakh per month. ' +
      'Pay ₹2,500 registration fee on UPI to confirm your seat. ' +
      'Send Aadhaar and PAN card on WhatsApp only. Limited seats, apply today only!',
    );
    expect(r.level).toBe('several-signals');
    expect(ids('x')).toEqual([]);
    expect(r.signals.map((s) => s.id)).toEqual(expect.arrayContaining([
      'fee-ask', 'personal-docs', 'chat-app-only', 'unrealistic-salary', 'urgency',
    ]));
    expect(r.checklist.length).toBeGreaterThanOrEqual(5);
  });

  it('never labels a post fake/scam/genuine/safe in headline or signal copy', () => {
    const samples = [
      'Pay security deposit ₹5000, send OTP on WhatsApp only, urgent hiring, guaranteed job',
      'Software Engineer at Acme. Apply at careers@acme.com, salary ₹6 LPA, interview rounds next week.',
      '',
    ];
    for (const s of samples) {
      const r = checkJobPost(s);
      const copy = [r.headline, ...r.signals.flatMap((x) => [x.title, x.detail])].join(' ');
      expect(copy).not.toMatch(/\b(fake|is a scam|genuine|100% safe|totally safe)\b/i);
    }
  });

  it('clean company-domain post gets no-signals (not a guarantee)', () => {
    const r = checkJobPost(
      'Frontend Developer (0-1 yr) at Acme Technologies, Bengaluru hybrid. ' +
      'Apply at careers@acmetech.in or https://acmetech.in/careers. Salary ₹5-7 LPA. ' +
      'Two interview rounds. We never charge any fee from candidates.',
    );
    expect(r.signals).toEqual([]);
    expect(r.level).toBe('no-signals');
    expect(r.headline).toMatch(/not a guarantee/i);
  });

  it('negated fee copy does not trip the fee rule, real fee ask does', () => {
    expect(ids('Hiring support executive. No registration fee, no payment required. Apply at hr@acme.in for details.'))
      .not.toContain('fee-ask');
    expect(ids('Hiring support executive. Refundable security deposit ₹3,000 jama karo, phir joining hogi.'))
      .toContain('fee-ask');
  });

  it('onboarding documents after offer are not flagged; OTP always is', () => {
    expect(ids('After the offer letter, onboarding documents: PAN card and Aadhaar for payroll setup at Acme.'))
      .not.toContain('personal-docs');
    expect(ids('Selection ke liye pehle OTP bhejo jo SMS par aaya hai, phir interview hoga.'))
      .toContain('personal-docs');
  });

  it('free email / short link flags no-company-domain; company email suppresses it', () => {
    expect(ids('Reputed MNC hiring freshers. Send resume to hr.jobs2026@gmail.com and fill https://bit.ly/apply-now-form'))
      .toContain('no-company-domain');
    expect(ids('Acme hiring freshers. Send resume to careers@acme.com, details at https://acme.com/careers'))
      .not.toContain('no-company-domain');
  });

  it('WhatsApp alongside a company site is not chat-app-only', () => {
    expect(ids('Acme hiring. Apply at https://acme.com/careers or ping us on WhatsApp for queries.'))
      .not.toContain('chat-app-only');
    expect(ids('Acme hiring freshers, details ke liye sirf WhatsApp par message karo.'))
      .toContain('chat-app-only');
  });

  it('normal fresher salary is not unrealistic; guaranteed daily earning is', () => {
    expect(ids('Fresher sales executive, ₹25,000 per month plus incentives, apply at careers@acme.in'))
      .not.toContain('unrealistic-salary');
    expect(ids('Part time mobile se kaam, guaranteed income ₹5,000 per day, no experience needed'))
      .toContain('unrealistic-salary');
  });

  it('evidence masks long digit runs (phone/Aadhaar-like)', () => {
    const r = checkJobPost('Pay registration fee, call 9876543210 or send Aadhaar 1234 5678 9012 on WhatsApp');
    const evidence = r.signals.map((s) => s.evidence).join(' ');
    expect(evidence).not.toContain('9876543210');
    expect(evidence).not.toContain('1234 5678 9012');
  });

  it('empty / tiny input asks for the full post', () => {
    expect(checkJobPost('').level).toBe('empty');
    expect(checkJobPost('hi').level).toBe('empty');
    expect(checkJobPost('').checklist.length).toBeGreaterThan(0);
  });
});
