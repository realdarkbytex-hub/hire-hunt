'use client';

import { Job } from '@/types/job';
import { SkillMatcher } from '@/components/jobs/SkillMatcher';
import { ApplicationTracker } from '@/components/jobs/ApplicationTracker';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { cn } from '@/lib/utils';
import {
  Zap,
  Briefcase,
  Target,
  Brain,
  ClipboardList,
  ArrowRight,
  ArrowLeft
} from 'lucide-react';
import { useState, useCallback } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';

interface TrackerPageClientProps {
  allJobs: Job[];
}

export function TrackerPageClient({ allJobs }: TrackerPageClientProps) {
  const [activeTab, setActiveTab] = useState<'matcher' | 'tracker'>('matcher');
  const [selectedJobForMatch, setSelectedJobForMatch] = useState<Job | null>(null);
  const [matchResult, setMatchResult] = useState<any>(null);

  const handleJobSelect = useCallback((job: Job) => {
    setSelectedJobForMatch(job);
    setActiveTab('matcher');
  }, []);

  const handleMatchComplete = useCallback((result: any) => {
    setMatchResult(result);
  }, []);

  const handleTabChange = useCallback((value: string) => {
    setActiveTab(value as 'matcher' | 'tracker');
  }, []);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-white/[0.08] bg-[#0E0E0E]/90 backdrop-blur-md sticky top-16 z-10">
        <div className="container-hh py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">Placement Toolkit</h1>
              <p className="text-body text-[#8C8C8C] mt-1.5">Match skills to job descriptions, identify gaps, generate bullets, and track applications</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="moss" className="gap-1.5">
                <Brain className="h-3 w-3" />
                AI-Powered Analysis
              </Badge>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="mt-4" role="tablist">
            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
              <TabsList className="grid grid-cols-2">
                <TabsTrigger value="matcher" className="gap-2">
                  <Zap className="h-4 w-4" />
                  <span>Skill Matcher</span>
                </TabsTrigger>
                <TabsTrigger value="tracker" className="gap-2">
                  <Briefcase className="h-4 w-4" />
                  <span>Application Tracker</span>
                </TabsTrigger>
              </TabsList>

              {/* Skill Matcher Tab */}
              <TabsContent value="matcher" className="mt-4">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                >
          {selectedJobForMatch ? (
            <div className="max-w-4xl mx-auto">
              <div className="mb-6 p-4 bg-surface-pine/50 border border-accent-moss/20 rounded-xl">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h2 className="font-display text-heading-md text-text-parchment">{selectedJobForMatch.title}</h2>
                    <p className="text-body text-muted-sage mt-1">{selectedJobForMatch.company} · {selectedJobForMatch.location}</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {Array.from(new Set(selectedJobForMatch.techStack)).slice(0, 5).map((tech, index) => (
                        <span key={`${tech}-${index}`} className="badge font-mono">{tech}</span>
                      ))}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setSelectedJobForMatch(null)} aria-label="Clear selection">
                    <ArrowLeft className="h-5 w-5" />
                  </Button>
                </div>
              </div>

              <SkillMatcher
                initialJobDescription={selectedJobForMatch.description + '\n\nRequirements:\n' + selectedJobForMatch.requirements.join('\n')}
                onMatch={handleMatchComplete}
              />
            </div>
          ) : (
            <div className="max-w-4xl mx-auto">
              <SkillMatcher onMatch={handleMatchComplete} />

              {/* Quick select from jobs */}
              <Card variant="outlined" padding="lg" className="mt-8">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Quick Select from Job Listings
                  </CardTitle>
                  <CardDescription>
                    Pick a job from our database to pre-fill the job description.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {allJobs.slice(0, 12).map(job => (
                      <Button
                        key={job.id}
                        variant="outline"
                        className="h-auto p-3 text-left gap-3 justify-start"
                        onClick={() => setSelectedJobForMatch(job)}
                      >
                        <div className="flex-1 text-left">
                          <p className="font-display text-body-sm text-text-parchment truncate">{job.title}</p>
                          <p className="text-caption text-muted-sage truncate">{job.company}</p>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0" />
                      </Button>
                    ))}
                  </div>
                  <div className="text-center mt-4">
                    <Button variant="ghost" onClick={() => window.location.href = '/'}>
                      View all jobs →
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
                </motion.div>
        </TabsContent>

              {/* Application Tracker Tab */}
              <TabsContent value="tracker" className="mt-4">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                >
                  <ApplicationTracker
                    jobs={allJobs}
                    onJobSelect={handleJobSelect}
                  />
                </motion.div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </header>

      <main className="container-hh py-8 pb-16">
        {/* Content is rendered via TabsContent above */}
      </main>
    </div>
  );
}