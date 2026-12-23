'use client';

import { useMemo, useState } from 'react';
import { Check, Copy, MessageCircle, Send } from 'lucide-react';
import type { Job } from '@/types/job';
import { buildDailyShareText, pickDailyJobs, telegramShareUrl } from '@/lib/channels';
import { whatsappShareUrl } from '@/lib/prefs';
import { usePrefs } from '@/components/providers/AppPrefs';

export function ShareTodayClient({ jobs, dateLabel }: { jobs: Job[]; dateLabel: string }) {
  const { lang } = usePrefs(); const hi = lang === 'hi';
  const [count, setCount] = useState(5);
  const [copied, setCopied] = useState(false);
  const text = useMemo(
    () => buildDailyShareText(pickDailyJobs(jobs, count), { dateLabel }),
    [jobs, count, dateLabel],
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked (permissions/insecure context): select the text so
      // the user can copy manually instead of failing silently.
      const el = document.getElementById('daily-share-text') as HTMLTextAreaElement | null;
      el?.focus();
      el?.select();
    }
  };

  const btn =
    'inline-flex items-center gap-2 min-h-[44px] rounded-full px-4 py-2.5 text-sm font-semibold border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-emerald-mid)] hover:text-[var(--color-primary)] transition-colors';

  return (
    <section className="rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm" aria-label="Today's share text">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="share-count" className="text-sm font-semibold text-[var(--color-ink)]">{hi ? 'Kitni jobs?' : 'How many jobs?'}</label>
        <select
          id="share-count" value={count} onChange={(e) => setCount(Number(e.target.value))}
          className="min-h-[44px] rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-ink)]"
        >
          {[3, 5, 8].map((n) => <option key={n} value={n}>{n} jobs</option>)}
        </select>
        <span className="text-sm text-[var(--color-ink-secondary)]">
          {hi ? `${jobs.length} real open roles mein se sabse fresh chuni gayi hain (sample jobs kabhi share nahi hoti).` : `Freshest picks from ${jobs.length} real open roles (sample jobs are never shared).`}
        </span>
      </div>
      <label htmlFor="daily-share-text" className="sr-only">Daily jobs share text</label>
      <textarea
        id="daily-share-text" value={text} readOnly rows={Math.min(22, text.split('\n').length + 1)}
        className="mt-4 w-full rounded-[12px] border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 text-[14px] leading-relaxed text-[var(--color-ink)]"
      />
      <div className="mt-3 flex flex-wrap gap-2.5">
        <button
          type="button" onClick={copy}
          className="inline-flex items-center gap-2 min-h-[44px] rounded-full px-5 py-2.5 text-sm font-semibold bg-[var(--color-primary-action)] text-[var(--color-on-primary-action)] hover:bg-[var(--color-primary-action-hover)] transition-colors"
        >
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          {copied ? (hi ? 'Copy ho gaya!' : 'Copied!') : (hi ? 'Text copy karo' : 'Copy text')}
        </button>
        <a href={whatsappShareUrl(text)} target="_blank" rel="noopener noreferrer" className={btn}>
          <MessageCircle className="h-4 w-4" aria-hidden="true" />{hi ? ' WhatsApp par bhejo' : ' Send on WhatsApp'}
        </a>
        <a href={telegramShareUrl(text)} target="_blank" rel="noopener noreferrer" className={btn}>
          <Send className="h-4 w-4" aria-hidden="true" />{hi ? ' Telegram par bhejo' : ' Send on Telegram'}
        </a>
      </div>
      <p className="mt-3 text-[13px] text-[var(--color-ink-secondary)]">
        {hi ? 'Channel par post karne ke liye text copy karke apne WhatsApp/Telegram channel mein paste karo — share buttons kisi chat/group mein bhejne ke liye hain. Salary sirf tab dikhti hai jab company ne disclose ki ho.' : 'To post on a channel, copy the text and paste it into your WhatsApp/Telegram channel — the share buttons send to a chat or group. Salary shows only when the company disclosed it.'}
      </p>
    </section>
  );
}
