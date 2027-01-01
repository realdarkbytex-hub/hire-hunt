'use client';
import { useCountUp } from '@/lib/motion';

// Extracted from AiPanel so JobCard/JobDetailDrawer don't pull the whole
// AI panel (AiJobAssistant, roadmap, motion) into the initial bundle.
export function FitRing({ score, size = 44 }: { score: number; size?: number }) {
  const stroke = size >= 120 ? 10 : size >= 48 ? 5 : 4;
  const r = (size - stroke * 2) / 2, c = 2 * Math.PI * r;
  // Count-up (~800ms easeOutQuart, tabular-nums); aria-label keeps the true
  // score, and the displayed value always lands exactly on it.
  const shown = useCountUp(Math.max(0, Math.min(100, score)));
  const clamped = shown;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}
      role="img" aria-label={`AI fit score ${score} percent`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-primary-soft)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-primary)" strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (clamped / 100) * c} />
      </svg>
      <span className={`absolute font-display font-bold text-[var(--color-ink)] tabular-nums ${size >= 120 ? 'text-[34px]' : size >= 48 ? 'text-[14px]' : 'text-[11px]'}`}>{shown}%</span>
    </span>
  );
}
