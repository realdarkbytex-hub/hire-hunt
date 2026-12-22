/**
 * Job-post risk signals — local, deterministic rules only.
 *
 * This never labels a post fake/genuine: it surfaces patterns that are
 * worth verifying (fee asks, WhatsApp-only contact, unrealistic pay,
 * no company domain, urgency pressure, personal-document asks) plus a
 * verification checklist. Runs entirely in the browser; pasted text is
 * never sent anywhere. The existing AI routes only accept catalog job
 * slugs, so pasted text is deliberately NOT sent to AI.
 */

export type SignalSeverity = 'high' | 'medium' | 'low';

export interface RiskSignal {
  id: string;
  severity: SignalSeverity;
  title: string;
  /** Why this pattern is worth verifying — a check to run, not a verdict. */
  detail: string;
  /** Short masked excerpt around the match (digit runs hidden). */
  evidence: string;
}

export type RiskLevel = 'empty' | 'no-signals' | 'some-signals' | 'several-signals';

export interface ScamCheckResult {
  level: RiskLevel;
  /** Headline describing signals only — never a fake/genuine verdict. */
  headline: string;
  signals: RiskSignal[];
  checklist: string[];
}

export const MAX_SCAM_CHECK_CHARS = 20_000;

export const VERIFY_CHECKLIST: string[] = [
  'Open the company’s official careers page yourself (type the domain, don’t tap the link in the post) and see if this exact role is listed there.',
  'Check the recruiter’s email domain — it should match the company’s own website, not Gmail/Yahoo/Outlook.',
  'Never pay a registration fee, security deposit, training/kit charge or UPI amount to get a job or an offer letter.',
  'Don’t share OTP, Aadhaar, PAN, bank details or a blank cheque before a verified offer from the company domain.',
  'Ask for the interview process in writing: who interviews, on what platform, and from which company email the invite comes.',
  'Search the company name together with the phone number / email from the post and read what other candidates say.',
];

const FREE_EMAIL_DOMAINS = ['gmail.com', 'yahoo.com', 'yahoo.in', 'outlook.com', 'hotmail.com', 'rediffmail.com', 'proton.me', 'icloud.com'];
const SHORT_LINK_HOSTS = ['bit.ly', 'tinyurl.com', 'cutt.ly', 'rb.gy', 'shorturl.at', 'is.gd', 't.co'];

function maskEvidence(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().replace(/\d[\d\s-]{3,}\d/g, '••••').slice(0, 140);
}

function evidenceAround(text: string, match: RegExpExecArray): string {
  const start = Math.max(0, match.index - 45);
  const end = Math.min(text.length, match.index + match[0].length + 45);
  return `${start > 0 ? '…' : ''}${maskEvidence(text.slice(start, end))}${end < text.length ? '…' : ''}`;
}

function firstMatch(text: string, patterns: RegExp[]): RegExpExecArray | null {
  for (const p of patterns) {
    const m = p.exec(text);
    if (m) return m;
  }
  return null;
}

/** Remove "no fee / never charge / koi fees nahi" clauses so honest posts don't trip the fee rule. */
function stripFeeNegations(text: string): string {
  return text
    .replace(/\b(no|never|without|not|zero|koi|nahi|nahin)\b[^.!?\n]{0,40}\b(fee|fees|charge|charges|payment|deposit|paise|paisa)\b/gi, ' ')
    .replace(/\b(fee|fees|charge|charges|payment|deposit)\b[^.!?\n]{0,25}\b(nahi|nahin|not required|not needed|free|never)\b/gi, ' ');
}

function feeSignal(text: string): RiskSignal | null {
  const cleaned = stripFeeNegations(text);
  const m = firstMatch(cleaned, [
    /\b(registration|joining|processing|application|training|security|refundable|verification|documentation|id[ -]?card|kit|laptop)\s+(fee|fees|charge|charges|deposit|amount)\b/i,
    /\b(pay|send|transfer|deposit|jama|bhejo|bhej)\b[^.!?\n]{0,60}(₹|rs\.?|inr|upi|fee|deposit|amount|paise)/i,
    /(₹|rs\.?|inr)\s*[\d,]+[^.!?\n]{0,50}\b(fee|deposit|refundable|security|registration|training|kit)\b/i,
    /\b(refundable|security)\s+deposit\b/i,
    /\bupi\b[^.!?\n]{0,40}\b(pay|send|payment|bhejo)\b/i,
  ]);
  if (!m) return null;
  return {
    id: 'fee-ask', severity: 'high',
    title: 'Money asked upfront',
    detail: 'The post mentions a fee/deposit/payment. Legitimate employers don’t charge candidates for a job, training kit or offer letter — verify on the official careers page before paying anything.',
    evidence: evidenceAround(cleaned, m),
  };
}

function docsSignal(text: string): RiskSignal | null {
  const always = firstMatch(text, [
    /\b(otp|atm pin|cvv|blank cheque|blank check|net ?banking (password|pin)|upi pin)\b/i,
  ]);
  // Aadhaar/PAN/bank asks are normal at onboarding AFTER an offer; only flag
  // when asked early (before interview/offer) or with no such context.
  const docAsk = firstMatch(text, [
    /\b(send|share|submit|upload|bhejo|bhej|whatsapp)\b[^.!?\n]{0,60}\b(aadhaar|aadhar|pan card|pan\b|bank (account|details|statement)|passbook|passport copy)\b/i,
    /\b(aadhaar|aadhar|pan card|bank (account|details))\b[^.!?\n]{0,60}\b(send|share|submit|upload|bhejo|required|chahiye|before|pehle)\b/i,
  ]);
  const afterOfferContext = /\b(after (the )?(offer|joining|selection)|onboarding|joining formalities|offer letter ke baad)\b/i.test(text);
  const earlyContext = /\b(before|pehle|to apply|apply karne|interview se pehle)\b/i.test(text);
  const m = always ?? (docAsk && (!afterOfferContext || earlyContext) ? docAsk : null);
  if (!m) return null;
  return {
    id: 'personal-docs', severity: 'high',
    title: 'Personal documents / secrets asked',
    detail: 'OTP, PIN, CVV or a blank cheque should never be shared for a job. Aadhaar/PAN/bank details belong to onboarding after a verified offer — not before an interview.',
    evidence: evidenceAround(text, m),
  };
}

function salarySignal(text: string): RiskSignal | null {
  const easyContext = /\b(fresher|no experience|without experience|part[ -]?time|data entry|typing|work from home|ghar baithe|student|intern|simple work|easy work|mobile se)\b/i.test(text);
  let m = firstMatch(text, [
    /\bguaranteed\b[^.!?\n]{0,40}\b(income|salary|earning)\b/i,
    /\b(earn|kamaye|kamao|income)\b[^.!?\n]{0,40}(₹|rs\.?|inr)\s*[\d,]+\s*(per day|\/day|daily|roz|per week|\/week)/i,
  ]);
  if (!m) {
    const lakhMonth = /(₹|rs\.?|inr)?\s*([\d.]+)\s*(lakh|lac)\b[^.!?\n]{0,25}(per month|\/month|monthly|mahina|mahine)/i.exec(text);
    const bigMonth = /(₹|rs\.?|inr)\s*([\d,]{6,})\b[^.!?\n]{0,25}(per month|\/month|monthly|mahina)/i.exec(text);
    const bigLpa = /([\d.]+)\s*(lpa|lakh per annum)\b/i.exec(text);
    if (lakhMonth && parseFloat(lakhMonth[2]) >= 1) m = lakhMonth;
    else if (bigMonth && parseInt(bigMonth[2].replace(/,/g, ''), 10) >= 150_000) m = bigMonth;
    else if (bigLpa && parseFloat(bigLpa[1]) >= 25 && easyContext) m = bigLpa;
    else if (easyContext) {
      const daily = /(₹|rs\.?|inr)\s*([\d,]+)\s*(per day|\/day|daily|roz)/i.exec(text);
      const monthly = /(₹|rs\.?|inr)\s*([\d,]+)\s*(per month|\/month|monthly|mahina)/i.exec(text);
      if (daily && parseInt(daily[2].replace(/,/g, ''), 10) >= 3_000) m = daily;
      else if (monthly && parseInt(monthly[2].replace(/,/g, ''), 10) >= 80_000) m = monthly;
    }
  }
  if (!m) return null;
  return {
    id: 'unrealistic-salary', severity: 'medium',
    title: 'Pay looks unusually high for the role described',
    detail: 'Very high pay for fresher / part-time / simple work is a common hook. Compare with the same role on the company’s official page and HireHunt salary insights before trusting the figure.',
    evidence: evidenceAround(text, m),
  };
}

function contactSignal(text: string): RiskSignal | null {
  const chatApp = firstMatch(text, [/\b(whatsapp|telegram)\b/i]);
  if (!chatApp) return null;
  const emails = [...text.matchAll(/[\w.+-]+@([\w-]+\.[\w.]+)/g)].map((e) => e[1].toLowerCase());
  const hasCompanyEmail = emails.some((d) => !FREE_EMAIL_DOMAINS.includes(d));
  const urls = [...text.matchAll(/https?:\/\/([^\s/]+)/gi)].map((u) => u[1].toLowerCase().replace(/^www\./, ''));
  const hasCompanySite = urls.some((h) => !['wa.me', 't.me', 'telegram.me', 'chat.whatsapp.com', 'api.whatsapp.com', ...SHORT_LINK_HOSTS].includes(h));
  if (hasCompanyEmail || hasCompanySite) return null;
  const only = /\b(only|sirf)\b[^.!?\n]{0,30}\b(whatsapp|telegram)\b|\b(whatsapp|telegram)\b[^.!?\n]{0,30}\b(only|par hi|sirf)\b/i.test(text);
  return {
    id: 'chat-app-only', severity: only ? 'high' : 'medium',
    title: 'Contact only on WhatsApp/Telegram',
    detail: 'No company email or website is visible — only a chat app. Ask for the role on the official careers page and an email from the company domain before sharing documents.',
    evidence: evidenceAround(text, chatApp),
  };
}

function domainSignal(text: string): RiskSignal | null {
  const emails = [...text.matchAll(/[\w.+-]+@([\w-]+\.[\w.]+)/g)];
  const freeEmail = emails.find((e) => FREE_EMAIL_DOMAINS.includes(e[1].toLowerCase()));
  const hasCompanyEmail = emails.some((e) => !FREE_EMAIL_DOMAINS.includes(e[1].toLowerCase()));
  const shortLink = [...text.matchAll(/https?:\/\/([^\s/]+)/gi)]
    .find((u) => SHORT_LINK_HOSTS.includes(u[1].toLowerCase().replace(/^www\./, '')));
  const formLink = /https?:\/\/(forms\.gle|docs\.google\.com\/forms)/i.exec(text);
  const m = (!hasCompanyEmail && freeEmail) ? freeEmail : shortLink ?? formLink;
  if (!m) return null;
  return {
    id: 'no-company-domain', severity: 'medium',
    title: 'No company domain visible',
    detail: 'Contact/apply details point to a free email, a short link or a form instead of the company’s own domain, so you can’t tell who is really behind the post. Verify the company independently.',
    evidence: evidenceAround(text, m as RegExpExecArray),
  };
}

function urgencySignal(text: string): RiskSignal | null {
  const m = firstMatch(text, [
    /\b(urgent(ly)? hiring|immediate joining|join immediately|today only|only today|sirf aaj|last chance|limited seats|hurry up|offer expires|apply within \d+ (hour|hours|hr)|jaldi karo|seats? (are )?filling fast)\b/i,
  ]);
  if (!m) return null;
  return {
    id: 'urgency', severity: 'low',
    title: 'Urgency / pressure to decide fast',
    detail: 'Pressure to apply, join or pay immediately leaves no time to verify. A real deadline still allows you to check the official careers page first.',
    evidence: evidenceAround(text, m),
  };
}

function guaranteeSignal(text: string): RiskSignal | null {
  const m = firstMatch(text, [
    /\b(100\s*%\s*(job|placement|guarantee)|guaranteed (job|placement)|direct joining|no interview|bina interview|selection guaranteed)\b/i,
  ]);
  if (!m) return null;
  return {
    id: 'guaranteed-job', severity: 'medium',
    title: 'Guaranteed job / no interview promised',
    detail: 'Real hiring almost always has some screening or interview. “Direct joining” with no process is worth verifying with the company directly.',
    evidence: evidenceAround(text, m),
  };
}

const WEIGHT: Record<SignalSeverity, number> = { high: 3, medium: 2, low: 1 };

export function checkJobPost(input: string): ScamCheckResult {
  const text = (input ?? '').slice(0, MAX_SCAM_CHECK_CHARS);
  if (text.trim().length < 10) {
    return {
      level: 'empty',
      headline: 'Paste the full job post or message first — more text gives clearer signals.',
      signals: [],
      checklist: VERIFY_CHECKLIST,
    };
  }
  const signals = [
    feeSignal(text),
    docsSignal(text),
    contactSignal(text),
    salarySignal(text),
    domainSignal(text),
    guaranteeSignal(text),
    urgencySignal(text),
  ].filter((s): s is RiskSignal => s !== null)
    .sort((a, b) => WEIGHT[b.severity] - WEIGHT[a.severity]);

  const score = signals.reduce((n, s) => n + WEIGHT[s.severity], 0);
  if (signals.length === 0) {
    return {
      level: 'no-signals',
      headline: 'No common risk signals found in this text. That is not a guarantee — still verify with the checklist below.',
      signals, checklist: VERIFY_CHECKLIST,
    };
  }
  if (score >= 5 || signals.filter((s) => s.severity === 'high').length >= 2) {
    return {
      level: 'several-signals',
      headline: `Several risk signals (${signals.length}) — verify carefully before paying, sharing documents, or resigning from anything.`,
      signals, checklist: VERIFY_CHECKLIST,
    };
  }
  return {
    level: 'some-signals',
    headline: `${signals.length} risk signal${signals.length === 1 ? '' : 's'} to verify before you apply or share anything.`,
    signals, checklist: VERIFY_CHECKLIST,
  };
}
