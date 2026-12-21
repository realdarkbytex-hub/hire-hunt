'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

interface TaglineRevealProps {
  statement?: string;
  className?: string;
}

const DEFAULT_STATEMENT =
  'Stop guessing what career pages want. Match every skill against live open roles in plain English.';

/**
 * Word-by-word scroll reveal statement triggered via IntersectionObserver.
 * Immediately renders full contrast under prefers-reduced-motion.
 */
export function TaglineReveal({
  statement = DEFAULT_STATEMENT,
  className,
}: TaglineRevealProps) {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const words = statement.split(/\s+/).filter(Boolean);
  const [revealedCount, setRevealedCount] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const node = sectionRef.current;
    if (!node) return;

    let timerId: number | null = null;
    const observer = new IntersectionObserver(
      entries => {
        const entry = entries[0];
        if (!entry?.isIntersecting) return;
        observer.unobserve(node);

        let count = 0;
        timerId = window.setInterval(() => {
          count += 1;
          setRevealedCount(count);
          if (count >= words.length && timerId !== null) {
            window.clearInterval(timerId);
          }
        }, 45);
      },
      { threshold: 0.25 }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      if (timerId !== null) window.clearInterval(timerId);
    };
  }, [prefersReducedMotion, words.length]);

  const effectiveRevealed = prefersReducedMotion ? words.length : revealedCount;

  return (
    <section
      ref={sectionRef}
      aria-label="Platform statement"
      className={cn(
        'border-t border-white/[0.08] bg-[#0B0914] px-4 sm:px-6 lg:px-8 py-16 sm:py-24',
        className
      )}
    >
      <div className="mx-auto max-w-[680px] text-center">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#C9C2E3] mb-4">
          Why HireHunt Exists
        </p>
        <h2
          className="text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight tracking-tight"
          style={{ textWrap: 'balance' }}
        >
          {words.map((word, idx) => {
            const visible = idx < effectiveRevealed;
            return (
              <span
                key={`${word}-${idx}`}
                className="inline-block mr-[0.28em] transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  color: '#FFFFFF',
                  opacity: visible ? 1 : 0.28,
                }}
              >
                {word}
              </span>
            );
          })}
        </h2>
      </div>
    </section>
  );
}
