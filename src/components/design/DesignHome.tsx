'use client';

/**
 * Three homepage design variants (/design/1|2|3) sharing one working
 * implementation — real catalog jobs, live search, profession/level/remote
 * chips, real apply links and the shared saved-jobs store — parameterised
 * by theme so the concepts can be compared on looks, not behaviour.
 * Preview only: the real homepage at / is untouched.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Bookmark, BookmarkCheck, MapPin, Search, Sparkles } from 'lucide-react';
import type { ExperienceLevel, Job } from '@/types/job';
import { professionCounts } from '@/lib/jobs/enrich';
import { formatSalary } from '@/lib/jobs/salary';
import { readSavedJobIds, toggleSavedJobInStore } from '@/lib/jobs/saved-store';
import {
  EMPTY_DESIGN_FILTERS,
  filterDesignJobs,
  professionOf,
  type DesignFilters,
  type DesignJob,
} from '@/lib/jobs/design-filter';
import { formatRelativeTime, getExperienceLabel, getWorkModeLabel } from '@/lib/utils';

export type DesignVariant = 1 | 2 | 3;

export const DESIGN_NAMES: Record<DesignVariant, string> = {
  1: 'Midnight Emerald',
  2: 'Clean Light Professional',
  3: 'Bold Modern',
};

const PAGE_SIZE = 12;
const LEVELS: Array<{ value: ExperienceLevel | null; label: string }> = [
  { value: null, label: 'All levels' },
  { value: 'internship', label: 'Internship' },
  { value: 'fresher', label: 'Fresher' },
  { value: 'junior', label: 'Junior' },
];

interface Theme {
  page: string;
  banner: string;
  nav: string;
  navLink: string;
  eyebrow: string;
  heading: string;
  accent: string;
  sub: string;
  searchWrap: string;
  input: string;
  searchBtn: string;
  chip: string;
  chipActive: string;
  sectionTitle: string;
  muted: string;
  card: string;
  cardTitle: string;
  tag: string;
  salary: string;
  apply: string;
  save: string;
  saveActive: string;
  tile: string;
  panel: string;
  radius: string;
}

const THEMES: Record<DesignVariant, Theme> = {
  // 1 — Midnight Emerald: dark, premium, mint on near-black green.
  1: {
    page: 'bg-[#06231F] text-white bg-[radial-gradient(1100px_520px_at_85%_-10%,rgba(94,190,151,0.28),transparent_60%),radial-gradient(800px_420px_at_-10%_30%,rgba(14,59,46,0.9),transparent_65%)]',
    banner: 'bg-[#8EF0C6] text-[#06231F]',
    nav: 'bg-[#06231F]/85 backdrop-blur border-b border-white/10',
    navLink: 'text-emerald-50/80 hover:text-white hover:bg-white/10',
    eyebrow: 'bg-white/10 text-[#8EF0C6] border border-white/15',
    heading: 'text-white',
    accent: 'text-[#5EBE97]',
    sub: 'text-emerald-50/75',
    searchWrap: 'bg-white shadow-[0_18px_50px_rgba(0,0,0,0.35)]',
    input: 'text-[#06231F] placeholder:text-slate-500',
    searchBtn: 'bg-[#0B3D33] text-white hover:bg-[#12503F]',
    chip: 'bg-white/[0.07] text-emerald-50/85 border border-white/15 hover:bg-white/[0.14]',
    chipActive: 'bg-[#8EF0C6] text-[#06231F] border border-[#8EF0C6] font-semibold',
    sectionTitle: 'text-white',
    muted: 'text-emerald-50/65',
    card: 'bg-white text-[#10231D] shadow-[0_10px_36px_rgba(0,0,0,0.28)] border border-white/40',
    cardTitle: 'text-[#0B2A22]',
    tag: 'bg-[#E6F4EC] text-[#174D38]',
    salary: 'text-[#0B2A22]',
    apply: 'bg-[#0B3D33] text-white hover:bg-[#12503F]',
    save: 'text-slate-400 hover:text-[#0B3D33] border border-slate-200 hover:border-[#0B3D33]/40',
    saveActive: 'text-[#0B3D33] bg-[#D6F7E8] border border-[#5EBE97]',
    tile: 'bg-[#0E3B2E] text-white border border-white/10',
    panel: 'bg-gradient-to-br from-[#0E3B2E] to-[#06231F] border border-[#5EBE97]/30 text-white',
    radius: 'rounded-2xl',
  },
  // 2 — Clean Light Professional: white / pale mint, corporate, centred.
  2: {
    page: 'bg-[#F7FBF8] text-[#10231D] bg-[radial-gradient(900px_420px_at_50%_-8%,#E6F4EE,transparent_65%)]',
    banner: 'bg-[#0B4D3A] text-white',
    nav: 'bg-white/90 backdrop-blur border-b border-[#0B4D3A]/10',
    navLink: 'text-slate-600 hover:text-[#0B4D3A] hover:bg-[#E6F4EE]',
    eyebrow: 'text-[#0B4D3A] tracking-[0.18em] uppercase',
    heading: 'text-[#0B2A22]',
    accent: 'text-[#0B7A55]',
    sub: 'text-slate-600',
    searchWrap: 'bg-white border border-[#0B4D3A]/15 shadow-[0_12px_40px_rgba(11,77,58,0.10)]',
    input: 'text-[#10231D] placeholder:text-slate-400',
    searchBtn: 'bg-[#0B4D3A] text-white hover:bg-[#093E2F]',
    chip: 'bg-white text-slate-600 border border-slate-200 hover:border-[#0B4D3A]/40 hover:text-[#0B4D3A]',
    chipActive: 'bg-[#0B4D3A] text-white border border-[#0B4D3A] font-semibold',
    sectionTitle: 'text-[#0B2A22]',
    muted: 'text-slate-500',
    card: 'bg-white text-[#10231D] border border-slate-200/90 shadow-[0_2px_14px_rgba(11,42,34,0.05)] hover:shadow-[0_10px_30px_rgba(11,42,34,0.10)] hover:border-[#0B4D3A]/25 transition',
    cardTitle: 'text-[#0B2A22]',
    tag: 'bg-[#E6F4EE] text-[#0B4D3A]',
    salary: 'text-[#0B2A22]',
    apply: 'bg-[#0B4D3A] text-white hover:bg-[#093E2F]',
    save: 'text-slate-400 hover:text-[#0B4D3A] border border-slate-200 hover:border-[#0B4D3A]/40',
    saveActive: 'text-[#0B4D3A] bg-[#E6F4EE] border border-[#5EBE97]',
    tile: 'bg-[#E6F4EE] text-[#0B2A22] border border-[#0B4D3A]/10',
    panel: 'bg-[#E6F4EE] border border-[#0B4D3A]/12 text-[#0B2A22]',
    radius: 'rounded-xl',
  },
  // 3 — Bold Modern: cream, playful bento, fresher-first.
  3: {
    page: 'bg-[#FFF8E8] text-[#0F5132] bg-[radial-gradient(760px_380px_at_92%_0%,rgba(191,240,211,0.75),transparent_60%),radial-gradient(620px_340px_at_-6%_42%,rgba(255,236,190,0.9),transparent_60%)]',
    banner: 'bg-[#0F5132] text-[#FFF8E8]',
    nav: 'bg-[#FFF8E8]/90 backdrop-blur border-b border-[#0F5132]/10',
    navLink: 'text-[#0F5132]/75 hover:text-[#0F5132] hover:bg-[#BFF0D3]/60',
    eyebrow: 'bg-[#BFF0D3] text-[#0F5132] border border-[#0F5132]/10',
    heading: 'text-[#0B3D26]',
    accent: 'text-[#0B7A55] underline decoration-[#5EBE97] decoration-[6px] underline-offset-8',
    sub: 'text-[#33523F]',
    searchWrap: 'bg-white border-2 border-[#0F5132]/12 shadow-[0_16px_44px_rgba(15,81,50,0.13)]',
    input: 'text-[#0B3D26] placeholder:text-slate-400',
    searchBtn: 'bg-[#0F5132] text-white hover:bg-[#0B3D26]',
    chip: 'bg-white text-[#33523F] border border-[#0F5132]/18 hover:border-[#0F5132]/50',
    chipActive: 'bg-[#0F5132] text-[#FFF8E8] border border-[#0F5132] font-semibold',
    sectionTitle: 'text-[#0B3D26]',
    muted: 'text-[#5A7263]',
    card: 'bg-white text-[#14301F] border border-[#0F5132]/10 shadow-[0_8px_28px_rgba(15,81,50,0.08)] hover:-translate-y-0.5 hover:shadow-[0_16px_38px_rgba(15,81,50,0.14)] transition',
    cardTitle: 'text-[#0B3D26]',
    tag: 'bg-[#FFF3D6] text-[#6B5510]',
    salary: 'text-[#0B3D26]',
    apply: 'bg-[#0F5132] text-white hover:bg-[#0B3D26]',
    save: 'text-slate-400 hover:text-[#0F5132] border border-slate-200 hover:border-[#0F5132]/40',
    saveActive: 'text-[#0F5132] bg-[#BFF0D3] border border-[#5EBE97]',
    tile: 'bg-white text-[#0B3D26] border border-[#0F5132]/10 shadow-[0_8px_24px_rgba(15,81,50,0.07)]',
    panel: 'bg-[#0F5132] text-[#FFF8E8] border border-[#0F5132]',
    radius: 'rounded-[1.4rem]',
  },
};

const HERO: Record<DesignVariant, { eyebrow: string; title: [string, string]; sub: string }> = {
  1: {
    eyebrow: 'Midnight Emerald · Dark · Premium · Confident',
    title: ['Find work that', 'moves you forward.'],
    sub: 'Real roles from the live HireHunt catalog. Apply in minutes, not days — direct apply links, salaries labelled honestly.',
  },
  2: {
    eyebrow: "India's fresher-first job platform",
    title: ['Find your next role', 'with confidence.'],
    sub: 'Search real roles across every profession in India. Transparent salary labels. No spam, no fake listings.',
  },
  3: {
    eyebrow: 'Bold Modern · Cream · Fresher-first',
    title: ['Every profession.', 'Fresher first.'],
    sub: 'Jobs, internships and first roles — curated for where you are, not just where you want to be.',
  },
};

function companyInitial(company: string): string {
  return (company.trim()[0] ?? 'H').toUpperCase();
}

export function DesignHome({ variant, jobs }: { variant: DesignVariant; jobs: DesignJob[] }) {
  const t = THEMES[variant];
  const hero = HERO[variant];
  const [filters, setFilters] = useState<DesignFilters>(EMPTY_DESIGN_FILTERS);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const resultsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setSavedIds(readSavedJobIds());
  }, []);

  const professions = useMemo(() => professionCounts(jobs, 10), [jobs]);
  const filtered = useMemo(() => filterDesignJobs(jobs, filters), [jobs, filters]);
  const shown = filtered.slice(0, visible);

  // Real catalog numbers only — never invented marketing stats.
  const stats = useMemo(() => {
    const real = jobs.filter((j) => !j.isSample);
    return {
      real: real.length,
      sample: jobs.length - real.length,
      remote: jobs.filter((j) => j.workMode === 'remote' || j.isRemoteIndia).length,
      companies: new Set(jobs.map((j) => j.company)).size,
      fresherIntern: jobs.filter((j) => j.experienceLevel !== 'junior').length,
    };
  }, [jobs]);

  const update = (patch: Partial<DesignFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setVisible(PAGE_SIZE);
  };
  const scrollToResults = () =>
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const hasFilters =
    filters.query !== '' || filters.profession !== null || filters.level !== null || filters.remoteOnly;

  const chipCls = (active: boolean) =>
    `min-h-[40px] shrink-0 rounded-full px-3.5 py-2 text-[13px] font-medium transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] ${active ? t.chipActive : t.chip}`;

  const filterChips = (
    <div className="space-y-4">
      <div>
        <p className={`text-[12px] font-semibold uppercase tracking-[0.14em] mb-2 ${t.muted}`}>Profession</p>
        <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-wrap lg:overflow-visible">
          <button type="button" aria-pressed={filters.profession === null} className={chipCls(filters.profession === null)} onClick={() => update({ profession: null })}>
            All professions
          </button>
          {professions.map((p) => (
            <button
              key={p.label}
              type="button"
              aria-pressed={filters.profession === p.label}
              className={chipCls(filters.profession === p.label)}
              onClick={() => update({ profession: filters.profession === p.label ? null : p.label })}
            >
              {p.label} · {p.count}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <p className={`text-[12px] font-semibold uppercase tracking-[0.14em] mr-1 ${t.muted}`}>Level</p>
        {LEVELS.map((level) => (
          <button
            key={level.label}
            type="button"
            aria-pressed={filters.level === level.value}
            className={chipCls(filters.level === level.value)}
            onClick={() => update({ level: level.value })}
          >
            {level.label}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={filters.remoteOnly}
          className={chipCls(filters.remoteOnly)}
          onClick={() => update({ remoteOnly: !filters.remoteOnly })}
        >
          Remote only
        </button>
        {hasFilters && (
          <button
            type="button"
            className={`min-h-[40px] px-3 text-[13px] font-semibold underline underline-offset-4 cursor-pointer ${t.muted}`}
            onClick={() => update({ ...EMPTY_DESIGN_FILTERS })}
          >
            Clear all
          </button>
        )}
      </div>
    </div>
  );

  const jobCard = (job: DesignJob) => {
    const salary = formatSalary(job as Job);
    const saved = savedIds.has(job.id);
    const applyHref = /^https?:\/\//.test(job.applyUrl) ? job.applyUrl : `/jobs/${job.slug}`;
    const external = applyHref.startsWith('http');
    return (
      <article key={job.id} className={`${t.card} ${t.radius} p-4 sm:p-5 flex flex-col gap-3`}>
        <div className="flex items-start gap-3">
          <div aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B3D33] font-display text-[17px] font-bold text-[#8EF0C6]">
            {companyInitial(job.company)}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className={`font-display text-[16px] font-bold leading-snug ${t.cardTitle}`}>
              <Link href={`/jobs/${job.slug}`} className="hover:underline underline-offset-4">
                {job.title}
              </Link>
            </h3>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[13px] text-slate-500">
              <span className="font-medium text-slate-600">{job.company}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {job.location}
              </span>
              <span aria-hidden="true">·</span>
              <span>{getWorkModeLabel(job.workMode)}</span>
              <span aria-hidden="true">·</span>
              <span>{formatRelativeTime(job.postedAt, new Date(), { dateOnly: job.postedDateClamped })}</span>
            </p>
          </div>
          <button
            type="button"
            aria-pressed={saved}
            aria-label={saved ? `Remove ${job.title} from saved` : `Save ${job.title}`}
            title={saved ? 'Saved — tap to remove' : 'Save job'}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] ${saved ? t.saveActive : t.save}`}
            onClick={() => setSavedIds(new Set(toggleSavedJobInStore(job as Job)))}
          >
            {saved ? <BookmarkCheck className="h-5 w-5" aria-hidden="true" /> : <Bookmark className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${t.tag}`}>{professionOf(job)}</span>
          <span className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${t.tag}`}>{getExperienceLabel(job.experienceLevel)}</span>
          {job.techStack.slice(0, 2).map((skill) => (
            <span key={skill} className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${t.tag}`}>{skill}</span>
          ))}
          {job.isSample && (
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[12px] font-semibold text-amber-800">Sample role</span>
          )}
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 pt-1">
          <p className={`text-[15px] font-bold ${t.salary}`}>{salary.label}</p>
          <a
            href={applyHref}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-5 text-[14px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] ${t.apply}`}
          >
            Apply <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </article>
    );
  };

  const results = (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className={`font-display text-[22px] sm:text-[26px] font-bold ${t.sectionTitle}`}>
          {variant === 1 ? 'Recommended for you' : variant === 2 ? 'Open roles' : 'Trending jobs'}
        </h2>
        <p className={`text-[14px] ${t.muted}`} role="status">
          {filtered.length} {filtered.length === 1 ? 'role matches' : 'roles match'}
          {stats.sample > 0 && filtered.some((j) => j.isSample) ? ' · sample roles are labelled' : ''}
        </p>
      </div>
      {shown.length === 0 ? (
        <div className={`${t.panel} ${t.radius} mt-5 p-8 text-center`}>
          <p className="font-display text-[18px] font-bold">No roles match these filters</p>
          <p className="mt-1 text-[14px] opacity-80">Try a shorter search, or clear the filters to see the full catalog.</p>
          <button
            type="button"
            onClick={() => update({ ...EMPTY_DESIGN_FILTERS })}
            className={`mt-4 inline-flex min-h-[44px] items-center rounded-full px-5 text-[14px] font-semibold cursor-pointer ${t.apply}`}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <div className={`mt-5 grid gap-4 ${variant === 1 ? 'max-w-3xl' : variant === 3 ? 'sm:grid-cols-2' : ''}`}>
            {shown.map(jobCard)}
          </div>
          {visible < filtered.length && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setVisible((v) => v + PAGE_SIZE)}
                className={`inline-flex min-h-[46px] items-center rounded-full px-6 text-[14px] font-semibold cursor-pointer ${chipCls(false)}`}
              >
                Show more roles ({filtered.length - visible} left)
              </button>
            </div>
          )}
        </>
      )}
    </>
  );

  return (
    <div className={`hh-design-variant min-h-screen ${t.page}`}>
      {/* Preview pages carry their own nav/footer; hide the site chrome. */}
      <style>{`body:has(.hh-design-variant) .hh-glass-header,body:has(.hh-design-variant) .hh-footer-premium,body:has(.hh-design-variant) .hh-mobile-nav{display:none!important}`}</style>

      <div className={`${t.banner} px-4 py-2.5 text-center text-[13px] sm:text-[14px] font-semibold`}>
        Design {variant} — approve karne ke liye batao
        <span className="font-medium opacity-80"> · {DESIGN_NAMES[variant]} preview, real jobs ke saath</span>
      </div>

      <header className={`sticky top-0 z-40 ${t.nav}`}>
        <div className="mx-auto flex h-16 max-w-[1536px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-display text-[19px] font-bold" aria-label="HireHunt home">
            <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B3D33] text-[15px] font-bold text-[#8EF0C6]">H</span>
            HireHunt
          </Link>
          <nav aria-label="Design variants" className="flex items-center gap-1 text-[13px] sm:text-[14px] font-medium">
            <Link href="/" className={`hidden min-h-[40px] items-center rounded-full px-3 sm:inline-flex ${t.navLink}`}>Current home</Link>
            {([1, 2, 3] as DesignVariant[]).map((n) => (
              <Link
                key={n}
                href={`/design/${n}`}
                aria-current={n === variant ? 'page' : undefined}
                className={`inline-flex min-h-[40px] items-center rounded-full px-3 ${n === variant ? t.chipActive : t.navLink}`}
              >
                Design {n}
              </Link>
            ))}
            <Link href="/tracker" className={`hidden min-h-[40px] items-center rounded-full px-3 md:inline-flex ${t.navLink}`}>
              Saved{savedIds.size > 0 ? ` (${savedIds.size})` : ''}
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1536px] px-4 sm:px-6 pb-16">
        <section className={`pt-10 sm:pt-14 ${variant === 2 ? 'text-center' : ''}`}>
          <div className={variant === 1 ? 'grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]' : variant === 3 ? 'grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr]' : ''}>
            <div>
              <p className={`inline-flex rounded-full px-3 py-1.5 text-[12px] font-semibold ${variant === 2 ? t.eyebrow : t.eyebrow}`}>
                {stats.real > 0 ? `${stats.real} real open roles in the catalog right now` : hero.eyebrow}
              </p>
              <h1 className={`mt-4 font-display text-[40px] leading-[1.05] font-bold tracking-tight sm:text-[56px] ${t.heading}`}>
                {hero.title[0]}
                <br />
                <span className={t.accent}>{hero.title[1]}</span>
              </h1>
              <p className={`mt-4 max-w-xl text-[16px] leading-relaxed ${t.sub} ${variant === 2 ? 'mx-auto' : ''}`}>{hero.sub}</p>

              <form
                className={`mt-7 flex items-center gap-2 rounded-full p-1.5 ${t.searchWrap} ${variant === 2 ? 'mx-auto max-w-2xl text-left' : 'max-w-xl'}`}
                onSubmit={(e) => {
                  e.preventDefault();
                  scrollToResults();
                }}
                role="search"
              >
                <Search className="ml-3 h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
                <label htmlFor={`design-${variant}-search`} className="sr-only">
                  Search by job title, skill, company or city
                </label>
                <input
                  id={`design-${variant}-search`}
                  type="search"
                  value={filters.query}
                  onChange={(e) => update({ query: e.target.value })}
                  placeholder="Job title, skill, company or city"
                  className={`min-h-[44px] min-w-0 flex-1 bg-transparent text-[15px] outline-none ${t.input}`}
                />
                <button type="submit" className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 sm:px-6 text-[14px] font-semibold transition cursor-pointer ${t.searchBtn}`}>
                  Search <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              <div className={`mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[14px] ${variant === 2 ? 'justify-center' : ''}`}>
                <span><strong className="font-display text-[17px]">{jobs.length}</strong> <span className={t.muted}>open roles listed</span></span>
                <span><strong className="font-display text-[17px]">{stats.companies}</strong> <span className={t.muted}>companies</span></span>
                <span><strong className="font-display text-[17px]">{stats.remote}</strong> <span className={t.muted}>remote roles</span></span>
                <span><strong className="font-display text-[17px]">{stats.fresherIntern}</strong> <span className={t.muted}>fresher / intern</span></span>
              </div>
              {stats.sample > 0 && (
                <p className={`mt-2 text-[13px] ${t.muted}`}>
                  Includes {stats.sample} sample {stats.sample === 1 ? 'role' : 'roles'}, labelled “Sample role” on the card.
                </p>
              )}
            </div>

            {variant === 1 && (
              <div className={`${t.panel} ${t.radius} p-6`} aria-label="Top professions in the catalog">
                <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-[#8EF0C6]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" /> Hiring by profession
                </p>
                <ul className="mt-4 space-y-3">
                  {professions.slice(0, 4).map((p) => (
                    <li key={p.label}>
                      <button
                        type="button"
                        className="flex w-full items-center justify-between gap-3 rounded-xl bg-white/[0.06] px-4 py-3 text-left transition hover:bg-white/[0.12] cursor-pointer"
                        onClick={() => {
                          update({ profession: p.label });
                          scrollToResults();
                        }}
                      >
                        <span className="font-medium">{p.label}</span>
                        <span className="text-[13px] text-[#8EF0C6]">{p.count} roles</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-[13px] text-emerald-50/65">Live counts from the catalog — tap a profession to filter.</p>
              </div>
            )}

            {variant === 3 && (
              <div className="grid grid-cols-2 gap-3" aria-label="Catalog highlights">
                <div className="rounded-[1.4rem] bg-[#0F5132] p-5 text-[#FFF8E8] col-span-2 sm:col-span-1 sm:row-span-2 flex flex-col justify-between min-h-[150px]">
                  <span className="font-display text-[34px] font-bold leading-none">{stats.fresherIntern}</span>
                  <span className="mt-2 text-[14px] opacity-85">fresher &amp; internship roles open right now</span>
                </div>
                <div className="rounded-[1.4rem] bg-[#BFF0D3] p-5 text-[#0B3D26]">
                  <span className="font-display text-[26px] font-bold leading-none">{stats.remote}</span>
                  <span className="mt-1 block text-[13px]">remote roles</span>
                </div>
                <div className="rounded-[1.4rem] bg-white p-5 text-[#0B3D26] border border-[#0F5132]/10">
                  <span className="font-display text-[26px] font-bold leading-none">{stats.companies}</span>
                  <span className="mt-1 block text-[13px]">companies hiring</span>
                </div>
              </div>
            )}
          </div>
        </section>

        {variant === 3 && professions.length > 0 && (
          <section className="mt-12" aria-label="Browse by profession">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className={`font-display text-[22px] sm:text-[26px] font-bold ${t.sectionTitle}`}>Browse by profession</h2>
              <span className={`text-[13px] ${t.muted}`}>Real counts, tap to filter</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {professions.slice(0, 8).map((p, i) => (
                <button
                  key={p.label}
                  type="button"
                  aria-pressed={filters.profession === p.label}
                  onClick={() => {
                    update({ profession: filters.profession === p.label ? null : p.label });
                    scrollToResults();
                  }}
                  className={`rounded-[1.4rem] p-5 text-left transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] ${
                    i === 0
                      ? 'bg-[#0F5132] text-[#FFF8E8] lg:row-span-2 flex flex-col justify-between min-h-[140px]'
                      : i % 3 === 1
                        ? 'bg-[#BFF0D3] text-[#0B3D26]'
                        : i % 3 === 2
                          ? 'bg-[#FFEFC4] text-[#0B3D26]'
                          : t.tile
                  } ${filters.profession === p.label ? 'ring-2 ring-[#0B7A55] ring-offset-2 ring-offset-[#FFF8E8]' : ''}`}
                >
                  <span className="block font-display text-[16px] font-bold leading-snug">{p.label}</span>
                  <span className="mt-2 block text-[14px] opacity-80">{p.count} jobs →</span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section ref={resultsRef} className="mt-12 scroll-mt-24" aria-label="Job results">
          {variant === 2 ? (
            <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
              <aside className="lg:sticky lg:top-24 lg:self-start">
                <h2 className={`font-display text-[18px] font-bold mb-4 ${t.sectionTitle}`}>Filters</h2>
                {filterChips}
                <div className={`${t.panel} ${t.radius} mt-6 hidden p-5 lg:block`}>
                  <p className="font-display font-bold">Saved roles</p>
                  <p className="mt-1 text-[13px] opacity-80">
                    {savedIds.size > 0 ? `${savedIds.size} saved on this device.` : 'Tap the bookmark on any role to save it here.'}
                  </p>
                  <Link href="/tracker" className={`mt-3 inline-flex min-h-[42px] items-center rounded-full px-4 text-[13px] font-semibold ${t.apply}`}>
                    Open tracker
                  </Link>
                </div>
              </aside>
              <div>{results}</div>
            </div>
          ) : (
            <>
              {filterChips}
              <div className="mt-8">{results}</div>
            </>
          )}
        </section>

        <section className={`${t.panel} ${t.radius} mt-14 p-6 sm:p-8`}>
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-[22px] sm:text-[26px] font-bold">
                {variant === 1 ? 'Match me to better jobs' : variant === 2 ? 'Build a resume that gets shortlisted' : 'New here? Get your first shortlist today.'}
              </h2>
              <p className="mt-1 max-w-lg text-[14px] opacity-80">
                Use the free HireHunt resume tools, then apply with direct links — no middleman, no spam.
              </p>
            </div>
            <Link
              href="/resume"
              className={`inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-full px-6 text-[14px] font-semibold ${variant === 1 ? 'bg-[#8EF0C6] text-[#06231F] hover:bg-[#BFF0D3]' : variant === 3 ? 'bg-[#BFF0D3] text-[#0B3D26] hover:bg-white' : t.apply}`}
            >
              Try resume tools <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <footer className={`mt-12 flex flex-col items-center justify-between gap-3 border-t pt-6 text-[13px] sm:flex-row ${variant === 1 ? 'border-white/10' : 'border-[#0F5132]/12'} ${t.muted}`}>
          <p>© {new Date().getFullYear()} HireHunt · Design {variant} preview — {DESIGN_NAMES[variant]}</p>
          <nav aria-label="Preview footer" className="flex flex-wrap items-center gap-1">
            <Link href="/" className={`inline-flex min-h-[40px] items-center rounded-full px-3 ${t.navLink}`}>Current home</Link>
            {([1, 2, 3] as DesignVariant[]).map((n) => (
              <Link key={n} href={`/design/${n}`} className={`inline-flex min-h-[40px] items-center rounded-full px-3 ${t.navLink}`}>
                Design {n}
              </Link>
            ))}
          </nav>
        </footer>
      </main>
    </div>
  );
}
