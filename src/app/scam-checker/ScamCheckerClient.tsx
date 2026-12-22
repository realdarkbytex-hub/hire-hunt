'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, ClipboardPaste, ShieldCheck, Trash2 } from 'lucide-react';
import { checkJobPost, MAX_SCAM_CHECK_CHARS, VERIFY_CHECKLIST, type ScamCheckResult, type SignalSeverity } from '@/lib/scam-checker';

const EXAMPLE =
  'Urgent hiring!! Data entry work from home, fresher chalega, earn ₹1 lakh per month. ' +
  'Seat confirm karne ke liye ₹2,500 registration fee UPI par bhejo. ' +
  'Aadhaar aur PAN card sirf WhatsApp par bhejo. Limited seats — aaj hi apply karo!';

const SEVERITY_STYLE: Record<SignalSeverity, string> = {
  high: 'bg-[var(--color-danger-soft)] text-[var(--color-danger)] border-[var(--color-danger-border)]',
  medium: 'bg-amber-50 text-amber-800 border-amber-200',
  low: 'bg-[var(--color-surface-muted)] text-[var(--color-ink-secondary)] border-[var(--color-border)]',
};

export function ScamCheckerClient() {
  const [text, setText] = useState('');
  const [result, setResult] = useState<ScamCheckResult | null>(null);
  const [ticked, setTicked] = useState<Set<number>>(new Set());
  const canCheck = text.trim().length >= 10;
  const headlineTone = useMemo(() => {
    if (!result || result.level === 'no-signals') return 'border-[var(--color-primary-border)] bg-[var(--color-primary-soft)]';
    if (result.level === 'several-signals') return 'border-[var(--color-danger-border)] bg-[var(--color-danger-soft)]';
    return 'border-amber-200 bg-amber-50';
  }, [result]);

  const run = () => { setResult(checkJobPost(text)); setTicked(new Set()); };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px] items-start">
      <section className="rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm" aria-label="Paste a job post">
        <label htmlFor="job-post-text" className="font-display font-bold text-base text-[var(--color-heading)]">
          Job post / message yahan paste karo
        </label>
        <p className="mt-1 text-sm text-[var(--color-ink-secondary)]">
          WhatsApp forward, Telegram post, email ya apply link — poora text paste karo. Check tumhare
          phone/browser mein hi hota hai; text kahin upload ya save nahi hota. Sign-in bhi nahi chahiye.
        </p>
        <textarea
          id="job-post-text"
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX_SCAM_CHECK_CHARS))}
          rows={9}
          placeholder="Example: “Hiring fresher… salary… apply on WhatsApp…” — poora message yahan daalo"
          className="mt-3 w-full rounded-[12px] border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 text-[15px] leading-relaxed text-[var(--color-ink)] placeholder:text-[var(--color-ink-secondary)]"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2.5">
          <button
            type="button" onClick={run} disabled={!canCheck}
            className="inline-flex items-center gap-2 min-h-[44px] rounded-full px-5 py-2.5 text-sm font-semibold bg-[var(--color-primary-action)] text-[var(--color-on-primary-action)] hover:bg-[var(--color-primary-action-hover)] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Risk signals check karo
          </button>
          <button
            type="button"
            onClick={() => { setText(EXAMPLE); setResult(null); }}
            className="inline-flex items-center gap-2 min-h-[44px] rounded-full px-4 py-2.5 text-sm font-semibold border border-[var(--color-border)] text-[var(--color-ink)] hover:border-[var(--color-emerald-mid)] transition-colors"
          >
            <ClipboardPaste className="h-4 w-4" aria-hidden="true" /> Ek example try karo
          </button>
          {text && (
            <button
              type="button" onClick={() => { setText(''); setResult(null); }}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-2 text-sm font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-danger)]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Clear
            </button>
          )}
          <span className="ml-auto text-xs text-[var(--color-ink-secondary)]" aria-live="polite">
            {text.length.toLocaleString('en-IN')} / {MAX_SCAM_CHECK_CHARS.toLocaleString('en-IN')}
          </span>
        </div>

        {result && (
          <div className="mt-5" aria-live="polite">
            <div className={`rounded-[12px] border p-4 ${headlineTone}`}>
              <p className="flex items-start gap-2 font-semibold text-[15px] text-[var(--color-ink)]">
                {result.level === 'no-signals'
                  ? <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--color-emerald-mid)]" aria-hidden="true" />
                  : <AlertTriangle className="h-5 w-5 shrink-0 text-[var(--color-danger)]" aria-hidden="true" />}
                {result.headline}
              </p>
              <p className="mt-1.5 text-[13px] text-[var(--color-ink-secondary)]">
                Yeh sirf risk signals hain — kisi post ko fake ya genuine declare karna is tool ka kaam nahi.
                Final faisla checklist se verify karke lo.
              </p>
            </div>
            {result.signals.length > 0 && (
              <ul className="mt-4 grid gap-3">
                {result.signals.map((s) => (
                  <li key={s.id} className="rounded-[12px] border border-[var(--color-border)] p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display font-semibold text-[15px] text-[var(--color-heading)]">{s.title}</h3>
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${SEVERITY_STYLE[s.severity]}`}>
                        {s.severity} signal
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-ink-secondary)]">{s.detail}</p>
                    <blockquote className="mt-2 rounded-[8px] bg-[var(--color-surface-muted)] px-3 py-2 text-[13px] text-[var(--color-ink)] break-words">
                      “{s.evidence}”
                    </blockquote>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <aside className="grid gap-6">
        <section className="rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm" aria-label="Verification checklist">
          <h2 className="font-display font-bold text-base text-[var(--color-heading)]">Apply karne se pehle checklist</h2>
          <ul className="mt-3 grid gap-2.5">
            {(result?.checklist ?? VERIFY_CHECKLIST).map((item, i) => (
              <li key={item}>
                <label className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--color-ink)] cursor-pointer">
                  <input
                    type="checkbox" checked={ticked.has(i)}
                    onChange={() => setTicked((prev) => {
                      const next = new Set(prev);
                      if (next.has(i)) next.delete(i); else next.add(i);
                      return next;
                    })}
                    className="mt-1 h-4 w-4 shrink-0"
                  />
                  <span className={ticked.has(i) ? 'line-through text-[var(--color-ink-secondary)]' : ''}>{item}</span>
                </label>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-5" aria-label="About this check">
          <h2 className="font-display font-bold text-base text-[var(--color-heading)]">Yeh check kaise kaam karta hai</h2>
          <ul className="mt-2 grid gap-1.5 text-sm leading-relaxed text-[var(--color-ink-secondary)]">
            <li>• Local rules only — fee ask, WhatsApp-only contact, unrealistic salary, company domain, urgency, documents.</li>
            <li>• Koi AI nahi, koi sign-in nahi, text device se bahar nahi jata.</li>
            <li>• Signal milna matlab “verify karo”, yeh matlab nahi ki post pakka galat hai. Signal na milna bhi guarantee nahi.</li>
          </ul>
          <p className="mt-3 text-sm text-[var(--color-ink)]">
            Paise mangne wali job mili? <Link href="/" className="font-semibold text-[var(--color-primary)] underline">HireHunt par real jobs dekho</Link> —
            yahan koi job ke paise nahi mangta.
          </p>
        </section>
      </aside>
    </div>
  );
}
