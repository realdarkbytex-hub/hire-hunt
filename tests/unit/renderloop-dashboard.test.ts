import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  DEFAULT_DAILY_TASKS,
  addFocusSession,
  createEmptyDailyState,
  formatSummaryDuration,
  formatTimerClock,
  parseDailyHuntState,
  toggleDailyTask,
  totalFocusSeconds,
} from '@/lib/focus-session';

describe('RenderLoop Meter-inspired HireHunt dashboard', () => {
  it('formats timer clock and summary durations cleanly', () => {
    expect(formatTimerClock(0)).toBe('00:00:00');
    expect(formatTimerClock(65)).toBe('00:01:05');
    expect(formatTimerClock(3599)).toBe('00:59:59');
    expect(formatTimerClock(3661)).toBe('01:01:01');
    expect(formatTimerClock(-5)).toBe('00:00:00');

    expect(formatSummaryDuration(0)).toBe('0s');
    expect(formatSummaryDuration(45)).toBe('45s');
    expect(formatSummaryDuration(120)).toBe('2m');
    expect(formatSummaryDuration(3900)).toBe('1h 05m');
  });

  it('starts with honest empty state and default 3 job hunt tasks', () => {
    const state = createEmptyDailyState('2026-12-22');
    expect(state.sessions).toHaveLength(0);
    expect(state.tasks).toHaveLength(3);
    expect(DEFAULT_DAILY_TASKS.map((t) => t.label)).toEqual([
      'Apply to 5 jobs',
      'Update resume',
      'Practice interview',
    ]);
    expect(state.tasks.every((t) => !t.completed && t.completedAt === null)).toBe(true);
    expect(totalFocusSeconds(state)).toBe(0);
  });

  it('toggles tasks and logs focus sessions into daily state', () => {
    let state = createEmptyDailyState('2026-12-22');
    state = toggleDailyTask(state, 'apply-5', '2026-12-22T10:00:00.000Z');
    expect(state.tasks.find((t) => t.id === 'apply-5')?.completed).toBe(true);
    expect(state.tasks.find((t) => t.id === 'apply-5')?.completedAt).toBe('2026-12-22T10:00:00.000Z');

    state = toggleDailyTask(state, 'apply-5', '2026-12-22T10:05:00.000Z');
    expect(state.tasks.find((t) => t.id === 'apply-5')?.completed).toBe(false);
    expect(state.tasks.find((t) => t.id === 'apply-5')?.completedAt).toBeNull();

    state = addFocusSession(state, {
      id: 's1',
      taskId: 'apply-5',
      taskLabel: 'Apply to 5 jobs',
      startedAt: '2026-12-22T10:00:00.000Z',
      endedAt: '2026-12-22T10:15:00.000Z',
      durationSec: 900,
    });
    // Ignore < 1s sessions
    state = addFocusSession(state, {
      id: 's0',
      taskId: 'apply-5',
      taskLabel: 'Apply to 5 jobs',
      startedAt: '2026-12-22T10:15:00.000Z',
      endedAt: '2026-12-22T10:15:00.000Z',
      durationSec: 0,
    });
    expect(state.sessions).toHaveLength(1);
    expect(totalFocusSeconds(state)).toBe(900);
  });

  it('resets safely on stale date or corrupt storage payload', () => {
    const stale = JSON.stringify({ ...createEmptyDailyState('2026-12-21'), sessions: [{ id: 'x', taskId: 'apply-5', taskLabel: 'Apply to 5 jobs', startedAt: 'a', endedAt: 'b', durationSec: 120 }] });
    const parsedStale = parseDailyHuntState(stale, '2026-12-22');
    expect(parsedStale.dateKey).toBe('2026-12-22');
    expect(parsedStale.sessions).toHaveLength(0);

    const parsedCorrupt = parseDailyHuntState('{not-json', '2026-12-22');
    expect(parsedCorrupt.tasks).toHaveLength(3);
    expect(parsedCorrupt.sessions).toHaveLength(0);
  });

  it('uses 152deg emerald gradient only on hero/summary and preserves minimal invariants', () => {
    const css = readFileSync('src/app/globals.css', 'utf8');
    const meter = readFileSync('src/components/dashboard/JobHuntMeter.tsx', 'utf8');

    expect(css).toContain('.hh-meter-hero');
    expect(css).toContain('linear-gradient(152deg, #174D38');
    expect(css).toContain('linear-gradient(152deg, #2E7D5B');
    expect(css).toContain('.hh-meter-summary-accent');
    expect(css).toContain('box-shadow: none !important');

    expect(meter).toContain('tabular-nums');
    expect(meter).toContain('FitRing');
    expect(meter).toContain('useReducedMotion');
    expect(meter).toContain("Today&apos;s job hunt summary");
    expect(meter).toContain('Application pipeline');
    expect(meter).toContain('Salary &amp; company snapshots');
    expect(meter).toContain('pathLength');
    expect(meter).toContain('layoutId');
  });
});
