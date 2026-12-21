'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { UserMenu } from '@/components/auth/UserMenu';

const NAV_LINKS = [
  { href: '#jobs-feed', label: 'Jobs' },
  { href: '/collections', label: 'Collections' },
  { href: '/pipeline', label: 'Pipeline' },
  { href: '/tracker', label: 'Toolkit' },
] as const;

export function HireHuntMark({ size = 'sm' }: { size?: 'sm' | 'md' }) {
  const dims = size === 'md' ? 'h-10 w-10 rounded-xl' : 'h-8 w-8 rounded-lg';
  const textSize = size === 'md' ? 'text-lg' : 'text-sm';

  return (
    <span
      className={`${dims} inline-flex items-center justify-center bg-[#5E9C8B] text-white font-semibold ${textSize} shadow-[0_6px_18px_rgba(94,156,139,0.28)] select-none shrink-0`}
      aria-hidden="true"
    >
      H
    </span>
  );
}

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="w-full bg-transparent relative z-30">
      <nav
        aria-label="Primary navigation"
        className="max-w-[1200px] mx-auto px-5 sm:px-8 h-20 flex items-center justify-between"
      >
        {/* Left: Logo */}
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 group"
          aria-label="Hire Hunt Home"
        >
          <HireHuntMark size="sm" />
          <span className="text-[17px] font-semibold tracking-tight text-[#1C2B26] group-hover:opacity-85 transition-opacity">
            Hire Hunt
          </span>
        </Link>

        {/* Center Links */}
        <div className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((link, i) => (
            <Link
              key={`${link.href}-${link.label}-${i}`}
              href={link.href}
              className="text-[14px] font-medium text-[#6B7A74] hover:text-[#1C2B26] transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-5">
          <UserMenu variant="light" />
          <Link
            href="#jobs-feed"
            className="inline-flex items-center justify-center rounded-full bg-[#5E9C8B] hover:bg-[#4E8A7A] text-white text-[14px] font-medium px-4 py-2 transition-colors shadow-[0_2px_10px_rgba(94,156,139,0.22)] active:scale-[0.98]"
          >
            Explore jobs
          </Link>
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen(v => !v)}
          className="md:hidden p-2 rounded-lg text-[#1C2B26] hover:bg-[#1C2B26]/5 transition-colors"
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden mx-5 mb-4 rounded-2xl bg-white/95 backdrop-blur-md border border-[#1C2B26]/10 shadow-lg p-4"
          >
            <div className="flex flex-col gap-3">
              {NAV_LINKS.map((link, i) => (
                <Link
                  key={`${link.href}-${link.label}-${i}`}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="text-[15px] font-medium text-[#1C2B26] py-1.5 px-2 rounded-lg hover:bg-[#FAF9F6]"
                >
                  {link.label}
                </Link>
              ))}
              <div className="pt-2 border-t border-[#1C2B26]/10 flex items-center justify-between gap-3">
                <UserMenu variant="light" mobile onNavigate={() => setMobileOpen(false)} />
                <Link
                  href="#jobs-feed"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center rounded-full bg-[#5E9C8B] hover:bg-[#4E8A7A] text-white text-[14px] font-medium px-4 py-2 transition-colors shrink-0"
                >
                  Explore jobs
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
