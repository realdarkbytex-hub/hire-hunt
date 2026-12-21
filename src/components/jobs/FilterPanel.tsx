'use client';

import { JobFilters, SPECIALIZATION_OPTIONS, EXPERIENCE_OPTIONS, FRESHNESS_OPTIONS, GHOST_RISK_OPTIONS, WORK_MODE_OPTIONS, POPULAR_TECH_STACK } from '@/types/job';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { cn, debounce } from '@/lib/utils';
import { X, ChevronDown, ChevronUp, Filter, SlidersHorizontal, Check, Loader2, Search } from 'lucide-react';
import { useState, useCallback, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GlassCard } from '@/components/ui/ShineEffects';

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

function MultiSelectFilter({
  options,
  selected,
  onToggle,
  searchable = false,
}: {
  options: Array<{ value: string; label: string }>;
  selected: string[];
  onToggle: (value: string) => void;
  searchable?: boolean;
}) {
  const [search, setSearch] = useState('');
  const filteredOptions = searchable
    ? options.filter(o => o.label.toLowerCase().includes(search.toLowerCase()))
    : options;

  return (
    <div className="space-y-2">
      {searchable && (
        <Input
          placeholder="Search..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
          className="max-w-xs"
        />
      )}
      <div className="max-h-48 overflow-y-auto space-y-1.5 custom-scrollbar">
        {filteredOptions.map(option => (
          <label
            key={option.value}
            className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-surface-lichen/50 transition-colors"
          >
            <input
              type="checkbox"
              checked={selected.includes(option.value)}
              onChange={() => onToggle(option.value)}
              className="w-4 h-4 rounded border-accent-moss/30 bg-surface-lichen text-text-parchment focus:ring-2 focus:ring-text-parchment/20 accent-text-parchment transition-transform hover:scale-105"
            />
            <span className="text-body-sm text-text-parchment">{option.label}</span>
            {selected.includes(option.value) && (
              <Check className="h-4 w-4 text-text-parchment ml-auto" />
            )}
          </label>
        ))}
      </div>
    </div>
  );
}

export function FilterPanel({
  filters,
  onFiltersChange,
  onClose,
  jobCount,
  isLoading = false,
  availableTechStack = POPULAR_TECH_STACK,
  availableLocations = [],
  availableCompanies = [],
  isOpen = true,
  mode = 'desktop',
}: FilterPanelProps) {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    specialization: true,
    experience: true,
    freshness: true,
    ghostRisk: true,
    workMode: true,
    location: false,
    techStack: false,
    company: false,
  });

  const [searchText, setSearchText] = useState('');
  const [localFilters, setLocalFilters] = useState<JobFilters>(filters);

  // Debounced filter update
  const debouncedUpdate = useMemo(
    () => debounce((newFilters: JobFilters) => {
      onFiltersChange(newFilters);
    }, 300),
    [onFiltersChange]
  );

  // Update local filters when props change
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  // Apply filters locally and debounce to parent
  const updateFilter = useCallback((key: keyof JobFilters, value: unknown) => {
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
    debouncedUpdate(newFilters);
  }, [localFilters, debouncedUpdate]);

  const toggleArrayFilter = useCallback((key: keyof JobFilters, value: string) => {
    const current = (localFilters[key] as string[]) || [];
    const newValue = current.includes(value)
      ? current.filter(v => v !== value)
      : [...current, value];
    updateFilter(key, newValue);
  }, [localFilters, updateFilter]);

  const clearAllFilters = useCallback(() => {
    const cleared: JobFilters = {};
    setLocalFilters(cleared);
    onFiltersChange(cleared);
  }, [onFiltersChange]);

  const hasActiveFilters = useMemo(() => {
    return Object.entries(localFilters).some(([_, value]) => {
      if (Array.isArray(value)) return value.length > 0;
      return value !== undefined && value !== null && value !== '';
    });
  }, [localFilters]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    for (const [_, value] of Object.entries(localFilters)) {
      if (Array.isArray(value)) count += value.length;
      else if (value !== undefined && value !== null && value !== '') count += 1;
    }
    return count;
  }, [localFilters]);

  const isDesktop = mode === 'desktop';

  const renderSection = (title: string, key: string, children: React.ReactNode) => (
    <motion.div className="border-t border-accent-moss/20 pt-4 first:border-t-0 first:pt-0">
      <button
        type="button"
        onClick={() => setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }))}
        className="flex items-center justify-between w-full text-left font-display text-heading-sm text-text-parchment transition-colors hover:text-muted-sage"
        aria-expanded={expandedSections[key]}
      >
        <span>{title}</span>
        <motion.span
          className="transition-transform duration-200 ease-out"
          animate={{ rotate: expandedSections[key] ? 180 : 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        >
          <ChevronDown className="h-5 w-5" />
        </motion.span>
      </button>
      <AnimatePresence>
        {expandedSections[key] && (
          <motion.div
            initial={{ height: 0, opacity: 0, marginTop: 0 }}
            animate={{ height: 'auto', opacity: 1, marginTop: '1rem' }}
            exit={{ height: 0, opacity: 0, marginTop: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );

  const renderMultiSelect = (
    options: Array<{ value: string; label: string }>,
    selected: string[],
    onToggle: (value: string) => void,
    searchable = false
  ) => (
    <MultiSelectFilter
      options={options}
      selected={selected}
      onToggle={onToggle}
      searchable={searchable}
    />
  );

  const renderChips = (selected: string[], onRemove: (value: string) => void, getLabel: (v: string) => string) => (
    <div className="flex flex-wrap gap-1.5">
      {selected.map(value => (
        <motion.button
          key={value}
          onClick={() => onRemove(value)}
          className="badge-moss gap-1.5 cursor-pointer hover:bg-accent-moss/40 transition-colors"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {getLabel(value)}
          <X className="h-3 w-3" />
        </motion.button>
      ))}
    </div>
  );

  // Mobile drawer
  if (!isDesktop) {
    return (
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              className="fixed inset-0 bg-bg-obsidian/60 backdrop-blur-sm z-40 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={onClose}
              aria-hidden="true"
            />
            <motion.aside
              className="fixed inset-y-0 right-0 z-50 w-full max-w-md glass-card border-l border-accent-moss/45 shadow-xl lg:hidden"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              role="dialog"
              aria-label="Job filters"
              aria-modal="true"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-accent-moss/30 sticky top-0 glass-strong-surface z-10">
                <div className="flex items-center gap-3">
                  <SlidersHorizontal className="h-6 w-6 text-text-parchment" />
                  <h2 className="font-display text-heading-lg text-text-parchment">Filters</h2>
                  {activeFilterCount > 0 && (
                    <Badge variant="primary">{activeFilterCount}</Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {hasActiveFilters && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={clearAllFilters}
                      className="text-muted-sage hover:text-text-parchment"
                    >
                      Clear all
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={onClose}
                    aria-label="Close filters"
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>
              </div>

              {/* Results count */}
              <div className="p-4 border-b border-accent-moss/30 glass-surface">
                <div className="flex items-center justify-between">
                  <p className="text-body-sm text-text-parchment">
                    <span className="font-mono text-metric text-text-parchment">{jobCount}</span>{' '}
                    {jobCount === 1 ? 'job' : 'jobs'} found
                  </p>
                  {isLoading && (
                    <Loader2 className="h-5 w-5 animate-spin text-text-parchment" />
                  )}
                </div>
              </div>

              {/* Filter sections */}
              <div className="p-4 overflow-y-auto max-h-[calc(100vh-200px)] custom-scrollbar">
                <div className="space-y-0">
                  {/* Search */}
                  <div className="border-t border-accent-moss/20 pt-4 first:border-t-0 first:pt-0">
                    <label htmlFor="filter-search" className="label">Keywords</label>
                    <Input
                      id="filter-search"
                      placeholder="Role, company, skill, location..."
                      value={searchText}
                      onChange={e => {
                        setSearchText(e.target.value);
                        updateFilter('search', e.target.value || undefined);
                      }}
                      leftIcon={<Search className="h-4 w-4" />}
                    />
                  </div>

                  {/* Specialization */}
                  {renderSection(
                    'Specialization',
                    'specialization',
                    renderMultiSelect(
                      SPECIALIZATION_OPTIONS.map(o => ({ value: o.value, label: o.label })),
                      localFilters.specialization || [],
                      v => toggleArrayFilter('specialization', v)
                    )
                  )}

                  {/* Experience Level */}
                  {renderSection(
                    'Experience Level',
                    'experience',
                    renderMultiSelect(
                      EXPERIENCE_OPTIONS.map(o => ({ value: o.value, label: o.label })),
                      localFilters.experienceLevel || [],
                      v => toggleArrayFilter('experienceLevel', v)
                    )
                  )}

                  {/* Posted Within */}
                  {renderSection(
                    'Posted Within',
                    'freshness',
                    <div className="space-y-2">
                      {FRESHNESS_OPTIONS.map(option => (
                        <label
                          key={option.value}
                          className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-surface-lichen/50 transition-colors"
                        >
                          <input
                            type="radio"
                            name="freshness"
                            checked={localFilters.postedWithin === option.value}
                            onChange={() => updateFilter('postedWithin', option.value)}
                            className="w-4 h-4 rounded border-accent-moss/30 bg-surface-lichen text-text-parchment focus:ring-2 focus:ring-text-parchment/20 accent-text-parchment"
                          />
                          <span className="text-body-sm text-text-parchment">{option.label}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {/* Posting Reality / Ghost Risk */}
                  {renderSection(
                    'Posting Reality',
                    'ghostRisk',
                    <div className="space-y-2">
                      {GHOST_RISK_OPTIONS.map(option => (
                        <label
                          key={option.value}
                          className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-surface-lichen/50 transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={(localFilters.ghostRiskLevel || []).includes(option.value)}
                            onChange={() => toggleArrayFilter('ghostRiskLevel', option.value)}
                            className="w-4 h-4 rounded border-accent-moss/30 bg-surface-lichen text-text-parchment focus:ring-2 focus:ring-text-parchment/20 accent-text-parchment"
                          />
                          <Badge variant="outline" size="sm" className="shrink-0">
                            <span className="w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: option.color === 'green' ? '#22c55e' : option.color === 'yellow' ? '#eab308' : '#ef4444' }} />
                            {option.label}
                          </Badge>
                        </label>
                      ))}
                    </div>
                  )}

                  {/* Work Mode */}
                  {renderSection(
                    'Work Mode',
                    'workMode',
                    renderMultiSelect(
                      WORK_MODE_OPTIONS.map(o => ({ value: o.value, label: o.label })),
                      localFilters.workMode || [],
                      v => toggleArrayFilter('workMode', v)
                    )
                  )}

                  {/* Location */}
                  {renderSection(
                    'Location',
                    'location',
                    <div className="space-y-2">
                      <Input
                        placeholder="Search locations..."
                        value={searchText}
                        onChange={e => setSearchText(e.target.value)}
                        leftIcon={<Search className="h-4 w-4" />}
                      />
                      <div className="max-h-48 overflow-y-auto space-y-1.5 custom-scrollbar">
                        {availableLocations.filter(l => l.toLowerCase().includes(searchText.toLowerCase())).map(location => (
                          <label
                            key={location}
                            className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-surface-lichen/50 transition-colors"
                          >
                            <input
                              type="checkbox"
                              checked={(localFilters.location || []).includes(location)}
                              onChange={() => toggleArrayFilter('location', location)}
                              className="w-4 h-4 rounded border-accent-moss/30 bg-surface-lichen text-text-parchment focus:ring-2 focus:ring-text-parchment/20 accent-text-parchment"
                            />
                            <span className="text-body-sm text-text-parchment">{location}</span>
                            {(localFilters.location || []).includes(location) && (
                              <Check className="h-4 w-4 text-text-parchment ml-auto" />
                            )}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tech Stack */}
                  {renderSection(
                    'Tech Stack',
                    'techStack',
                    renderMultiSelect(
                      availableTechStack.map(t => ({ value: t, label: t })),
                      localFilters.techStack || [],
                      v => toggleArrayFilter('techStack', v),
                      true
                    )
                  )}

                  {/* Company Type */}
                  {renderSection(
                    'Company Type',
                    'company',
                    renderMultiSelect(
                      [
                        { value: 'product', label: 'Product Company' },
                        { value: 'startup', label: 'Startup' },
                        { value: 'enterprise', label: 'Enterprise' },
                        { value: 'service', label: 'Service Company' },
                      ],
                      localFilters.companyType || [],
                      v => toggleArrayFilter('companyType', v)
                    )
                  )}
                </div>
              </div>

              {/* Active filters summary */}
              {hasActiveFilters && (
                <div className="p-4 border-t border-accent-moss/30 sticky bottom-0 bg-surface-pine/95 backdrop-blur-sm">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-display text-heading-sm text-text-parchment">Active Filters</h3>
                    <Button variant="ghost" size="sm" onClick={clearAllFilters} className="text-muted-sage hover:text-text-parchment">
                      Clear all
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(localFilters).map(([key, value]) => {
                      if (Array.isArray(value)) {
                        return value.map(v => (
                          <motion.button
                            key={`${key}-${v}`}
                            onClick={() => toggleArrayFilter(key as keyof JobFilters, v)}
                            className="badge-moss gap-1.5 cursor-pointer hover:bg-accent-moss/40 transition-colors"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                          >
                            {v}
                            <X className="h-3 w-3" />
                          </motion.button>
                        ));
                      }
                      if (value !== undefined && value !== null && value !== '') {
                        return (
                          <motion.button
                            key={key}
                            onClick={() => updateFilter(key as keyof JobFilters, undefined)}
                            className="badge-moss gap-1.5 cursor-pointer hover:bg-accent-moss/40 transition-colors"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                          >
                            {String(value)}
                            <X className="h-3 w-3" />
                          </motion.button>
                        );
                      }
                      return null;
                    })}
                  </div>
                </div>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    );
  }

  // Desktop sidebar
  return (
    <GlassCard
      variant="default"
      className="lg:sticky lg:top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl p-4 lg:p-6 custom-scrollbar"
      role="complementary"
      aria-label="Job filters"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-accent-moss/20">
        <div className="flex items-center gap-3">
          <SlidersHorizontal className="h-6 w-6 text-text-parchment" />
          <h2 className="font-display text-heading-lg text-text-parchment">Filters</h2>
          {activeFilterCount > 0 && (
            <Badge variant="primary">{activeFilterCount}</Badge>
          )}
        </div>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAllFilters}
            className="text-muted-sage hover:text-text-parchment"
          >
            Clear all
          </Button>
        )}
      </div>

      {/* Results count */}
      <div className="mb-6 pb-4 border-b border-accent-moss/20">
        <div className="flex items-center justify-between">
          <p className="text-body-sm text-text-parchment">
            <span className="font-mono text-metric text-text-parchment">{jobCount}</span>{' '}
            {jobCount === 1 ? 'job' : 'jobs'} found
          </p>
          {isLoading && (
            <Loader2 className="h-5 w-5 animate-spin text-text-parchment" />
          )}
        </div>
      </div>

      {/* Filter sections */}
      <div className="space-y-0">
        {/* Search */}
        <div className="mb-6">
          <label htmlFor="filter-search" className="label">Keywords</label>
          <Input
            id="filter-search"
            placeholder="Role, company, skill, location..."
            value={searchText}
            onChange={e => {
              setSearchText(e.target.value);
              updateFilter('search', e.target.value || undefined);
            }}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>

        {/* Specialization */}
        {renderSection(
          'Specialization',
          'specialization',
          renderMultiSelect(
            SPECIALIZATION_OPTIONS.map(o => ({ value: o.value, label: o.label })),
            localFilters.specialization || [],
            v => toggleArrayFilter('specialization', v)
          )
        )}

        {/* Experience Level */}
        {renderSection(
          'Experience Level',
          'experience',
          renderMultiSelect(
            EXPERIENCE_OPTIONS.map(o => ({ value: o.value, label: o.label })),
            localFilters.experienceLevel || [],
            v => toggleArrayFilter('experienceLevel', v)
          )
        )}

        {/* Posted Within */}
        {renderSection(
          'Posted Within',
          'freshness',
          <div className="space-y-2">
            {FRESHNESS_OPTIONS.map(option => (
              <label
                key={option.value}
                className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-surface-lichen/50 transition-colors"
              >
                <input
                  type="radio"
                  name="freshness"
                  checked={localFilters.postedWithin === option.value}
                  onChange={() => updateFilter('postedWithin', option.value)}
                  className="w-4 h-4 rounded border-accent-moss/30 bg-surface-lichen text-text-parchment focus:ring-2 focus:ring-text-parchment/20 accent-text-parchment"
                />
                <span className="text-body-sm text-text-parchment">{option.label}</span>
              </label>
            ))}
          </div>
        )}

        {/* Posting Reality / Ghost Risk */}
        {renderSection(
          'Posting Reality',
          'ghostRisk',
          <div className="space-y-2">
            {GHOST_RISK_OPTIONS.map(option => (
              <label
                key={option.value}
                className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-surface-lichen/50 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={(localFilters.ghostRiskLevel || []).includes(option.value)}
                  onChange={() => toggleArrayFilter('ghostRiskLevel', option.value)}
                  className="w-4 h-4 rounded border-accent-moss/30 bg-surface-lichen text-text-parchment focus:ring-2 focus:ring-text-parchment/20 accent-text-parchment"
                />
                <Badge variant="outline" size="sm" className="shrink-0">
                  <span className="w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: option.color === 'green' ? '#22c55e' : option.color === 'yellow' ? '#eab308' : '#ef4444' }} />
                  {option.label}
                </Badge>
              </label>
            ))}
          </div>
        )}

        {/* Work Mode */}
        {renderSection(
          'Work Mode',
          'workMode',
          renderMultiSelect(
            WORK_MODE_OPTIONS.map(o => ({ value: o.value, label: o.label })),
            localFilters.workMode || [],
            v => toggleArrayFilter('workMode', v)
          )
        )}

        {/* Location */}
        {renderSection(
          'Location',
          'location',
          <div className="space-y-2">
            <Input
              placeholder="Search locations..."
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
            <div className="max-h-48 overflow-y-auto space-y-1.5 custom-scrollbar">
              {availableLocations.filter(l => l.toLowerCase().includes(searchText.toLowerCase())).map(location => (
                <label
                  key={location}
                  className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-surface-lichen/50 transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={(localFilters.location || []).includes(location)}
                    onChange={() => toggleArrayFilter('location', location)}
                    className="w-4 h-4 rounded border-accent-moss/30 bg-surface-lichen text-text-parchment focus:ring-2 focus:ring-text-parchment/20 accent-text-parchment"
                  />
                  <span className="text-body-sm text-text-parchment">{location}</span>
                  {(localFilters.location || []).includes(location) && (
                    <Check className="h-4 w-4 text-text-parchment ml-auto" />
                  )}
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Tech Stack */}
        {renderSection(
          'Tech Stack',
          'techStack',
          renderMultiSelect(
            availableTechStack.map(t => ({ value: t, label: t })),
            localFilters.techStack || [],
            v => toggleArrayFilter('techStack', v),
            true
          )
        )}

        {/* Company Type */}
        {renderSection(
          'Company Type',
          'company',
          renderMultiSelect(
            [
              { value: 'product', label: 'Product Company' },
              { value: 'startup', label: 'Startup' },
              { value: 'enterprise', label: 'Enterprise' },
              { value: 'service', label: 'Service Company' },
            ],
            localFilters.companyType || [],
            v => toggleArrayFilter('companyType', v)
          )
        )}
      </div>

      {/* Active filters summary */}
      {hasActiveFilters && (
        <div className="mt-6 pt-4 border-t border-accent-moss/20">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-heading-sm text-text-parchment">Active Filters</h3>
            <Button variant="ghost" size="sm" onClick={clearAllFilters} className="text-muted-sage hover:text-text-parchment">
              Clear all
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(localFilters).map(([key, value]) => {
              if (Array.isArray(value)) {
                return value.map(v => (
                  <motion.button
                    key={`${key}-${v}`}
                    onClick={() => toggleArrayFilter(key as keyof JobFilters, v)}
                    className="badge-moss gap-1.5 cursor-pointer hover:bg-accent-moss/40 transition-colors"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {v}
                    <X className="h-3 w-3" />
                  </motion.button>
                ));
              }
              if (value !== undefined && value !== null && value !== '') {
                return (
                  <motion.button
                    key={key}
                    onClick={() => updateFilter(key as keyof JobFilters, undefined)}
                    className="badge-moss gap-1.5 cursor-pointer hover:bg-accent-moss/40 transition-colors"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {String(value)}
                    <X className="h-3 w-3" />
                  </motion.button>
                );
              }
              return null;
            })}
          </div>
        </div>
      )}
    </GlassCard>
  );
}