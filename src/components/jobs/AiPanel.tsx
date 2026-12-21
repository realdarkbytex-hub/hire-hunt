'use client';
import { useMemo, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { Job } from '@/types/job';
import { useUserSkills } from '@/lib/user-skills';
import { buildSkillRoadmap } from '@/lib/ai-fallback';
import { professionCounts } from '@/lib/jobs/enrich';
import { AiJobAssistant } from './AiJobAssistant';

export function FitRing({ score, size = 44 }: { score: number; size?: number }) {
  const r = (size - 6) / 2, c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}
      role="img" aria-label={`AI fit score ${score} percent`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--color-emerald-pale)" strokeWidth="4" />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--color-emerald-mid)" strokeWidth="4"
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (score/100)*c} />
      </svg>
      <span className="absolute text-[11px] font-bold text-[var(--color-emerald-deep)] tabular-nums">{score}%</span>
    </span>
  );
}

export function AiPanel({ jobs, onSelectJob }: { jobs: Job[]; onSelectJob?: (j: Job) => void }) {
  const { skills, save } = useUserSkills();
  const [input, setInput] = useState('');
  const [target, setTarget] = useState('Software');
  const professions = useMemo(() => professionCounts(jobs, Infinity), [jobs]);
  const roadmap = useMemo(() => buildSkillRoadmap(jobs, target, skills), [jobs, target, skills]);
  const add = () => { if (input.trim()) { save([...skills, ...input.split(',')]); setInput(''); } };
  return (
    <section aria-label="AI fit and assistant" className="container-hh py-7">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="hh-glass-card rounded-[14px] p-5">
          <h2 className="font-display text-[18px] font-semibold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[var(--color-emerald-mid)]" /> Your AI Fit Score
          </h2>
          <p className="text-[13px] text-[var(--color-ink-secondary)] mt-1">Add your skills — every job card shows how well you fit, and what is missing.</p>
          <div className="flex gap-2 mt-3">
            <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()}
              placeholder="e.g. Python, Sales, Excel" aria-label="Your skills"
              className="flex-1 min-w-0 min-h-[44px] rounded-[10px] border border-[var(--color-border-strong)] px-3 text-[14px] bg-white/70 focus:outline-none focus:ring-2 focus:ring-[var(--color-emerald-mid)]" />
            <button onClick={add} className="min-h-[44px] px-4 rounded-[10px] bg-[var(--color-emerald-primary)] text-white font-semibold text-[14px] cursor-pointer">Add</button>
          </div>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {skills.map(s => (
              <button key={s} onClick={() => save(skills.filter(x => x !== s))} aria-label={`Remove ${s}`}
                className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-full bg-[var(--color-emerald-pale)] text-[12px] font-semibold text-[var(--color-emerald-deep)] cursor-pointer">
                {s}<X className="h-3 w-3" /></button>
            ))}
            {skills.length === 0 && <span className="text-[12px] text-[var(--color-ink-secondary)]">No skills yet — fit scores appear once you add some.</span>}
          </div>
          <h3 className="font-display text-[15px] font-semibold mt-5">Skill-gap roadmap</h3>
          <label className="text-[12px] text-[var(--color-ink-secondary)]">Target profession
            <select value={target} onChange={e => setTarget(e.target.value)} aria-label="Target profession"
              className="ml-2 min-h-[36px] rounded-[8px] border border-[var(--color-border-strong)] px-2 text-[13px] bg-white/80">
              {professions.map(p => <option key={p.label} value={p.label}>{p.label} ({p.count})</option>)}
            </select></label>
          <p className="text-[12px] text-[var(--color-ink-secondary)] mt-1">From {roadmap.roleCount} real {target} {roadmap.roleCount === 1 ? 'role' : 'roles'} in the catalog.</p>
          <ol className="mt-2 space-y-2">
            {roadmap.steps.map((s, i) => (
              <li key={s.skill} className="text-[13px]">
                <div className="flex justify-between"><span>{i+1}. {s.skill} {s.have ? '✓ have it' : ''}</span><span className="tabular-nums text-[var(--color-ink-secondary)]">{s.demand} {s.demand === 1 ? 'role' : 'roles'}</span></div>
                <div className="h-1.5 rounded bg-[var(--color-emerald-pale)] mt-1"><div className="h-full rounded bg-[var(--color-emerald-mid)]" style={{ width: `${roadmap.roleCount ? Math.round(s.demand/roadmap.roleCount*100) : 0}%` }} /></div>
              </li>))}
            {roadmap.steps.length === 0 && <li className="text-[13px] text-[var(--color-ink-secondary)]">No skill data for this profession yet.</li>}
          </ol>
        </div>
        <div className="hh-glass-card rounded-[14px] p-5 min-w-0">
          <h2 className="font-display text-[18px] font-semibold">Ask HireHunt AI</h2>
          <p className="text-[13px] text-[var(--color-ink-secondary)] mt-1 mb-3">Answers only from real jobs in the catalog — never invented listings.</p>
          <AiJobAssistant onSelectJob={onSelectJob} />
        </div>
      </div>
    </section>
  );
}
