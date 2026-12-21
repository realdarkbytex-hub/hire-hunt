'use client';

import { Job, ApplicationStatus, GhostRiskLevel } from '@/types/job';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Textarea } from '@/components/ui/Input';
import { cn, formatRelativeTime, getWorkModeLabel, getExperienceLabel, getSpecializationLabel, getGhostRiskLabel, getGhostRiskColor } from '@/lib/utils';
import { X, ExternalLink, Bookmark, Share2, Check, X as XIcon, Clock, MapPin, Building, DollarSign, Tag, Zap, Shield, ArrowLeft, Globe } from 'lucide-react';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface JobDetailDrawerProps {
  job: Job | null;
  isOpen: boolean;
  onClose: () => void;
  onSave?: (job: Job) => void;
  onApply?: (job: Job) => void;
  onQuickMatch?: (job: Job) => void;
  onStatusChange?: (jobId: string, status: ApplicationStatus) => void;
  isSaved?: boolean;
  applicationStatus?: ApplicationStatus;
  applicationNotes?: string;
}

export function JobDetailDrawer({
  job,
  isOpen,
  onClose,
  onSave,
  onApply,
  onStatusChange,
  isSaved = false,
  applicationStatus,
  applicationNotes = '',
}: JobDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'match' | 'tracker'>('details');
  const [notes, setNotes] = useState(applicationNotes);
  const [matchResult, setMatchResult] = useState<{
    matched: string[];
    missing: string[];
    percentage: number;
  } | null>(null);
  const [userSkills, setUserSkills] = useState('');

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    if (job && userSkills) {
      const skills = userSkills.split(',').map(s => s.trim().toLowerCase());
      const jobSkills = job.techStack.map(s => s.toLowerCase());
      const matched = skills.filter(s => jobSkills.includes(s));
      const missing = jobSkills.filter(s => !skills.includes(s)).slice(0, 8);
      const percentage = jobSkills.length > 0 ? Math.round((matched.length / jobSkills.length) * 100) : 0;
      setMatchResult({ matched, missing, percentage });
    }
  }, [job, userSkills]);

  const ghostRiskColors: Record<GhostRiskLevel, 'success' | 'warning' | 'danger'> = {
    verified: 'success',
    likely: 'warning',
    stale: 'danger',
  };

  const statusColors: Record<ApplicationStatus, 'info' | 'moss' | 'warning' | 'success' | 'danger'> = {
    saved: 'info',
    applied: 'moss',
    interview: 'warning',
    offer: 'success',
    rejected: 'danger',
  };

  const statusLabels: Record<ApplicationStatus, string> = {
    saved: 'Saved',
    applied: 'Applied',
    interview: 'Interview',
    offer: 'Offer',
    rejected: 'Rejected',
  };

  return (
    <AnimatePresence>
      {isOpen && job && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-y-0 right-0 z-50 w-full max-w-3xl bg-[#121214] border-l border-white/10 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-detail-title"
          >
            {/* Header */}
            <div className="flex items-start justify-between p-4 border-b border-accent-moss/30 sticky top-0 bg-surface-pine/95 backdrop-blur-sm z-10">
              <div className="flex-1 pr-4">
                <h2 id="job-detail-title" className="font-display text-heading-lg text-text-parchment">{job.title}</h2>
                <p className="text-body text-muted-sage mt-1">{job.company}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close job details">
                <X className="h-6 w-6" />
              </Button>
            </div>

            {/* Content */}
            <div className="overflow-y-auto max-h-[calc(100vh-80px)] p-4">
              {/* Quick meta bar */}
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <Badge variant={ghostRiskColors[job.ghostRiskLevel]} dot className="gap-1.5">
                  <Shield className="h-3 w-3" />
                  {getGhostRiskLabel(job.ghostRiskLevel)}
                </Badge>
                <Badge variant="moss" className="gap-1.5">
                  <MapPin className="h-3 w-3" />
                  {getWorkModeLabel(job.workMode)}
                </Badge>
                <Badge variant="outline" className="gap-1.5">
                  <Clock className="h-3 w-3" />
                  {getExperienceLabel(job.experienceLevel)}
                </Badge>
                {job.salaryRange && (
                  <Badge variant="success" className="gap-1.5 font-mono">
                    <DollarSign className="h-3 w-3" />
                    ₹{Math.round(job.salaryRange.min / 100000)}L–{Math.round(job.salaryRange.max / 100000)}L
                  </Badge>
                )}
                {job.isRemoteIndia && (
                  <Badge variant="info" className="gap-1.5">
                    <Globe className="h-3 w-3" />
                    Remote India
                  </Badge>
                )}
              </div>

              {/* Tabs */}
              <div className="flex gap-1 bg-surface-lichen rounded-lg p-1 mb-4" role="tablist">
                {[
                  { id: 'details', label: 'Details', icon: <Building className="h-4 w-4" /> },
                  { id: 'match', label: 'Skill Match', icon: <Zap className="h-4 w-4" /> },
                  { id: 'tracker', label: 'Tracker', icon: <Tag className="h-4 w-4" /> },
                ].map(tab => (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    aria-controls={`panel-${tab.id}`}
                    id={`tab-${tab.id}`}
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    className={cn(
                      'flex items-center gap-2 px-4 py-2 rounded-md text-body-sm font-medium transition-colors duration-fast cursor-pointer',
                      activeTab === tab.id
                        ? 'bg-[#1D1D1D] text-white shadow-sm border border-[#2F6BFF]/40'
                        : 'text-[#8C8C8C] hover:text-white'
                    )}
                  >
                    <span aria-hidden="true">{tab.icon}</span>
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab Panels */}
              <AnimatePresence mode="wait">
                {activeTab === 'details' && (
                  <motion.div
                    key="details"
                    role="tabpanel"
                    id="panel-details"
                    aria-labelledby="tab-details"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <div className="space-y-6">
                      {/* Company & Location */}
                      <Card variant="outlined" padding="md">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-xl bg-accent-moss/20 flex items-center justify-center text-text-parchment font-display text-2xl font-bold">
                            {job.company.charAt(0)}
                          </div>
                          <div>
                            <h3 className="font-display text-heading-md text-text-parchment">{job.company}</h3>
                            <p className="text-body-sm text-muted-sage">{job.companyType} · {job.location}</p>
                            <div className="flex items-center gap-3 mt-2 text-caption text-muted-sage">
                              <span className="flex items-center gap-1"><Building className="h-3 w-3" /> {job.companyType}</span>
                              <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {job.location}</span>
                              <span className="flex items-center gap-1"><Tag className="h-3 w-3" /> {job.sourceBoard}</span>
                            </div>
                          </div>
                        </div>
                      </Card>

                      {/* Description */}
                      <Card variant="outlined" padding="md">
                        <CardHeader>
                          <CardTitle>About this role</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="prose prose-invert max-w-none text-body-sm text-white/85 whitespace-pre-wrap">
                            {job.description}
                          </div>
                        </CardContent>
                      </Card>

                      {/* Requirements */}
                      {job.requirements.length > 0 && (
                        <Card variant="outlined" padding="md">
                          <CardHeader>
                            <CardTitle>Requirements</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <ul className="space-y-2">
                              {job.requirements.map((req, i) => (
                                <li key={i} className="flex items-start gap-2 text-body-sm text-text-parchment/90">
                                  <Check className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
                                  {req}
                                </li>
                              ))}
                            </ul>
                          </CardContent>
                        </Card>
                      )}

                      {/* Highlights */}
                      {job.highlights.length > 0 && (
                        <Card variant="outlined" padding="md">
                          <CardHeader>
                            <CardTitle>Highlights</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <ul className="space-y-2">
                              {job.highlights.map((highlight, i) => (
                                <li key={i} className="flex items-center gap-2 text-body-sm text-text-parchment/90">
                                  <Zap className="h-5 w-5 text-violet-400 shrink-0" />
                                  {highlight}
                                </li>
                              ))}
                            </ul>
                          </CardContent>
                        </Card>
                      )}

                      {/* Tech Stack */}
                      <Card variant="outlined" padding="md">
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Tag className="h-5 w-5" />
                            Tech Stack ({job.techStack.length})
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="flex flex-wrap gap-2">
                            {Array.from(new Set(job.techStack)).map((tech, index) => (
                              <Badge key={`${tech}-${index}`} variant="outline" className="font-mono">
                                {tech}
                              </Badge>
                            ))}
                          </div>
                        </CardContent>
                      </Card>

                      {/* Meta info */}
                      <Card variant="outlined" padding="md">
                        <CardHeader>
                          <CardTitle>Posting Details</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <dl className="grid grid-cols-2 gap-4 text-body-sm">
                            <div>
                              <dt className="text-muted-sage">Posted</dt>
                              <dd className="font-mono text-text-parchment">{formatRelativeTime(job.postedAt)}</dd>
                            </div>
                            <div>
                              <dt className="text-muted-sage">Freshness</dt>
                              <dd className="font-mono text-text-parchment capitalize">{job.freshnessTag}</dd>
                            </div>
                            <div>
                              <dt className="text-muted-sage">Ghost Risk</dt>
                              <dd className="font-mono text-text-parchment">{job.ghostRiskScore}/100</dd>
                            </div>
                            <div>
                              <dt className="text-muted-sage">Source</dt>
                              <dd className="font-mono text-text-parchment">{job.sourceBoard}</dd>
                            </div>
                          </dl>
                        </CardContent>
                      </Card>
                    </div>
                  </motion.div>
                )}

                {/* Skill Match Tab */}
                {activeTab === 'match' && (
                  <motion.div
                    key="match"
                    role="tabpanel"
                    id="panel-match"
                    aria-labelledby="tab-match"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <Card variant="outlined" padding="md">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Zap className="h-5 w-5" />
                          JD vs. Your Skills Matcher
                        </CardTitle>
                        <CardDescription>
                          Paste your skills (comma-separated) to see how well you match this job's requirements.
                          Results are grounded strictly in your input — no invented experience.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <Textarea
                          label="Your Skills & Technologies"
                          placeholder="React, TypeScript, Node.js, PostgreSQL, AWS, Docker, GraphQL..."
                          value={userSkills}
                          onChange={e => setUserSkills(e.target.value)}
                          rows={3}
                        />

                        {matchResult && (
                          <div className="space-y-4">
                            {/* Match percentage */}
                            <div className="p-4 bg-surface-lichen rounded-xl">
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-display text-heading-sm text-text-parchment">Overall Match</span>
                                <span className="font-mono text-metric-lg text-text-parchment">{matchResult.percentage}%</span>
                              </div>
                              <div className="h-2 bg-surface-pine rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-500"
                                  style={{
                                    width: `${matchResult.percentage}%`,
                                    backgroundColor: matchResult.percentage >= 70 ? '#22c55e' : matchResult.percentage >= 40 ? '#eab308' : '#ef4444',
                                  }}
                                />
                              </div>
                            </div>

                            {/* Matched skills */}
                            {matchResult.matched.length > 0 && (
                              <div>
                                <h4 className="font-display text-heading-sm text-blue-300 mb-2 flex items-center gap-2">
                                  <Check className="h-5 w-5" />
                                  Matched Skills ({matchResult.matched.length})
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                  {matchResult.matched.map((skill, index) => (
                                    <Badge key={`${skill}-${index}`} variant="success" dot className="font-mono">
                                      {skill}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Missing skills */}
                            {matchResult.missing.length > 0 && (
                              <div>
                                <h4 className="font-display text-heading-sm text-violet-300 mb-2 flex items-center gap-2">
                                  <XIcon className="h-5 w-5" />
                                  Missing Skills ({matchResult.missing.length})
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                  {matchResult.missing.map(skill => (
                                    <Badge key={skill} variant="danger" dot className="font-mono">
                                      {skill}
                                    </Badge>
                                  ))}
                                </div>
                                <p className="text-caption text-muted-sage mt-2">
                                  Focus on learning these to improve your match. Consider adding relevant projects to your portfolio.
                                </p>
                              </div>
                            )}

                            {matchResult.matched.length === 0 && matchResult.missing.length === 0 && (
                              <p className="text-body-sm text-muted-sage text-center py-4">
                                Enter your skills above to see the match analysis.
                              </p>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                )}

                {/* Application Tracker Tab */}
                {activeTab === 'tracker' && (
                  <motion.div
                    key="tracker"
                    role="tabpanel"
                    id="panel-tracker"
                    aria-labelledby="tab-tracker"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <Card variant="outlined" padding="md">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Tag className="h-5 w-5" />
                          Application Tracker
                        </CardTitle>
                        <CardDescription>
                          Track your application progress from saved to offer.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* Status selector */}
                        <div>
                          <label className="label">Current Status</label>
                          <div className="flex flex-wrap gap-2">
                            {(Object.keys(statusLabels) as ApplicationStatus[]).map(status => (
                              <button
                                key={status}
                                onClick={() => onStatusChange?.(job.id, status)}
                                className={cn(
                                  'filter-pill active:scale-[0.98] transition-transform',
                                  applicationStatus === status && 'filter-pill-active'
                                )}
                                aria-pressed={applicationStatus === status}
                              >
                                {statusLabels[status]}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Notes */}
                        <Textarea
                          label="Notes"
                          placeholder="Interview dates, contact person, follow-up reminders, salary discussion..."
                          value={notes}
                          onChange={e => setNotes(e.target.value)}
                          rows={4}
                        />

                        {/* Actions */}
                        <div className="flex flex-wrap gap-3 pt-4 border-t border-accent-moss/20">
                          <Button
                            variant={isSaved ? 'secondary' : 'primary'}
                            leftIcon={<Bookmark className="h-4 w-4" />}
                            onClick={() => onSave?.(job)}
                          >
                            {isSaved ? 'Saved' : 'Save Job'}
                          </Button>
                          <Button
                            variant="primary"
                            leftIcon={<ExternalLink className="h-4 w-4" />}
                            onClick={() => {
                              window.open(job.applyUrl, '_blank', 'noopener,noreferrer');
                              onApply?.(job);
                            }}
                          >
                            Apply Now
                          </Button>
                          <Button
                            variant="outline"
                            leftIcon={<Share2 className="h-4 w-4" />}
                            onClick={() => {
                              if (navigator.share) {
                                navigator.share({
                                  title: `${job.title} at ${job.company}`,
                                  text: job.description.slice(0, 200),
                                  url: job.applyUrl,
                                });
                              } else {
                                navigator.clipboard.writeText(job.applyUrl);
                              }
                            }}
                          >
                            Share
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}