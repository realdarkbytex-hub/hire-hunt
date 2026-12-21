'use client';

import { motion } from 'motion/react';

const SIGNAL_CARDS = [
  {
    text: 'Zerodha opened Backend Engineer (Go)',
    badgeColor: '#5E9C8B',
    positionClass: 'left-[8%] lg:left-[12%] bottom-[132px] sm:bottom-[152px]',
    delay: 0.45,
    floatDuration: 4.6,
    showOnMobile: false,
  },
  {
    text: 'Razorpay verified 14h ago · ₹18L–28L',
    badgeColor: '#E3A587',
    positionClass: 'left-1/2 -translate-x-1/2 bottom-[148px] sm:bottom-[175px]',
    delay: 0.6,
    floatDuration: 5.2,
    showOnMobile: true,
  },
  {
    text: 'Your React + TypeScript match is 94%',
    badgeColor: '#6AAE9B',
    positionClass: 'right-[8%] lg:right-[12%] bottom-[126px] sm:bottom-[148px]',
    delay: 0.75,
    floatDuration: 4.9,
    showOnMobile: false,
  },
] as const;

export function CrowdIllustration() {
  return (
    <div className="relative w-full overflow-hidden pt-32 sm:pt-36 select-none pointer-events-none">
      {/* Floating signal notification cards */}
      <div className="max-w-[1200px] mx-auto relative h-0">
        {SIGNAL_CARDS.map((card) => (
          <motion.div
            key={card.text}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: [0, -6, 0] }}
            transition={{
              opacity: { duration: 0.5, delay: card.delay, ease: [0.16, 1, 0.3, 1] },
              y: {
                duration: card.floatDuration,
                repeat: Infinity,
                repeatType: 'mirror',
                ease: 'easeInOut',
                delay: card.delay,
              },
            }}
            className={`${card.showOnMobile ? 'flex' : 'hidden sm:flex'} absolute ${card.positionClass} z-20 items-center gap-2.5 bg-white/95 backdrop-blur-sm border border-[#1C2B26]/10 rounded-xl px-3.5 py-2 shadow-[0_10px_28px_rgba(28,43,38,0.08)] whitespace-nowrap`}
          >
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: card.badgeColor }}
              aria-hidden="true"
            />
            <span className="text-[12px] sm:text-[13px] font-medium text-[#1C2B26] tracking-tight">
              {card.text}
            </span>
          </motion.div>
        ))}
      </div>

      {/* Wide flat doodle crowd SVG peeking up from bottom edge */}
      <motion.div
        initial={{ opacity: 0, y: 36 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="w-full flex justify-center"
      >
        <svg
          viewBox="0 0 1440 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full min-w-[780px] max-w-[1600px] h-[120px] sm:h-[165px] lg:h-[190px] block"
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
        >
          {/* Person 1: Sage sweater, curly dark hair */}
          <g transform="translate(30, 42)">
            <path d="M12 160 C12 114, 108 114, 108 160 Z" fill="#8DBBAE" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="60" cy="70" r="30" fill="#F2D2B6" stroke="#1C2B26" strokeWidth="2.2" />
            <path d="M30 66 C28 32, 92 30, 90 66 C82 50, 42 50, 30 66 Z" fill="#243447" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="49" cy="72" r="2.4" fill="#1C2B26" />
            <circle cx="71" cy="72" r="2.4" fill="#1C2B26" />
            <path d="M53 84 Q60 89 67 84" stroke="#1C2B26" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>

          {/* Person 2: Soft orange jacket, glasses, bun */}
          <g transform="translate(155, 28)">
            <circle cx="60" cy="24" r="14" fill="#3B2F2F" stroke="#1C2B26" strokeWidth="2.2" />
            <path d="M10 174 C10 120, 110 120, 110 174 Z" fill="#E3A587" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="60" cy="76" r="31" fill="#C98E6B" stroke="#1C2B26" strokeWidth="2.2" />
            <path d="M29 72 C32 42, 88 42, 91 72 C76 62, 44 62, 29 72 Z" fill="#3B2F2F" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="48" cy="79" r="7.5" stroke="#1C2B26" strokeWidth="2" fill="none" />
            <circle cx="72" cy="79" r="7.5" stroke="#1C2B26" strokeWidth="2" fill="none" />
            <line x1="55.5" y1="79" x2="64.5" y2="79" stroke="#1C2B26" strokeWidth="2" />
            <circle cx="48" cy="79" r="2" fill="#1C2B26" />
            <circle cx="72" cy="79" r="2" fill="#1C2B26" />
            <path d="M54 93 Q60 97 66 93" stroke="#1C2B26" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>

          {/* Person 3: Dark navy crewneck, short beard */}
          <g transform="translate(285, 50)">
            <path d="M8 152 C8 106, 112 106, 112 152 Z" fill="#243447" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="60" cy="64" r="29" fill="#E5B89B" stroke="#1C2B26" strokeWidth="2.2" />
            <path d="M31 58 C34 28, 88 28, 89 58 C78 46, 42 46, 31 58 Z" fill="#5A4638" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="49" cy="66" r="2.3" fill="#1C2B26" />
            <circle cx="71" cy="66" r="2.3" fill="#1C2B26" />
            <path d="M53 78 Q60 83 67 78" stroke="#1C2B26" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>

          {/* Person 4: Cream turtleneck, bob hair */}
          <g transform="translate(415, 36)">
            <path d="M24 58 C24 30, 96 30, 96 58 L98 105 L22 105 Z" fill="#1C2B26" />
            <path d="M10 166 C10 116, 110 116, 110 166 Z" fill="#F3EFE6" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="60" cy="72" r="29" fill="#F7D9C4" stroke="#1C2B26" strokeWidth="2.2" />
            <path d="M31 66 C34 38, 86 38, 89 66 C74 54, 46 54, 31 66 Z" fill="#1C2B26" />
            <circle cx="49" cy="74" r="2.3" fill="#1C2B26" />
            <circle cx="71" cy="74" r="2.3" fill="#1C2B26" />
            <path d="M54 86 Q60 90 66 86" stroke="#1C2B26" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>

          {/* Person 5: Soft blue shirt, glasses */}
          <g transform="translate(545, 26)">
            <path d="M8 176 C8 122, 112 122, 112 176 Z" fill="#9BB8CD" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="60" cy="78" r="31" fill="#8C583A" stroke="#1C2B26" strokeWidth="2.2" />
            <path d="M29 66 C30 34, 90 34, 91 66 C78 54, 42 54, 29 66 Z" fill="#1C2B26" />
            <rect x="40" y="72" width="16" height="12" rx="4" stroke="#1C2B26" strokeWidth="2" fill="none" />
            <rect x="64" y="72" width="16" height="12" rx="4" stroke="#1C2B26" strokeWidth="2" fill="none" />
            <line x1="56" y1="78" x2="64" y2="78" stroke="#1C2B26" strokeWidth="2" />
            <circle cx="48" cy="78" r="2" fill="#1C2B26" />
            <circle cx="72" cy="78" r="2" fill="#1C2B26" />
            <path d="M53 94 Q60 99 67 94" stroke="#1C2B26" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>

          {/* Person 6 (Center): Sage hoodie, signal highlight */}
          <g transform="translate(675, 40)">
            <path d="M8 162 C8 112, 112 112, 112 162 Z" fill="#5E9C8B" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="60" cy="68" r="30" fill="#ECC1A1" stroke="#1C2B26" strokeWidth="2.2" />
            <path d="M30 62 C32 30, 90 30, 90 62 C76 48, 44 48, 30 62 Z" fill="#243447" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="49" cy="70" r="2.4" fill="#1C2B26" />
            <circle cx="71" cy="70" r="2.4" fill="#1C2B26" />
            <path d="M53 82 Q60 87 67 82" stroke="#1C2B26" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>

          {/* Person 7: Warm ochre top, wavy hair */}
          <g transform="translate(805, 32)">
            <path d="M22 64 C20 32, 100 32, 98 64 L102 118 L18 118 Z" fill="#6E473B" />
            <path d="M10 170 C10 118, 110 118, 110 170 Z" fill="#D9B67C" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="60" cy="74" r="29" fill="#F2C9AC" stroke="#1C2B26" strokeWidth="2.2" />
            <path d="M31 68 C36 42, 84 42, 89 68 C74 56, 46 56, 31 68 Z" fill="#6E473B" />
            <circle cx="49" cy="76" r="2.3" fill="#1C2B26" />
            <circle cx="71" cy="76" r="2.3" fill="#1C2B26" />
            <path d="M54 88 Q60 93 66 88" stroke="#1C2B26" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>

          {/* Person 8: Cream sweater, glasses */}
          <g transform="translate(935, 48)">
            <path d="M8 154 C8 108, 112 108, 112 154 Z" fill="#F3EFE6" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="60" cy="64" r="29" fill="#B77B57" stroke="#1C2B26" strokeWidth="2.2" />
            <path d="M31 58 C34 30, 86 30, 89 58 C76 48, 44 48, 31 58 Z" fill="#1C2B26" />
            <circle cx="48" cy="66" r="7" stroke="#1C2B26" strokeWidth="2" fill="none" />
            <circle cx="72" cy="66" r="7" stroke="#1C2B26" strokeWidth="2" fill="none" />
            <line x1="55" y1="66" x2="65" y2="66" stroke="#1C2B26" strokeWidth="2" />
            <circle cx="48" cy="66" r="2" fill="#1C2B26" />
            <circle cx="72" cy="66" r="2" fill="#1C2B26" />
            <path d="M54 80 Q60 84 66 80" stroke="#1C2B26" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>

          {/* Person 9: Soft blue sweater, side part */}
          <g transform="translate(1065, 38)">
            <path d="M10 164 C10 116, 110 116, 110 164 Z" fill="#9BB8CD" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="60" cy="70" r="29" fill="#F5D5BE" stroke="#1C2B26" strokeWidth="2.2" />
            <path d="M31 64 C32 34, 88 32, 89 64 C74 52, 46 54, 31 64 Z" fill="#243447" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="49" cy="72" r="2.3" fill="#1C2B26" />
            <circle cx="71" cy="72" r="2.3" fill="#1C2B26" />
            <path d="M54 84 Q60 88 66 84" stroke="#1C2B26" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>

          {/* Person 10: Dark navy top, short curls */}
          <g transform="translate(1195, 32)">
            <path d="M10 170 C10 120, 110 120, 110 170 Z" fill="#243447" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="60" cy="74" r="30" fill="#D49B78" stroke="#1C2B26" strokeWidth="2.2" />
            <path d="M28 68 C26 36, 94 36, 92 68 C78 54, 42 54, 28 68 Z" fill="#1C2B26" />
            <circle cx="49" cy="76" r="2.3" fill="#1C2B26" />
            <circle cx="71" cy="76" r="2.3" fill="#1C2B26" />
            <path d="M54 88 Q60 93 66 88" stroke="#1C2B26" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>

          {/* Person 11: Soft orange sweater, right edge */}
          <g transform="translate(1320, 46)">
            <path d="M10 156 C10 112, 110 112, 110 156 Z" fill="#E3A587" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="60" cy="66" r="29" fill="#F0C7A9" stroke="#1C2B26" strokeWidth="2.2" />
            <path d="M31 60 C34 32, 86 32, 89 60 C74 50, 46 50, 31 60 Z" fill="#4A372D" stroke="#1C2B26" strokeWidth="2.2" />
            <circle cx="49" cy="68" r="2.3" fill="#1C2B26" />
            <circle cx="71" cy="68" r="2.3" fill="#1C2B26" />
            <path d="M54 80 Q60 84 66 80" stroke="#1C2B26" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>
        </svg>
      </motion.div>
    </div>
  );
}
