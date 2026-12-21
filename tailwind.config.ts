import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Hire Hunt Design System - Exact 6-color palette
        'bg-obsidian': '#0F1F17',
        'surface-pine': '#1E3A2E',
        'accent-moss': '#3E5A3F',
        'muted-sage': '#6B7F67',
        'text-parchment': '#C7CBB8',
        'surface-lichen': '#3D4337',
      },
      fontFamily: {
        // Plus Jakarta Sans for headings/hero display
        display: ['var(--font-plus-jakarta)', 'system-ui', 'sans-serif'],
        // Inter for UI body, filters, job cards, forms
        body: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        // JetBrains Mono for metrics, freshness/crawl badges, stack tags, counts
        mono: ['var(--font-jetbrains-mono)', 'monospace'],
      },
      fontSize: {
        // Ensure tabular numbers for metrics/counters
        'display-xl': ['clamp(2.5rem, 5vw, 4rem)', { lineHeight: '1.1', fontWeight: '700', letterSpacing: '-0.02em' }],
        'display-lg': ['clamp(2rem, 4vw, 3rem)', { lineHeight: '1.15', fontWeight: '700', letterSpacing: '-0.01em' }],
        'display-md': ['clamp(1.5rem, 3vw, 2.25rem)', { lineHeight: '1.2', fontWeight: '600' }],
        'display-sm': ['clamp(1.25rem, 2.5vw, 1.75rem)', { lineHeight: '1.25', fontWeight: '600' }],
        'heading-xl': ['1.5rem', { lineHeight: '1.3', fontWeight: '600' }],
        'heading-lg': ['1.25rem', { lineHeight: '1.35', fontWeight: '600' }],
        'heading-md': ['1.125rem', { lineHeight: '1.4', fontWeight: '600' }],
        'heading-sm': ['1rem', { lineHeight: '1.45', fontWeight: '600' }],
        'body-lg': ['1.125rem', { lineHeight: '1.6', fontWeight: '400' }],
        'body': ['1rem', { lineHeight: '1.6', fontWeight: '400' }],
        'body-sm': ['0.875rem', { lineHeight: '1.55', fontWeight: '400' }],
        'caption': ['0.75rem', { lineHeight: '1.5', fontWeight: '500' }],
        'metric': ['1.5rem', { lineHeight: '1.2', fontWeight: '700', fontVariantNumeric: 'tabular-nums' }],
        'metric-lg': ['2.5rem', { lineHeight: '1.1', fontWeight: '700', fontVariantNumeric: 'tabular-nums' }],
      },
      spacing: {
        // 4px base spacing system
        'space-1': '0.25rem',  // 4px
        'space-2': '0.5rem',   // 8px
        'space-3': '0.75rem',  // 12px
        'space-4': '1rem',     // 16px
        'space-5': '1.25rem',  // 20px
        'space-6': '1.5rem',   // 24px
        'space-8': '2rem',     // 32px
        'space-10': '2.5rem',  // 40px
        'space-12': '3rem',    // 48px
        'space-16': '4rem',    // 64px
        'space-20': '5rem',    // 80px
        'space-24': '6rem',    // 96px
      },
      borderRadius: {
        'radius-sm': '0.375rem',   // 6px
        'radius-md': '0.5rem',     // 8px
        'radius-lg': '0.75rem',    // 12px
        'radius-xl': '1rem',       // 16px
        'radius-2xl': '1.5rem',    // 24px
        'radius-full': '9999px',
      },
      boxShadow: {
        'shadow-sm': '0 1px 2px 0 rgb(0 0 0 / 0.15)',
        'shadow-md': '0 4px 6px -1px rgb(0 0 0 / 0.2), 0 2px 4px -2px rgb(0 0 0 / 0.15)',
        'shadow-lg': '0 10px 15px -3px rgb(0 0 0 / 0.25), 0 4px 6px -4px rgb(0 0 0 / 0.2)',
        'shadow-xl': '0 20px 25px -5px rgb(0 0 0 / 0.3), 0 8px 10px -6px rgb(0 0 0 / 0.2)',
        'shadow-card': '0 2px 8px 0 rgb(0 0 0 / 0.25)',
        'shadow-elevated': '0 8px 24px 0 rgb(0 0 0 / 0.35)',
      },
      transitionDuration: {
        'fast': '150ms',
        'normal': '200ms',
        'slow': '300ms',
      },
      transitionTimingFunction: {
        'ease-out': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'ease-in-out': 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
      screens: {
        'xs': '375px',
        'sm': '640px',
        'md': '768px',
        'lg': '1024px',
        'xl': '1280px',
        '2xl': '1440px',
      },
    },
  },
  plugins: [],
};

export default config;