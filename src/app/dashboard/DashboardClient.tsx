'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import type { Application, ApplicationStatus, Job } from '@/types/job';
import {
  APPLICATIONS_STORAGE_KEY,
  readStoredApplications,
  toggleSavedJobInStore,
  readSavedJobIds,
} from '@/lib/jobs/saved-store';
import { parseResume, RESUME_STORAGE_KEY } from '@/lib/resume';
import { ALERTS_KEY, parseAlerts } from '@/lib/phase5';
import { readUserSkills } from '@/lib/user-skills';
import { computeKeywordFitScore } from '@/lib/ai-fallback';
import { dashboardSummary, recommendJobs } from '@/lib/prefs';
import { JobCard } from '@/components/jobs/JobCard';
import { JobHuntMeter } from '@/components/dashboard/JobHuntMeter';
import { usePrefs } from '@/components/providers/AppPrefs';

export function DashboardClient({ jobs }: { jobs: Job[] }) {
  const { status } = useSession();
  const { lang } = usePrefs();
  const hi = lang === 'hi';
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
        .catch(() => { /* local data already shown */ });
    }
  }, [status]);

  const handleMoveStatus = useCallback(
    (appId: string, nextStatus: ApplicationStatus) => {
      const now = new Date().toISOString();
      setApps((prev) => {
        const updated = prev.map((a) =>
          a.id === appId ? { ...a, status: nextStatus, updatedAt: now } : a
        );
        if (status !== 'authenticated') {
          try {
            window.localStorage.setItem(APPLICATIONS_STORAGE_KEY, JSON.stringify(updated));
          } catch {
            // ignore quota errors
          }
        }
        return updated;
      });
      if (status === 'authenticated' && !appId.startsWith('saved-')) {
        void fetch(`/api/applications/${encodeURIComponent(appId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextStatus }),
        }).catch(() => { /* keep optimistic state; tracker can re-sync */ });
      }
    },
    [status]
  );

  const summary = dashboardSummary(apps, resumeFields, alertCount, skills.length);
  const recommended = useMemo(() => recommendJobs(jobs, skills), [jobs, skills]);
  const bestFit = useMemo(() => {
    if (!skills.length || !jobs.length) return null;
    return Math.max(...jobs.slice(0, 300).map((j) => computeKeywordFitScore(j, { education: '', skills }).fitScore));
  }, [jobs, skills]);

  return (
    <div className="container-hh py-8 sm:py-10">
      <header className="mb-6">
        <h1 className="font-display text-[28px] sm:text-[34px] font-bold text-[var(--color-heading)]">
          Dashboard
        </h1>
        <p className="mt-1 text-[14px] text-[var(--color-ink-secondary)]">
          {status === 'authenticated'
            ? hi ? 'Tumhara account data aur aaj ka focus log' : 'Your account data and daily focus log'
            : hi ? 'Guest data is device par safe hai — sign in sirf sync ke liye' : 'Local data stays on this device — sign in to sync across devices'}
        </p>
      </header>

      <JobHuntMeter
        apps={apps}
        jobs={jobs}
        onMoveStatus={handleMoveStatus}
        byStatus={summary.byStatus}
        resumeCompleteness={summary.resumeCompleteness}
        alertCount={summary.alertCount}
        bestFit={bestFit}
        skillsCount={skills.length}
        hi={hi}
      />

      <h2 className="mt-10 font-display text-[20px] font-bold text-[var(--color-heading)]">
        {skills.length ? (hi ? 'Tumhari skills ke hisaab se jobs' : 'Jobs matched to your skills') : 'Recommended jobs'}
      </h2>
      {recommended.length === 0 ? (
        <p className="mt-3 text-[14px] text-[var(--color-ink-secondary)]">
          {hi ? 'Abhi matching job nahi mili.' : 'No matching jobs yet.'}{' '}
          <Link href="/" className="font-semibold text-[var(--color-primary)] hover:underline">
            {hi ? 'Saari jobs dekho' : 'Browse all jobs'}
          </Link>
        </p>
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
