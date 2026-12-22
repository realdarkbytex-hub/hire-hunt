'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Bell, Briefcase, FileText, Sparkles, User } from 'lucide-react';
import { parseResume, RESUME_STORAGE_KEY } from '@/lib/resume';
import { readUserSkills } from '@/lib/user-skills';
import { ALERTS_KEY } from '@/lib/phase5';
import { APPLICATIONS_STORAGE_KEY, SAVED_IDS_STORAGE_KEY } from '@/lib/jobs/saved-store';

interface GuestSummary {
  name: string;
  headline: string;
  skills: string[];
  resumeSkills: string[];
  applications: number;
  saved: number;
  alerts: number;
}

const empty: GuestSummary = {
  name: '', headline: '', skills: [], resumeSkills: [], applications: 0, saved: 0, alerts: 0,
};

function countArray(key: string): number {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value.length : 0;
  } catch {
    return 0;
  }
}

export function GuestProfile() {
  const [summary, setSummary] = useState<GuestSummary>(empty);

  useEffect(() => {
    const resume = parseResume(localStorage.getItem(RESUME_STORAGE_KEY));
    setSummary({
      name: resume.name,
      headline: resume.headline,
      skills: readUserSkills(),
      resumeSkills: resume.skills,
      applications: countArray(APPLICATIONS_STORAGE_KEY),
      saved: countArray(SAVED_IDS_STORAGE_KEY),
      alerts: countArray(ALERTS_KEY),
    });
  }, []);

  const skills = [...new Set([...summary.skills, ...summary.resumeSkills])].slice(0, 20);

  return (
    <div className="min-h-[calc(100vh-16rem)] bg-[var(--color-bg)]">
      <div className="container-hh py-10 max-w-3xl space-y-6">
        <div>
          <h1 className="font-display text-[28px] font-bold text-[var(--color-ink)]">Your profile</h1>
          <p className="text-[14px] text-[var(--color-ink-secondary)] mt-1">
            Everything works without an account. This device keeps your guest progress.
          </p>
        </div>

        <section className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-[10px] bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
              <User className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-[18px] font-semibold text-[var(--color-ink)] truncate">
                {summary.name || 'Guest profile'}
              </h2>
              <p className="text-[14px] text-[var(--color-ink-secondary)]">
                {summary.headline || 'Add your headline in the resume builder whenever you like.'}
              </p>
            </div>
          </div>

          {skills.length > 0 ? (
            <div>
              <h3 className="text-[13px] font-semibold text-[var(--color-ink)] mb-2">Your skills</h3>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span key={skill} className="px-3 py-1.5 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[13px] font-medium">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-[14px] text-[var(--color-ink-secondary)]">
              No skills added yet — AI Fit and recommendations get better once you add a few.
            </p>
          )}

          <div className="grid grid-cols-3 gap-3 pt-5 border-t border-[var(--color-border)] text-center">
            {[
              { icon: Briefcase, value: summary.applications, label: 'Tracked' },
              { icon: Sparkles, value: summary.saved, label: 'Saved' },
              { icon: Bell, value: summary.alerts, label: 'Alerts' },
            ].map(({ icon: Icon, value, label }) => (
              <div key={label} className="rounded-[10px] bg-[var(--color-surface-muted)] px-2 py-4">
                <Icon className="h-4 w-4 mx-auto text-[var(--color-primary)]" aria-hidden="true" />
                <div className="mt-1 text-[20px] font-bold tabular-nums text-[var(--color-ink)]">{value}</div>
                <div className="text-[12px] text-[var(--color-ink-secondary)]">{label}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="/tracker" className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[10px] bg-[var(--color-primary-action)] hover:bg-[var(--color-primary-action-hover)] text-[var(--color-on-primary-action)] text-[14px] font-semibold">
              Open tracker <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/resume" className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[10px] border border-[var(--color-border)] text-[var(--color-ink)] text-[14px] font-semibold">
              <FileText className="h-4 w-4" aria-hidden="true" /> Resume
            </Link>
          </div>
        </section>

        <section className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <h2 className="font-display text-[16px] font-semibold text-[var(--color-ink)]">Want this on every device?</h2>
            <p className="text-[14px] text-[var(--color-ink-secondary)] mt-1">
              Sign in only if you want your resume, tracker and alerts synced. Nothing here needs an account.
            </p>
          </div>
          <Link href="/sign-in?callbackUrl=/profile" className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-[10px] border border-[var(--color-border)] text-[var(--color-ink)] text-[14px] font-semibold shrink-0">
            Sign in to sync
          </Link>
        </section>
      </div>
    </div>
  );
}
