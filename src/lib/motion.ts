'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

/** Design 1 (Midnight Emerald) motion spec — single source for JS-driven motion.
 *  CSS-driven motion lives in globals.css with the same easing/timings. */
export const EASE_PREMIUM = [0.22, 1, 0.36, 1] as const;
export const COUNT_UP_MS = 800;

/** Stagger delay for item `index`, capped so long lists never crawl. */
export function staggerDelayMs(index: number, stepMs: number, capMs: number): number {
  if (index <= 0) return 0;
  return Math.min(index * stepMs, capMs);
}

export function easeOutQuart(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 4);
}

/** Value shown `elapsedMs` into a count from `from` to `target`. */
export function countUpValue(from: number, target: number, elapsedMs: number, durationMs = COUNT_UP_MS): number {
  if (durationMs <= 0 || elapsedMs >= durationMs) return target;
  if (elapsedMs <= 0) return from;
  return Math.round(from + (target - from) * easeOutQuart(elapsedMs / durationMs));
}

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';
function subscribeReduced(onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}
function getReduced(): boolean {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia(REDUCED_QUERY).matches;
}
const getServerReduced = (): boolean => false;

/**
 * Count up to `target` over ~800ms (easeOutQuart), starting from 0 on mount
 * and from the previous value on later changes. Reduced motion (or no rAF)
 * shows the final value immediately. Final value is always exact.
 */
export function useCountUp(target: number, durationMs = COUNT_UP_MS): number {
  const [value, setValue] = useState(0);
  const fromRef = useRef(0);
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, getServerReduced);

  useEffect(() => {
    if (reduced || typeof requestAnimationFrame !== 'function') {
      fromRef.current = target;
      return;
    }
    const from = fromRef.current;
    if (from === target) return;
    let raf = 0;
    let start: number | null = null;
    const tick = (now: number) => {
      if (start === null) start = now;
      const next = countUpValue(from, target, now - start, durationMs);
      fromRef.current = next;
      setValue(next);
      if (next !== target) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs, reduced]);

  return reduced ? target : value;
}
