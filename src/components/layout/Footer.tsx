'use client';

import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';

const FOOTER_SECTIONS = [
  {
    title: 'Explore',
    links: [
      { label: 'All jobs', href: '/' },
      { label: 'Collections', href: '/collections' },
      { label: 'Industry & Growth', href: '/industry' },
      { label: 'Live pipeline', href: '/pipeline' },
    ],
  },
  {
    title: 'Popular tracks',
    links: [
      { label: 'Fresher & internships', href: '/collections?collection=fresher-internships' },
      { label: 'Remote India', href: '/collections?collection=remote-india' },
      { label: 'Bengaluru', href: '/collections?collection=bengaluru' },
      { label: 'Delhi NCR / Noida', href: '/collections?collection=delhi-ncr' },
    ],
  },
  {
    title: 'Your workspace',
    links: [
      { label: 'Application tracker', href: '/tracker' },
      { label: 'Profile', href: '/profile' },
      { label: 'Sign in', href: '/sign-in' },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-[var(--color-dark)] text-white border-t border-[var(--color-dark-border)]">
      {/* Single soft blurred terracotta orb */}
      <div
        className="hh-orb hh-orb-terracotta w-72 h-72 -bottom-24 -right-16 opacity-25"
        aria-hidden="true"
      />

      <div className="container-hh py-12 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand & Trust */}
          <div className="sm:col-span-2">
            <Link href="/" className="inline-flex items-center mb-4" aria-label="HireHunt Home">
              <Logo size="md" showText tone="dark" />
            </Link>
            <p className="text-[14px] text-[var(--color-dark-muted)] max-w-sm leading-relaxed mb-4">
              Jobs are sourced from official company career pages. Built for Indian freshers and
              early-career tech talent (0–5 years), with zero reposts, zero fake counts, and no
              invented salaries.
            </p>
            <div className="inline-flex items-start gap-2.5 rounded-[10px] border border-[var(--color-dark-border)] bg-white/10 px-3.5 py-2.5 max-w-sm">
              <ShieldCheck className="h-4 w-4 text-[var(--color-accent)] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[13px] text-white leading-snug">
                HireHunt never charges money for a job. Never pay anyone for an offer letter.
              </p>
            </div>
          </div>

          {/* Link Columns */}
          {FOOTER_SECTIONS.map((section) => (
            <div key={section.title}>
              <h3 className="font-display text-[14px] font-semibold text-white mb-3">
                {section.title}
              </h3>
              <ul className="space-y-2.5">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-[14px] text-[var(--color-dark-muted)] hover:text-[var(--color-orb-sand)] transition-colors inline-flex items-center min-h-[28px]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 pt-6 border-t border-[var(--color-dark-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[13px] text-[var(--color-dark-muted)]">
          <p>© {new Date().getFullYear()} HireHunt. Built for Indian freshers and early-career talent.</p>
          <p>Direct links to official company career pages.</p>
        </div>
      </div>
    </footer>
  );
}
