'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { BookmarkCheck, Briefcase, FileText, LayoutGrid, Sparkles, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePrefs } from '@/components/providers/AppPrefs';
import type { LabelKey } from '@/lib/prefs';

const ITEMS: { href: string; label: LabelKey; icon: typeof Briefcase }[] = [
  { href: '/', label: 'jobs', icon: Briefcase },
  { href: '/#ai', label: 'ai', icon: Sparkles },
  { href: '/resume', label: 'resume', icon: FileText },
  { href: '/tracker', label: 'tracker', icon: BookmarkCheck },
];
const MORE: { href: string; label: LabelKey }[] = [
  { href: '/dashboard', label: 'dashboard' },
  { href: '/alerts', label: 'alerts' },
  { href: '/collections', label: 'collections' },
  { href: '/companies', label: 'companies' },
  { href: '/salary', label: 'salary' },
  { href: '/interview', label: 'interview' },
  { href: '/industry', label: 'industry' },
];

/**
 * Mobile liquid-glass bottom navigation (reel DhD1aklziJp style):
 * floating glass pill, morphing active indicator that slides/stretches
 * with a spring between tabs, icon pop, label fade. 56px targets,
 * safe-area aware, reduced-motion fallback.
 */
export function MobileBottomNav() {
  const pathname = usePathname();
  const { tr } = usePrefs();
  const reduceMotion = useReducedMotion();
  const [moreOpen, setMoreOpen] = useState(false);
  const spring = reduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 480, damping: 34, mass: 0.85 };

  const tab = (active: boolean, icon: React.ReactNode, label: string) => (
    <>
      {active && (
        <motion.span
          layoutId="hh-mobile-active"
          aria-hidden="true"
          className="hh-liquid-indicator absolute inset-1 rounded-full"
          transition={spring}
        />
      )}
      <motion.span
        aria-hidden="true"
        className="relative z-10 flex"
        animate={reduceMotion ? { scale: 1, y: 0 } : { scale: active ? 1.18 : 1, y: active ? -2 : 0 }}
        transition={spring}
      >
        {icon}
      </motion.span>
      <motion.span
        className="relative z-10"
        animate={{ opacity: active ? 1 : 0.72, scale: active && !reduceMotion ? 1.04 : 1 }}
        transition={spring}
      >
        {label}
      </motion.span>
    </>
  );
  const itemCls = (active: boolean) => cn(
    'relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold cursor-pointer',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-emerald-mint)]',
    active ? 'text-white' : 'text-[var(--color-emerald-pale)]/80'
  );

  return (
    <>
      {moreOpen && (
        <div
          className="hh-mobile-nav hh-liquid-nav fixed inset-x-3 z-50 rounded-[28px] p-3 md:hidden"
          style={{ bottom: 'calc(88px + env(safe-area-inset-bottom))' }}
          role="menu"
          aria-label={tr('more')}
        >
          <div className="relative z-10 flex items-center justify-between px-1 pb-2">
            <span className="text-[14px] font-semibold text-white">{tr('more')}</span>
            <button type="button" onClick={() => setMoreOpen(false)} aria-label="Close"
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full text-white hover:bg-white/10 cursor-pointer">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="relative z-10 grid grid-cols-2 gap-1">
            {MORE.map(({ href, label }) => (
              <Link key={href} href={href} role="menuitem" onClick={() => setMoreOpen(false)}
                aria-current={pathname.startsWith(href) ? 'page' : undefined}
                className={cn('flex items-center min-h-[48px] px-3 rounded-full text-[14px] font-medium',
                  pathname.startsWith(href) ? 'bg-white/20 text-white' : 'text-[var(--color-emerald-pale)] hover:bg-white/10')}>
                {tr(label)}
              </Link>
            ))}
          </div>
        </div>
      )}
      <nav
        aria-label="Primary"
        className="hh-mobile-nav hh-liquid-nav fixed inset-x-3 z-40 grid grid-cols-5 rounded-full p-1 md:hidden"
        style={{ bottom: 'calc(12px + env(safe-area-inset-bottom))' }}
      >
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : href === '/#ai' ? false : pathname.startsWith(href);
          return (
            <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={itemCls(active)}>
              {tab(active, <Icon className="h-5 w-5" aria-hidden="true" />, tr(label))}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          className={itemCls(moreOpen)}
        >
          {tab(moreOpen, <LayoutGrid className="h-5 w-5" aria-hidden="true" />, tr('more'))}
        </button>
      </nav>
    </>
  );
}
