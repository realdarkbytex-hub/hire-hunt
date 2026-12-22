'use client';
import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { ArrowRight, Check, Copy, Share2 } from 'lucide-react';
import type { Application, Job } from '@/types/job';
import { APPLICATIONS_STORAGE_KEY, readStoredApplications } from '@/lib/jobs/saved-store';
import { jobShareText, jobShareUrl, markApplied, undoApplied, whatsappShareUrl } from '@/lib/prefs';
import { usePrefs } from '@/components/providers/AppPrefs';
import { useRequireAuth } from '@/components/auth/useRequireAuth';

function writeApps(apps: Application[]) {
  try { localStorage.setItem(APPLICATIONS_STORAGE_KEY, JSON.stringify(apps)); } catch { /* ignore */ }
}

/** Apply: external link always opens; tracking + undo toast ride along, never block. */
export function ApplyButton({ job, className, label }: { job: Job; className?: string; label?: string }) {
  const { status } = useSession();
  const requireAuth = useRequireAuth();
  const { tr } = usePrefs();
  const [toast, setToast] = useState<null | { previous: Application | null; serverId?: string }>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const onApply = () => {
    const { apps, previous, changed } = markApplied(readStoredApplications(), job);
    if (!changed) return;
    writeApps(apps);
    setToast({ previous });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 6000);
    if (status === 'authenticated') {
      fetch('/api/applications', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: job.id, jobSlug: job.slug, jobTitle: job.title, company: job.company, status: 'applied', notes: previous?.notes ?? '' }),
      }).then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d?.application?.id) setToast((cur) => (cur ? { ...cur, serverId: d.application.id } : cur)); })
        .catch(() => { /* local copy already saved */ });
    }
  };

  const undo = () => {
    if (!toast) return;
    writeApps(undoApplied(readStoredApplications(), job.id, toast.previous));
    if (toast.serverId) {
      const prev = toast.previous;
      if (prev) {
        fetch(`/api/applications/${encodeURIComponent(toast.serverId)}`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: prev.status, notes: prev.notes }),
        }).catch(() => {});
      } else {
        fetch(`/api/applications/${encodeURIComponent(toast.serverId)}`, { method: 'DELETE' }).catch(() => {});
      }
    }
    setToast(null);
  };

  return (
    <>
      <a href={job.applyUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => { if (!requireAuth('apply')) { e.preventDefault(); return; } onApply(); }}
        className={className ?? 'hh-apply-cta inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 rounded-[10px] text-[13.5px] font-semibold text-[var(--color-on-primary-action)] motion-safe:hover:-translate-y-px motion-safe:hover:scale-[1.02] active:scale-[0.97] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-emerald-mid)] focus-visible:ring-offset-2'}>
        <span>{label ?? tr('apply')}</span>
        <ArrowRight className="hh-apply-arrow h-4 w-4 shrink-0" aria-hidden="true" />
      </a>
      {toast && (
        <span role="status" className="hh-toast-in fixed left-1/2 bottom-20 md:bottom-6 z-50 -translate-x-1/2 flex items-center gap-3 rounded-[10px] bg-[var(--color-emerald-base)] text-white pl-4 pr-2 py-2 text-[13px] font-medium shadow-lg border border-[var(--color-emerald-mint)]/40 max-w-[92vw]">
          <Check className="h-4 w-4 text-[var(--color-emerald-mint)] shrink-0" aria-hidden="true" />
          Tracker mein Applied add ho gaya
          <button type="button" onClick={undo} className="min-h-[44px] px-3 rounded-[8px] font-semibold text-[var(--color-emerald-mint)] hover:bg-white/10 cursor-pointer">Undo</button>
        </span>
      )}
    </>
  );
}

/** Share: native sheet where available, else WhatsApp + copy link. */
export function ShareButton({ job }: { job: Job }) {
  const { tr } = usePrefs();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = jobShareUrl(job.slug, typeof window !== 'undefined' ? window.location.origin : undefined);
  const text = jobShareText(job, url);

  const native = async () => {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try { await navigator.share({ title: `${job.title} at ${job.company}`, text, url }); return; }
      catch { /* user cancelled / unsupported — fall through to menu */ }
    }
    setOpen((v) => !v);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
  };

  return (
    <span className="relative inline-flex" onClick={(e) => e.stopPropagation()}>
      <button type="button" onClick={native} aria-haspopup="menu" aria-expanded={open}
        aria-label={`${tr('share')}: ${job.title}`}
        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-[10px] text-[13px] font-medium border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-emerald-mid)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-emerald-mid)]">
        <Share2 className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">{tr('share')}</span>
      </button>
      {open && (
        <span role="menu" className="absolute right-0 bottom-[calc(100%+8px)] z-30 w-52 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-lg p-1.5 flex flex-col">
          <a role="menuitem" href={whatsappShareUrl(text)} target="_blank" rel="noopener noreferrer"
            className="flex items-center min-h-[44px] px-3 rounded-[8px] text-[14px] font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)]">
            WhatsApp par bhejo
          </a>
          <button type="button" role="menuitem" onClick={copy}
            className="flex items-center gap-2 min-h-[44px] px-3 rounded-[8px] text-[14px] font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)] cursor-pointer text-left">
            {copied ? <Check className="h-4 w-4 text-[var(--color-emerald-mid)]" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            {copied ? 'Link copy ho gaya' : 'Copy link'}
          </button>
        </span>
      )}
    </span>
  );
}
