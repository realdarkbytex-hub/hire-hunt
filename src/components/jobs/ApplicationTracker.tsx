'use client';

import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Application, ApplicationStatus, Job } from '@/types/job';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/textarea';
import { cn, localStorageGet, localStorageSet, formatRelativeTime } from '@/lib/utils';
import {
  Filter,
  Plus,
  Trash2,
  Edit,
  Save,
  X,
  Calendar,
  Briefcase,
  ArrowUpRight,
  Download,
  Clock,
  MapPin,
  Cloud,
  HardDrive,
} from 'lucide-react';
import { mergeSavedIdsIntoApplications, removeSavedJobFromStore } from '@/lib/jobs/saved-store';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';

const STORAGE_KEY = 'hire-hunt-applications';

const STATUS_OPTIONS: Array<{ value: ApplicationStatus; label: string; color: string; icon: React.ReactNode }> = [
  { value: 'saved', label: 'Saved', color: 'info', icon: <Briefcase className="h-3 w-3" /> },
  { value: 'applied', label: 'Applied', color: 'moss', icon: <ArrowUpRight className="h-3 w-3" /> },
  { value: 'interview', label: 'Interview', color: 'warning', icon: <Calendar className="h-3 w-3" /> },
  { value: 'offer', label: 'Offer', color: 'success', icon: <Save className="h-3 w-3" /> },
  { value: 'rejected', label: 'Rejected', color: 'danger', icon: <X className="h-3 w-3" /> },
];

const STATUS_COLORS: Record<ApplicationStatus, 'info' | 'moss' | 'warning' | 'success' | 'danger'> = {
  saved: 'info',
  applied: 'moss',
  interview: 'warning',
  offer: 'success',
  rejected: 'danger',
};

export function ApplicationTracker({
  jobs,
  onJobSelect,
}: {
  jobs: Job[];
  onJobSelect?: (job: Job) => void;
}) {
  const { status: sessionStatus } = useSession();
  const isAuthenticated = sessionStatus === 'authenticated';
  const hasSyncedRef = useRef(false);

  const [applications, setApplications] = useState<Application[]>(() =>
    mergeSavedIdsIntoApplications(localStorageGet<Application[]>(STORAGE_KEY, []), jobs)
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [hasLoadedRemote, setHasLoadedRemote] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<ApplicationStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNotes, setEditNotes] = useState('');
  const [editStatus, setEditStatus] = useState<ApplicationStatus>('saved');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newJobId, setNewJobId] = useState('');
  const [newStatus, setNewStatus] = useState<ApplicationStatus>('saved');
  const [newNotes, setNewNotes] = useState('');
  const [view, setView] = useState<'board' | 'list'>('board');

  // Load & migrate localStorage applications to PostgreSQL when signed in
  useEffect(() => {
    if (sessionStatus !== 'authenticated') {
      hasSyncedRef.current = false;
      return;
    }
    if (hasSyncedRef.current) return;

    let cancelled = false;
    async function loadAndMigrate() {
      setIsSyncing(true);
      setSyncError(null);
      try {
        const localApps = mergeSavedIdsIntoApplications(
          localStorageGet<Application[]>(STORAGE_KEY, []),
          jobs
        );
        if (localApps.length > 0) {
          const res = await fetch('/api/applications/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              applications: localApps.map((app) => ({
                jobId: app.jobId,
                jobSlug: app.jobSlug,
                status: app.status,
                notes: app.notes ?? '',
                appliedAt: app.appliedAt,
                interviewDates: app.interviewDates ?? [],
                offerDetails: app.offerDetails,
              })),
            }),
          });
          if (!res.ok) throw new Error('Failed to migrate local applications');
          const data = (await res.json()) as { applications: Application[] };
          if (!cancelled) {
            hasSyncedRef.current = true;
            setApplications(data.applications);
            if (typeof window !== 'undefined') {
              window.localStorage.removeItem(STORAGE_KEY);
            }
          }
        } else {
          const res = await fetch('/api/applications');
          if (!res.ok) throw new Error('Failed to load applications');
          const data = (await res.json()) as { applications: Application[] };
          if (!cancelled) {
            hasSyncedRef.current = true;
            setApplications(data.applications);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setSyncError(err instanceof Error ? err.message : 'Unable to sync applications');
        }
      } finally {
        if (!cancelled) {
          setIsSyncing(false);
          setHasLoadedRemote(true);
        }
      }
    }

    void loadAndMigrate();
    return () => {
      cancelled = true;
    };
  }, [sessionStatus]);

  // Persist to localStorage only for unauthenticated guests
  useEffect(() => {
    if (sessionStatus === 'unauthenticated') {
      localStorageSet(STORAGE_KEY, applications);
    }
  }, [applications, sessionStatus]);

  // Get job details for an application
  const getJob = useCallback((jobId: string) => {
    return jobs.find(j => j.id === jobId) || jobs.find(j => j.slug === jobId);
  }, [jobs]);

  // Filtered applications
  const filteredApplications = useMemo(() => {
    return applications
      .filter(app => {
        if (filterStatus !== 'all' && app.status !== filterStatus) return false;
        if (searchQuery) {
          const job = getJob(app.jobId);
          const searchLower = searchQuery.toLowerCase();
          const matchesTitle = job?.title.toLowerCase().includes(searchLower);
          const matchesCompany = job?.company.toLowerCase().includes(searchLower);
          const matchesNotes = app.notes.toLowerCase().includes(searchLower);
          if (!matchesTitle && !matchesCompany && !matchesNotes) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [applications, filterStatus, searchQuery, getJob]);

  // Stats
  const stats = useMemo(() => {
    const counts: Record<ApplicationStatus, number> = {
      saved: 0, applied: 0, interview: 0, offer: 0, rejected: 0,
    };
    applications.forEach(app => counts[app.status]++);
    return counts;
  }, [applications]);

  const addApplication = async (job: Job, status: ApplicationStatus = 'saved', notes: string = '') => {
    setSyncError(null);
    if (isAuthenticated) {
      try {
        const res = await fetch('/api/applications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jobId: job.id,
            jobSlug: job.slug,
            jobTitle: job.title,
            company: job.company,
            status,
            notes,
          }),
        });
        if (!res.ok) throw new Error('Failed to save application');
        const data = (await res.json()) as { application: Application };
        setApplications(prev => [data.application, ...prev.filter(a => a.jobId !== job.id)]);
        setShowAddModal(false);
        setNewJobId('');
        setNewNotes('');
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Failed to save application');
      }
      return;
    }

    const newApp: Application = {
      id: `app-${Date.now()}`,
      jobId: job.id,
      jobSlug: job.slug,
      status,
      appliedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      notes,
    };
    setApplications(prev => [newApp, ...prev]);
    setShowAddModal(false);
    setNewJobId('');
    setNewNotes('');
  };

  const updateApplication = async (id: string, updates: Partial<Application>) => {
    setSyncError(null);
    if (isAuthenticated) {
      try {
        const res = await fetch(`/api/applications/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: updates.status,
            notes: updates.notes,
            interviewDates: updates.interviewDates,
            offerDetails: updates.offerDetails,
          }),
        });
        if (!res.ok) throw new Error('Failed to update application');
        const data = (await res.json()) as { application: Application };
        setApplications(prev => prev.map(app => (app.id === id ? data.application : app)));
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Failed to update application');
      }
      return;
    }

    setApplications(prev => prev.map(app =>
      app.id === id ? { ...app, ...updates, updatedAt: new Date().toISOString() } : app
    ));
  };

  const deleteApplication = async (id: string) => {
    setSyncError(null);
    const target = applications.find((app) => app.id === id);
    if (isAuthenticated) {
      try {
        const res = await fetch(`/api/applications/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        if (!res.ok) throw new Error('Failed to delete application');
        if (target) removeSavedJobFromStore(target.jobId);
        setApplications(prev => prev.filter(app => app.id !== id));
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Failed to delete application');
      }
      return;
    }

    if (target) removeSavedJobFromStore(target.jobId);
    setApplications(prev => prev.filter(app => app.id !== id));
  };

  const startEdit = (app: Application) => {
    setEditingId(app.id);
    setEditNotes(app.notes);
    setEditStatus(app.status);
  };

  const saveEdit = (id: string) => {
    updateApplication(id, { notes: editNotes, status: editStatus });
    setEditingId(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const exportData = () => {
    const data = applications.map(app => {
      const job = getJob(app.jobId);
      return {
        ...app,
        jobTitle: job?.title,
        company: job?.company,
        location: job?.location,
        applyUrl: job?.applyUrl,
      };
    });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hire-hunt-applications-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="font-display text-heading-xl text-text-parchment">Application Tracker</h2>
            {isAuthenticated ? (
              <Badge variant={syncError ? 'danger' : 'success'} className="gap-1.5">
                <Cloud className="h-3 w-3" />
                {syncError
                  ? 'Sync failed'
                  : isSyncing || !hasLoadedRemote
                    ? 'Syncing...'
                    : 'Synced to account'}
              </Badge>
            ) : (
              <Badge variant="info" className="gap-1.5">
                <HardDrive className="h-3 w-3" />
                Local browser storage
              </Badge>
            )}
          </div>
          <p className="text-body-sm text-muted-sage mt-1">
            Track your job applications from saved to offer
            {!isAuthenticated && (
              <>
                {' '}—{' '}
                <Link href="/sign-in?callbackUrl=/tracker" className="text-accent-moss underline hover:opacity-80">
                  sign in to sync to PostgreSQL
                </Link>
              </>
            )}
          </p>
          {syncError && (
            <p role="alert" className="text-caption text-red-400 mt-1">
              {syncError}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" size="sm" onClick={exportData} leftIcon={<Download className="h-4 w-4" />}>
            Export JSON
          </Button>
          <Button variant="primary" onClick={() => setShowAddModal(true)} leftIcon={<Plus className="h-4 w-4" />}>
            Add Application
          </Button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all' as const, label: 'All', count: applications.length },
          ...STATUS_OPTIONS.map(s => ({ key: s.value, label: s.label, count: stats[s.value] })),
        ].map(opt => (
          <button
            key={opt.key}
            onClick={() => setFilterStatus(opt.key)}
            className={cn(
              'filter-pill gap-1.5',
              filterStatus === opt.key && 'filter-pill-active'
            )}
            aria-pressed={filterStatus === opt.key}
          >
            {STATUS_OPTIONS.find(s => s.value === opt.key)?.icon || <Filter className="h-3 w-3" />}
            {opt.label}
            <span className="tabular-nums text-[12px] font-semibold bg-[var(--color-surface-muted)] text-[var(--color-ink)] px-2 py-0.5 rounded-full">{opt.count}</span>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Input
          placeholder="Search applications..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          leftIcon={<Filter className="h-4 w-4" />}
        />
      </div>


      {/* View toggle */}
      <div className="flex gap-2" role="tablist" aria-label="Tracker view">
        {(['board', 'list'] as const).map((v) => (
          <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}
            className={cn('filter-pill capitalize', view === v && 'filter-pill-active')}>{v}</button>
        ))}
      </div>

      {view === 'board' ? (
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5 items-start" aria-label="Application board">
          {STATUS_OPTIONS.map((col) => {
            const colApps = filteredApplications.filter((a) => a.status === col.value);
            return (
              <section key={col.value} className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface-muted)]/50 p-3 min-h-[180px]"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { const id = e.dataTransfer.getData('text/plain'); if (id) updateApplication(id, { status: col.value }); }}>
                <h3 className="font-display font-bold text-sm flex items-center gap-2 px-1">
                  {col.icon} {col.label}
                  <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[12px] tabular-nums">{colApps.length}</span>
                </h3>
                <ul className="grid gap-2 mt-3">
                  {colApps.map((app) => {
                    const job = getJob(app.jobId);
                    const idx = STATUS_OPTIONS.findIndex((o) => o.value === app.status);
                    return (
                      <li key={app.id} draggable
                        onDragStart={(e) => e.dataTransfer.setData('text/plain', app.id)}
                        className="rounded-[10px] bg-white border border-[var(--color-border)] p-3 shadow-sm cursor-grab">
                        <Link href={job ? `/jobs/${job.slug}` : '#'} className="font-semibold text-[13px] leading-snug block hover:text-[var(--color-primary)]">
                          {job?.title || 'Unknown role'}
                        </Link>
                        <p className="text-[12px] text-[var(--color-ink-secondary)] mt-0.5">{job?.company} · {job?.location}</p>
                        <div className="flex gap-1 mt-2">
                          <button disabled={idx === 0} aria-label="Move back"
                            onClick={() => updateApplication(app.id, { status: STATUS_OPTIONS[idx - 1].value })}
                            className="min-h-[44px] flex-1 rounded-[8px] border border-[var(--color-border)] text-[12px] font-semibold disabled:opacity-40">← Back</button>
                          <button disabled={idx === STATUS_OPTIONS.length - 1} aria-label="Move forward"
                            onClick={() => updateApplication(app.id, { status: STATUS_OPTIONS[idx + 1].value })}
                            className="min-h-[44px] flex-1 rounded-[8px] bg-[var(--color-primary)] text-white text-[12px] font-semibold disabled:opacity-40">Move →</button>
                        </div>
                      </li>
                    );
                  })}
                  {colApps.length === 0 && <li className="text-[12px] text-[var(--color-ink-secondary)] text-center py-6">Drop jobs here</li>}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
      <Card variant="default" padding="none">
        {filteredApplications.length === 0 ? (
          <div className="p-12 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-surface-lichen mb-4">
              <Briefcase className="h-8 w-8 text-muted-sage" />
            </div>
            <h3 className="font-display text-heading-md text-text-parchment mb-2">
              {applications.length === 0 ? 'No applications yet' : 'No matching applications'}
            </h3>
            <p className="text-body-sm text-muted-sage mb-4">
              {applications.length === 0
                ? 'Start tracking your job applications by adding your first one.'
                : 'Try adjusting your filters or search terms.'}
            </p>
            {applications.length === 0 && (
              <Button variant="primary" onClick={() => setShowAddModal(true)} leftIcon={<Plus className="h-4 w-4" />}>
                Add Your First Application
              </Button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-accent-moss/20">
            {filteredApplications.map(app => {
              const job = getJob(app.jobId);
              const statusOption = STATUS_OPTIONS.find(s => s.value === app.status);
              const isEditing = editingId === app.id;

              return (
                <div key={app.id} className="p-4 hover:bg-surface-lichen/30 transition-colors">
                  {isEditing ? (
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center gap-3">
                        <h4 className="font-display text-heading-sm text-text-parchment flex-1">
                          {job?.title || 'Unknown Role'}
                        </h4>
                        <span className="text-caption text-muted-sage">{job?.company}</span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {STATUS_OPTIONS.map(s => (
                          <button
                            key={s.value}
                            onClick={() => setEditStatus(s.value)}
                            className={cn(
                              'filter-pill gap-1.5',
                              editStatus === s.value && 'filter-pill-active'
                            )}
                            aria-pressed={editStatus === s.value}
                          >
                            {s.icon}
                            {s.label}
                          </button>
                        ))}
                      </div>

                      <Textarea
                        value={editNotes}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setEditNotes(e.target.value)}
                        placeholder="Add notes..."
                        rows={2}
                      />

                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={cancelEdit}>Cancel</Button>
                        <Button variant="primary" size="sm" onClick={() => saveEdit(app.id)} leftIcon={<Save className="h-4 w-4" />}>
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1 min-w-0">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 flex-wrap">
                            <h4 className="font-display text-heading-sm text-text-parchment truncate">
                              {job?.title || 'Unknown Role'}
                            </h4>
                            {job && (
                              <Button variant="ghost" size="icon" onClick={() => onJobSelect?.(job)} aria-label="View job details">
                                <ArrowUpRight className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                          <p className="text-body-sm text-muted-sage mt-1">{job?.company || 'Unknown Company'}</p>
                          <div className="flex items-center gap-3 mt-2 text-caption text-muted-sage">
                            <span className="flex items-center gap-1 font-mono">
                              <Calendar className="h-3 w-3" />
                              {app.status === 'saved' ? 'Saved' : 'Applied'}: {formatRelativeTime(app.appliedAt)}
                            </span>
                            <span className="flex items-center gap-1 font-mono">
                              <Clock className="h-3 w-3" />
                              Updated: {formatRelativeTime(app.updatedAt)}
                            </span>
                            {job?.location && (
                              <span className="flex items-center gap-1 font-mono">
                                <MapPin className="h-3 w-3" />
                                {job.location}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <Badge variant={STATUS_COLORS[app.status]} className="gap-1.5 whitespace-nowrap">
                            {statusOption?.icon}
                            {statusOption?.label}
                          </Badge>

                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => startEdit(app)} aria-label="Edit application">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => deleteApplication(app.id)} aria-label="Delete application" className="text-[var(--color-danger)] hover:text-[var(--color-ink)] hover:bg-[var(--color-danger-soft)]">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>

                      {app.notes && (
                        <div className="sm:hidden w-full mt-3 pt-3 border-t border-accent-moss/20">
                          <p className="text-body-sm text-text-parchment/80">{app.notes}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Notes in view mode (desktop) */}
                  {!isEditing && app.notes && (
                    <div className="hidden sm:block mt-3 pt-3 border-t border-accent-moss/20">
                      <p className="text-body-sm text-text-parchment/80">{app.notes}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
      )}
      {/* Add Application Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#0B2E29]/50" onClick={() => setShowAddModal(false)} />
          <Card variant="elevated" padding="lg" className="w-full max-w-md relative animate-scale-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-heading-lg text-text-parchment">Add Application</h3>
              <Button variant="ghost" size="icon" onClick={() => setShowAddModal(false)} aria-label="Close">
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="label">Select Job</label>
                <select
                  value={newJobId}
                  onChange={e => setNewJobId(e.target.value)}
                  className="input"
                >
                  <option value="">Choose a job...</option>
                  {jobs.map(job => (
                    <option key={job.id} value={job.id}>
                      {job.title} at {job.company}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Initial Status</label>
                <div className="flex flex-wrap gap-2">
                  {STATUS_OPTIONS.map(s => (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => setNewStatus(s.value)}
                      className={cn('filter-pill gap-1.5', newStatus === s.value && 'filter-pill-active')}
                      aria-pressed={newStatus === s.value}
                    >
                      {s.icon}
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <Textarea
                label="Notes (optional)"
                placeholder="Interview dates, contact person, follow-up reminders..."
                value={newNotes}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNewNotes(e.target.value)}
                rows={3}
              />

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={() => setShowAddModal(false)}>Cancel</Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    if (newJobId) {
                      const job = jobs.find(j => j.id === newJobId);
                      if (job) addApplication(job, newStatus, newNotes);
                    }
                  }}
                  disabled={!newJobId}
                >
                  Add Application
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}