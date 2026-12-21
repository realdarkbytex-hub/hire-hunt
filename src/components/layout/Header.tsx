'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { motion, useReducedMotion, AnimatePresence } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { UserMenu } from '@/components/auth/UserMenu';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/', label: 'Jobs' },
  { href: '/collections', label: 'Collections' },
  { href: '/industry', label: 'Industry' },
  { href: '/tracker', label: 'Tracker' },
] as const;

export function Header() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  const isRouteActive = (href: string) => {
    if (href === '/') return pathname === '/' || pathname.startsWith('/jobs');
    return pathname === href || pathname.startsWith(href + '/');
  };

  return (
    <motion.header
      className="sticky top-0 z-40 w-full relative hh-glass-header hh-liquid-refract"
      initial={reduceMotion ? false : { y: -14, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
    >
      <div className="container-hh">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo */}
          <Link
            href="/"
            className="inline-flex items-center min-h-[44px] shrink-0 rounded-[8px] transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-dark)]"
            aria-label="HireHunt Home"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <Logo size="md" showText tone="dark" />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex items-center min-h-[40px] px-3.5 rounded-[8px] text-[14px] font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]',
                    active
                      ? 'bg-white/14 text-white border border-white/15'
                      : 'text-[var(--color-dark-muted)] hover:text-white hover:bg-white/10'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <UserMenu variant="dark" />
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            className="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-[8px] text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.nav
              id="mobile-nav-menu"
              aria-label="Mobile navigation"
              initial={reduceMotion ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="md:hidden py-3 border-t border-[var(--color-dark-border)]"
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
                          ? 'bg-white/14 text-white'
                          : 'text-[var(--color-dark-muted)] hover:text-white hover:bg-white/10'
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
                <div className="pt-3 mt-2 border-t border-[var(--color-dark-border)]">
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
