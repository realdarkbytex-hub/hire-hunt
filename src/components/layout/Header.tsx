'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Menu, X, Briefcase, Globe, Database, Target, TrendingUp } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { GlassNavbar, NavPill } from '@/components/ui/ShineEffects';
import { UserMenu } from '@/components/auth/UserMenu';
import { useState } from 'react';
import { motion } from 'motion/react';

const NAV_ITEMS = [
  { href: '/', label: 'Jobs', icon: Briefcase },
  { href: '/collections', label: 'Collections', icon: Globe },
  { href: '/industry', label: 'Industry & Growth', icon: TrendingUp },
  { href: '/pipeline', label: 'Pipeline', icon: Database },
  { href: '/tracker', label: 'Toolkit', icon: Target },
] as const;

export function Header() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  if (pathname === '/') {
    return null;
  }

  return (
    <>
      <GlassNavbar aria-label="Main navigation">
        <div className="container-hh">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 text-text-parchment hover:opacity-80 transition-opacity" aria-label="Hire Hunt Home">
              <Logo size="md" showText />
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-1">
              {NAV_ITEMS.map((item, i) => {
                const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                return (
                  <Link key={`${item.href}-${item.label}-${i}`} href={item.href} aria-current={isActive ? 'page' : undefined}>
                    <NavPill
                      isActive={isActive}
                      leftIcon={<item.icon className="h-4 w-4" aria-hidden="true" />}
                    >
                      {item.label}
                    </NavPill>
                  </Link>
                );
              })}
            </div>

            {/* Desktop CTA - Single minimal action */}
            <div className="hidden md:flex items-center gap-3 shrink-0">
              <UserMenu variant="dark" />
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden p-2 rounded-lg text-muted-sage hover:text-text-parchment hover:bg-surface-lichen/50 transition-colors"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-menu"
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>

          {/* Mobile Menu */}
          {isMobileMenuOpen && (
            <motion.div
              id="mobile-menu"
              className="md:hidden py-4 border-t border-accent-moss/20"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="flex flex-col gap-2">
                {NAV_ITEMS.map((item, i) => {
                  const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                  return (
                    <Link
                      key={`${item.href}-${item.label}-${i}`}
                      href={item.href}
                      className={cn(
                        'flex items-center gap-3 px-3 py-3 rounded-lg text-body font-medium transition-colors',
                        isActive
                          ? 'bg-accent-moss/20 text-text-parchment'
                          : 'text-muted-sage hover:text-text-parchment hover:bg-surface-lichen/50'
                      )}
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <item.icon className="h-5 w-5" aria-hidden="true" />
                      {item.label}
                    </Link>
                  );
                })}
                <div className="pt-2 border-t border-accent-moss/20 flex flex-col gap-2">
                  <UserMenu variant="dark" mobile onNavigate={() => setIsMobileMenuOpen(false)} />
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </GlassNavbar>
      <div className="h-16" aria-hidden="true" />
    </>
  );
}