'use client';

import { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Send,
  X,
  ArrowUpRight,
  MapPin,
  Bot,
  Trash2,
  MessageSquare,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { Job } from '@/types/job';
import type { AiAssistantResult } from '@/lib/ai-fallback';
import { readUserSkills } from '@/lib/user-skills';

export interface AssistantChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  source?: 'ai' | 'fallback';
  jobs?: Job[];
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
  source: 'ai',
  jobs: [],
};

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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [turns.length, isLoading]);

  const runAssistantQuery = async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (!trimmed || isLoading) return;

    const userTurn: AssistantChatTurn = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    setTurns(prev => [...prev, userTurn]);
    setQuery('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed, ...(readUserSkills().length ? { profile: { skills: readUserSkills() } } : {}) }),
      });

      if (!res.ok) {
        setTurns(prev => [
          ...prev,
          {
            id: `bot-${Date.now()}`,
            role: 'assistant',
            content: 'No matching jobs found',
            source: 'fallback',
            jobs: [],
          },
        ]);
        return;
      }

      const data = (await res.json()) as AiAssistantResult;
      const realJobs = Array.isArray(data.jobs) ? data.jobs : [];
      setTurns(prev => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'assistant',
          content: data.message || 'No matching jobs found',
          source: data.source ?? 'fallback',
          jobs: realJobs,
        },
      ]);
    } catch {
      setTurns(prev => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'assistant',
          content: 'No matching jobs found',
          source: 'fallback',
          jobs: [],
        },
      ]);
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
    <div
      className={
        isDrawer
          ? 'flex h-full flex-col rounded-2xl border p-4 text-left shadow-2xl'
          : 'mx-auto w-full max-w-3xl rounded-2xl border p-4 sm:p-5 text-left shadow-xl'
      }
      style={{
        backgroundColor: '#161129',
        borderColor: '#3A3A52',
      }}
    >
      {/* Chatbot Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#3A3A52]">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
            style={{ backgroundColor: '#5A3B8C' }}
          >
            <Bot className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-semibold text-white">
                Ask AI to find jobs
              </span>
              <span
                className="inline-flex items-center rounded px-1.5 py-0.5 text-[0.65rem] font-semibold text-white"
                style={{ backgroundColor: '#5A3B8C', border: '1px solid #8B7CC7' }}
              >
                AI
              </span>
            </div>
            <p className="text-xs" style={{ color: '#C9C2E3' }}>
              Catalog Matches Only
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {turns.length > 1 && (
            <button
              type="button"
              onClick={() => setTurns([INITIAL_WELCOME_TURN])}
              aria-label="Reset conversation"
              className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs transition-colors hover:border-[#8B7CC7] cursor-pointer"
              style={{ borderColor: '#3A3A52', color: '#C9C2E3' }}
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Clear
            </button>
          )}
          {onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="Close AI Chatbot Drawer"
              className="rounded-lg p-1.5 hover:bg-[#2A1E4D] cursor-pointer"
              style={{ color: '#C9C2E3' }}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Chat History */}
      <div
        className={
          isDrawer
            ? 'flex-1 overflow-y-auto py-3 space-y-3 pr-1'
            : 'max-h-[340px] overflow-y-auto py-3 space-y-3 pr-1'
        }
        aria-live="polite"
      >
        <AnimatePresence initial={false}>
          {turns.map(turn => (
            <motion.div
              key={turn.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
              className={
                turn.role === 'user' ? 'flex justify-end' : 'flex justify-start'
              }
            >
              <div
                className="max-w-[92%] rounded-xl border px-3.5 py-2.5"
                style={
                  turn.role === 'user'
                    ? {
                        backgroundColor: '#5A3B8C',
                        borderColor: '#8B7CC7',
                        color: '#FFFFFF',
                      }
                    : {
                        backgroundColor: '#0E0B1D',
                        borderColor: '#3A3A52',
                        color: '#FFFFFF',
                      }
                }
              >
                {turn.role === 'assistant' && (
                  <div className="mb-1.5 flex items-center gap-1.5">
                    <Sparkles className="h-3 w-3 text-[#8B7CC7]" aria-hidden="true" />
                    <span
                      className="rounded px-1.5 py-0.5 text-[0.625rem] font-semibold uppercase text-white"
                      style={{ backgroundColor: '#5A3B8C' }}
                    >
                      {turn.source === 'ai' ? 'AI' : 'Keyword'}
                    </span>
                  </div>
                )}

                <p className="text-sm leading-relaxed text-white">{turn.content}</p>

                {turn.jobs && turn.jobs.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {turn.jobs.map(job => (
                      <div
                        key={job.id}
                        className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border p-2.5"
                        style={{
                          backgroundColor: '#2A1E4D',
                          borderColor: '#3A3A52',
                        }}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-sm font-semibold text-white truncate">
                            {job.title}
                          </div>
                          <div
                            className="mt-0.5 flex flex-wrap items-center gap-2 text-xs"
                            style={{ color: '#C9C2E3' }}
                          >
                            <span>{job.company}</span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-[#8B7CC7]" aria-hidden="true" />
                              {job.location}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {onSelectJob && (
                            <button
                              type="button"
                              onClick={() => onSelectJob(job)}
                              className="rounded-lg border px-2.5 py-1 text-xs font-medium text-white hover:opacity-90 cursor-pointer"
                              style={{ borderColor: '#8B7CC7' }}
                            >
                              Preview
                            </button>
                          )}
                          <Link
                            href={`/jobs/${job.slug}`}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-white hover:opacity-90"
                            style={{ backgroundColor: '#5A3B8C' }}
                          >
                            Open
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isLoading && (
          <div
            className="max-w-[85%] rounded-xl border p-3 space-y-2 animate-pulse"
            style={{ backgroundColor: '#0E0B1D', borderColor: '#3A3A52' }}
            aria-label="AI assistant thinking"
          >
            <div className="h-3.5 w-2/3 rounded bg-[#2A1E4D]" />
            <div className="h-12 w-full rounded-lg bg-[#2A1E4D]" />
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Prompt Suggestions */}
      <div className="pt-2 pb-2.5 flex flex-wrap gap-1.5 border-t border-[#3A3A52]">
        {SAMPLE_PROMPTS.map(prompt => (
          <button
            key={prompt}
            type="button"
            onClick={() => void runAssistantQuery(prompt)}
            className="rounded-full border px-2.5 py-1 text-xs transition-colors hover:border-[#8B7CC7] cursor-pointer"
            style={{
              backgroundColor: '#0E0B1D',
              borderColor: '#3A3A52',
              color: '#C9C2E3',
            }}
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Composer */}
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder='e.g. "AI automation internships in Delhi"'
          aria-label="Ask AI to find jobs"
          className="flex-1 rounded-xl border px-3.5 py-2.5 text-sm text-white placeholder:text-[#C9C2E3]/60 focus:outline-none focus:ring-2 focus:ring-[#8B7CC7]"
          style={{
            backgroundColor: '#0E0B1D',
            borderColor: '#3A3A52',
          }}
        />
        <button
          type="submit"
          disabled={isLoading || !query.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
          style={{ backgroundColor: '#5A3B8C' }}
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          {isLoading ? 'Thinking...' : 'Ask AI'}
        </button>
      </form>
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
 * Persistent floating Chatbot Mode launcher + slide-in panel accessible from anywhere on the home page.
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
            className="w-[min(92vw,420px)] h-[520px]"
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
        aria-label={isOpen ? 'Close AI Chatbot Mode' : 'Open AI Chatbot Mode'}
        className="inline-flex items-center gap-2 rounded-full border px-4 py-3 text-sm font-semibold text-white shadow-2xl transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
        style={{
          backgroundColor: '#5A3B8C',
          borderColor: '#8B7CC7',
        }}
      >
        <MessageSquare className="h-4 w-4" aria-hidden="true" />
        <span>{isOpen ? 'Close AI Chat' : 'AI Chatbot Mode'}</span>
      </button>
    </div>
  );
}
