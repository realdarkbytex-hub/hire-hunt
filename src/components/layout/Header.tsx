'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { motion, useReducedMotion, AnimatePresence } from 'motion/react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { usePrefs } from '@/components/providers/AppPrefs';
import type { LabelKey } from '@/lib/prefs';
import { Logo } from '@/components/ui/Logo';
import { UserMenu } from '@/components/auth/UserMenu';
import { AlertBell } from '@/components/phase5/AlertBell';
import { cn } from '@/lib/utils';

const NAV_ITEMS: { href: string; label: LabelKey }[] = [
  { href: '/', label: 'jobs' },
  { href: '/dashboard', label: 'dashboard' },
  { href: '/collections', label: 'collections' },
  { href: '/tracker', label: 'tracker' },
  { href: '/resume', label: 'resume' },
  { href: '/companies', label: 'companies' },
  { href: '/salary', label: 'salary' },
  { href: '/interview', label: 'interview' },
  { href: '/industry', label: 'industry' },
];

export function Header() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const { theme, lang, toggleTheme, toggleLang, tr } = usePrefs();

  const isRouteActive = (href: string) => {
    if (href === '/') return pathname === '/' || pathname.startsWith('/jobs');
    return pathname === href || pathname.startsWith(href + '/');
  };

  return (
    <motion.header
      className="sticky top-0 z-40 w-full relative hh-glass-header"
      initial={reduceMotion ? false : { y: -14, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="container-hh relative z-10">
        <div className="flex items-center justify-between min-h-[74px] gap-4">
          <Link
            href="/"
            className="inline-flex items-center min-h-[44px] shrink-0 rounded-[8px] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-emerald-mint)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-surface)]"
            aria-label={tr('home')}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <Logo size="md" showText tone="light" />
          </Link>

          <nav className="hh-liquid-nav hidden xl:flex items-center gap-0.5 min-w-0 overflow-visible rounded-full p-1" aria-label={tr('mainNav')}>
            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative inline-flex items-center min-h-[38px] px-2.5 2xl:px-3.5 py-[9px] rounded-full text-[13px] 2xl:text-[14px] font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-emerald-mint)]',
                    item.href === '/industry' ? 'hidden min-[1440px]:inline-flex' : '', active ? 'text-[#071D16]' : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="hh-desktop-active"
                      aria-hidden="true"
                      className="hh-liquid-indicator absolute inset-0 rounded-full"
                      transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 480, damping: 34, mass: 0.85 }}
                    />
                  )}
                  <span className="relative z-10">{tr(item.label)}</span>
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button type="button" onClick={toggleLang} aria-label={tr('language')}
              className="inline-flex h-11 min-w-[44px] items-center justify-center px-3 rounded-full text-[13px] font-semibold text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-muted)] cursor-pointer">
              {lang === 'hi' ? 'EN' : 'हिं'}
            </button>
            <button type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? tr('lightMode') : tr('darkMode')} aria-pressed={theme === 'dark'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-muted)] cursor-pointer">
              {theme === 'dark' ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
            </button>
            <AlertBell />
            <UserMenu variant="dark" />
          </div>

          <button
            type="button"
            className="xl:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-[8px] text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-emerald-mint)]"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={isMobileMenuOpen ? tr('closeMenu') : tr('openMenu')}
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.nav
              id="mobile-nav-menu"
              aria-label={tr('mobileNav')}
              initial={reduceMotion ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="xl:hidden py-3 border-t border-[var(--color-border)]"
            >
              <div className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  const active = isRouteActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={cn(
                        'flex items-center min-h-[44px] px-3 rounded-[8px] text-[15px] font-medium transition-colors',
                        active
                          ? 'bg-[var(--color-emerald-pale)] text-[#071D16]'
                          : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)]'
                      )}
                    >
                      {tr(item.label)}
                    </Link>
                  );
                })}
                <div className="flex gap-2 pt-3 mt-2 border-t border-[var(--color-border)]">
                  <button type="button" onClick={toggleTheme} aria-pressed={theme === 'dark'}
                    className="flex-1 min-h-[44px] rounded-[8px] bg-[var(--color-surface-muted)] text-[var(--color-ink)] text-[14px] font-medium cursor-pointer">
                    {theme === 'dark' ? tr('lightMode') : tr('darkMode')}
                  </button>
                  <button type="button" onClick={toggleLang}
                    className="flex-1 min-h-[44px] rounded-[8px] bg-[var(--color-surface-muted)] text-[var(--color-ink)] text-[14px] font-medium cursor-pointer">
                    {lang === 'hi' ? 'English' : 'हिंदी / Hinglish'}
                  </button>
                </div>
                <div className="pt-3 mt-2 border-t border-[var(--color-border)]">
                  <UserMenu variant="dark" mobile onNavigate={() => setIsMobileMenuOpen(false)} />
                </div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  );
}
