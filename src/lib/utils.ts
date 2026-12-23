/**
 * Hire Hunt - Utility Functions
 */

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
// No date-fns: this module is imported by nearly every client component,
// and the one relative-time helper below is ~15 lines. Dropping the
// dependency keeps it out of every page bundle.

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRelativeTime(
  dateString: string,
  now: Date = new Date(),
  opts?: { dateOnly?: boolean }
): string {
  try {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return 'Unknown';
    // Source timestamps can land a few hours in the future (timezone offsets);
    // never show future tense like "in 4 hours" for a posted job.
    if (date.getTime() > now.getTime()) return 'today';
    if (opts?.dateOnly) {
      // Future-clamped to ingestion date: day granularity only, so a whole
      // batch never shows one identical ticking "x minutes ago".
      const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
      const days = Math.round((day(now) - day(date)) / 86_400_000);
      if (days <= 0) return 'today';
      if (days === 1) return 'yesterday';
      return `${days} days ago`;
    }
    const secs = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (secs < 60) return 'a minute ago';
    const mins = Math.floor(secs / 60);
    if (mins < 60) return mins === 1 ? '1 minute ago' : `${mins} minutes ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return days === 1 ? '1 day ago' : `${days} days ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return months === 1 ? '1 month ago' : `${months} months ago`;
    const years = Math.floor(months / 12);
    return years === 1 ? '1 year ago' : `${years} years ago`;
  } catch {
    return 'Unknown';
  }
}

export function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
}

export function getFreshnessColor(tag: string): string {
  switch (tag) {
    case '24h': return 'text-blue-300 bg-blue-500/15 border border-blue-500/30';
    case '3d': return 'text-indigo-300 bg-indigo-500/15 border border-indigo-500/30';
    case '7d': return 'text-violet-300 bg-violet-500/15 border border-violet-500/30';
    case '30d': return 'text-slate-300 bg-slate-500/15 border border-slate-500/30';
    default: return 'text-[#8C8C8C] bg-[#1D1D1D]';
  }
}

export function getGhostRiskColor(level: string): string {
  switch (level) {
    case 'verified': return 'text-blue-300 bg-blue-500/15 border-blue-500/30';
    case 'likely': return 'text-violet-300 bg-violet-500/15 border-violet-500/30';
    case 'stale': return 'text-slate-300 bg-slate-500/20 border-slate-500/30';
    default: return 'text-[#8C8C8C] bg-[#1D1D1D]';
  }
}

export function getGhostRiskLabel(level: string): string {
  switch (level) {
    case 'verified': return 'Verified Fresh';
    case 'likely': return 'Likely Active';
    case 'stale': return 'Stale Warning';
    default: return 'Unknown';
  }
}

export function getWorkModeIcon(mode: string): string {
  switch (mode) {
    case 'remote': return 'globe';
    case 'hybrid': return 'building';
    case 'onsite': return 'building';
    default: return 'map-pin';
  }
}

export function getWorkModeLabel(mode: string): string {
  switch (mode) {
    case 'remote': return 'Remote';
    case 'hybrid': return 'Hybrid';
    case 'onsite': return 'On-site';
    default: return 'Unknown';
  }
}

export function getExperienceLabel(level: string): string {
  switch (level) {
    case 'internship': return 'Internship';
    case 'fresher': return 'Fresher (0–1 yr)';
    case 'junior': return 'Junior (1–2 yrs)';
    case 'senior': return 'Senior (3+ yrs)';
    default: return level;
  }
}

export function getSpecializationLabel(spec: string): string {
  const labels: Record<string, string> = {
    frontend: 'Frontend',
    backend: 'Backend',
    fullstack: 'Full Stack',
    'data-ai': 'Data & AI',
    'qa-testing': 'QA / Testing',
    'devops-cloud': 'DevOps / Cloud',
    'ui-ux-design': 'UI/UX & Design',
  };
  return labels[spec] || spec;
}

export function debounce<T extends (...args: Parameters<T>) => ReturnType<T>>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout | null = null;

  return (...args: Parameters<T>) => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

export function generateId(prefix: string = 'id'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return `${str.slice(0, length).trim()}...`;
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(part => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function parseSearchQuery(query: string): {
  keywords: string[];
  filters: Record<string, string[]>;
} {
  const keywords: string[] = [];
  const filters: Record<string, string[]> = {};

  const parts = query.split(/\s+/);

  for (const part of parts) {
    if (part.includes(':')) {
      const [key, value] = part.split(':');
      if (!filters[key]) filters[key] = [];
      filters[key].push(value);
    } else {
      keywords.push(part);
    }
  }

  return { keywords, filters };
}

export function buildSearchParams(filters: Record<string, unknown>): URLSearchParams {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null || value === '') continue;

    if (Array.isArray(value)) {
      if (value.length > 0) {
        params.set(key, value.join(','));
      }
    } else {
      params.set(key, String(value));
    }
  }

  return params;
}

export function parseSearchParams(params: URLSearchParams): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const [key, value] of params.entries()) {
    if (value.includes(',')) {
      result[key] = value.split(',');
    } else {
      result[key] = value;
    }
  }

  return result;
}

export function localStorageGet<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;

  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

export function localStorageSet<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Failed to save ${key} to localStorage:`, error);
  }
}

export function localStorageRemove(key: string): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(key);
}