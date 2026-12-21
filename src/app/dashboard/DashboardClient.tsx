'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Bell, BookmarkCheck, FileText, Sparkles } from 'lucide-react';
import type { Application, Job } from '@/types/job';
import { readStoredApplications } from '@/lib/jobs/saved-store';
import { parseResume, RESUME_STORAGE_KEY } from '@/lib/resume';
import { ALERTS_KEY, parseAlerts } from '@/lib/phase5';
import { readUserSkills } from '@/lib/user-skills';
import { computeKeywordFitScore } from '@/lib/ai-fallback';
import { dashboardSummary, recommendJobs } from '@/lib/prefs';
import { JobCard } from '@/components/jobs/JobCard';
import { toggleSavedJobInStore, readSavedJobIds } from '@/lib/jobs/saved-store';

const STATUS_LABEL: Record<Application['status'], string> = {
  saved: 'Saved', applied: 'Applied', interview: 'Interview', offer: 'Offer', rejected: 'Rejected',
};

export function DashboardClient({ jobs }: { jobs: Job[] }) {
  const { status } = useSession();
  const [apps, setApps] = useState<Application[]>([]);
  const [resumeFields, setResumeFields] = useState<boolean[]>([]);
  const [alertCount, setAlertCount] = useState(0);
  const [skills, setSkills] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setApps(readStoredApplications());
    const r = parseResume(localStorage.getItem(RESUME_STORAGE_KEY));
    setResumeFields([!!r.name, !!r.email, !!r.summary, r.skills.length > 0,
      r.experience.some((e) => e.role), r.education.some((e) => e.degree)]);
    setAlertCount(parseAlerts(localStorage.getItem(ALERTS_KEY)).length);
    setSkills(readUserSkills());
    setSavedIds(readSavedJobIds());
    if (status === 'authenticated') {
      fetch('/api/applications').then((res) => (res.ok ? res.json() : null))
        .then((d) => { if (Array.isArray(d?.applications)) setApps(d.applications); })
        .catch(() => { /* guest/local data already shown */ });
    }
  }, [status]);

  const summary = dashboardSummary(apps, resumeFields, alertCount, skills.length);
  const recommended = useMemo(() => recommendJobs(jobs, skills), [jobs, skills]);
  const bestFit = useMemo(() => {
    if (!skills.length || !jobs.length) return null;
    return Math.max(...jobs.slice(0, 300).map((j) => computeKeywordFitScore(j, { education: '', skills }).fitScore));
  }, [jobs, skills]);

  const cards = [
    { icon: BookmarkCheck, label: 'Applications', value: String(summary.total), href: '/tracker',
      sub: `${summary.byStatus.applied} applied · ${summary.byStatus.interview} interview · ${summary.byStatus.offer} offer` },
    { icon: FileText, label: 'Resume completeness', value: `${summary.resumeCompleteness}%`, href: '/resume',
      sub: summary.resumeCompleteness >= 80 ? 'ATS check ke liye taiyaar' : 'Resume poora karo, ATS score badhega' },
    { icon: Bell, label: 'Job alerts', value: String(summary.alertCount), href: '/alerts',
      sub: summary.alertCount ? 'Nayi matching jobs yahan dikhengi' : 'Pehla alert banao' },
    { icon: Sparkles, label: 'Best AI fit', value: bestFit === null ? '—' : `${bestFit}%`, href: '/#ai',
      sub: skills.length ? `${skills.length} skills par based` : 'Skills add karo, fit score milega' },
  ];

  return (
    <div className="container-hh py-8 sm:py-10">
      <h1 className="font-display text-[26px] sm:text-[32px] font-bold text-[var(--color-heading)]">Dashboard</h1>
      <p className="mt-1 text-[14px] text-[var(--color-ink-secondary)]">
        {status === 'authenticated' ? 'Tumhara account data' : 'Guest data is device par hai — sign in karne se save rahega'}
      </p>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map(({ icon: Icon, label, value, href, sub }) => (
          <Link key={label} href={href} className="hh-glass-card p-4 block min-h-[44px]">
            <span className="flex items-center gap-2 text-[13px] font-medium text-[var(--color-ink-secondary)]">
              <Icon className="h-4 w-4 text-[var(--color-emerald-mid)]" aria-hidden="true" />{label}
            </span>
            <span className="block mt-2 font-display text-[28px] font-bold text-[var(--color-ink)] tabular-nums">{value}</span>
            <span className="block mt-1 text-[12.5px] text-[var(--color-ink-secondary)]">{sub}</span>
          </Link>
        ))}
      </div>

      <div className="mt-4 hh-glass-card p-4">
        <h2 className="font-display text-[16px] font-semibold text-[var(--color-ink)]">Application pipeline</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {(Object.keys(STATUS_LABEL) as Application['status'][]).map((s) => (
            <span key={s} className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-[13px] font-medium text-[var(--color-ink)]">
              {STATUS_LABEL[s]} <strong className="tabular-nums">{summary.byStatus[s]}</strong>
            </span>
          ))}
          <Link href="/tracker" className="inline-flex items-center min-h-[44px] px-3 text-[13px] font-semibold text-[var(--color-primary)] hover:underline">Tracker kholo</Link>
        </div>
      </div>

      <h2 className="mt-8 font-display text-[20px] font-bold text-[var(--color-heading)]">
        {skills.length ? 'Tumhari skills ke hisaab se jobs' : 'Recommended jobs'}
      </h2>
      {recommended.length === 0 ? (
        <p className="mt-3 text-[14px] text-[var(--color-ink-secondary)]">Abhi matching job nahi mili. <Link href="/" className="font-semibold text-[var(--color-primary)] hover:underline">Saari jobs dekho</Link></p>
      ) : (
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-3">
          {recommended.map((job) => (
            <JobCard key={job.id} job={job} isSaved={savedIds.has(job.id)}
              onSave={(j) => setSavedIds(new Set(toggleSavedJobInStore(j)))} />
          ))}
        </div>
      )}
    </div>
  );
}
