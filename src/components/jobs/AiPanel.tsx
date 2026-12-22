'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Plus, Search, Sparkles, Target, X } from 'lucide-react';
import type { Job } from '@/types/job';
import { useUserSkills } from '@/lib/user-skills';
import { buildSkillRoadmap, computeKeywordFitScore } from '@/lib/ai-fallback';
import { professionCounts } from '@/lib/jobs/enrich';
import { AiJobAssistant } from './AiJobAssistant';
import { useCountUp } from '@/lib/motion';
import { useRequireAuth } from '@/components/auth/useRequireAuth';

export function FitRing({ score, size = 44 }: { score: number; size?: number }) {
  const stroke = size >= 120 ? 10 : 4;
  const r = (size - stroke * 2) / 2, c = 2 * Math.PI * r;
  // Count-up (~800ms easeOutQuart, tabular-nums); aria-label keeps the true
  // score, and the displayed value always lands exactly on it.
  const shown = useCountUp(Math.max(0, Math.min(100, score)));
  const clamped = shown;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}
      role="img" aria-label={`AI fit score ${score} percent`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-primary-soft)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-primary)" strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (clamped / 100) * c} />
      </svg>
      <span className={`absolute font-display font-bold text-[var(--color-ink)] tabular-nums ${size >= 120 ? 'text-[34px]' : 'text-[11px]'}`}>{shown}%</span>
    </span>
  );
}

const cardCls = 'rounded-[18px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)]';

export function AiPanel({ jobs, onSelectJob }: { jobs: Job[]; onSelectJob?: (j: Job) => void }) {
  const { skills, save } = useUserSkills();
  const requireAuth = useRequireAuth();
  const [input, setInput] = useState('');
  const professions = useMemo(() => professionCounts(jobs, Infinity), [jobs]);
  const [targetChoice, setTarget] = useState<string | null>(null);
  const target = targetChoice ?? professions.find(p => p.label !== 'Other')?.label ?? 'Software';
  const roadmap = useMemo(() => buildSkillRoadmap(jobs, target, skills), [jobs, target, skills]);

  const fitStats = useMemo(() => {
    if (!skills.length || !jobs.length) return null;
    const scores = jobs.map(j => computeKeywordFitScore(j, { education: '', skills }).fitScore);
    const best = Math.max(...scores);
    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const strong = scores.filter(s => s >= 60).length;
    return { best, avg, strong };
  }, [jobs, skills]);

  const missing = roadmap.steps.filter(s => !s.have).slice(0, 4);
  const doneSteps = roadmap.steps.filter(s => s.have).length;
  const progress = roadmap.steps.length ? Math.round((doneSteps / roadmap.steps.length) * 100) : 0;

  const add = (raw: string) => {
    if (!requireAuth('ai')) return;
    const parts = raw.split(',').map(s => s.trim()).filter(Boolean);
    if (parts.length) save([...skills, ...parts]);
  };
  const submit = () => { add(input); setInput(''); };

  return (
    <section id="ai" aria-label="AI fit and assistant" className="container-hh py-8">
      <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* 1 — Fit */}
        <div className={`${cardCls} flex min-w-0 flex-col p-5 sm:p-6`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[20px] font-bold leading-tight text-[var(--color-emerald-deep)]">Your AI Fit Score</h2>
              <p className="mt-1 text-[13px] text-[var(--color-ink-secondary)]">
                {skills.length
                  ? `Across ${jobs.length} real roles in the catalog`
                  : 'Add your skills to see how you fit real roles'}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--color-emerald-pale)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-emerald-deep)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Live catalog
            </span>
          </div>

          <h3 className="mt-5 text-[13px] font-semibold text-[var(--color-ink)]">Your skills</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {skills.map(s => (
              <button key={s} type="button" onClick={() => save(skills.filter(x => x !== s))} aria-label={`Remove ${s}`}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-emerald-pale)]/60 px-3 text-[13px] font-medium text-[var(--color-emerald-deep)] transition-colors hover:bg-[var(--color-emerald-pale)]">
                {s}<X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ))}
            {skills.length === 0 && (
              <span className="text-[13px] text-[var(--color-ink-secondary)]">No skills yet — try React, Excel, Communication…</span>
            )}
          </div>
          <div className="mt-3 flex gap-2">
            <input value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submit()}
              placeholder="Add skill…" aria-label="Add your skills"
              className="min-h-[44px] min-w-0 flex-1 rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] px-3.5 text-[14px] placeholder:text-[var(--color-ink-secondary)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--color-emerald-mid)]" />
            <button type="button" onClick={submit} aria-label="Add skills"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[10px] bg-[var(--color-primary-action)] px-4 text-[14px] font-semibold text-[var(--color-on-primary-action)] transition-colors hover:bg-[var(--color-primary-action-hover)]">
              <Plus className="h-4 w-4" aria-hidden="true" /><span className="ml-1 hidden sm:inline">Add</span>
            </button>
          </div>

          {fitStats ? (
            <>
              <div className="mt-6 flex flex-wrap items-center gap-5">
                <FitRing score={fitStats.best} size={148} />
                <div className="min-w-[180px] flex-1">
                  <p className="text-[15px] font-semibold text-[var(--color-ink)]">
                    {fitStats.best >= 70 ? 'Strong match available' : fitStats.best >= 50 ? 'Good matches in the catalog' : 'Keep building — matches will improve'}
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-[var(--color-ink-secondary)]">
                    Best fit {fitStats.best}% · average {fitStats.avg}% across {jobs.length} roles.
                    {fitStats.strong > 0 && ` ${fitStats.strong} ${fitStats.strong === 1 ? 'role' : 'roles'} at 60%+ fit.`}
                  </p>
                  {missing.length > 0 && (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-emerald-pale)] px-2.5 py-1 text-[12px] font-medium text-[var(--color-emerald-deep)]">
                      <Target className="h-3.5 w-3.5" aria-hidden="true" />
                      Learn {missing[0].skill} to unlock more {target} roles
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 space-y-3.5 border-t border-[var(--color-border)] pt-5">
                {roadmap.steps.slice(0, 4).map(s => {
                  const maxDemand = Math.max(...roadmap.steps.slice(0, 4).map(x => x.demand), 1);
                  const pct = Math.round((s.demand / maxDemand) * 100);
                  return (
                    <div key={s.skill} className="flex items-center gap-3 text-[13px]">
                      <span className="w-28 shrink-0 truncate font-medium text-[var(--color-ink)]">{s.skill}</span>
                      <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--color-emerald-pale)]">
                        <span className="block h-full rounded-full bg-[var(--color-emerald-mid)] transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${Math.max(pct, 3)}%` }} />
                      </span>
                      <span className="w-16 shrink-0 text-right tabular-nums text-[var(--color-ink-secondary)]">{s.demand} {s.demand === 1 ? 'role' : 'roles'}</span>
                    </div>
                  );
                })}
                <p className="text-[12px] text-[var(--color-ink-secondary)]">Skill demand in {roadmap.roleCount} real {target} roles</p>
              </div>

              {missing.length > 0 && (
                <div className="mt-5 border-t border-[var(--color-border)] pt-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-[13px] font-semibold text-[var(--color-ink)]">Missing skills</h3>
                    <span className="text-[12px] text-[var(--color-ink-secondary)]">Tap to add when you learn it</span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {missing.map(s => (
                      <button key={s.skill} type="button" onClick={() => add(s.skill)} aria-label={`Add ${s.skill} to my skills`}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 text-[13px] font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-emerald-pale)]/60">
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />{s.skill}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="mt-5 flex items-center gap-4 rounded-[14px] border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg)] px-4 py-3.5">
              <FitRing score={0} size={56} />
              <p className="text-[13px] leading-relaxed text-[var(--color-ink-secondary)]">
                Add 2–3 skills above and every job card will show your fit score, matched skills and what is missing.
              </p>
            </div>
          )}
        </div>

        {/* 2 — Assistant */}
        <div className={`${cardCls} min-w-0 overflow-hidden`}>
          <AiJobAssistant onSelectJob={onSelectJob} />
        </div>
      </div>

      {/* 3 — Roadmap */}
      <div className={`${cardCls} mt-5 p-5 sm:p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[18px] font-bold leading-tight text-[var(--color-emerald-deep)]">Skill-Gap Roadmap</h2>
            <p className="mt-0.5 text-[13px] text-[var(--color-ink-secondary)]">
              From {roadmap.roleCount} real {target} {roadmap.roleCount === 1 ? 'role' : 'roles'} in the catalog
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-[13px] text-[var(--color-ink-secondary)]">
              Target
              <select value={target} onChange={e => setTarget(e.target.value)} aria-label="Target profession"
                className="min-h-[44px] cursor-pointer rounded-[10px] border border-[var(--color-border-strong)] bg-white px-2.5 text-[13px] font-medium text-[var(--color-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-emerald-mid)]">
                {professions.map(p => <option key={p.label} value={p.label}>{p.label} ({p.count})</option>)}
              </select>
            </label>
            <div className="flex items-center gap-2 text-[13px] text-[var(--color-ink-secondary)]">
              <span>Progress</span>
              <span className="font-display text-[16px] font-bold tabular-nums text-[var(--color-emerald-deep)]">{progress}%</span>
              <span className="h-2 w-24 overflow-hidden rounded-full bg-[var(--color-emerald-pale)]" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Roadmap progress">
                <span className="block h-full rounded-full bg-[var(--color-emerald-mid)] transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
              </span>
            </div>
          </div>
        </div>

        {roadmap.steps.length > 0 ? (
          <ol className="mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 lg:grid lg:snap-none lg:grid-cols-4 lg:overflow-visible">
            {roadmap.steps.slice(0, 4).map((s, i) => (
              <li key={s.skill}
                className={`relative min-w-[220px] flex-1 snap-start rounded-[14px] border p-4 lg:min-w-0 ${s.have
                  ? 'border-[var(--color-emerald-mid)]/40 bg-[var(--color-emerald-pale)]/50'
                  : 'border-[var(--color-border)] bg-white'}`}>
                <div className="flex items-center gap-2.5">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${s.have
                    ? 'bg-[var(--color-primary-action)] text-[var(--color-on-primary-action)]'
                    : 'border border-[var(--color-border-strong)] text-[var(--color-emerald-deep)]'}`}>
                    {s.have ? <Check className="h-4 w-4" aria-hidden="true" /> : i + 1}
                  </span>
                  <span className="text-[12px] font-medium text-[var(--color-ink-secondary)]">Step {i + 1}</span>
                </div>
                <h3 className="mt-2.5 font-display text-[15px] font-semibold leading-snug text-[var(--color-ink)]">{s.skill}</h3>
                <p className="mt-1 text-[12px] leading-relaxed text-[var(--color-ink-secondary)]">
                  Asked in {s.demand} of {roadmap.roleCount} {target} roles
                </p>
                <p className={`mt-2.5 text-[12px] font-semibold ${s.have ? 'text-[var(--color-emerald-primary)]' : 'text-[var(--color-ink-secondary)]'}`}>
                  {s.have ? 'You have this' : 'Not started'}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {!s.have && (
                    <button type="button" onClick={() => add(s.skill)} aria-label={`Add ${s.skill} to my skills`}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 text-[12px] font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-emerald-pale)]/60">
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />Add skill
                    </button>
                  )}
                  <Link href={`/?q=${encodeURIComponent(s.skill)}`} aria-label={`Search jobs asking for ${s.skill}`}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 text-[12px] font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-emerald-pale)]/60">
                    <Search className="h-3.5 w-3.5" aria-hidden="true" />Jobs with {s.skill}
                  </Link>
                </div>
                {i < Math.min(roadmap.steps.length, 4) - 1 && (
                  <span aria-hidden="true" className="absolute -right-[18px] top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--color-border)] bg-white text-[var(--color-emerald-mid)] lg:flex">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-[13px] text-[var(--color-ink-secondary)]">No skill data for this profession yet.</p>
        )}
      </div>
    </section>
  );
}
