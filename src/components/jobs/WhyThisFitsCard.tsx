'use client';

import { useState } from 'react';
import { Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { useReducedMotion, motion, AnimatePresence } from 'motion/react';
import type { Job } from '@/types/job';
import { summarizeJobFallback, type AiSummaryResult } from '@/lib/ai-fallback';
import { useRequireAuth } from '@/components/auth/useRequireAuth';

interface WhyThisFitsCardProps {
  job: Job;
}

export function WhyThisFitsCard({ job }: WhyThisFitsCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const [result, setResult] = useState<AiSummaryResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasRequested, setHasRequested] = useState(false);
  const requireAuth = useRequireAuth();

  const handleExplainFit = async () => {
    if (!requireAuth('ai')) return;
    setHasRequested(true);
    setIsLoading(true);
    try {
      const response = await fetch('/api/ai/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: job.slug }),
      });

      if (!response.ok) {
        setResult(summarizeJobFallback(job));
        return;
      }

      const data = (await response.json()) as AiSummaryResult;
      if (typeof data?.summary === 'string' && data.summary.trim().length > 0) {
        setResult(data);
      } else {
        setResult(summarizeJobFallback(job));
      }
    } catch {
      setResult(summarizeJobFallback(job));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="mb-8 rounded-2xl border p-5 shadow-lg"
      style={{
        backgroundColor: '#2A1E4D',
        borderColor: '#3A3A52',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl"
            style={{ backgroundColor: '#5A3B8C' }}
          >
            <Sparkles className="h-4 w-4 text-white" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-heading-sm text-white">
                Fit Breakdown
              </h2>
              <span
                className="inline-flex items-center rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold text-white"
                style={{ backgroundColor: '#5A3B8C', border: '1px solid #8B7CC7' }}
              >
                AI
              </span>
            </div>
            <p className="text-caption" style={{ color: '#C9C2E3' }}>
              Plain-English comparison against your BCA &amp; AI/Python skills
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExplainFit}
          disabled={isLoading}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-body-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
          style={{ backgroundColor: '#5A3B8C' }}
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {isLoading ? 'Analyzing...' : hasRequested ? 'Refresh fit check' : 'Why this fits you'}
        </button>
      </div>

      {isLoading && (
        <div className="mt-4 space-y-2 animate-pulse" aria-label="AI thinking">
          <div className="h-3.5 w-full rounded bg-[#5A3B8C]/40" />
          <div className="h-3.5 w-5/6 rounded bg-[#5A3B8C]/40" />
          <div className="h-3.5 w-2/3 rounded bg-[#5A3B8C]/40" />
        </div>
      )}

      <AnimatePresence mode="wait">
        {!isLoading && result && (
          <motion.div
            key={result.summary}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            className="mt-4 rounded-xl border p-4"
            style={{
              backgroundColor: '#0E0B1D',
              borderColor: '#3A3A52',
            }}
          >
            <div className="mb-2 flex items-center gap-2">
              {result.source === 'ai' ? (
                <span
                  className="inline-flex items-center rounded px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-white"
                  style={{ backgroundColor: '#5A3B8C' }}
                >
                  AI
                </span>
              ) : (
                <span
                  className="inline-flex items-center rounded px-1.5 py-0.5 text-[0.65rem] font-medium"
                  style={{ color: '#C9C2E3', border: '1px solid #3A3A52' }}
                >
                  Keyword Fit
                </span>
              )}
            </div>

            <p className="text-body-sm leading-relaxed text-white">
              {result.summary}
            </p>

            {(result.matchedSkills.length > 0 || result.missingSkills.length > 0) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {result.matchedSkills.map((skill) => (
                  <span
                    key={`matched-${skill}`}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs"
                    style={{
                      backgroundColor: '#2A1E4D',
                      color: '#C9C2E3',
                      border: '1px solid #8B7CC7',
                    }}
                  >
                    <CheckCircle2 className="h-3 w-3 text-[#8B7CC7]" aria-hidden="true" />
                    Match: {skill}
                  </span>
                ))}
                {result.missingSkills.map((skill) => (
                  <span
                    key={`missing-${skill}`}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs"
                    style={{
                      backgroundColor: '#0E0B1D',
                      color: '#C9C2E3',
                      border: '1px solid #3A3A52',
                    }}
                  >
                    <AlertCircle className="h-3 w-3 text-[#8B7CC7]" aria-hidden="true" />
                    Gap: {skill}
                  </span>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
