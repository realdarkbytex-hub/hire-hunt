'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import { Briefcase, Target, ArrowLeft, ArrowRight, Zap } from 'lucide-react';
import { Job } from '@/types/job';
import { SkillMatcher } from '@/components/jobs/SkillMatcher';
import { ApplicationTracker } from '@/components/jobs/ApplicationTracker';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { Button } from '@/components/ui/Button';

interface TrackerPageClientProps {
  allJobs: Job[];
}

export function TrackerPageClient({ allJobs }: TrackerPageClientProps) {
  // Server passes real catalog roles only; quick-select offers open ones.
  const openJobs = allJobs.filter((j) => !j.isSample && !j.isFulfilled && j.status !== 'filled' && j.status !== 'closed');
  const [activeTab, setActiveTab] = useState<'tracker' | 'matcher'>('tracker');
  const [selectedJobForMatch, setSelectedJobForMatch] = useState<Job | null>(null);

  const handleJobSelect = useCallback((job: Job) => {
    setSelectedJobForMatch(job);
    setActiveTab('matcher');
  }, []);

  const handleTabChange = useCallback((value: string) => {
    setActiveTab(value as 'tracker' | 'matcher');
  }, []);

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      {/* Page Header */}
      <section className="bg-[var(--color-surface)] border-b border-[var(--color-border)]">
        <div className="container-hh py-7">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <h1 className="font-display text-[26px] sm:text-[32px] font-bold text-[var(--color-ink)] leading-tight">
                Application tracker &amp; skill matcher
              </h1>
              <p className="text-[15px] text-[var(--color-ink-secondary)] mt-1.5 max-w-2xl">
                Track roles from saved to offer and compare your skills against job descriptions.
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex items-center justify-center min-h-[42px] px-4 rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[14px] font-medium text-[var(--color-ink)] hover:border-[var(--color-primary)] transition-colors shrink-0"
            >
              Browse jobs
            </Link>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="container-hh py-7 pb-16">
        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex">
            <TabsTrigger value="tracker">
              <Briefcase className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Application tracker</span>
            </TabsTrigger>
            <TabsTrigger value="matcher">
              <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Skill matcher</span>
            </TabsTrigger>
          </TabsList>

          {/* Application Tracker Tab */}
          <TabsContent value="tracker" className="mt-6">
            <ApplicationTracker jobs={allJobs} onJobSelect={handleJobSelect} />
          </TabsContent>

          {/* Skill Matcher Tab */}
          <TabsContent value="matcher" className="mt-6">
            <div className="max-w-4xl space-y-6">
              {selectedJobForMatch && (
                <div className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="font-display text-[16px] font-semibold text-[var(--color-ink)]">
                      {selectedJobForMatch.title}
                    </h2>
                    <p className="text-[14px] text-[var(--color-ink-secondary)] mt-0.5">
                      {selectedJobForMatch.company} · {selectedJobForMatch.location}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setSelectedJobForMatch(null)}
                    aria-label="Clear selected job"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              )}

              <SkillMatcher
                initialJobDescription={
                  selectedJobForMatch
                    ? selectedJobForMatch.description +
                      '\n\nRequirements:\n' +
                      selectedJobForMatch.requirements.join('\n')
                    : undefined
                }
              />

              {!selectedJobForMatch && (
                <section className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-5 sm:p-6">
                  <div className="flex items-center gap-2 mb-1">
                    <Target className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                    <h2 className="font-display text-[16px] font-semibold text-[var(--color-ink)]">
                      Quick select from catalog roles
                    </h2>
                  </div>
                  <p className="text-[14px] text-[var(--color-ink-secondary)] mb-4">
                    Pick a real listing below to pre-fill the job description. Sample roles are never shown here.
                  </p>
                  {openJobs.length === 0 && (
                    <p className="text-[14px] text-[var(--color-ink-secondary)]">
                      No real catalog roles are available right now — paste a job description above instead.
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {openJobs.slice(0, 9).map((job) => (
                      <button
                        key={job.id}
                        type="button"
                        onClick={() => setSelectedJobForMatch(job)}
                        className="flex items-center justify-between gap-2 p-3 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-bg)] hover:border-[var(--color-primary)] text-left transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-[var(--color-ink)] truncate">
                            {job.title}
                          </p>
                          <p className="text-[12px] text-[var(--color-ink-secondary)] truncate">
                            {job.company}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-[var(--color-ink-secondary)] shrink-0" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
