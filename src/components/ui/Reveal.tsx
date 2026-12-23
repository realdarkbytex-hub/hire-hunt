'use client';

import { motion, useReducedMotion } from 'motion/react';
import { EASE_PREMIUM } from '@/lib/motion';

/** Scroll reveal: soft fade-up once when a section enters the viewport.
 *  Transform/opacity only; reduced motion renders content immediately. */
export function Reveal({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return <>{children}</>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.55, ease: EASE_PREMIUM }}
    >
      {children}
    </motion.div>
  );
}
