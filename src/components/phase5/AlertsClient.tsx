'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Bell, Plus, Trash2 } from 'lucide-react';
import type { Job } from '@/types/job';
import { ALERTS_KEY, parseAlerts, newJobsForAlert, alertMatchesJob, type JobAlert } from '@/lib/phase5';
import { JobMiniList } from './JobMiniList';

export function loadAlerts(): JobAlert[] {
  try { return parseAlerts(localStorage.getItem(ALERTS_KEY)); } catch { return []; }
}
export function saveAlerts(alerts: JobAlert[]) {
  try { localStorage.setItem(ALERTS_KEY, JSON.stringify(alerts)); } catch { /* ignore */ }
  window.dispatchEvent(new Event('hirehunt-alerts'));
}

export function AlertsClient({ jobs, professions, cities }: { jobs: Job[]; professions: string[]; cities: string[] }) {
  const [alerts, setAlerts] = useState<JobAlert[]>([]);
  const [profession, setProfession] = useState(professions[0] ?? 'All');
  const [city, setCity] = useState('All India');
  const [level, setLevel] = useState('all');

  useEffect(() => {
    setAlerts(loadAlerts());
    // Signed-in: merge server saved-searches as alerts (best effort).
    fetch('/api/saved-searches').then((r) => (r.ok ? r.json() : null)).then((d) => {
      const rows = d?.savedSearches ?? [];
      if (!rows.length) return;
      setAlerts((prev) => {
        const merged = [...prev];
        for (const row of rows) {
          const id = `srv-${row.id}`;
          if (!merged.some((a) => a.id === id)) {
            merged.push({ id, profession: row.category || 'All', city: row.location || 'All India', level: 'all', createdAt: row.createdAt });
          }
        }
        saveAlerts(merged);
        return merged;
      });
    }).catch(() => {});
  }, []);

  const create = () => {
    const alert: JobAlert = { id: `a-${Date.now()}`, profession, city, level, createdAt: new Date().toISOString() };
    const next = [alert, ...alerts];
    setAlerts(next); saveAlerts(next);
    // DB save when signed in (saved-searches); guest stays local.
    fetch('/api/saved-searches', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: profession === 'All' ? undefined : profession, location: city === 'All India' ? undefined : city }),
    }).catch(() => {});
  };
  const remove = (id: string) => { const next = alerts.filter((a) => a.id !== id); setAlerts(next); saveAlerts(next); };
  const selectCls = 'min-h-[44px] rounded-[10px] border border-[var(--color-border-strong)] bg-white px-3 text-sm w-full';

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr] items-start">
      <section className="rounded-[16px] border border-[var(--color-border)] bg-white p-5 shadow-sm" aria-label="Create job alert">
        <h2 className="font-display font-bold text-lg flex items-center gap-2"><Bell className="h-5 w-5 text-[var(--color-primary)]" /> New alert</h2>
        <p className="text-[13px] text-[var(--color-ink-secondary)] mt-1">In-app alerts for now — email alerts are coming later. We will never charge you for a job.</p>
        <div className="grid gap-3 mt-4">
          <label className="text-[13px] font-semibold">Profession
            <select className={selectCls} value={profession} onChange={(e) => setProfession(e.target.value)}>
              <option>All</option>{professions.map((p) => <option key={p}>{p}</option>)}
            </select></label>
          <label className="text-[13px] font-semibold">City
            <select className={selectCls} value={city} onChange={(e) => setCity(e.target.value)}>
              <option>All India</option><option>Remote India</option>{cities.map((c) => <option key={c}>{c}</option>)}
            </select></label>
          <label className="text-[13px] font-semibold">Level
            <select className={selectCls} value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="all">Any level</option><option value="internship">Internship</option>
              <option value="fresher">Fresher</option><option value="junior">Junior (1–2 yrs)</option>
            </select></label>
          <button onClick={create} className="min-h-[44px] rounded-[10px] bg-[var(--color-primary)] text-white font-semibold inline-flex items-center justify-center gap-2 hover:bg-[var(--color-primary-hover)]">
            <Plus className="h-4 w-4" /> Create alert
          </button>
          <p className="text-[12px] text-[var(--color-ink-secondary)]">
            {jobs.filter((j) => alertMatchesJob({ profession, city, level }, j)).length} roles match right now.
          </p>
        </div>
      </section>

      <section aria-label="Your alerts" className="grid gap-5">
        {alerts.length === 0 && (
          <div className="rounded-[16px] border border-dashed border-[var(--color-border-strong)] bg-white/60 p-10 text-center text-sm text-[var(--color-ink-secondary)]">
            No alerts yet. Create one and new matching jobs will show here.
          </div>
        )}
        {alerts.map((alert) => {
          const fresh = newJobsForAlert(alert, jobs);
          const matching = jobs.filter((j) => alertMatchesJob(alert, j));
          return (
            <article key={alert.id} className="rounded-[16px] border border-[var(--color-border)] bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display font-bold">{alert.profession} · {alert.city}{alert.level !== 'all' ? ` · ${alert.level}` : ''}</h3>
                <span className="rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[12px] font-bold px-2.5 py-1">
                  {fresh.length} new since {new Date(alert.createdAt).toLocaleDateString('en-IN')}
                </span>
                <button onClick={() => remove(alert.id)} aria-label="Delete alert" className="ml-auto min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[8px] hover:bg-[var(--color-surface-muted)]">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4">
                <JobMiniList jobs={(fresh.length ? fresh : matching).slice(0, 6)}
                  empty="No matching open roles yet — check back after the daily refresh." />
              </div>
              {!fresh.length && matching.length > 0 && (
                <p className="text-[12px] text-[var(--color-ink-secondary)] mt-2">Showing current matches; nothing new since this alert was created.</p>
              )}
              <Link href="/" className="text-[13px] font-semibold text-[var(--color-primary)] hover:underline inline-flex min-h-[44px] items-center">Browse all jobs →</Link>
            </article>
          );
        })}
      </section>
    </div>
  );
}
