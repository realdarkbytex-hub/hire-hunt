'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { loadAlerts } from './AlertsClient';

export function AlertBell() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const update = () => setCount(loadAlerts().length);
    update();
    window.addEventListener('hirehunt-alerts', update);
    window.addEventListener('storage', update);
    return () => { window.removeEventListener('hirehunt-alerts', update); window.removeEventListener('storage', update); };
  }, []);
  return (
    <Link href="/alerts" aria-label={`Job alerts${count ? `, ${count} active` : ''}`}
      className="relative inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-[8px] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)]">
      <Bell className="h-5 w-5" aria-hidden="true" />
      {count > 0 && (
        <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--color-emerald-mint)] text-[var(--color-emerald-base)] text-[11px] font-bold inline-flex items-center justify-center">{count}</span>
      )}
    </Link>
  );
}
