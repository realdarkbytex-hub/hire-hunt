/**
 * WhatsApp / Telegram channel links + daily-jobs share text.
 *
 * Channel URLs come only from env (NEXT_PUBLIC_WHATSAPP_CHANNEL_URL /
 * NEXT_PUBLIC_TELEGRAM_CHANNEL_URL). Unset or invalid => null, and the UI
 * hides that button — no placeholder/fake links are ever rendered.
 * Validation is an allowlist: https + the real WhatsApp/Telegram hosts.
 */
import type { Job } from '@/types/job';
import { formatSalary } from '@/lib/jobs/salary';

export interface ChannelLinks {
  whatsapp: string | null;
  telegram: string | null;
}

const WHATSAPP_HOSTS = ['whatsapp.com', 'www.whatsapp.com', 'chat.whatsapp.com'];
const TELEGRAM_HOSTS = ['t.me', 'telegram.me', 'www.t.me'];

export function validateChannelUrl(raw: string | undefined | null, kind: 'whatsapp' | 'telegram'): string | null {
  const value = raw?.trim();
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  const hosts = kind === 'whatsapp' ? WHATSAPP_HOSTS : TELEGRAM_HOSTS;
  if (!hosts.includes(url.hostname.toLowerCase())) return null;
  // A bare host with no channel path is not a channel link.
  if (url.pathname.replace(/\//g, '').length < 2) return null;
  return url.toString();
}

/**
 * Literal process.env references so Next.js inlines them in client bundles.
 * `overrides` exists for tests / server callers with explicit values.
 */
export function getChannelLinks(overrides?: { whatsapp?: string; telegram?: string }): ChannelLinks {
  return {
    whatsapp: validateChannelUrl(overrides?.whatsapp ?? process.env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL, 'whatsapp'),
    telegram: validateChannelUrl(overrides?.telegram ?? process.env.NEXT_PUBLIC_TELEGRAM_CHANNEL_URL, 'telegram'),
  };
}

export function telegramShareUrl(text: string, url = 'https://gethirehunt.dev'): string {
  return `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
}

/**
 * Freshest real, open roles for today's post — sample/fulfilled excluded,
 * max 2 per company so one employer can't fill the whole message.
 */
export function pickDailyJobs(jobs: Job[], limit = 5): Job[] {
  const sorted = jobs
    .filter((j) => !j.isSample && !j.isFulfilled)
    .sort((a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime());
  const perCompany = new Map<string, number>();
  const picked: Job[] = [];
  for (const job of sorted) {
    if (picked.length >= limit) break;
    const key = job.company.trim().toLowerCase();
    const count = perCompany.get(key) ?? 0;
    if (count >= 2) continue;
    perCompany.set(key, count + 1);
    picked.push(job);
  }
  return picked;
}

export interface DailyShareOptions {
  dateLabel: string;
  siteUrl?: string;
}

/** WhatsApp/Telegram-ready daily post. Salary only when disclosed (never an estimate). */
export function buildDailyShareText(jobs: Job[], { dateLabel, siteUrl = 'https://gethirehunt.dev' }: DailyShareOptions): string {
  const lines = [`*HireHunt — Aaj ki fresher jobs (${dateLabel})*`, ''];
  if (jobs.length === 0) {
    lines.push('Aaj koi nayi listing share karne layak nahi mili. Saari open jobs yahan dekho:');
    lines.push(siteUrl);
    return lines.join('\n');
  }
  jobs.forEach((job, i) => {
    const disclosed = job.salaryRange && !job.salaryRange.predicted && !job.isSample;
    const salary = disclosed ? ` · ${formatSalary(job).label}` : '';
    lines.push(`${i + 1}. *${job.title}* — ${job.company}`);
    lines.push(`   ${job.location} · ${job.workMode}${salary}`);
    lines.push(`   ${siteUrl}/jobs/${job.slug}`);
  });
  lines.push(
    '',
    `Roz ki fresher jobs (har profession): ${siteUrl}`,
    `Koi job paise mange to pehle yahan check karo: ${siteUrl}/scam-checker`,
  );
  return lines.join('\n');
}
