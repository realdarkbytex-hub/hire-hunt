'use client';
import { useEffect, useState } from 'react';
import { Sparkles, Check } from 'lucide-react';
import { interviewQuestions } from '@/lib/phase5';
import { useRequireAuth } from '@/components/auth/useRequireAuth';

export function InterviewClient({ professions }: { professions: string[] }) {
  const [profession, setProfession] = useState(professions[0] ?? 'Software');
  const [questions, setQuestions] = useState<string[]>(() => interviewQuestions(professions[0] ?? 'Software'));
  const [source, setSource] = useState<'ai' | 'fallback'>('fallback');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const requireAuth = useRequireAuth();

  useEffect(() => {
    try { setDone(JSON.parse(localStorage.getItem('hirehunt_interview_done') ?? '{}')); } catch { /* ignore */ }
  }, []);
  const toggle = (q: string) => {
    const next = { ...done, [q]: !done[q] };
    setDone(next);
    try { localStorage.setItem('hirehunt_interview_done', JSON.stringify(next)); } catch { /* ignore */ }
  };
  const pick = (p: string) => { setProfession(p); setQuestions(interviewQuestions(p)); setSource('fallback'); };
  const generate = async () => {
    if (!requireAuth('interview')) return;
    setLoading(true);
    try {
      const r = await fetch('/api/ai/interview', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profession }),
      });
      const d = await r.json();
      if (Array.isArray(d.questions) && d.questions.length) {
        setQuestions(d.questions); setSource(d.source === 'ai' ? 'ai' : 'fallback');
      }
    } catch { /* keep fallback list */ } finally { setLoading(false); }
  };
  const doneCount = questions.filter((q) => done[q]).length;

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Profession">
        {professions.map((p) => (
          <button key={p} onClick={() => pick(p)} aria-pressed={p === profession}
            className={`min-h-[44px] px-4 rounded-full text-sm font-semibold border ${p === profession
              ? 'bg-[var(--color-primary-action)] text-[var(--color-on-primary-action)] border-[var(--color-primary-action)]'
              : 'bg-white border-[var(--color-border-strong)] hover:bg-[var(--color-surface-muted)]'}`}>{p}</button>
        ))}
      </div>
      <div className="mt-6 rounded-[16px] border border-[var(--color-border)] bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display font-bold text-lg">{profession} interview questions</h2>
          <span className="rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[12px] font-bold px-2.5 py-1">
            {source === 'ai' ? 'AI (NVIDIA)' : 'Curated list'}
          </span>
          <span className="text-[13px] text-[var(--color-ink-secondary)]">{doneCount}/{questions.length} practised</span>
          <button onClick={generate} disabled={loading}
            className="ml-auto min-h-[44px] px-4 rounded-[10px] bg-[var(--color-primary-action)] text-[var(--color-on-primary-action)] font-semibold inline-flex items-center gap-2 disabled:opacity-60 hover:bg-[var(--color-primary-action-hover)]">
            <Sparkles className="h-4 w-4" /> {loading ? 'Generating…' : 'Generate with AI'}
          </button>
        </div>
        <div className="mt-3 h-2 rounded-full bg-[var(--color-surface-muted)] overflow-hidden" aria-hidden="true">
          <div className="h-full bg-[var(--color-emerald-mid)] transition-all" style={{ width: `${questions.length ? (doneCount / questions.length) * 100 : 0}%` }} />
        </div>
        <ul className="mt-5 grid gap-2">
          {questions.map((q) => (
            <li key={q}>
              <button onClick={() => toggle(q)} aria-pressed={Boolean(done[q])}
                className="w-full min-h-[44px] text-left flex items-start gap-3 rounded-[10px] border border-[var(--color-border)] px-4 py-3 hover:bg-[var(--color-surface-muted)]">
                <span className={`mt-0.5 shrink-0 w-5 h-5 rounded-md border inline-flex items-center justify-center ${done[q] ? 'bg-[var(--color-primary-action)] text-[var(--color-on-primary-action)] border-[var(--color-primary-action)]' : 'border-[var(--color-border-strong)]'}`}>
                  {done[q] && <Check className="h-3.5 w-3.5" />}
                </span>
                <span className={`text-[15px] ${done[q] ? 'line-through text-[var(--color-ink-secondary)]' : ''}`}>{q}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="text-[12px] text-[var(--color-ink-secondary)] mt-4">Tick each question after practising your answer out loud. Progress saves on this device.</p>
      </div>
    </div>
  );
}
