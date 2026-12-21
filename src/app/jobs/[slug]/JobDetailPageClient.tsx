'use client';

import { Job, GhostRiskLevel, ApplicationStatus } from '@/types/job';
import { JobDetailDrawer } from '@/components/jobs/JobDetailDrawer';
import { JobCard } from '@/components/jobs/JobCard';
import { WhyThisFitsCard } from '@/components/jobs/WhyThisFitsCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn, formatRelativeTime, getWorkModeLabel, getExperienceLabel, getSpecializationLabel, getGhostRiskLabel } from '@/lib/utils';
import {
  MapPin,
  Briefcase,
  Clock,
  Shield,
  DollarSign,
  Tag,
  Building,
  Globe,
  ExternalLink,
  Bookmark,
  Share2,
  ArrowLeft,
  Check,
  Calendar,
  X,
  ArrowUpRight,
  Zap
} from 'lucide-react';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface JobDetailPageClientProps {
  job: Job;
  relatedJobs: Job[];
}

export function JobDetailPageClient({ job, relatedJobs }: JobDetailPageClientProps) {
  const router = useRouter();
  const [isSaved, setIsSaved] = useState(false);
  const [applicationStatus, setApplicationStatus] = useState<'saved' | 'applied' | 'interview' | 'offer' | 'rejected'>('saved');
  const [notes, setNotes] = useState('');

  const ghostRiskColors: Record<GhostRiskLevel, 'success' | 'warning' | 'danger'> = {
    verified: 'success',
    likely: 'warning',
    stale: 'danger',
  };

  const statusLabels: Record<ApplicationStatus, string> = {
    saved: 'Saved',
    applied: 'Applied',
    interview: 'Interview',
    offer: 'Offer',
    rejected: 'Rejected',
  };

  const statusColors: Record<ApplicationStatus, 'info' | 'moss' | 'warning' | 'success' | 'danger'> = {
    saved: 'info',
    applied: 'moss',
    interview: 'warning',
    offer: 'success',
    rejected: 'danger',
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-accent-moss/20 bg-surface-pine/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container-hh py-4">
          <Link href="/" className="flex items-center gap-2 text-body-sm text-muted-sage hover:text-text-parchment transition-colors">
            <ArrowLeft className="h-4 w-4" />
            Back to jobs
          </Link>
        </div>
      </header>

      <main className="container-hh py-8 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Job Header */}
            <Card variant="elevated" padding="lg">
              <div className="flex items-start justify-between gap-4 mb-6">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <Badge variant={ghostRiskColors[job.ghostRiskLevel]} dot className="gap-1.5">
                      <Shield className="h-3 w-3" />
                      {getGhostRiskLabel(job.ghostRiskLevel)}
                    </Badge>
                    <Badge variant="moss" className="gap-1.5">
                      <Globe className="h-3 w-3" />
                      {getWorkModeLabel(job.workMode)}
                    </Badge>
                    <Badge variant="outline" className="gap-1.5">
                      <Clock className="h-3 w-3" />
                      {getExperienceLabel(job.experienceLevel)}
                    </Badge>
                    {job.isRemoteIndia && (
                      <Badge variant="info" className="gap-1.5">
                        <Globe className="h-3 w-3" />
                        Remote India
                      </Badge>
                    )}
                  </div>

                  <h1 className="font-display text-display-sm text-text-parchment mb-2">{job.title}</h1>

                  <div className="flex flex-wrap items-center gap-4 text-body text-muted-sage">
                    <span className="flex items-center gap-1.5 font-medium text-text-parchment">
                      <Building className="h-4 w-4" />
                      {job.company}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4" />
                      {job.location}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4" />
                      Posted {formatRelativeTime(job.postedAt)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Tag className="h-4 w-4" />
                      {job.sourceBoard}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  {job.salaryRange && (
                    <Badge variant="success" className="gap-1.5 font-mono text-body-sm">
                      <DollarSign className="h-4 w-4" />
                      ₹{Math.round(job.salaryRange.min / 100000)}L–{Math.round(job.salaryRange.max / 100000)}L
                    </Badge>
                  )}
                  <div className="flex gap-2">
                    <Button variant="primary" size="lg" leftIcon={<ExternalLink className="h-5 w-5" />} onClick={() => window.open(job.applyUrl, '_blank', 'noopener,noreferrer')}>
                      Apply Now
                    </Button>
                    <Button variant="secondary" size="lg" leftIcon={<Bookmark className={cn('h-5 w-5', isSaved && 'fill-current text-blue-400')} />} onClick={() => setIsSaved(!isSaved)} className={cn(isSaved && 'text-blue-300 border-[#2F6BFF]/45 bg-[#2F6BFF]/15')}>
                      {isSaved ? 'Saved' : 'Save'}
                    </Button>
                    <Button variant="ghost" size="lg" leftIcon={<Share2 className="h-5 w-5" />} onClick={() => navigator.share ? navigator.share({ title: `${job.title} at ${job.company}`, url: job.applyUrl }) : navigator.clipboard.writeText(job.applyUrl)}>
                      Share
                    </Button>
                  </div>
                </div>
              </div>

              {/* Tech Stack & Specializations */}
              <div className="flex flex-wrap gap-2 mb-6">
                {Array.from(new Set(job.specialization)).map((spec, index) => (
                  <Badge key={`${spec}-${index}`} variant="moss" className="gap-1">
                    <Tag className="h-3 w-3" />
                    {getSpecializationLabel(spec)}
                  </Badge>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 mb-6">
                {Array.from(new Set(job.techStack)).map((tech, index) => (
                  <Badge key={`${tech}-${index}`} variant="outline" className="font-mono">
                    {tech}
                  </Badge>
                ))}
              </div>

              <WhyThisFitsCard job={job} />

              {/* Highlights */}
              {job.highlights.length > 0 && (
                <div className="p-4 bg-surface-lichen rounded-xl mb-6">
                  <h3 className="font-display text-heading-sm text-text-parchment mb-3 flex items-center gap-2">
                    <Check className="h-5 w-5 text-blue-400" />
                    Why this role
                  </h3>
                  <ul className="space-y-2">
                    {job.highlights.map((highlight, i) => (
                      <li key={i} className="flex items-start gap-2 text-body-sm text-text-parchment/90">
                        <Check className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
                        {highlight}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Description */}
              <Card variant="outlined" padding="lg">
                <CardHeader>
                  <CardTitle>About this role</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-invert max-w-none text-body text-white/85 whitespace-pre-wrap">
                    {job.description}
                  </div>
                </CardContent>
                </Card>

              {/* Requirements */}
              {job.requirements.length > 0 && (
                <Card variant="outlined" padding="lg">
                  <CardHeader>
                    <CardTitle>Requirements</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {job.requirements.map((req, i) => (
                        <li key={i} className="flex items-start gap-3 text-body text-text-parchment/90">
                          <Check className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
                          {req}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Company Info */}
              <Card variant="outlined" padding="lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building className="h-5 w-5" />
                    About {job.company}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <dl className="grid grid-cols-2 gap-4 text-body-sm">
                    <div>
                      <dt className="text-muted-sage">Company Type</dt>
                      <dd className="font-medium text-text-parchment capitalize">{job.companyType}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-sage">Location</dt>
                      <dd className="font-medium text-text-parchment">{job.location}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-sage">Work Mode</dt>
                      <dd className="font-medium text-text-parchment capitalize">{getWorkModeLabel(job.workMode)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-sage">Experience Level</dt>
                      <dd className="font-medium text-text-parchment">{getExperienceLabel(job.experienceLevel)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-sage">Source</dt>
                      <dd className="font-medium text-text-parchment">{job.sourceBoard}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-sage">Posted</dt>
                      <dd className="font-medium text-text-parchment font-mono">{formatRelativeTime(job.postedAt)}</dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>
            </Card>

            {/* Application Tracker */}
            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  Application Tracker
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="label">Status</label>
                  <div className="flex flex-wrap gap-2">
                    {(['saved', 'applied', 'interview', 'offer', 'rejected'] as const).map(status => (
                      <button
                        key={status}
                        onClick={() => setApplicationStatus(status)}
                        className={cn(
                          'filter-pill gap-1.5',
                          applicationStatus === status && 'filter-pill-active'
                        )}
                        aria-pressed={applicationStatus === status}
                      >
                        {statusColors[status] === 'success' && <Check className="h-3 w-3" />}
                        {statusColors[status] === 'info' && <Bookmark className="h-3 w-3" />}
                        {statusColors[status] === 'warning' && <Calendar className="h-3 w-3" />}
                        {statusColors[status] === 'danger' && <X className="h-3 w-3" />}
                        {statusColors[status] === 'moss' && <ArrowUpRight className="h-3 w-3" />}
                        {statusLabels[status]}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="label">Notes</label>
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="Interview dates, contact person, follow-up reminders, salary discussion..."
                    className="input min-h-[100px] resize-y font-body"
                    rows={4}
                  />
                </div>

                <div className="flex flex-wrap gap-3 pt-4 border-t border-accent-moss/20">
                  <Button
                    variant={isSaved ? 'secondary' : 'primary'}
                    leftIcon={<Bookmark className="h-4 w-4" />}
                    onClick={() => setIsSaved(!isSaved)}
                  >
                    {isSaved ? 'Saved' : 'Save Job'}
                  </Button>
                  <Button variant="primary" leftIcon={<ExternalLink className="h-4 w-4" />} onClick={() => window.open(job.applyUrl, '_blank', 'noopener,noreferrer')}>
                    Apply Now
                  </Button>
                  <Button variant="outline" leftIcon={<Share2 className="h-4 w-4" />} onClick={() => navigator.share ? navigator.share({ title: `${job.title} at ${job.company}`, url: job.applyUrl }) : navigator.clipboard.writeText(job.applyUrl)}>
                    Share
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <Card variant="elevated" padding="lg">
              <h3 className="font-display text-heading-sm text-text-parchment mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <Button variant="primary" fullWidth leftIcon={<ExternalLink className="h-4 w-4" />} onClick={() => window.open(job.applyUrl, '_blank', 'noopener,noreferrer')}>
                  Apply on Company Site
                </Button>
                <Button variant="secondary" fullWidth leftIcon={<Bookmark className={cn('h-4 w-4', isSaved && 'fill-current text-blue-400')} />} onClick={() => setIsSaved(!isSaved)} className={cn(isSaved && 'text-blue-300 border-[#2F6BFF]/45 bg-[#2F6BFF]/15')}>
                  {isSaved ? 'Remove from Saved' : 'Save for Later'}
                </Button>
                <Button variant="outline" fullWidth leftIcon={<Share2 className="h-4 w-4" />} onClick={() => navigator.share ? navigator.share({ title: `${job.title} at ${job.company}`, url: job.applyUrl }) : navigator.clipboard.writeText(job.applyUrl)}>
                  Share this Job
                </Button>
                <Button variant="ghost" fullWidth leftIcon={<Zap className="h-4 w-4" />}>
                  Skill Match Analysis
                </Button>
              </div>
            </Card>

            {/* Job Meta */}
            <Card variant="default" padding="lg">
              <h3 className="font-display text-heading-sm text-text-parchment mb-4">Job Details</h3>
              <dl className="space-y-4 text-body-sm">
                <div>
                  <dt className="text-muted-sage">Freshness</dt>
                  <dd className="font-mono text-text-parchment capitalize">{job.freshnessTag}</dd>
                </div>
                <div>
                  <dt className="text-muted-sage">Ghost Risk Score</dt>
                  <dd className="font-mono text-text-parchment">{job.ghostRiskScore}/100</dd>
                </div>
                <div>
                  <dt className="text-muted-sage">Posting Reality</dt>
                  <dd className="font-mono text-text-parchment capitalize">{job.ghostRiskLevel}</dd>
                </div>
                <div>
                  <dt className="text-muted-sage">Source</dt>
                  <dd className="font-mono text-text-parchment">{job.sourceBoard}</dd>
                </div>
                {job.salaryRange && (
                  <div>
                    <dt className="text-muted-sage">Salary Range</dt>
                    <dd className="font-mono text-text-parchment">₹{Math.round(job.salaryRange.min / 100000)}L–{Math.round(job.salaryRange.max / 100000)}L</dd>
                  </div>
                )}
              </dl>
            </Card>

            {/* Related Jobs */}
            {relatedJobs.length > 0 && (
              <Card variant="default" padding="lg">
                <h3 className="font-display text-heading-sm text-text-parchment mb-4">Similar Roles</h3>
                <div className="space-y-3">
                  {relatedJobs.map(relatedJob => (
                    <JobCard
                      key={relatedJob.id}
                      job={relatedJob}
                      compact
                      onViewDetails={(related) => router.push(`/jobs/${related.slug}`)}
                    />
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}