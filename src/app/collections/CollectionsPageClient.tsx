'use client';

import { Collection, Job } from '@/types/job';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { JobCard } from '@/components/jobs/JobCard';
import { JobList } from '@/components/jobs/JobList';
import { FilterPanel } from '@/components/jobs/FilterPanel';
import { JobDetailDrawer } from '@/components/jobs/JobDetailDrawer';
import { cn } from '@/lib/utils';
import { readSavedJobIds, toggleSavedJobInStore } from '@/lib/jobs/saved-store';
import { filterJobs, sortJobs } from '@/lib/jobs/ingestion';
import {
  Globe,
  Code,
  GraduationCap,
  MapPin,
  Brain,
  Server,
  Zap,
  Shield,
  ChevronRight,
  Filter,
  Grid,
  List
} from 'lucide-react';
import { useState, useCallback, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { isJobFulfilled } from '@/lib/jobs/fulfilled';
import { Tr, usePrefs } from '@/components/providers/AppPrefs';

const COLLECTION_ICONS = {
  region: Globe,
  'tech-stack': Code,
  'role-track': GraduationCap,
} as const;

const TYPE_LABELS: Record<string, string> = {
  'region': 'Region',
  'tech-stack': 'Tech Stack',
  'role-track': 'Role Track',
};

function CollectionIcon({ type }: { type: keyof typeof COLLECTION_ICONS }) {
  const Icon = COLLECTION_ICONS[type];
  return <Icon className="h-6 w-6" aria-hidden="true" />;
}

interface CollectionsPageClientProps {
  initialCollections: Collection[];
  allJobs: Job[];
  initialCollectionSlug?: string;
}

export function CollectionsPageClient({
  initialCollections,
  allJobs,
  initialCollectionSlug,
}: CollectionsPageClientProps) {
  const router = useRouter();
  const { tr } = usePrefs();
  const initialCollection = initialCollectionSlug
    ? initialCollections.find((c) => c.slug === initialCollectionSlug) ?? null
    : null;
  const [activeTab, setActiveTab] = useState<'all' | 'region' | 'tech-stack' | 'role-track'>('all');
  const [selectedCollection, setSelectedCollection] = useState<Collection | null>(initialCollection);
  const [collectionJobs, setCollectionJobs] = useState<Job[]>(() =>
    initialCollection ? filterJobs(allJobs, initialCollection.filters) : []
  );
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [sortBy, setSortBy] = useState<'freshness' | 'relevance' | 'company' | 'title'>('freshness');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(new Set());
  const [visibleCount, setVisibleCount] = useState(24);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setSavedJobIds(readSavedJobIds());
  }, []);

  const filteredCollections = useMemo(() => {
    if (activeTab === 'all') return initialCollections;
    return initialCollections.filter(c => c.type === activeTab);
  }, [initialCollections, activeTab]);

  const handleSave = useCallback((job: Job) => {
    const next = toggleSavedJobInStore(job);
    setSavedJobIds(new Set(next));
  }, []);

  const handleQuickMatch = useCallback((job: Job) => {
    setSelectedJob(job);
  }, []);

  const handleViewDetails = useCallback((job: Job) => {
    if (isJobFulfilled(job)) {
      router.push(`/jobs/${job.slug}`);
      return;
    }
    setSelectedJob(job);
  }, [router]);

  const handleFilterChange = useCallback((newFilters: Record<string, any>) => {
    setFilters(newFilters);
  }, []);

  const handleCollectionClick = useCallback((collection: Collection) => {
    setSelectedCollection(collection);
    const jobs = sortJobs(filterJobs(allJobs, collection.filters), sortBy);
    setCollectionJobs(jobs);
    setFilters({});
    router.replace(`/collections?collection=${encodeURIComponent(collection.slug)}`, { scroll: false });
  }, [allJobs, sortBy, router]);

  const handleCloseDrawer = useCallback(() => {
    setSelectedJob(null);
  }, []);

  const handleCloseCollection = useCallback(() => {
    setSelectedCollection(null);
    setCollectionJobs([]);
    router.replace('/collections', { scroll: false });
  }, [router]);

  const handleSortChange = useCallback((sort: 'freshness' | 'relevance' | 'company' | 'title') => {
    setSortBy(sort);
  }, []);

  const handleViewModeChange = useCallback((mode: 'list' | 'grid') => {
    setViewMode(mode);
  }, []);

  // If a collection is selected, show its jobs
  if (selectedCollection) {
    return (
      <div className="min-h-screen">
        {/* Header */}
        <header className="border-b border-accent-moss/20 bg-surface-pine/50 backdrop-blur-sm sticky top-0 z-10">
          <div className="container-hh py-4">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" onClick={handleCloseCollection} aria-label={tr('backToCollections')}>
                  <ChevronRight className="h-5 w-5 rotate-180" />
                </Button>
                <div>
                  <span className="text-caption text-muted-sage">Collection / </span>
                  <h1 className="font-display text-heading-lg text-text-parchment">{selectedCollection.title}</h1>
                  <p className="text-body-sm text-muted-sage mt-1">{selectedCollection.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="moss" className="gap-1.5">
                  <Zap className="h-3 w-3" />
                  {collectionJobs.length} roles
                </Badge>
              </div>
            </div>
          </div>
        </header>

        <main className="container-hh py-8 pb-16">
          {/* Filters & Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div className="flex flex-wrap gap-2">
              <Button
                variant={viewMode === 'grid' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setViewMode('grid')}
                leftIcon={<Grid className="h-4 w-4" />}
              >
                Grid
              </Button>
              <Button
                variant={viewMode === 'list' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setViewMode('list')}
                leftIcon={<List className="h-4 w-4" />}
              >
                List
              </Button>
            </div>

            <div className="flex items-center gap-3 flex-1 sm:flex-row-reverse">
              <select
                value={sortBy}
                onChange={e => handleSortChange(e.target.value as any)}
                className="input py-1.5 px-3 text-caption w-auto min-w-[160px]"
              >
                <option value="freshness">Newest first</option>
                <option value="relevance">Best match</option>
                <option value="company">Company A–Z</option>
                <option value="title">Title A–Z</option>
              </select>

              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Filter className="h-4 w-4" />}
                onClick={() => setIsFilterOpen(true)}
              >
                Filters
              </Button>
            </div>
          </div>

          {/* Job List (paginated 24 per batch) */}
          <JobList
            jobs={sortJobs(collectionJobs, sortBy).slice(0, visibleCount)}
            isLoading={isLoading}
            onSave={handleSave}
            onQuickMatch={handleQuickMatch}
            onViewDetails={handleViewDetails}
            savedJobIds={savedJobIds}
            compact={viewMode === 'grid'}
            emptyMessage="No jobs in this collection match your filters."
          />
          {collectionJobs.length > visibleCount && (
            <div className="mt-6 text-center">
              <Button variant="secondary" size="md" onClick={() => setVisibleCount(c => c + 24)}>
                Load more roles ({collectionJobs.length - visibleCount} remaining)
              </Button>
            </div>
          )}
        </main>

        {/* Filter Panel */}
        <FilterPanel
          mode="mobile"
          isOpen={isFilterOpen}
          filters={filters}
          onFiltersChange={handleFilterChange}
          onClose={() => setIsFilterOpen(false)}
          jobCount={collectionJobs.length}
          isLoading={isLoading}
        />

        {/* Job Detail Drawer */}
        <JobDetailDrawer
          job={selectedJob}
          isOpen={!!selectedJob}
          onClose={handleCloseDrawer}
          onSave={handleSave}
          onQuickMatch={handleQuickMatch}
          isSaved={selectedJob ? savedJobIds.has(selectedJob.id) : false}
        />
      </div>
    );
  }

  // Show collections grid
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="container-hh py-6">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--color-ink)]"><Tr k="curatedCollections" /></h1>
              <p className="text-body text-[var(--color-ink-secondary)] mt-1.5"><Tr k="collectionsSub" /></p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="moss" className="gap-1.5">
                <Zap className="h-3 w-3" />
                <Tr k="collectionsCount" vars={{ n: initialCollections.length }} />
              </Badge>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex flex-wrap gap-2 mt-4" role="tablist">
            {[
              { id: 'all', label: <Tr k="all" />, icon: <Grid className="h-4 w-4" /> },
              { id: 'region', label: <Tr k="regions" />, icon: <Globe className="h-4 w-4" /> },
              { id: 'tech-stack', label: <Tr k="techStacks" />, icon: <Code className="h-4 w-4" /> },
              { id: 'role-track', label: <Tr k="roleTracks" />, icon: <GraduationCap className="h-4 w-4" /> },
            ].map(tab => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={cn(
                  'filter-pill gap-1.5',
                  activeTab === tab.id && 'filter-pill-active'
                )}
              >
                {tab.icon}
                {tab.label}
                <span className={cn(
                  'tabular-nums text-[12px] font-semibold px-2 py-0.5 rounded-full',
                  activeTab === tab.id
                    ? 'bg-[var(--color-on-primary-action)]/20 text-[var(--color-on-primary-action)]'
                    : 'bg-[var(--color-surface-muted)] text-[var(--color-ink)]'
                )}>
                  {tab.id === 'all' ? initialCollections.length : initialCollections.filter(c => c.type === tab.id).length}
                </span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="container-hh py-8 pb-16">
        {/* Collections Grid */}
        <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <AnimatePresence mode="popLayout">
            {filteredCollections.map((collection, index) => (
              <motion.div
                key={collection.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{
                  duration: 0.3,
                  ease: [0.16, 1, 0.3, 1],
                  delay: Math.min(index * 0.04, 0.25),
                }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
              >
                <Card
                  variant="default"
                  padding="md"
                  hover
                  onClick={() => handleCollectionClick(collection)}
                  className="hh-collection-card cursor-pointer h-full"
                >
                  <div className="flex items-start gap-4">
                    <div className={cn(
                      'hh-collection-icon w-12 h-12 rounded-xl flex items-center justify-center shrink-0',
                      collection.type === 'region' && 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[#C8E2DC]',
                      collection.type === 'tech-stack' && 'bg-[var(--color-accent-soft)] text-[var(--color-primary)] border border-[#F2D9A6]',
                      collection.type === 'role-track' && 'bg-[var(--color-surface-muted)] text-[var(--color-ink)] border border-[var(--color-border-strong)]',
                    )}>
                      <CollectionIcon type={collection.type} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display text-heading-sm text-text-parchment truncate">{collection.title}</h3>
                      <p className="text-body-sm text-muted-sage mt-1 line-clamp-2">{collection.description}</p>
                      <div className="flex items-center gap-3 mt-3">
                        <Badge variant="outline" size="sm" className="gap-1">
                          <Zap className="h-3 w-3" />
                          {collection.jobCount} roles
                        </Badge>
                        <Badge variant="moss" size="sm">{TYPE_LABELS[collection.type]}</Badge>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-sage shrink-0" />
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        {filteredCollections.length === 0 && (
          <div className="text-center py-16">
            <p className="text-body text-muted-sage"><Tr k="noCollections" /></p>
          </div>
        )}
      </main>
    </div>
  );
}