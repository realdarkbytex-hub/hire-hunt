'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { Navbar, HireHuntMark } from './Navbar';
import { CrowdIllustration } from './CrowdIllustration';

export function Hero() {
  return (
    <section className="min-h-[100svh] w-full bg-[#FAF9F6] text-[#1C2B26] flex flex-col justify-between relative overflow-hidden">
      {/* Transparent Top Navbar */}
      <Navbar />

      {/* Centered Hero Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-5 sm:px-8 pt-6 pb-4 text-center max-w-[920px] mx-auto w-full">
        {/* Eyebrow */}
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#6B7A74] mb-5"
        >
          SIGNAL-LED JOB DISCOVERY
        </motion.p>

        {/* Main Serif Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="font-serif font-normal text-[40px] sm:text-[62px] lg:text-[82px] leading-[1.02] tracking-[-0.02em] text-[#1C2B26] mb-6"
        >
          Roles in every field that
          <br />
          <span className="italic text-[#6AAE9B]">actually reply.</span>
        </motion.h1>

        {/* Sub-headline */}
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="text-[16px] sm:text-[17px] leading-[1.6] text-[#6B7A74] max-w-[680px] mx-auto mb-8 font-sans"
        >
          Hire Hunt watches direct company career pages, filters out ghost listings,
          matches your stack to real openings, and tracks every application. One workspace instead of five job boards.
        </motion.p>

        {/* CTA Row */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 mb-7"
        >
          <Link
            href="#jobs-feed"
            className="inline-flex items-center justify-center rounded-full bg-[#5E9C8B] hover:bg-[#4E8A7A] text-white text-[15px] font-medium px-6 py-3 transition-colors shadow-[0_6px_20px_rgba(94,156,139,0.25)] active:scale-[0.98]"
          >
            Explore free — 500+ verified roles
          </Link>
          <Link
            href="/pipeline"
            className="text-[15px] font-medium text-[#1C2B26] hover:underline underline-offset-4 transition-all"
          >
            See how it works
          </Link>
        </motion.div>

        {/* Small 40x40 Logo Badge */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
        >
          <HireHuntMark size="md" />
        </motion.div>
      </div>

      {/* Bottom Crowd Illustration + Floating Signal Cards */}
      <CrowdIllustration />
    </section>
  );
}
