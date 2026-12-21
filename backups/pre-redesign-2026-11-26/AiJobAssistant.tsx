'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Sparkles, Send, X, ArrowUpRight, MapPin } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { Job } from '@/types/job';
import type { AiAssistantResult } from '@/lib/ai-fallback';

interface AiJobAssistantProps {
  onSelectJob?: (job: Job) => void;
}

const SAMPLE_PROMPTS = [
  'AI automation internships in Delhi',
  'Python roles remote',
  'Content or video editing internships',
];

export function AiJobAssistant({ onSelectJob }: AiJobAssistantProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<AiAssistantResult | null>(null);

  const runAssistantQuery = async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (!trimmed) return;

    setQuery(trimmed);
    setIsOpen(true);
    setIsLoading(true);

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed }),
      });

      if (!res.ok) {
        setResponse({
          source: 'fallback',
          cached: false,
          message: 'No matching jobs found',
          jobs: [],
        });
        return;
      }

      const data = (await res.json()) as AiAssistantResult;
      setResponse({
        source: data.source ?? 'fallback',
        cached: Boolean(data.cached),
        message: data.message || 'No matching jobs found',
        jobs: Array.isArray(data.jobs) ? data.jobs : [],
      });
    } catch {
      setResponse({
        source: 'fallback',
        cached: false,
        message: 'No matching jobs found',
        jobs: [],
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAssistantQuery(query);
  };

  return (
    <div
      className="mx-auto mt-5 w-full max-w-3xl rounded-2xl border p-4 text-left shadow-lg"
      style={{
        backgroundColor: '#2A1E4D',
        borderColor: '#3A3A52',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#8B7CC7]" aria-hidden="true" />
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

        <button
          type="button"
          onClick={() => setIsOpen(prev => !prev)}
          className="text-xs font-medium transition-opacity hover:opacity-85 cursor-pointer"
          style={{ color: '#C9C2E3' }}
        >
          {isOpen ? 'Hide results' : 'Open assistant'}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='e.g. "AI automation internships in Delhi"'
          aria-label="Ask AI to find jobs"
          className="flex-1 rounded-xl border px-3.5 py-2.5 text-sm text-white placeholder:text-[#C9C2E3]/60 focus:outline-none focus:ring-2"
          style={{
            backgroundColor: '#0E0B1D',
            borderColor: '#3A3A52',
          }}
        />
        <button
          type="submit"
          disabled={isLoading || !query.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
          style={{ backgroundColor: '#5A3B8C' }}
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          {isLoading ? 'Searching...' : 'Ask AI'}
        </button>
      </form>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {SAMPLE_PROMPTS.map((prompt) => (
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

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.24 }}
            className="mt-4 rounded-xl border p-4"
            style={{
              backgroundColor: '#0E0B1D',
              borderColor: '#3A3A52',
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span
                  className="inline-flex items-center rounded px-1.5 py-0.5 text-[0.65rem] font-semibold text-white"
                  style={{ backgroundColor: '#5A3B8C' }}
                >
                  AI
                </span>
                <span className="text-xs font-medium" style={{ color: '#C9C2E3' }}>
                  Verified DB/API Matches Only
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close AI assistant results"
                className="rounded p-1 hover:bg-[#2A1E4D] cursor-pointer"
                style={{ color: '#C9C2E3' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isLoading ? (
              <div className="space-y-2.5 animate-pulse" aria-label="AI assistant thinking">
                <div className="h-4 w-2/3 rounded bg-[#2A1E4D]" />
                <div className="h-14 w-full rounded-xl bg-[#2A1E4D]" />
                <div className="h-14 w-full rounded-xl bg-[#2A1E4D]" />
              </div>
            ) : response ? (
              <div>
                <p className="text-sm text-white mb-3">{response.message}</p>

                {response.jobs.length > 0 ? (
                  <div className="space-y-2">
                    {response.jobs.map((job) => (
                      <div
                        key={job.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
                        style={{
                          backgroundColor: '#2A1E4D',
                          borderColor: '#3A3A52',
                        }}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-sm font-semibold text-white truncate">
                            {job.title}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs" style={{ color: '#C9C2E3' }}>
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
                ) : (
                  <p className="text-xs" style={{ color: '#C9C2E3' }}>
                    Try broadening your location, role, or skill keywords.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs" style={{ color: '#C9C2E3' }}>
                Ask about internships, locations, or skills like Python, AI automation, or content.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
