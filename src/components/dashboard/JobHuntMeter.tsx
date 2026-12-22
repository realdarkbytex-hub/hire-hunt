'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Bell,
  BookmarkCheck,
  Briefcase,
  CheckCircle2,
  Clock,
  FileText,
  Play,
  Sparkles,
  Square,
  Trophy,
} from 'lucide-react';
import type { Application, ApplicationStatus, Job } from '@/types/job';
import { FitRing } from '@/components/jobs/FitRing';
import { useCountUp } from '@/lib/motion';
import { formatSalary } from '@/lib/jobs/salary';
import {
  type DailyHuntState,
  FOCUS_STORAGE_KEY,
  addFocusSession,
  createEmptyDailyState,
  formatSummaryDuration,
  formatTimerClock,
  parseDailyHuntState,
  todayDateKey,
  toggleDailyTask,
  totalFocusSeconds,
} from '@/lib/focus-session';

const SPRING_SNAPPY = { type: 'spring' as const, stiffness: 360, damping: 30, mass: 0.9 };
const SPRING_CHECK = { type: 'spring' as const, stiffness: 420, damping: 28 };
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const PIPELINE_STAGES: Array<{
  key: Extract<ApplicationStatus, 'saved' | 'applied' | 'interview'>;
  label: string;
  next: Extract<ApplicationStatus, 'applied' | 'interview'> | null;
  nextLabel: string | null;
}> = [
  { key: 'saved', label: 'Saved', next: 'applied', nextLabel: 'Mark applied' },
  { key: 'applied', label: 'Applied', next: 'interview', nextLabel: 'Move to interview' },
  { key: 'interview', label: 'Interview', next: null, nextLabel: null },
];

function AnimatedCounter({ value }: { value: number }) {
  const shown = useCountUp(value);
  return <span className="tabular-nums">{shown}</span>;
}

function AnimatedCheckIcon({ checked, reduced }: { checked: boolean; reduced: boolean }) {
  return (
    <span
      className={`relative inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border transition-colors ${
        checked
          ? 'border-[var(--color-emerald-primary)] bg-[var(--color-emerald-primary)] text-white'
          : 'border-[var(--color-border-strong)] bg-transparent'
      }`}
      aria-hidden="true"
    >
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
        <motion.path
          d="M2.25 6.3L4.9 8.95L9.75 3.35"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{
            pathLength: checked ? 1 : 0,
            opacity: checked ? 1 : 0,
          }}
          transition={reduced ? { duration: 0 } : { duration: 0.24, ease: EASE_OUT }}
        />
      </svg>
    </span>
  );
}

interface JobHuntMeterProps {
  apps: Application[];
  jobs: Job[];
  onMoveStatus: (appId: string, nextStatus: ApplicationStatus) => void;
  byStatus: Record<ApplicationStatus, number>;
  resumeCompleteness: number;
  alertCount: number;
  bestFit: number | null;
  skillsCount: number;
  hi: boolean;
}

export function JobHuntMeter({
  apps,
  jobs,
  onMoveStatus,
  byStatus,
  resumeCompleteness,
  alertCount,
  bestFit,
  skillsCount,
  hi,
}: JobHuntMeterProps) {
  const reduced = Boolean(useReducedMotion());
  const [daily, setDaily] = useState<DailyHuntState>(() => createEmptyDailyState());
  const [hydrated, setHydrated] = useState(false);

  // Focus timer state
  const [activeTaskId, setActiveTaskId] = useState<string>('apply-5');
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [startedClockLabel, setStartedClockLabel] = useState<string | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const startedIsoRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      const loaded = parseDailyHuntState(window.localStorage.getItem(FOCUS_STORAGE_KEY), todayDateKey());
      setDaily(loaded);
    } catch {
      setDaily(createEmptyDailyState());
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(FOCUS_STORAGE_KEY, JSON.stringify(daily));
    } catch {
      // ignore quota errors
    }
  }, [daily, hydrated]);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      if (startedAtRef.current !== null) {
        setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [isRunning]);

  const activeTask = daily.tasks.find((t) => t.id === activeTaskId) ?? daily.tasks[0];
  const savedFocusSec = totalFocusSeconds(daily);
  const liveTotalFocusSec = savedFocusSec + (isRunning ? elapsedSec : 0);
  const completedTasks = daily.tasks.filter((t) => t.completed);

  const handleStart = () => {
    if (isRunning) return;
    const now = Date.now();
    const d = new Date(now);
    startedAtRef.current = now;
    startedIsoRef.current = d.toISOString();
    setStartedClockLabel(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
    setElapsedSec(0);
    setIsRunning(true);
  };

  const handleStop = () => {
    if (!isRunning) return;
    const now = Date.now();
    const durationSec = startedAtRef.current !== null ? Math.max(1, Math.floor((now - startedAtRef.current) / 1000)) : elapsedSec;
    const startedAt = startedIsoRef.current ?? new Date(now - durationSec * 1000).toISOString();
    const endedAt = new Date(now).toISOString();
    setIsRunning(false);
    setStartedClockLabel(null);
    startedAtRef.current = null;
    startedIsoRef.current = null;
    setElapsedSec(0);
    if (durationSec >= 1) {
      setDaily((prev) =>
        addFocusSession(prev, {
          id: `sess-${now}`,
          taskId: activeTask.id,
          taskLabel: activeTask.label,
          startedAt,
          endedAt,
          durationSec,
        })
      );
    }
  };

  const handleToggleTask = (taskId: string) => {
    setDaily((prev) => toggleDailyTask(prev, taskId));
  };

  const counterItems = [
    { label: 'Saved', value: byStatus.saved, icon: BookmarkCheck, href: '/tracker' },
    { label: 'Applied', value: byStatus.applied, icon: Briefcase, href: '/tracker' },
    { label: 'Interview', value: byStatus.interview, icon: Clock, href: '/tracker' },
    { label: 'Offers', value: byStatus.offer, icon: Trophy, href: '/tracker' },
  ];

  const jobMap = useMemo(() => {
    const map = new Map<string, Job>();
    for (const j of jobs) {
      map.set(j.id, j);
      if (j.slug) map.set(j.slug, j);
    }
    return map;
  }, [jobs]);

  // Real salary/company mini cards (disclosed salaries first)
  const salaryMiniJobs = useMemo(() => {
    const withSalary = jobs.filter((j) => !j.isSample && formatSalary(j).isDisclosed);
    return (withSalary.length >= 3 ? withSalary : jobs.filter((j) => !j.isSample)).slice(0, 3);
  }, [jobs]);

  const todayDisplay = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-IN', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
    } catch {
      return 'Today';
    }
  }, []);

  return (
    <div className="space-y-6">
      {/* Inline Meter-style date & live summary */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[13.5px] font-medium text-[var(--color-ink-secondary)]">
          {todayDisplay} ·{' '}
          <span className="font-semibold text-[var(--color-ink)] tabular-nums">
            {formatSummaryDuration(liveTotalFocusSec)}
          </span>{' '}
          {hi ? 'aaj focus kiya' : 'focused today'} ·{' '}
          <span className="font-semibold text-[var(--color-ink)] tabular-nums">
            {completedTasks.length}/{daily.tasks.length}
          </span>{' '}
          {hi ? 'tasks complete' : 'tasks complete'}
        </p>
      </div>

      {/* 1. Animated Counter Strip: Saved, Applied, Interview, Offers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {counterItems.map(({ label, value, icon: Icon, href }) => (
          <div key={label}>
            <Link
              href={href}
              className="hh-meter-lift block rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 min-h-[44px]"
            >
              <span className="flex items-center justify-between text-[12.5px] font-medium text-[var(--color-ink-secondary)]">
                <span>{label}</span>
                <Icon className="h-4 w-4 text-[var(--color-emerald-mid)]" aria-hidden="true" />
              </span>
              <span className="mt-2 block font-display text-[30px] font-bold leading-none text-[var(--color-heading)]">
                <AnimatedCounter value={value} />
              </span>
            </Link>
          </div>
        ))}
      </div>

      {/* 2. Hero Focus Timer (152deg soft emerald gradient) + AI Fit Ring Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section
          aria-label="Focus timer"
          className="hh-meter-hero lg:col-span-2 rounded-[20px] p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#D6F7E8]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isRunning ? 'bg-[#5EBE97] animate-pulse' : 'bg-[#D6F7E8]/60'
                  }`}
                  aria-hidden="true"
                />
                {isRunning
                  ? `${hi ? 'Chalu hai' : 'Running since'} ${startedClockLabel ?? ''}`
                  : hi
                    ? 'Focus ke liye taiyaar'
                    : 'Ready to focus'}
              </div>
              <h2 className="mt-1.5 font-display text-[22px] sm:text-[26px] font-bold leading-tight text-white">
                {activeTask.label}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-[#D6F7E8]">
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-medium">
                  {activeTask.category}
                </span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-medium tabular-nums">
                  {formatSummaryDuration(savedFocusSec)} logged today
                </span>
              </div>
            </div>

            <motion.button
              type="button"
              onClick={isRunning ? handleStop : handleStart}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              transition={SPRING_SNAPPY}
              className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-[12px] bg-[#F7F4EC] px-5 py-3 text-[14px] font-semibold text-[#10231A] transition-colors hover:bg-white cursor-pointer min-h-[44px]"
            >
              {isRunning ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Stop &amp; log</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Start focus</span>
                </>
              )}
            </motion.button>
          </div>

          <div className="font-display text-[44px] sm:text-[56px] font-bold leading-none tracking-[-0.03em] text-white tabular-nums">
            {formatTimerClock(elapsedSec)}
          </div>

          {/* Recessed inner task switcher (matches Meter's inner glass row) */}
          <div className="rounded-[14px] border border-white/15 bg-white/10 p-3">
            <p className="text-[11.5px] font-medium text-[#D6F7E8]/90 mb-2">
              {hi ? 'Task chuno' : 'Switch focus task'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {daily.tasks.map((task) => {
                const selected = task.id === activeTask.id;
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => {
                      if (!isRunning) setActiveTaskId(task.id);
                    }}
                    disabled={isRunning && !selected}
                    className={`flex items-center justify-between gap-2 rounded-[10px] border px-3 py-2 text-left text-[12.5px] font-medium transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed min-h-[42px] ${
                      selected
                        ? 'border-white/35 bg-white/20 text-white'
                        : 'border-white/10 bg-white/10 text-[#D6F7E8] hover:bg-white/15'
                    }`}
                  >
                    <span className="truncate">{task.label}</span>
                    {selected && isRunning && (
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#5EBE97]" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right flat panel: AI Fit Ring + readiness snapshot */}
        <section
          aria-label="AI Fit snapshot"
          className="rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--color-ink)]">
              <Sparkles className="h-4 w-4 text-[var(--color-emerald-mid)]" aria-hidden="true" />
              Best AI fit
            </span>
            <Link href="/profile" className="text-[12.5px] font-medium text-[var(--color-primary)] hover:underline">
              {skillsCount ? 'Update skills' : 'Add skills'}
            </Link>
          </div>

          <div className="flex items-center gap-4 py-1">
            {bestFit !== null ? (
              <FitRing score={bestFit} size={104} />
            ) : (
              <div
                className="flex h-[104px] w-[104px] shrink-0 items-center justify-center rounded-full border-4 border-[var(--color-surface-muted)] font-display text-[26px] font-bold text-[var(--color-ink-secondary)]"
                aria-label="No AI fit score yet"
              >
                —
              </div>
            )}
            <div className="min-w-0">
              <p className="font-display text-[16px] font-semibold text-[var(--color-heading)]">
                {bestFit !== null
                  ? hi
                    ? 'Aapki skills ke mutabik'
                    : 'Matched to your skills'
                  : hi
                    ? 'Skills add karo'
                    : 'No skills added yet'}
              </p>
              <p className="mt-1 text-[12.5px] leading-snug text-[var(--color-ink-secondary)]">
                {skillsCount
                  ? `${skillsCount} skill${skillsCount === 1 ? '' : 's'} checked across live catalog roles.`
                  : hi
                    ? 'Profile mein skills daalo to real fit score yahan dikhega.'
                    : 'Add skills on your profile to compute a real fit score.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[var(--color-border)]">
            <Link href="/resume" className="rounded-[12px] bg-[var(--color-bg)] px-3 py-2.5 hover:bg-[var(--color-surface-muted)] transition-colors">
              <span className="flex items-center gap-1.5 text-[11.5px] text-[var(--color-ink-secondary)]">
                <FileText className="h-3.5 w-3.5 text-[var(--color-emerald-mid)]" aria-hidden="true" />
                Resume
              </span>
              <span className="mt-1 block font-display text-[18px] font-bold text-[var(--color-heading)] tabular-nums">
                {resumeCompleteness}%
              </span>
            </Link>
            <Link href="/alerts" className="rounded-[12px] bg-[var(--color-bg)] px-3 py-2.5 hover:bg-[var(--color-surface-muted)] transition-colors">
              <span className="flex items-center gap-1.5 text-[11.5px] text-[var(--color-ink-secondary)]">
                <Bell className="h-3.5 w-3.5 text-[var(--color-emerald-mid)]" aria-hidden="true" />
                Alerts
              </span>
              <span className="mt-1 block font-display text-[18px] font-bold text-[var(--color-heading)] tabular-nums">
                {alertCount}
              </span>
            </Link>
          </div>
        </section>
      </div>

      {/* 3. Task Checklist <-> Today's Job Hunt Summary (Meter invoice-line pattern) */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Left: Checklist */}
        <section
          aria-label="Daily job hunt tasks"
          className="lg:col-span-2 rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-[17px] font-semibold text-[var(--color-heading)]">
              {hi ? 'Aaj ke tasks' : "Today's checklist"}
            </h2>
            <span className="text-[12px] font-medium text-[var(--color-ink-secondary)] tabular-nums">
              {completedTasks.length}/{daily.tasks.length} done
            </span>
          </div>
          <p className="text-[12.5px] text-[var(--color-ink-secondary)] mb-4">
            {hi
              ? 'Task tick karo — woh seedha summary panel mein add hoga.'
              : 'Tick an item to fold it straight into today’s summary.'}
          </p>

          <ul className="space-y-2.5">
            {daily.tasks.map((task) => (
              <li key={task.id}>
                <motion.button
                  type="button"
                  onClick={() => handleToggleTask(task.id)}
                  whileTap={reduced ? undefined : { scale: 0.985 }}
                  transition={SPRING_CHECK}
                  aria-pressed={task.completed}
                  className={`flex w-full items-center justify-between gap-3 rounded-[12px] border px-3.5 py-3 text-left transition-colors cursor-pointer min-h-[48px] ${
                    task.completed
                      ? 'border-[var(--color-emerald-mid)]/45 bg-[var(--color-primary-soft)]/50'
                      : 'border-[var(--color-border)] bg-[var(--color-bg)] hover:border-[var(--color-border-strong)]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <AnimatedCheckIcon checked={task.completed} reduced={reduced} />
                    <span
                      className={`text-[14px] font-medium truncate ${
                        task.completed
                          ? 'text-[var(--color-ink-secondary)] line-through'
                          : 'text-[var(--color-ink)]'
                      }`}
                    >
                      {task.label}
                    </span>
                  </span>
                  <span className="text-[11.5px] font-medium text-[var(--color-ink-secondary)] shrink-0">
                    {task.category}
                  </span>
                </motion.button>
              </li>
            ))}
          </ul>
        </section>

        {/* Right: Paper-like "Today's job hunt summary" panel */}
        <section
          aria-label="Today's job hunt summary"
          className="hh-meter-summary-card lg:col-span-3 rounded-[20px] overflow-hidden flex flex-col"
        >
          <div className="hh-meter-summary-accent w-full" aria-hidden="true" />
          <div className="p-5 sm:p-6 flex flex-1 flex-col justify-between gap-5">
            <div>
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--color-border)]">
                <div>
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[var(--color-emerald-mid)]">
                    HireHunt Daily Log
                  </p>
                  <h2 className="mt-1 font-display text-[19px] font-bold text-[var(--color-heading)]">
                    Today&apos;s job hunt summary
                  </h2>
                </div>
                <span className="shrink-0 whitespace-nowrap rounded-full border border-[var(--color-border)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--color-ink-secondary)] tabular-nums">
                  {daily.dateKey}
                </span>
              </div>

              <div className="mt-4 space-y-2">
                <div className="grid grid-cols-12 text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--color-ink-secondary)] pb-1.5">
                  <span className="col-span-7">Item</span>
                  <span className="col-span-2 text-right">Type</span>
                  <span className="col-span-3 text-right">Status</span>
                </div>

                {completedTasks.length === 0 && daily.sessions.length === 0 ? (
                  <p className="py-6 text-center text-[13.5px] text-[var(--color-ink-secondary)]">
                    {hi
                      ? 'Left se task tick karo ya focus timer stop karo — entry yahan aayegi.'
                      : 'Tick a task on the left or stop a focus session — it lands here as a line.'}
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--color-border)]">
                    <AnimatePresence initial={false}>
                      {completedTasks.map((task) => (
                        <motion.li
                          key={`task-${task.id}`}
                          layout={!reduced}
                          initial={reduced ? false : { opacity: 0, y: -8, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={reduced ? undefined : { opacity: 0, y: -6, scale: 0.98 }}
                          transition={SPRING_SNAPPY}
                          className="grid grid-cols-12 items-center py-2.5 text-[13.5px]"
                        >
                          <span className="col-span-7 flex items-center gap-2 font-medium text-[var(--color-ink)] truncate pr-2">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-emerald-mid)]" aria-hidden="true" />
                            <span className="truncate">{task.label}</span>
                          </span>
                          <span className="col-span-2 text-right text-[12px] text-[var(--color-ink-secondary)]">
                            Task
                          </span>
                          <span className="col-span-3 text-right text-[12px] font-semibold text-[var(--color-emerald-primary)]">
                            Done
                          </span>
                        </motion.li>
                      ))}
                      {daily.sessions.map((session) => (
                        <motion.li
                          key={session.id}
                          layout={!reduced}
                          initial={reduced ? false : { opacity: 0, y: -8, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={reduced ? undefined : { opacity: 0, y: -6 }}
                          transition={SPRING_SNAPPY}
                          className="grid grid-cols-12 items-center py-2.5 text-[13.5px]"
                        >
                          <span className="col-span-7 flex items-center gap-2 font-medium text-[var(--color-ink)] truncate pr-2">
                            <Clock className="h-4 w-4 shrink-0 text-[var(--color-emerald-mid)]" aria-hidden="true" />
                            <span className="truncate">{session.taskLabel}</span>
                          </span>
                          <span className="col-span-2 text-right text-[12px] text-[var(--color-ink-secondary)]">
                            Focus
                          </span>
                          <span className="col-span-3 text-right text-[12.5px] font-semibold text-[var(--color-heading)] tabular-nums">
                            {formatSummaryDuration(session.durationSec)}
                          </span>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--color-border-strong)] flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[12px] font-medium text-[var(--color-ink-secondary)]">
                  Tasks completed
                </p>
                <p className="font-display text-[20px] font-bold text-[var(--color-heading)] tabular-nums">
                  {completedTasks.length} / {daily.tasks.length}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[12px] font-medium text-[var(--color-ink-secondary)]">
                  Total focus time
                </p>
                <p className="font-display text-[28px] font-bold leading-none text-[var(--color-emerald-primary)] tabular-nums">
                  {formatSummaryDuration(liveTotalFocusSec)}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 4. Interactive Application Pipeline (Saved -> Applied -> Interview) */}
      <section
        aria-label="Application pipeline"
        className="rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-[17px] font-semibold text-[var(--color-heading)]">
              Application pipeline
            </h2>
            <p className="text-[12.5px] text-[var(--color-ink-secondary)]">
              {hi
                ? 'Cards ko Saved se Applied aur Interview mein smoothly move karo.'
                : 'Move your saved roles smoothly from Saved to Applied to Interview.'}
            </p>
          </div>
          <Link
            href="/tracker"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-[10px] border border-[var(--color-border)] text-[13px] font-semibold text-[var(--color-primary)] hover:border-[var(--color-border-strong)] transition-colors"
          >
            Open tracker
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {PIPELINE_STAGES.map((stage) => {
            const stageApps = apps.filter((a) => a.status === stage.key);
            return (
              <div
                key={stage.key}
                className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-bg)] p-3 min-h-[132px] flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between px-1">
                  <span className="text-[12.5px] font-semibold text-[var(--color-ink)]">
                    {stage.label}
                  </span>
                  <span className="rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] px-2 py-0.5 text-[11.5px] font-semibold text-[var(--color-ink-secondary)] tabular-nums">
                    {stageApps.length}
                  </span>
                </div>

                {stageApps.length === 0 ? (
                  <p className="px-1 py-4 text-[12.5px] text-[var(--color-ink-secondary)]">
                    {stage.key === 'saved'
                      ? hi
                        ? 'Abhi koi job save nahi ki.'
                        : 'No saved roles yet.'
                      : `No ${stage.label.toLowerCase()} applications yet.`}
                  </p>
                ) : (
                  <div className="space-y-2">
                    <AnimatePresence initial={false}>
                      {stageApps.slice(0, 4).map((app) => {
                        const job = jobMap.get(app.jobId) ?? jobMap.get(app.jobSlug);
                        return (
                          <motion.div
                            key={app.id}
                            layout={!reduced}
                            layoutId={`pipe-card-${app.id}`}
                            initial={reduced ? false : { opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={reduced ? undefined : { opacity: 0, scale: 0.96 }}
                            transition={SPRING_SNAPPY}
                            className="hh-meter-lift rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface)] p-3"
                          >
                            <p className="text-[13px] font-semibold text-[var(--color-ink)] truncate">
                              {job?.title ?? app.jobSlug.replace(/-/g, ' ')}
                            </p>
                            <p className="mt-0.5 text-[11.5px] text-[var(--color-ink-secondary)] truncate">
                              {job?.company ?? 'Saved role'}
                            </p>
                            {stage.next && stage.nextLabel && (
                              <button
                                type="button"
                                onClick={() => onMoveStatus(app.id, stage.next!)}
                                className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
                              >
                                {stage.nextLabel}
                                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                              </button>
                            )}
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Compact Salary & Company Mini Cards (real catalog only) */}
      {salaryMiniJobs.length > 0 && (
        <section aria-label="Salary and company snapshots">
          <h2 className="font-display text-[17px] font-semibold text-[var(--color-heading)] mb-3">
            Salary &amp; company snapshots
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {salaryMiniJobs.map((job) => {
              const salary = formatSalary(job);
              return (
                <Link
                  key={job.id}
                  href={`/jobs/${job.slug}`}
                  className="hh-meter-lift rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex flex-col justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium text-[var(--color-ink-secondary)] truncate">
                      {job.company}
                    </p>
                    <p className="mt-0.5 text-[14px] font-semibold text-[var(--color-heading)] truncate">
                      {job.title}
                    </p>
                  </div>
                  <p className="text-[13px] font-semibold text-[var(--color-emerald-primary)] tabular-nums">
                    {salary.label}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
