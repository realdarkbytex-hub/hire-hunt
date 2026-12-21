'use client';

import { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Send,
  X,
  ArrowRight,
  MapPin,
  RotateCcw,
  MessageSquare,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { Job } from '@/types/job';
import type { AiAssistantResult } from '@/lib/ai-fallback';
import { readUserSkills } from '@/lib/user-skills';
import { getExperienceLabel, getWorkModeLabel } from '@/lib/utils';

export interface AssistantChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  source?: 'ai' | 'fallback';
  jobs?: Job[];
  reasons?: Record<string, string>;
}

interface AiJobAssistantProps {
  onSelectJob?: (job: Job) => void;
  turns?: AssistantChatTurn[];
  onTurnsChange?: React.Dispatch<React.SetStateAction<AssistantChatTurn[]>>;
  variant?: 'workspace' | 'drawer';
  onCloseDrawer?: () => void;
}

const SAMPLE_PROMPTS = [
  'Remote sales jobs for fresher',
  'Healthcare jobs in Bengaluru',
  'Finance internships in Delhi',
];

const INITIAL_WELCOME_TURN: AssistantChatTurn = {
  id: 'welcome-turn',
  role: 'assistant',
  content:
    'Ask me for roles by skill, city, or experience level. I only recommend roles currently in the HireHunt catalog.',
  jobs: [],
};

function companyInitials(company: string): string {
  const words = company.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return 'HH';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function salaryLabel(job: Job): string | null {
  const s = job.salaryRange;
  if (!s || (!s.min && !s.max)) return null;
  const intern = job.experienceLevel === 'internship' || /intern/i.test(job.title);
  const fmt = (v: number) => {
    if (!intern && v >= 100000) {
      const lpa = v / 100000;
      return `${Number.isInteger(lpa) ? lpa : lpa.toFixed(1)}L`;
    }
    return v >= 1000 ? `${Math.round(v / 1000)}k` : v.toLocaleString('en-IN');
  };
  const unit = intern ? '/mo' : '/yr';
  const range = s.min && s.max && s.min !== s.max
    ? `₹${fmt(s.min)}–${fmt(s.max)} ${unit}`
    : s.min ? `₹${fmt(s.min)}+ ${unit}` : `Up to ₹${fmt(s.max)} ${unit}`;
  return s.predicted || job.isSample ? `Est. ${range}` : range;
}

function SourceBadge({ source }: { source: 'ai' | 'fallback' }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${source === 'ai'
      ? 'bg-[var(--color-emerald-primary)] text-white'
      : 'bg-[var(--color-emerald-pale)] text-[var(--color-emerald-deep)]'}`}>
      <Sparkles className="h-3 w-3" aria-hidden="true" />
      {source === 'ai' ? 'AI · NVIDIA' : 'Keyword'}
    </span>
  );
}

function AssistantJobCard({ job, reason, onSelectJob }: { job: Job; reason?: string; onSelectJob?: (j: Job) => void }) {
  const salary = salaryLabel(job);
  return (
    <div className="rounded-[14px] border border-[var(--color-border)] bg-white p-3.5 shadow-[0_1px_4px_rgba(7,29,22,0.04)]">
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--color-emerald-deep)] font-display text-[13px] font-bold text-[var(--color-emerald-pale)]">
          {companyInitials(job.company)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[14px] font-semibold leading-snug text-[var(--color-ink)]">{job.title}</p>
          <p className="mt-0.5 truncate text-[13px] text-[var(--color-ink-secondary)]">{job.company}</p>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[var(--color-ink-secondary)]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />{job.location}
            </span>
            <span>{getWorkModeLabel(job.workMode)}</span>
            <span>{getExperienceLabel(job.experienceLevel)}</span>
          </p>
          {reason && <p className="mt-2 text-[12px] leading-relaxed text-[var(--color-emerald-primary)]">{reason}</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3">
        <span className="text-[13px] font-semibold tabular-nums text-[var(--color-ink)]">
          {salary ?? <span className="font-normal text-[var(--color-ink-secondary)]">Salary not disclosed</span>}
        </span>
        <span className="flex items-center gap-2">
          {onSelectJob && (
            <button type="button" onClick={() => onSelectJob(job)}
              className="inline-flex min-h-[44px] cursor-pointer items-center rounded-[10px] border border-[var(--color-border-strong)] px-3.5 text-[13px] font-semibold text-[var(--color-emerald-deep)] transition-colors hover:bg-[var(--color-emerald-pale)]/60">
              Preview
            </button>
          )}
          {job.applyUrl ? (
            <a href={job.applyUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[var(--color-emerald-primary)] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-emerald-mid)]">
              Apply<ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          ) : (
            <Link href={`/jobs/${job.slug}`}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[var(--color-emerald-primary)] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-emerald-mid)]">
              View<ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </span>
      </div>
    </div>
  );
}

export function AiJobAssistant({
  onSelectJob,
  turns: controlledTurns,
  onTurnsChange,
  variant = 'workspace',
  onCloseDrawer,
}: AiJobAssistantProps) {
  const prefersReducedMotion = useReducedMotion();
  const [internalTurns, setInternalTurns] = useState<AssistantChatTurn[]>([
    INITIAL_WELCOME_TURN,
  ]);
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const turns = controlledTurns ?? internalTurns;
  const setTurns = onTurnsChange ?? setInternalTurns;
  const lastSource = [...turns].reverse().find(t => t.source)?.source;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView?.({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'nearest' });
  }, [turns.length, isLoading, prefersReducedMotion]);

  const runAssistantQuery = async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (!trimmed || isLoading) return;

    setTurns(prev => [...prev, { id: `user-${Date.now()}`, role: 'user', content: trimmed }]);
    setQuery('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed, ...(readUserSkills().length ? { profile: { skills: readUserSkills() } } : {}) }),
      });

      if (!res.ok) {
        setTurns(prev => [...prev, {
          id: `bot-${Date.now()}`, role: 'assistant',
          content: 'No matching jobs found', source: 'fallback', jobs: [],
        }]);
        return;
      }

      const data = (await res.json()) as AiAssistantResult;
      setTurns(prev => [...prev, {
        id: `bot-${Date.now()}`, role: 'assistant',
        content: data.message || 'No matching jobs found',
        source: data.source ?? 'fallback',
        jobs: Array.isArray(data.jobs) ? data.jobs : [],
        reasons: data.reasons,
      }]);
    } catch {
      setTurns(prev => [...prev, {
        id: `bot-${Date.now()}`, role: 'assistant',
        content: 'No matching jobs found', source: 'fallback', jobs: [],
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAssistantQuery(query);
  };

  const isDrawer = variant === 'drawer';

  return (
    <div className={`flex flex-col bg-white text-left ${isDrawer
      ? 'h-full rounded-[18px] border border-[var(--color-border)] shadow-[0_18px_40px_rgba(7,29,22,0.16)]'
      : 'h-full min-h-[440px]'}`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border)] px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[var(--color-emerald-deep)] text-[var(--color-emerald-mint)]">
            <Sparkles className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-[17px] font-bold leading-tight text-[var(--color-emerald-deep)]">HireHunt AI</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[var(--color-ink-secondary)]">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[var(--color-emerald-mid)]" />
              Answers only from real catalog jobs
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {lastSource && <SourceBadge source={lastSource} />}
          {turns.length > 1 && (
            <button type="button" onClick={() => setTurns([INITIAL_WELCOME_TURN])} aria-label="Reset conversation"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[10px] px-2.5 text-[12px] font-medium text-[var(--color-ink-secondary)] transition-colors hover:bg-[var(--color-emerald-pale)]/60 hover:text-[var(--color-emerald-deep)]">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />Clear
            </button>
          )}
          {onCloseDrawer && (
            <button type="button" onClick={onCloseDrawer} aria-label="Close AI assistant"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[10px] text-[var(--color-ink-secondary)] transition-colors hover:bg-[var(--color-emerald-pale)]/60">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className={`min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4 ${isDrawer ? '' : 'max-h-[400px]'}`} aria-live="polite">
        <AnimatePresence initial={false}>
          {turns.map(turn => (
            <motion.div key={turn.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}>
              {turn.role === 'user' ? (
                <div className="flex justify-end">
                  <p className="max-w-[85%] rounded-[16px] rounded-br-[4px] bg-[var(--color-emerald-deep)] px-4 py-2.5 text-[14px] leading-relaxed text-white">
                    {turn.content}
                  </p>
                </div>
              ) : (
                <div className="flex items-start gap-2.5">
                  <span aria-hidden="true" className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-emerald-deep)] text-[var(--color-emerald-mint)]">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    {turn.source && <div className="mb-1.5"><SourceBadge source={turn.source} /></div>}
                    <p className="text-[14px] leading-relaxed text-[var(--color-ink)]">{turn.content}</p>
                    {turn.id === 'welcome-turn' && turns.length === 1 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {SAMPLE_PROMPTS.map(prompt => (
                          <button key={prompt} type="button" onClick={() => void runAssistantQuery(prompt)} disabled={isLoading}
                            className="inline-flex min-h-[40px] cursor-pointer items-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 text-[12.5px] font-medium text-[var(--color-emerald-deep)] transition-colors hover:bg-[var(--color-emerald-pale)]/60 disabled:opacity-50">
                            {prompt}
                          </button>
                        ))}
                      </div>
                    )}
                    {turn.jobs && turn.jobs.length > 0 && (
                      <div className="mt-3 space-y-2.5">
                        {turn.jobs.map(job => (
                          <AssistantJobCard key={job.id} job={job} reason={turn.reasons?.[job.id]} onSelectJob={onSelectJob} />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {isLoading && (
          <div className="flex items-start gap-2.5" aria-label="AI assistant thinking">
            <span aria-hidden="true" className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-emerald-deep)] text-[var(--color-emerald-mint)]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1 space-y-2.5 pt-1">
              <span className="flex items-center gap-1.5" aria-hidden="true">
                {[0, 1, 2].map(i => (
                  <span key={i} className="h-2 w-2 rounded-full bg-[var(--color-emerald-mid)] motion-safe:animate-bounce" style={{ animationDelay: `${i * 160}ms` }} />
                ))}
                <span className="ml-1 text-[13px] text-[var(--color-ink-secondary)]">Finding real matches…</span>
              </span>
              <div aria-hidden="true" className="space-y-2 motion-safe:animate-pulse">
                <div className="h-3.5 w-2/3 rounded bg-[var(--color-emerald-pale)]" />
                <div className="h-[76px] w-full rounded-[14px] border border-[var(--color-border)] bg-[var(--color-bg)]" />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested prompts + composer */}
      <div className="border-t border-[var(--color-border)] px-5 pb-5 pt-3.5">
        <p className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--color-ink-secondary)]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />Suggested prompts
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {SAMPLE_PROMPTS.map(prompt => (
            <button key={prompt} type="button" onClick={() => void runAssistantQuery(prompt)} disabled={isLoading}
              className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-[var(--color-border-strong)] bg-white px-3.5 text-[13px] font-medium text-[var(--color-emerald-deep)] transition-colors hover:bg-[var(--color-emerald-pale)]/60 disabled:cursor-not-allowed disabled:opacity-50">
              {prompt}
            </button>
          ))}
        </div>
        <form onSubmit={handleSubmit} className="mt-3.5 flex items-center gap-2">
          <input type="text" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Ask HireHunt AI anything…" aria-label="Ask AI to find jobs"
            className="min-h-[48px] min-w-0 flex-1 rounded-full border border-[var(--color-border-strong)] bg-white px-4.5 text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-secondary)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--color-emerald-mid)]" />
          <button type="submit" disabled={isLoading || !query.trim()} aria-label="Send question"
            className="inline-flex h-[48px] w-[48px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--color-emerald-primary)] text-white transition-colors hover:bg-[var(--color-emerald-mid)] disabled:cursor-not-allowed disabled:opacity-40">
            <Send className="h-5 w-5" aria-hidden="true" />
          </button>
        </form>
        <p className="mt-2.5 text-[11px] text-[var(--color-ink-secondary)]">
          HireHunt AI can make mistakes. Verify important details on the job page.
        </p>
      </div>
    </div>
  );
}

interface AiChatbotDrawerProps {
  isOpen: boolean;
  onToggle: () => void;
  turns: AssistantChatTurn[];
  onTurnsChange: React.Dispatch<React.SetStateAction<AssistantChatTurn[]>>;
  onSelectJob?: (job: Job) => void;
}

/**
 * Persistent floating launcher + slide-in panel accessible from anywhere on the home page.
 */
export function AiChatbotFloatingWidget({
  isOpen,
  onToggle,
  turns,
  onTurnsChange,
  onSelectJob,
}: AiChatbotDrawerProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="h-[min(560px,calc(100dvh-110px))] w-[min(92vw,420px)]"
          >
            <AiJobAssistant
              variant="drawer"
              turns={turns}
              onTurnsChange={onTurnsChange}
              onSelectJob={onSelectJob}
              onCloseDrawer={onToggle}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close AI assistant' : 'Open AI assistant'}
        className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-full bg-[var(--color-emerald-deep)] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(7,29,22,0.28)] transition-transform hover:scale-[1.02] active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:scale-100"
      >
        <MessageSquare className="h-4 w-4 text-[var(--color-emerald-mint)]" aria-hidden="true" />
        <span>{isOpen ? 'Close AI' : 'Ask HireHunt AI'}</span>
      </button>
    </div>
  );
}
