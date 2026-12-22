export interface DailyHuntTask {
  id: string;
  label: string;
  category: 'Applications' | 'Resume' | 'Interview';
  completed: boolean;
  completedAt: string | null;
}

export interface FocusSessionEntry {
  id: string;
  taskId: string;
  taskLabel: string;
  startedAt: string;
  endedAt: string;
  durationSec: number;
}

export interface DailyHuntState {
  dateKey: string;
  tasks: DailyHuntTask[];
  sessions: FocusSessionEntry[];
}

export const FOCUS_STORAGE_KEY = 'hirehunt-daily-hunt-v1';

export const DEFAULT_DAILY_TASKS: DailyHuntTask[] = [
  { id: 'apply-5', label: 'Apply to 5 jobs', category: 'Applications', completed: false, completedAt: null },
  { id: 'update-resume', label: 'Update resume', category: 'Resume', completed: false, completedAt: null },
  { id: 'practice-interview', label: 'Practice interview', category: 'Interview', completed: false, completedAt: null },
];

export function todayDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createEmptyDailyState(dateKey = todayDateKey()): DailyHuntState {
  return {
    dateKey,
    tasks: DEFAULT_DAILY_TASKS.map((t) => ({ ...t })),
    sessions: [],
  };
}

export function parseDailyHuntState(raw: string | null, dateKey = todayDateKey()): DailyHuntState {
  if (!raw) return createEmptyDailyState(dateKey);
  try {
    const parsed = JSON.parse(raw) as Partial<DailyHuntState>;
    if (!parsed || parsed.dateKey !== dateKey || !Array.isArray(parsed.tasks)) {
      return createEmptyDailyState(dateKey);
    }
    const taskMap = new Map<string, DailyHuntTask>();
    for (const def of DEFAULT_DAILY_TASKS) {
      taskMap.set(def.id, { ...def });
    }
    for (const t of parsed.tasks) {
      if (t && typeof t.id === 'string' && taskMap.has(t.id)) {
        const base = taskMap.get(t.id)!;
        taskMap.set(t.id, {
          ...base,
          completed: Boolean(t.completed),
          completedAt: typeof t.completedAt === 'string' ? t.completedAt : null,
        });
      }
    }
    const sessions: FocusSessionEntry[] = Array.isArray(parsed.sessions)
      ? parsed.sessions
          .filter(
            (s): s is FocusSessionEntry =>
              Boolean(s) &&
              typeof s.id === 'string' &&
              typeof s.taskId === 'string' &&
              typeof s.taskLabel === 'string' &&
              typeof s.startedAt === 'string' &&
              typeof s.endedAt === 'string' &&
              typeof s.durationSec === 'number' &&
              Number.isFinite(s.durationSec) &&
              s.durationSec > 0
          )
          .slice(0, 50)
      : [];
    return {
      dateKey,
      tasks: Array.from(taskMap.values()),
      sessions,
    };
  } catch {
    return createEmptyDailyState(dateKey);
  }
}

export function toggleDailyTask(state: DailyHuntState, taskId: string, nowIso = new Date().toISOString()): DailyHuntState {
  return {
    ...state,
    tasks: state.tasks.map((task) => {
      if (task.id !== taskId) return task;
      const next = !task.completed;
      return {
        ...task,
        completed: next,
        completedAt: next ? nowIso : null,
      };
    }),
  };
}

export function addFocusSession(state: DailyHuntState, entry: FocusSessionEntry): DailyHuntState {
  if (!Number.isFinite(entry.durationSec) || entry.durationSec < 1) return state;
  return {
    ...state,
    sessions: [entry, ...state.sessions].slice(0, 50),
  };
}

export function totalFocusSeconds(state: DailyHuntState): number {
  return state.sessions.reduce((sum, s) => sum + Math.max(0, Math.floor(s.durationSec)), 0);
}

/** Format seconds as HH:MM:SS for the hero focus clock. */
export function formatTimerClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Format seconds concisely for summary rows (e.g. "45s", "12m", "1h 05m"). */
export function formatSummaryDuration(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  if (safe < 60) return `${safe}s`;
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}
