'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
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

/** Mobile-only bottom navigation: Jobs / AI / Resume / Tracker / More. 56px targets, safe-area. */
export function MobileBottomNav() {
  const pathname = usePathname();
  const { tr } = usePrefs();
  const [moreOpen, setMoreOpen] = useState(false);
  const itemCls = (active: boolean) => cn(
    'flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer',
    active ? 'text-[var(--color-emerald-mint)]' : 'text-[var(--color-emerald-pale)]/75'
  );
  return (
    <>
      {moreOpen && (
        <div className="hh-mobile-nav fixed inset-x-0 bottom-0 z-50 md:hidden rounded-t-[16px] p-3 pb-[calc(12px+env(safe-area-inset-bottom))]" role="menu" aria-label={tr('more')}>
          <div className="flex items-center justify-between px-1 pb-2">
            <span className="text-[14px] font-semibold text-white">{tr('more')}</span>
            <button type="button" onClick={() => setMoreOpen(false)} aria-label="Close"
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-[8px] text-white hover:bg-white/10 cursor-pointer">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {MORE.map(({ href, label }) => (
              <Link key={href} href={href} role="menuitem" onClick={() => setMoreOpen(false)}
                aria-current={pathname.startsWith(href) ? 'page' : undefined}
                className={cn('flex items-center min-h-[48px] px-3 rounded-[10px] text-[14px] font-medium',
                  pathname.startsWith(href) ? 'bg-white/15 text-white' : 'text-[var(--color-emerald-pale)] hover:bg-white/10')}>
                {tr(label)}
              </Link>
            ))}
          </div>
        </div>
      )}
      <nav aria-label="Primary" className="hh-mobile-nav fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : href === '/#ai' ? false : pathname.startsWith(href);
          return (
            <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={itemCls(active)}>
              <Icon className="h-5 w-5" aria-hidden="true" />
              {tr(label)}
              <span aria-hidden="true" className={cn('h-1 w-1 rounded-full', active ? 'bg-[var(--color-emerald-mint)]' : 'bg-transparent')} />
            </Link>
          );
        })}
        <button type="button" onClick={() => setMoreOpen((v) => !v)} aria-expanded={moreOpen} className={itemCls(moreOpen)}>
          <LayoutGrid className="h-5 w-5" aria-hidden="true" />
          {tr('more')}
          <span aria-hidden="true" className="h-1 w-1 rounded-full bg-transparent" />
        </button>
      </nav>
    </>
  );
}
