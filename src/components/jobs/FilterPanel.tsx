'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import {
  JobFilters,
  SPECIALIZATION_OPTIONS,
  EXPERIENCE_OPTIONS,
  FRESHNESS_OPTIONS,
  WORK_MODE_OPTIONS,
  POPULAR_TECH_STACK,
} from '@/types/job';
import { cn } from '@/lib/utils';
import { X, ChevronDown, SlidersHorizontal, Search, GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { usePrefs } from '@/components/providers/AppPrefs';
import type { LabelKey } from '@/lib/prefs';

/** Filter option values whose label is UI copy (specialization/location/skill names are data). */
const OPTION_LABEL_KEYS: Record<string, LabelKey> = {
  internship: 'internship', fresher: 'fresherYears', junior: 'juniorYears', senior: 'seniorYears',
  remote: 'remote', hybrid: 'hybrid', onsite: 'onsite',
  '24h': 'last24h', '3d': 'last3d', '7d': 'last7d', '30d': 'last30d',
};

interface FilterPanelProps {
  filters: JobFilters;
  onFiltersChange: (filters: JobFilters) => void;
  onClose?: () => void;
  jobCount: number;
  isLoading?: boolean;
  availableTechStack?: readonly string[];
  availableLocations?: readonly string[];
  availableCompanies?: readonly string[];
  isOpen?: boolean;
  mode?: 'desktop' | 'mobile';
}

function FilterSection({
  title,
  expanded,
  onToggle,
  children,
}: {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t border-[var(--color-border)] pt-4 first:border-t-0 first:pt-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex items-center justify-between w-full text-left py-1 text-[14px] font-display font-semibold text-[var(--color-ink)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
      >
        <span>{title}</span>
        <ChevronDown
          className={cn(
            'h-4 w-4 text-[var(--color-ink-secondary)] transition-transform duration-150',
            expanded && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>
      {expanded && <div className="mt-2.5 animate-fade-in">{children}</div>}
    </div>
  );
}

function CheckboxList({
  options,
  selected,
  onToggle,
  searchable = false,
  searchPlaceholder,
}: {
  options: Array<{ value: string; label: string }>;
  selected: string[];
  onToggle: (value: string) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
}) {
  const { tr } = usePrefs();
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const filtered = searchable
    ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()))
    : options;
  // Cap long lists (236 locations): selected first, 12 shown, search/show-more for the rest.
  const CAP = 12;
  const ordered = [...filtered].sort((a, b) => Number(selected.includes(b.value)) - Number(selected.includes(a.value)));
  const visible = showAll || query ? ordered : ordered.slice(0, CAP);

  return (
    <div className="space-y-2">
      {searchable && (
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--color-ink-secondary)] pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder ?? tr('filterOptions')}
            className="w-full min-h-[44px] rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] pl-8 pr-3 py-1.5 text-[13px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-secondary)] focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-emerald-mid)]/40"
          />
        </div>
      )}
      <div className={cn('space-y-1', searchable && 'max-h-44 overflow-y-auto custom-scrollbar pr-1')}>
        {visible.map((option) => {
          const checked = selected.includes(option.value);
          return (
            <label
              key={option.value}
              className="flex items-center gap-2.5 min-h-[44px] px-2 rounded-[10px] cursor-pointer hover:bg-[var(--color-bg)] transition-colors select-none"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(option.value)}
                className="h-4 w-4 rounded border-[var(--color-border-strong)] accent-[var(--color-primary)] cursor-pointer shrink-0"
              />
              <span
                className={cn(
                  'text-[13px] leading-snug',
                  checked ? 'font-semibold text-[var(--color-ink)]' : 'text-[var(--color-ink-secondary)]'
                )}
              >
                {OPTION_LABEL_KEYS[option.value] ? tr(OPTION_LABEL_KEYS[option.value]) : option.label}
              </span>
            </label>
          );
        })}
        {!showAll && !query && filtered.length > CAP && (
          <button type="button" onClick={() => setShowAll(true)} className="min-h-[44px] px-2 text-[12px] font-semibold text-[var(--color-primary)] underline cursor-pointer">
            +{filtered.length - CAP} more — search above
          </button>
        )}
        {filtered.length === 0 && (
          <p className="text-[12px] text-[var(--color-ink-secondary)] px-2 py-2">{tr('noMatches')}</p>
        )}
      </div>
    </div>
  );
}

export function FilterPanel({
  filters,
  onFiltersChange,
  onClose,
  jobCount,
  availableTechStack = POPULAR_TECH_STACK,
  availableLocations = [],
  isOpen = true,
  mode = 'desktop',
}: FilterPanelProps) {
  const { tr, trf } = usePrefs();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    experience: true,
    workMode: true,
    specialization: true,
    posted: true,
    location: true,
    techStack: false,
  });

  useEffect(() => {
    if (mode !== 'mobile' || !isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, isOpen, onClose]);

  const toggleSection = (key: string) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleArrayFilter = useCallback(
    <K extends 'specialization' | 'experienceLevel' | 'workMode' | 'location' | 'techStack'>(
      key: K,
      value: string
    ) => {
      const current = (filters[key] as string[] | undefined) || [];
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      onFiltersChange({ ...filters, [key]: next.length > 0 ? next : undefined });
    },
    [filters, onFiltersChange]
  );

  const isFresherFriendly = useMemo(() => {
    const exp = filters.experienceLevel || [];
    return exp.includes('fresher') && exp.includes('internship');
  }, [filters.experienceLevel]);

  const toggleFresherFriendly = useCallback(() => {
    if (isFresherFriendly) {
      const rest = (filters.experienceLevel || []).filter(
        (v) => v !== 'fresher' && v !== 'internship'
      );
      onFiltersChange({
        ...filters,
        experienceLevel: rest.length > 0 ? rest : undefined,
      });
    } else {
      const rest = (filters.experienceLevel || []).filter((v) => v !== 'fresher' && v !== 'internship');
      onFiltersChange({ ...filters, experienceLevel: [...rest, 'fresher', 'internship'] });
    }
  }, [filters, isFresherFriendly, onFiltersChange]);

  const activeCount = useMemo(() => {
    let count = 0;
    if (filters.experienceLevel?.length) count += filters.experienceLevel.length;
    if (filters.workMode?.length) count += filters.workMode.length;
    if (filters.specialization?.length) count += filters.specialization.length;
    if (filters.location?.length) count += filters.location.length;
    if (filters.techStack?.length) count += filters.techStack.length;
    if (filters.postedWithin) count += 1;
    if (filters.ghostRiskLevel?.length) count += filters.ghostRiskLevel.length;
    return count;
  }, [filters]);

  const clearAll = () => {
    onFiltersChange(filters.search ? { search: filters.search } : {});
  };

  const locationOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const loc of availableLocations.filter(Boolean)) {
      const city = loc.split(',')[0].trim();
      const key = city.toLowerCase();
      if (city && !seen.has(key)) seen.set(key, city);
    }
    return [...seen.values()].sort().map((loc) => ({ value: loc, label: loc }));
  }, [availableLocations]);

  const techOptions = useMemo(
    () => availableTechStack.map((t) => ({ value: t, label: t })),
    [availableTechStack]
  );

  const filterBody = (
    <div className="space-y-4">
      {/* Fresher-friendly toggle */}
      <button
        type="button"
        onClick={toggleFresherFriendly}
        aria-pressed={isFresherFriendly}
        className={cn(
          'w-full flex items-center justify-between gap-2 min-h-[44px] px-3.5 py-2.5 rounded-[10px] border text-[13px] font-semibold transition-colors cursor-pointer',
          isFresherFriendly
            ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary-soft-ink)]'
            : 'bg-[var(--color-bg)] border-[var(--color-border-strong)] text-[var(--color-ink)] hover:border-[var(--color-emerald-mid)]'
        )}
      >
        <span className="inline-flex items-center gap-2">
          <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
          {tr('fresherFriendlyYears')}
        </span>
        <span
          className={cn(
            'w-9 h-5 rounded-full p-0.5 transition-colors flex items-center',
            isFresherFriendly ? 'bg-[var(--color-primary)] justify-end' : 'bg-[var(--color-border-strong)] justify-start'
          )}
          aria-hidden="true"
        >
          <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
        </span>
      </button>

      {/* Experience */}
      <FilterSection
        title={tr('experience')}
        expanded={expanded.experience}
        onToggle={() => toggleSection('experience')}
      >
        <CheckboxList
          options={EXPERIENCE_OPTIONS}
          selected={filters.experienceLevel || []}
          onToggle={(v) => toggleArrayFilter('experienceLevel', v)}
        />
      </FilterSection>

      {/* Work Mode */}
      <FilterSection
        title={tr('workMode')}
        expanded={expanded.workMode}
        onToggle={() => toggleSection('workMode')}
      >
        <CheckboxList
          options={WORK_MODE_OPTIONS}
          selected={filters.workMode || []}
          onToggle={(v) => toggleArrayFilter('workMode', v)}
        />
      </FilterSection>

      {/* Category / Specialization */}
      <FilterSection
        title={tr('category')}
        expanded={expanded.specialization}
        onToggle={() => toggleSection('specialization')}
      >
        <CheckboxList
          options={SPECIALIZATION_OPTIONS}
          selected={filters.specialization || []}
          onToggle={(v) => toggleArrayFilter('specialization', v)}
        />
      </FilterSection>

      {/* Posted Date */}
      <FilterSection
        title={tr('datePosted')}
        expanded={expanded.posted}
        onToggle={() => toggleSection('posted')}
      >
        <div className="space-y-1">
          <label className="flex items-center gap-2.5 min-h-[44px] px-2 rounded-[10px] cursor-pointer hover:bg-[var(--color-bg)]">
            <input
              type="radio"
              name={`posted-${mode}`}
              checked={!filters.postedWithin}
              onChange={() => onFiltersChange({ ...filters, postedWithin: undefined })}
              className="h-4 w-4 accent-[var(--color-primary)] cursor-pointer"
            />
            <span className="text-[13px] text-[var(--color-ink)]">{tr('anyTime')}</span>
          </label>
          {FRESHNESS_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className="flex items-center gap-2.5 min-h-[44px] px-2 rounded-[10px] cursor-pointer hover:bg-[var(--color-bg)]"
            >
              <input
                type="radio"
                name={`posted-${mode}`}
                checked={filters.postedWithin === opt.value}
                onChange={() => onFiltersChange({ ...filters, postedWithin: opt.value })}
                className="h-4 w-4 accent-[var(--color-primary)] cursor-pointer"
              />
              <span className="text-[13px] text-[var(--color-ink)]">{OPTION_LABEL_KEYS[opt.value] ? tr(OPTION_LABEL_KEYS[opt.value]) : opt.label}</span>
            </label>
          ))}
        </div>
      </FilterSection>

      {/* Location */}
      {locationOptions.length > 0 && (
        <FilterSection
          title={tr('location')}
          expanded={expanded.location}
          onToggle={() => toggleSection('location')}
        >
          <CheckboxList
            options={locationOptions}
            selected={filters.location || []}
            onToggle={(v) => toggleArrayFilter('location', v)}
            searchable={locationOptions.length > 6}
            searchPlaceholder={tr('searchCity')}
          />
        </FilterSection>
      )}

      {/* Tech Stack */}
      <FilterSection
        title={tr('skills')}
        expanded={expanded.techStack}
        onToggle={() => toggleSection('techStack')}
      >
        <CheckboxList
          options={techOptions}
          selected={filters.techStack || []}
          onToggle={(v) => toggleArrayFilter('techStack', v)}
          searchable
          searchPlaceholder={tr('searchSkill')}
        />
      </FilterSection>
    </div>
  );

  // Mobile Drawer
  if (mode === 'mobile') {
    if (!isOpen) return null;
    return (
      <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={tr('filterJobs')}>
        <div
          className="fixed inset-0 hh-glass-overlay animate-fade-in"
          onClick={onClose}
          aria-hidden="true"
        />
        <aside className="fixed inset-x-0 bottom-0 max-h-[88dvh] rounded-t-[18px] bg-[var(--color-surface)] border-t border-[var(--color-border)] shadow-[var(--shadow-lg)] flex flex-col animate-fade-in pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-[var(--color-border-strong)]" aria-hidden="true" />
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)]">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              <h2 className="font-display text-[16px] font-semibold text-[var(--color-ink)]">
                {tr('filters')} {activeCount > 0 ? `(${activeCount})` : ''}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={tr('closeFilters')}
              className="inline-flex items-center justify-center w-11 h-11 rounded-[8px] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 custom-scrollbar">{filterBody}</div>

          <div className="p-4 border-t border-[var(--color-border)] bg-[var(--color-surface)] flex items-center gap-3">
            {activeCount > 0 && (
              <Button variant="secondary" onClick={clearAll} className="shrink-0">
                {tr('clear')}
              </Button>
            )}
            <Button variant="primary" fullWidth onClick={onClose}>
              {trf(jobCount === 1 ? 'showRole' : 'showRoles', { n: jobCount })}
            </Button>
          </div>
        </aside>
      </div>
    );
  }

  // Desktop Sidebar
  return (
    <aside
      aria-label={tr('jobFilters')}
      className="rounded-[14px] hh-glass-card p-5 sticky top-20"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
          <h2 className="font-display text-[15px] font-semibold text-[var(--color-ink)]">
            {tr('filters')}
          </h2>
          {activeCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[var(--color-primary-action)] text-[var(--color-on-primary-action)] text-[11px] font-semibold tabular-nums">
              {activeCount}
            </span>
          )}
        </div>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="text-[12px] font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
          >
            {tr('clearAll')}
          </button>
        )}
      </div>
      {filterBody}
    </aside>
  );
}
