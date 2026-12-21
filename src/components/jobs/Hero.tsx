'use client';

import { JobFilters, QUICK_SEARCH_CHIPS } from '@/types/job';
import { Search, Sparkles } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { ShimmerButton, Chip, GlassCard, AmbientGlow } from '@/components/ui/ShineEffects';

interface HeroProps {
  initialFilters?: JobFilters;
  onSearch: (filters: JobFilters) => void;
  jobCount: number;
  isLoading?: boolean;
}

const METRIC_ITEMS = [
  { value: '150+', label: 'Companies tracked' },
  { value: '500+', label: 'Roles indexed' },
  { value: '95%', label: 'Verified fresh' },
  { value: '12', label: 'Curated collections' },
];

export function Hero({
  initialFilters = {},
  onSearch,
  isLoading = false,
}: HeroProps) {
  const [searchQuery, setSearchQuery] = useState(initialFilters.search || '');
  const [activeChip, setActiveChip] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const handleSearch = (customQuery?: string) => {
    const query = customQuery || searchQuery;
    onSearch({ ...initialFilters, search: query || undefined });
  };

  const handleChipClick = (chip: { label: string; filters: JobFilters }) => {
    setActiveChip(chip.label);
    setSearchQuery('');
    const filters: JobFilters = {};
    for (const [key, value] of Object.entries(chip.filters)) {
      if (Array.isArray(value)) {
        (filters as Record<string, string[]>)[key] = [...value];
      } else {
        (filters as Record<string, unknown>)[key] = value;
      }
    }
    onSearch({ ...initialFilters, ...filters, search: undefined });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  useEffect(() => {
    searchInputRef.current?.focus();
  }, []);

  return (
    <section className="relative pt-10 pb-8 lg:pt-14 lg:pb-10 overflow-hidden">
      {/* Subtle ambient depth */}
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        <AmbientGlow />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-accent-moss/12 via-transparent to-transparent" />
      </div>

      <div className="container-hh relative">
        <div className="max-w-3xl mx-auto text-center">
          {/* Minimal version pill */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-accent-moss/40 bg-surface-pine/40 backdrop-blur-md mb-5"
          >
            <Sparkles className="h-3.5 w-3.5 text-text-parchment" aria-hidden="true" />
            <span className="text-caption font-medium text-text-parchment leading-none">Hire Hunt v1.0</span>
            <span className="text-caption text-muted-sage leading-none">· Indian roles, every profession</span>
          </motion.div>

          {/* Crisp high-contrast display headline */}
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
            className="font-display text-display-xl lg:text-display-lg text-text-parchment tracking-tight leading-[1.08] mb-4"
          >
            Find your next{' '}
            <span className="text-[#F5F7F0] underline decoration-accent-moss/70 decoration-2 underline-offset-8">
              tech role
            </span>{' '}
            without the noise
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
            className="text-body-lg text-muted-sage max-w-xl mx-auto mb-7 leading-relaxed"
          >
            Direct career-page listings, anti-ghost filters, and an application tracker built for early-career engineers in India.
          </motion.p>

          {/* Primary Search Bar */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
            className="relative max-w-2xl mx-auto mb-5"
          >
            <GlassCard variant="surface" hover className="p-1.5 shadow-elevated">
              <div className="flex items-center gap-2 bg-surface-lichen/90 rounded-xl px-4 py-2">
                <Search className="h-4.5 w-4.5 text-muted-sage shrink-0" aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="search"
                  placeholder="Search roles, companies, skills, locations..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="flex-1 bg-transparent text-text-parchment placeholder:text-muted-sage text-body focus:outline-none font-body"
                  aria-label="Search jobs"
                  autoComplete="off"
                />
                <ShimmerButton
                  onClick={() => handleSearch()}
                  loading={isLoading}
                  leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
                  className="shrink-0"
                >
                  {isLoading ? 'Searching...' : 'Search'}
                </ShimmerButton>
              </div>
            </GlassCard>
          </motion.div>

          {/* Quick search chips */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
            className="flex flex-wrap items-center justify-center gap-2 mb-8"
          >
            {QUICK_SEARCH_CHIPS.map(chip => (
              <Chip
                key={chip.label}
                isActive={activeChip === chip.label}
                onClick={() => handleChipClick({ label: chip.label, filters: chip.filters as unknown as JobFilters })}
                className="whitespace-nowrap"
              >
                {chip.label}
              </Chip>
            ))}
          </motion.div>

          {/* Minimal hairline-divided metric strip (anti-card overuse) */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
            className="grid grid-cols-2 sm:grid-cols-4 border-y border-accent-moss/30 py-4 divide-y sm:divide-y-0 sm:divide-x divide-accent-moss/30"
          >
            {METRIC_ITEMS.map(metric => (
              <div key={metric.label} className="px-4 py-2 sm:py-0 text-center">
                <div className="font-mono tabular-nums text-heading-lg text-text-parchment">{metric.value}</div>
                <div className="text-caption text-muted-sage mt-0.5">{metric.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
