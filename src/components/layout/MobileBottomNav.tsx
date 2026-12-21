'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Briefcase, Layers, BookmarkCheck, Newspaper } from 'lucide-react';
import { cn } from '@/lib/utils';

const ITEMS = [
  { href: '/', label: 'Jobs', icon: Briefcase },
  { href: '/collections', label: 'Collections', icon: Layers },
  { href: '/tracker', label: 'Tracker', icon: BookmarkCheck },
  { href: '/industry', label: 'Industry', icon: Newspaper },
] as const;

/** Mobile-only bottom navigation (sheet-2 reference). 56px+ tap targets. */
export function MobileBottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Primary"
      className="hh-mobile-nav fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium',
              active ? 'text-[var(--color-emerald-mint)]' : 'text-[var(--color-emerald-pale)]/75'
            )}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            {label}
            <span
              aria-hidden="true"
              className={cn('h-1 w-1 rounded-full', active ? 'bg-[var(--color-emerald-mint)] shadow-[0_0_8px_rgba(94,190,151,0.9)]' : 'bg-transparent')}
            />
          </Link>
        );
      })}
    </nav>
  );
}
