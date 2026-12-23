'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Plus, Sparkles, Trash2, X, Check } from 'lucide-react';
import {
  atsCheck, emptyResume, experienceHasContent, isEmptyResume, normalizeResumeUrls, normalizeUrl, parseResume, resolveResumeSync,
  sanitizeResume, uid, validateResume, RESUME_STORAGE_KEY, type ResumeData,
} from '@/lib/resume';
import { saveUserSkills } from '@/lib/user-skills';

export interface CatalogJobOption { id: string; title: string; company: string; skills: string[]; description: string; }

/* Semantic vars, not hardcoded hex: --color-border-strong / --color-surface /
   --color-ink / --color-ink-secondary all flip in dark mode, so an empty
   input keeps a visible border and a readable placeholder in both modes
   (the old rgba(23,77,56,0.2) border vanished on the dark surface). */
const inputBaseCls = 'w-full min-w-0 min-h-[44px] rounded-[10px] border bg-[var(--color-surface)] px-3 text-[16px] sm:text-[14px] placeholder:text-[var(--color-ink-secondary)] placeholder:opacity-100 outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[#2E7D5B] disabled:opacity-70';
const inputCls = `${inputBaseCls} border-[var(--color-border-strong)] text-[var(--color-ink)]`;
const labelCls = 'block text-[12px] font-semibold uppercase tracking-wide text-[var(--color-ink-secondary)] mb-1';
const sectionCls = 'rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[0_10px_30px_-20px_rgba(14,59,46,0.35)]';
const cardCls = 'rounded-[12px] border border-[var(--color-border)] p-3';
const snap = (r: ResumeData) => JSON.stringify(r);

/* Resume print rules (inline so globals.css stays untouched): hide everything
   that is not an ancestor of #resume-print with display:none — the old
   visibility:hidden approach preserved layout height and printed blank
   trailing pages. Chrome selectors are the fallback for browsers without :has. */
const PRINT_CSS = `
/* Long unbroken text (URLs, emails, skill names) must wrap inside the paper
   in every template, on screen and in print — applied to descendants too,
   not just the article, so headings/bullets/contact lines cannot overflow. */
#resume-print, #resume-print * { overflow-wrap: anywhere; word-break: break-word; min-width: 0; max-width: 100%; }
@media print {
  @page { margin: 14mm; }
  html, body { height: auto !important; background: #fff !important; }
  header, footer, nav { display: none !important; }
  body *:not(:has(#resume-print)):not(#resume-print):not(#resume-print *) { display: none !important; }
  main, #resume-root, #resume-grid { padding: 0 !important; margin: 0 !important; max-width: none !important; display: block !important; }
  #resume-preview-col { position: static !important; max-height: none !important; overflow: visible !important; }
  #resume-print { position: static !important; width: auto !important; max-width: none !important;
    min-height: 0 !important; box-shadow: none !important; padding: 0 !important; margin: 0 !important;
    background: #fff !important; color: #071D16 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  #resume-print, #resume-print * { visibility: visible !important; overflow-wrap: anywhere !important; word-break: break-word !important; }
}`;

function Field({ label, value, onChange, placeholder, type = 'text', autoComplete, inputMode, name, onBlur, error }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
  type?: string; autoComplete?: string; inputMode?: 'url' | 'tel' | 'email' | 'numeric';
  name?: string; onBlur?: () => void; error?: string;
}) {
  return <label className="block"><span className={labelCls}>{label}</span>
    <input className={`${inputBaseCls} text-[var(--color-ink)] ${error ? 'border-red-600' : 'border-[var(--color-border-strong)]'}`} value={value} placeholder={placeholder}
      type={type} autoComplete={autoComplete} inputMode={inputMode} name={name} onBlur={onBlur}
      aria-invalid={error ? true : undefined}
      onChange={e => onChange(e.target.value)} />
    {error && <span className="mt-1 block text-[12px] font-medium text-red-700">{error}</span>}</label>;
}

type AuthState = 'unknown' | 'guest' | 'signed-in';
type SaveKind = 'checking' | 'dirty' | 'saving' | 'saved-account' | 'saved-device' | 'error' | 'invalid' | 'conflict';

export function ResumePageClient({ catalogJobs }: { catalogJobs: CatalogJobOption[] }) {
  const [r, setR] = useState<ResumeData>(emptyResume);
  const [loaded, setLoaded] = useState(false);
  const [auth, setAuth] = useState<AuthState>('unknown');
  const [saveKind, setSaveKind] = useState<SaveKind>('checking');
  const [saveError, setSaveError] = useState('');
  const [notice, setNotice] = useState('');
  const [conflictResume, setConflictResume] = useState<ResumeData | null>(null);
  const [skillInput, setSkillInput] = useState('');
  const [skillNotice, setSkillNotice] = useState('');
  const [jobQuery, setJobQuery] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('');
  const [pastedJd, setPastedJd] = useState('');
  const [suggestion, setSuggestion] = useState<{ expId: string; idx: number; text: string; source: string; original: string } | null>(null);
  const [improveError, setImproveError] = useState<{ key: string; message: string } | null>(null);
  const [improving, setImproving] = useState('');

  const latestRef = useRef(r);
  useEffect(() => { latestRef.current = r; }, [r]);
  const authRef = useRef<AuthState>('unknown');
  const loadStartedRef = useRef(false);
  const initialSnapshotRef = useRef('');
  const editedDuringLoadRef = useRef(false);
  const lastSyncedRef = useRef('');
  const saveSeqRef = useRef(0);
  const improveSeqRef = useRef(0);

  const setAuthBoth = (a: AuthState) => { authRef.current = a; setAuth(a); };

  /** Every user edit stamps updatedAt so sync can tell which copy is newer. */
  const set = useCallback((patch: Partial<ResumeData>) => {
    if (authRef.current === 'unknown' && loadStartedRef.current) editedDuringLoadRef.current = true;
    const next = { ...latestRef.current, ...patch, updatedAt: Date.now() };
    latestRef.current = next;
    setR(next);
  }, []);

  const applyServerResume = useCallback((server: ResumeData, message: string) => {
    lastSyncedRef.current = snap(normalizeResumeUrls(server));
    latestRef.current = server;
    setR(server);
    setConflictResume(null);
    setSaveKind('saved-account');
    setSaveError('');
    if (message) setNotice(message);
  }, []);

  const loadServer = useCallback(async () => {
    try {
      const res = await fetch('/api/resume');
      if (res.status === 401) {
        // Guest: one check only. No PUT is ever attempted while guest, so
        // editing never spams 401s — the draft lives on this device.
        setAuthBoth('guest');
        setSaveKind('saved-device');
        return;
      }
      if (!res.ok) throw new Error(`load ${res.status}`);
      const d = await res.json().catch(() => null);
      const server: ResumeData | null = d?.resume ? sanitizeResume(d.resume) : null;
      setAuthBoth('signed-in');
      const edited = editedDuringLoadRef.current || snap(latestRef.current) !== initialSnapshotRef.current;
      const { resume, source } = resolveResumeSync(latestRef.current, server, edited);
      if (source === 'server' && server) {
        applyServerResume(server, snap(server) !== initialSnapshotRef.current
          ? 'Loaded the version saved on your account (it was newer than this device).' : '');
      } else if (source === 'local-edited-during-load') {
        setNotice('Your edits made while loading were kept — saving them to your account now.');
        setSaveKind('dirty');
      } else {
        setSaveKind(server && snap(normalizeResumeUrls(resume)) === snap(normalizeResumeUrls(server)) ? 'saved-account' : 'dirty');
        if (server) lastSyncedRef.current = snap(normalizeResumeUrls(server));
      }
    } catch {
      setSaveKind('error');
      setSaveError('Could not check your saved resume. Edits are kept on this device — retry sync when you are back online.');
    }
  }, [applyServerResume]);

  useEffect(() => {
    if (loadStartedRef.current) return;
    loadStartedRef.current = true;
    let local = emptyResume();
    try {
      local = parseResume(localStorage.getItem(RESUME_STORAGE_KEY));
    } catch {
      setNotice('Saved draft on this device could not be read, so we started fresh.');
    }
    initialSnapshotRef.current = snap(local);
    latestRef.current = local;
    setR(local);
    setLoaded(true);
    void loadServer();
  }, [loadServer]);

  const doSave = useCallback(async (payload: ResumeData) => {
    const seq = ++saveSeqRef.current;
    setSaveKind('saving');
    setSaveError('');
    try {
      const res = await fetch('/api/resume', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume: payload }),
      });
      const d = await res.json().catch(() => null);
      if (seq !== saveSeqRef.current) return; // a newer save superseded this one
      if (res.ok) {
        lastSyncedRef.current = snap(payload);
        setSaveKind(snap(normalizeResumeUrls(latestRef.current)) === snap(payload) ? 'saved-account' : 'dirty');
        return;
      }
      if (res.status === 401) {
        setAuthBoth('guest');
        setSaveKind('saved-device');
        setNotice('Your sign-in expired, so this draft is saved on this device only. Sign in again to save to your account.');
        return;
      }
      if (res.status === 409 && d?.resume) {
        const server = sanitizeResume(d.resume);
        if (snap(normalizeResumeUrls(latestRef.current)) === snap(payload)) {
          applyServerResume(server, 'A newer version was saved on your account, so we loaded that instead of overwriting it.');
        } else {
          setConflictResume(server);
          setSaveKind('conflict');
          setSaveError('A newer version exists on your account. Your latest edits are kept here — choose which version to keep.');
        }
        return;
      }
      setSaveKind('error');
      setSaveError(d?.error || `Save to your account failed (${res.status}). Edits are kept on this device — please retry.`);
    } catch {
      if (seq !== saveSeqRef.current) return;
      setSaveKind('error');
      setSaveError('Save to your account failed (network). Edits are kept on this device — please retry.');
    }
  }, [applyServerResume]);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify(r)); } catch { /* storage full/blocked: draft stays in memory */ }
    if (r.skills.length) saveUserSkills(r.skills);
    if (auth === 'unknown') return; // wait for the account check — never PUT blind (guest 401 / overwrite race)
    if (auth === 'guest') { setSaveKind('saved-device'); return; }
    const issues = validateResume(r);
    if (issues.length) {
      setSaveKind('invalid');
      setSaveError(`${issues[0].message} Draft is saved on this device.`);
      return;
    }
    // Never PUT a never-edited empty resume: it would blank headline/bio/skills
    // on the profile row. First real edit stamps updatedAt and saves normally.
    if (isEmptyResume(r) && !(r.updatedAt && r.updatedAt > 0)) { setSaveKind('saved-device'); return; }
    const payload = normalizeResumeUrls(r);
    if (snap(payload) === lastSyncedRef.current) { setSaveKind('saved-account'); setSaveError(''); return; }
    setSaveKind(prev => (prev === 'saving' ? prev : 'dirty'));
    const timer = setTimeout(() => { void doSave(payload); }, 1200);
    return () => clearTimeout(timer);
  }, [r, loaded, auth, doSave]);

  const retrySync = () => {
    if (authRef.current === 'unknown') { setSaveKind('checking'); setSaveError(''); void loadServer(); return; }
    const issues = validateResume(latestRef.current);
    if (issues.length) { setSaveKind('invalid'); setSaveError(issues[0].message); return; }
    void doSave(normalizeResumeUrls(latestRef.current));
  };

  const selectedJob = catalogJobs.find(j => j.id === selectedJobId);
  const ats = useMemo(() => atsCheck(r, selectedJob?.title ?? '', pastedJd || selectedJob?.description || '', selectedJob?.skills ?? []),
    [r, selectedJob, pastedJd]);
  const filteredJobs = catalogJobs.filter(j => `${j.title} ${j.company}`.toLowerCase().includes(jobQuery.toLowerCase())).slice(0, 30);
  /* Searching must never look like it reset the selection: if the selected
     job falls outside the search results (or the 30-row slice), keep it as
     an option so the <select> still shows it and the ATS score stays put.
     Only the explicit Clear button / choosing another job changes it. */
  const jobOptions = selectedJob && !filteredJobs.some(j => j.id === selectedJob.id)
    ? [selectedJob, ...filteredJobs] : filteredJobs;
  /* Catalog arrives with the page, but the resume itself is still loading
     (device draft + account check) — scoring against a half-loaded resume
     would flicker, so the picker shows a loading state until that settles.
     On a load error the picker re-enables: the catalog is still usable. */
  const atsLoading = !loaded || (auth === 'unknown' && saveKind === 'checking');
  const fieldErrors = useMemo(() => {
    const map: Record<string, string> = {};
    for (const i of validateResume(r)) if (!map[i.field]) map[i.field] = i.message;
    return map;
  }, [r]);

  async function improve(expId: string, idx: number, bullet: string, role: string) {
    const key = `${expId}-${idx}`;
    if (bullet.trim().length < 3) {
      setImproveError({ key, message: 'Write a bullet of at least 3 characters first.' });
      return;
    }
    const token = ++improveSeqRef.current;
    setImproving(key);
    setImproveError(null);
    try {
      const res = await fetch('/api/ai/improve-bullet', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bullet, role }) });
      const d = await res.json().catch(() => null);
      if (token !== improveSeqRef.current) return;
      const current = latestRef.current.experience.find(e => e.id === expId)?.bullets[idx];
      if (current !== bullet) {
        setImproveError({ key, message: 'Bullet changed while AI was working — suggestion discarded so it cannot overwrite your edit.' });
        return;
      }
      if (!res.ok || !d?.suggestion) {
        setImproveError({ key, message: d?.error || 'AI improve failed. Your original bullet is unchanged — please retry.' });
        return;
      }
      setSuggestion({ expId, idx, text: d.suggestion, source: d.source ?? 'fallback', original: bullet });
    } catch {
      if (token === improveSeqRef.current) {
        setImproveError({ key, message: 'AI improve failed (network). Your original bullet is unchanged — please retry.' });
      }
    } finally {
      if (token === improveSeqRef.current) setImproving('');
    }
  }
  const acceptSuggestion = () => {
    if (!suggestion) return;
    const current = r.experience.find(e => e.id === suggestion.expId)?.bullets[suggestion.idx];
    if (current !== suggestion.original) {
      setImproveError({ key: `${suggestion.expId}-${suggestion.idx}`, message: 'This suggestion is stale — the bullet changed after it was generated. Run Improve again.' });
      setSuggestion(null);
      return;
    }
    set({ experience: r.experience.map(e => e.id === suggestion.expId ? { ...e, bullets: e.bullets.map((b, i) => i === suggestion.idx ? suggestion.text : b) } : e) });
    setSuggestion(null);
  };
  const addSkill = () => {
    const parts = skillInput.split(',').map(x => x.trim()).filter(Boolean);
    if (!parts.length) return;
    const next = [...r.skills];
    let added = 0;
    for (const p of parts) {
      if (next.length >= 30) break;
      if (!next.some(x => x.toLowerCase() === p.toLowerCase())) { next.push(p.slice(0, 60)); added++; }
    }
    if (added) set({ skills: next });
    setSkillNotice(
      next.length >= 30 && parts.length > added ? 'Skill limit reached (30) — extra skills were not added.'
        : added === 0 ? 'That skill is already in your list.'
        : parts.length > 1 ? `Added ${added} skill${added === 1 ? '' : 's'}.` : '',
    );
    setSkillInput('');
  };
  const addMissingSkill = (k: string) => {
    if (r.skills.some(s => s.toLowerCase() === k.toLowerCase())) return;
    if (r.skills.length >= 30) { setSkillNotice('Skill limit reached (30) — remove one before adding more.'); return; }
    set({ skills: [...r.skills, k] });
  };

  const previewExperience = r.experience.filter(experienceHasContent);
  const tpl = r.template;
  const headingCls = tpl === 'classic' ? 'text-[#071D16] border-b border-gray-300' : tpl === 'compact' ? 'text-[#174D38]' : 'text-[#0E3B2E] border-b-2 border-[#5EBE97]';
  const nameCls = tpl === 'compact' ? 'text-[22px]' : 'text-[28px]';

  const statusText =
    saveKind === 'checking' ? 'Checking your account…'
    : saveKind === 'saving' ? 'Saving to your account…'
    : saveKind === 'dirty' ? 'Unsaved changes — saving…'
    : saveKind === 'saved-account' ? 'Saved to your account'
    : saveKind === 'saved-device' ? (auth === 'guest' ? 'Saved on this device' : 'Saved on this device')
    : saveError || 'Save problem';
  const statusIsError = saveKind === 'error' || saveKind === 'invalid' || saveKind === 'conflict';

  return (
    <div id="resume-root" className="mx-auto max-w-[1536px] px-4 sm:px-6 lg:px-8 2xl:px-10 py-6 bg-[var(--color-bg)] print:p-0">
      <style>{PRINT_CSS}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 print:hidden">
        <div>
          <h1 className="text-[26px] font-bold text-[#0E3B2E]">ATS Resume Builder</h1>
          <p className={`text-[13px] ${statusIsError ? 'font-semibold text-red-700' : 'text-[#4A6357]'}`}
            role={statusIsError ? 'alert' : 'status'} aria-live="polite">
            {statusText}
            {(saveKind === 'error' || saveKind === 'conflict') && (
              <button onClick={retrySync} className="ml-2 min-h-[44px] font-semibold text-[#174D38] underline">Retry</button>
            )}
          </p>
          {notice && <p className="text-[13px] text-[#174D38]" role="status">{notice}</p>}
          {conflictResume && (
            <div className="mt-2 flex flex-wrap gap-2">
              <button className="min-h-[44px] rounded-[8px] bg-[#174D38] px-3 text-[13px] font-semibold text-white"
                onClick={() => applyServerResume(conflictResume, 'Loaded the version saved on your account.')}>Use account version</button>
              <button className="min-h-[44px] rounded-[8px] border border-[#174D38] px-3 text-[13px] font-semibold text-[#174D38]"
                onClick={() => { setConflictResume(null); set({}); }}>Keep my edits &amp; overwrite</button>
            </div>
          )}
          <p className="text-[12px] text-[#4A6357]">Fresher-first, every profession · Skills sync to your AI Fit Score</p>
        </div>
        <div className="flex items-start gap-3">
          <div className="flex items-center gap-2" aria-label={ats.hasJob ? `ATS score ${ats.score} out of 100` : 'No ATS score yet — select a job first'}>
            {/* Semantic vars flip with the theme themselves: the number takes
                --color-ink (near-black on light, near-white on dark) instead
                of relying on the globals.css class-token flip, which left it
                dark-on-dark. The arc takes --color-primary (mint in dark). */}
            <svg width="52" height="52" viewBox="0 0 52 52" className="shrink-0 text-[var(--color-ink)]" aria-hidden="true">
              <circle cx="26" cy="26" r="22" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="6" />
              <circle cx="26" cy="26" r="22" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round"
                className="text-[var(--color-primary)]"
                strokeDasharray={`${ats.hasJob ? (ats.score / 100) * 138.2 : 0} 138.2`} transform="rotate(-90 26 26)" />
              <text x="26" y="30" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">{ats.hasJob ? ats.score : '—'}</text></svg>
            <span className="text-[12px] font-semibold text-[var(--color-ink-secondary)]">ATS<br />score</span>
          </div>
          <div className="flex flex-col gap-1">
            <button onClick={() => window.print()}
              aria-label="Print resume or save as PDF (opens the print dialog)"
              title="Print dialog khulega — Destination mein Save as PDF chuno"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] bg-[var(--color-primary-action)] px-4 text-[14px] font-semibold text-[var(--color-on-primary-action)] hover:bg-[var(--color-primary-action-hover)]">
              <Download size={16} /> Print / Save PDF</button>
            <p className="max-w-[230px] text-[11px] leading-snug text-[var(--color-ink-secondary)]">
              Print dialog khulega — Destination mein “Save as PDF” chuno, seedha download nahi hoga.</p>
          </div>
        </div>
      </div>

      <div id="resume-grid" className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_minmax(0,3fr)] print:block">
        {/* Form */}
        <div className="min-w-0 space-y-4 print:hidden">
          <section className={sectionCls}><h2 className="font-bold text-[#0E3B2E] mb-3">Personal details</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name" name="name" autoComplete="name" value={r.name} onChange={v => set({ name: v })} placeholder="Your name" />
              <Field label="Headline" name="headline" autoComplete="organization-title" value={r.headline} onChange={v => set({ headline: v })} placeholder="Sales Executive | Fresher" />
              <Field label="Email" name="email" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" value={r.email} onChange={v => set({ email: v })} error={fieldErrors.email} />
              <Field label="Phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" value={r.phone} onChange={v => set({ phone: v })} placeholder="+91 …" error={fieldErrors.phone} />
              <Field label="Location" name="location" autoComplete="address-level2" value={r.location} onChange={v => set({ location: v })} placeholder="Bareilly, UP" />
              <Field label="LinkedIn" name="linkedin" type="url" autoComplete="url" inputMode="url" value={r.linkedin}
                onChange={v => set({ linkedin: v })} placeholder="linkedin.com/in/you"
                onBlur={() => { const n = normalizeUrl(r.linkedin); if (n !== r.linkedin) set({ linkedin: n }); }}
                error={fieldErrors.linkedin} />
              <Field label="GitHub" name="github" type="url" autoComplete="url" inputMode="url" value={r.github}
                onChange={v => set({ github: v })} placeholder="github.com/you"
                onBlur={() => { const n = normalizeUrl(r.github); if (n !== r.github) set({ github: n }); }}
                error={fieldErrors.github} />
              <Field label="Portfolio" name="portfolio" type="url" autoComplete="url" inputMode="url" value={r.portfolio}
                onChange={v => set({ portfolio: v })} placeholder="your-site.com"
                onBlur={() => { const n = normalizeUrl(r.portfolio); if (n !== r.portfolio) set({ portfolio: n }); }}
                error={fieldErrors.portfolio} />
            </div>
            <label className="block mt-3"><span className={labelCls}>Summary</span>
              <textarea className={inputCls + ' py-2'} rows={3} value={r.summary} onChange={e => set({ summary: e.target.value })} placeholder="2-3 lines about you and what you bring" /></label>
          </section>

          <section className={sectionCls}><h2 className="font-bold text-[#0E3B2E] mb-3">Skills</h2>
            <div className="flex flex-wrap gap-2 mb-3">
              {r.skills.map(s => <span key={s} className="inline-flex max-w-full items-center gap-1 rounded-full bg-[#D6F7E8] py-1 pl-3 pr-1 text-[13px] font-medium text-[#0E3B2E] [overflow-wrap:anywhere]">{s}
                <button aria-label={`Remove ${s}`} className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full"
                  onClick={() => set({ skills: r.skills.filter(x => x !== s) })}><X size={14} /></button></span>)}
            </div>
            <div className="flex gap-2"><input className={inputCls} value={skillInput} placeholder="Excel, Communication, React… (comma se kai ek saath)"
              aria-label="Add skills, comma separated"
              onChange={e => setSkillInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }} />
              <button onClick={addSkill} className="min-h-[44px] shrink-0 rounded-[10px] bg-[#174D38] px-4 text-white font-semibold">Add</button></div>
            {skillNotice && <p className="mt-2 text-[12px] font-medium text-[#174D38]" role="status">{skillNotice}</p>}
          </section>

          <section className={sectionCls}>
            <div className="flex items-center justify-between mb-3"><h2 className="font-bold text-[#0E3B2E]">Experience</h2>
              <button className="inline-flex min-h-[44px] items-center gap-1 text-[13px] font-semibold text-[#174D38]"
                onClick={() => set({ experience: [...r.experience, { id: uid(), role: '', company: '', location: '', start: '', end: '', bullets: [''] }] })}><Plus size={15} /> Add role</button></div>
            {r.experience.map(exp => (
              <div key={exp.id} className={`mb-4 ${cardCls}`}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Role" autoComplete="organization-title" placeholder="Sales Intern" value={exp.role} onChange={v => set({ experience: r.experience.map(e => e.id === exp.id ? { ...e, role: v } : e) })} />
                  <Field label="Company" autoComplete="organization" placeholder="Company name" value={exp.company} onChange={v => set({ experience: r.experience.map(e => e.id === exp.id ? { ...e, company: v } : e) })} />
                  <Field label="Location" autoComplete="address-level2" value={exp.location} onChange={v => set({ experience: r.experience.map(e => e.id === exp.id ? { ...e, location: v } : e) })} placeholder="Delhi / Remote" />
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Start" value={exp.start} onChange={v => set({ experience: r.experience.map(e => e.id === exp.id ? { ...e, start: v } : e) })} placeholder="Jan 2026" />
                    <Field label="End" value={exp.end} onChange={v => set({ experience: r.experience.map(e => e.id === exp.id ? { ...e, end: v } : e) })} placeholder="Present" />
                  </div>
                </div>
                {exp.bullets.map((b, i) => {
                  const key = `${exp.id}-${i}`;
                  const stale = suggestion?.expId === exp.id && suggestion.idx === i && b !== suggestion.original;
                  return (
                  <div key={i} className="mt-2">
                    <div className="flex gap-2">
                      <input className={inputCls} value={b} placeholder="What did you do? (only true facts)"
                        aria-label={`Bullet ${i + 1} for ${exp.role || 'this role'}`}
                        onChange={e => set({ experience: r.experience.map(x => x.id === exp.id ? { ...x, bullets: x.bullets.map((bb, ii) => ii === i ? e.target.value : bb) } : x) })} />
                      <button onClick={() => improve(exp.id, i, b, exp.role)} disabled={improving === key}
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-[10px] border border-[#2E7D5B] px-3 text-[12px] font-semibold text-[#174D38] disabled:opacity-50">
                        <Sparkles size={14} />{improving === key ? 'Improving…' : 'Improve with AI'}</button>
                      <button aria-label={`Remove bullet ${i + 1}`}
                        className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[10px] border border-[var(--color-border-strong)] text-red-700"
                        onClick={() => {
                          if (suggestion?.expId === exp.id && suggestion.idx === i) setSuggestion(null);
                          set({ experience: r.experience.map(x => x.id === exp.id ? { ...x, bullets: x.bullets.filter((_, ii) => ii !== i) } : x) });
                        }}><Trash2 size={15} /></button>
                    </div>
                    {improveError?.key === key && (
                      <p className="mt-1 text-[12px] font-medium text-red-700" role="alert">{improveError.message}</p>)}
                    {suggestion?.expId === exp.id && suggestion.idx === i && (
                      <div className="mt-2 rounded-[10px] bg-[#D6F7E8] p-3 text-[13px] text-[#0E3B2E]">
                        <p>{suggestion.text}</p>
                        <p className="mt-1 text-[11px] text-[#4A6357]">{suggestion.source === 'ai' ? 'AI (NVIDIA)' : 'Keyword polish'} · No new facts added</p>
                        {stale && <p className="mt-1 text-[12px] font-semibold text-red-700">Bullet badal gaya hai — ye suggestion purana hai, accept nahi hoga. Dobara Improve karo.</p>}
                        <div className="mt-2 flex gap-2">
                          <button onClick={acceptSuggestion} disabled={stale} className="inline-flex min-h-[44px] items-center gap-1 rounded-[8px] bg-[#174D38] px-3 font-semibold text-white disabled:opacity-50"><Check size={14} /> Accept</button>
                          <button onClick={() => setSuggestion(null)} className="min-h-[44px] rounded-[8px] border border-[#174D38] px-3 font-semibold text-[#174D38]">Reject</button>
                        </div>
                      </div>)}
                  </div>); })}
                {!exp.role.trim() && !exp.company.trim() && exp.bullets.some(b => b.trim()) && (
                  <p className="mt-2 rounded-[10px] bg-amber-50 p-2 text-[12px] font-medium text-amber-800" role="status">
                    Role/company khali hai — ye bullet preview aur PDF mein phir bhi dikhega, lekin role ya company add karne se experience clear hoga.</p>)}
                <div className="mt-2 flex gap-3">
                  <button className="min-h-[44px] text-[13px] font-semibold text-[#174D38]"
                    onClick={() => set({ experience: r.experience.map(e => e.id === exp.id ? { ...e, bullets: [...e.bullets, ''] } : e) })}>+ Bullet</button>
                  {r.experience.length > 1 && <button className="inline-flex min-h-[44px] items-center gap-1 text-[13px] font-semibold text-red-700"
                    onClick={() => set({ experience: r.experience.filter(e => e.id !== exp.id) })}><Trash2 size={14} /> Remove role</button>}
                </div>
              </div>))}
          </section>

          <section className={sectionCls}>
            <div className="flex items-center justify-between mb-3"><h2 className="font-bold text-[#0E3B2E]">Education</h2>
              <button className="inline-flex min-h-[44px] items-center gap-1 text-[13px] font-semibold text-[#174D38]"
                onClick={() => set({ education: [...r.education, { id: uid(), degree: '', school: '', year: '', details: '' }] })}><Plus size={15} /> Add education</button></div>
            {r.education.map(ed => <div key={ed.id} className={`mb-3 ${cardCls}`}>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Degree" value={ed.degree} onChange={v => set({ education: r.education.map(e => e.id === ed.id ? { ...e, degree: v } : e) })} placeholder="BCA" />
                <Field label="School / University" placeholder="University name" value={ed.school} onChange={v => set({ education: r.education.map(e => e.id === ed.id ? { ...e, school: v } : e) })} />
                <Field label="Year" inputMode="numeric" value={ed.year} onChange={v => set({ education: r.education.map(e => e.id === ed.id ? { ...e, year: v } : e) })} placeholder="2027" />
                <Field label="Details" placeholder="CGPA, coursework…" value={ed.details} onChange={v => set({ education: r.education.map(e => e.id === ed.id ? { ...e, details: v } : e) })} />
              </div>
              <button className="mt-1 inline-flex min-h-[44px] items-center gap-1 text-[13px] font-semibold text-red-700"
                onClick={() => set({ education: r.education.filter(e => e.id !== ed.id) })}><Trash2 size={14} /> Remove education</button>
            </div>)}
          </section>

          <section className={sectionCls}>
            <div className="flex items-center justify-between mb-3"><h2 className="font-bold text-[#0E3B2E]">Projects & links</h2>
              <button className="inline-flex min-h-[44px] items-center gap-1 text-[13px] font-semibold text-[#174D38]"
                onClick={() => set({ projects: [...r.projects, { id: uid(), name: '', link: '', description: '' }] })}><Plus size={15} /> Add project</button></div>
            {r.projects.map((p, pi) => <div key={p.id} className={`mb-3 ${cardCls}`}>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Project" placeholder="Project name" value={p.name} onChange={v => set({ projects: r.projects.map(x => x.id === p.id ? { ...x, name: v } : x) })} />
                <Field label="Link" type="url" autoComplete="url" inputMode="url" value={p.link} placeholder="github.com/you/project"
                  onChange={v => set({ projects: r.projects.map(x => x.id === p.id ? { ...x, link: v } : x) })}
                  onBlur={() => { const n = normalizeUrl(p.link); if (n !== p.link) set({ projects: r.projects.map(x => x.id === p.id ? { ...x, link: n } : x) }); }}
                  error={fieldErrors[`projects.${pi}.link`]} />
                <div className="sm:col-span-2"><Field label="Description" placeholder="Kya banaya, kis tool se…" value={p.description} onChange={v => set({ projects: r.projects.map(x => x.id === p.id ? { ...x, description: v } : x) })} /></div>
              </div>
              <button className="mt-1 inline-flex min-h-[44px] items-center gap-1 text-[13px] font-semibold text-red-700"
                onClick={() => set({ projects: r.projects.filter(x => x.id !== p.id) })}><Trash2 size={14} /> Remove project</button>
            </div>)}
          </section>
        </div>

        {/* Live A4 preview (print target, text-selectable). Headline uses #174D38:
            #2E7D5B gets flipped to mint in dark mode, which is unreadable on the
            white paper preview and in print. */}
        {/* Sticky on desktop so the preview stays in view while the long form
            scrolls; capped height + own scroll because the A4 paper is taller
            than most viewports (a plain sticky would hide its bottom). */}
        <div id="resume-preview-col" className="min-w-0 print:m-0 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto lg:px-1 lg:pb-2 print:static print:max-h-none print:overflow-visible">
          <div className="mb-3 flex flex-wrap gap-2 print:hidden" role="group" aria-label="Template">
            {(['emerald', 'classic', 'compact'] as const).map(t => (
              <button key={t} aria-pressed={tpl === t} onClick={() => set({ template: t })}
                /* Selected = primary-action surface (deep green + white in
                   light, mint + near-black in dark) with a check; unselected
                   = plain surface + strong border. The old pair (#174D38 vs
                   flipped #0E3B2E) was indistinguishable in dark mode. */
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border-2 px-4 text-[13px] capitalize ${tpl === t
                  ? 'border-[var(--color-primary-action)] bg-[var(--color-primary-action)] font-bold text-[var(--color-on-primary-action)]'
                  : 'border-[var(--color-border-strong)] bg-[var(--color-surface)] font-semibold text-[var(--color-ink-secondary)]'}`}>
                {tpl === t && <Check size={15} aria-hidden="true" />}{t}</button>))}
          </div>
          <article id="resume-print" className="mx-auto min-h-[900px] w-full max-w-[794px] bg-white p-6 text-[#071D16] shadow-[0_18px_50px_-24px_rgba(14,59,46,0.45)] [overflow-wrap:anywhere] [word-break:break-word] sm:p-[42px] print:min-h-0 print:p-0 print:shadow-none">
            <h2 className={`hh-resume-name ${nameCls} font-bold leading-tight`}>{r.name || 'Your Name'}</h2>
            {r.headline && <p className="text-[15px] font-semibold text-[#174D38]">{r.headline}</p>}
            <p className="mt-1 text-[12px] text-[#4A6357]">{[r.email, r.phone, r.location, r.linkedin, r.github, r.portfolio].filter(Boolean).join('  |  ')}</p>
            {r.summary && <><h3 className={`mt-5 pb-1 text-[13px] font-bold uppercase tracking-widest ${headingCls}`}>Summary</h3><p className="mt-2 text-[13.5px] leading-relaxed">{r.summary}</p></>}
            {r.skills.length > 0 && <><h3 className={`mt-5 pb-1 text-[13px] font-bold uppercase tracking-widest ${headingCls}`}>Skills</h3><p className="mt-2 text-[13.5px]">{r.skills.join('  ·  ')}</p></>}
            {previewExperience.length > 0 && <><h3 className={`mt-5 pb-1 text-[13px] font-bold uppercase tracking-widest ${headingCls}`}>Experience</h3>
              {previewExperience.map(e => <div key={e.id} className="mt-3 break-inside-avoid">
                {/* Bullet-only entry (no role/company yet): show the bullets
                    without inventing a title — never silently drop them. */}
                {(e.role.trim() || e.company.trim()) &&
                  <p className="text-[14.5px] font-bold">{e.role}{e.company ? ` — ${e.company}` : ''}</p>}
                {[e.location, e.start && `${e.start} – ${e.end || 'Present'}`].filter(Boolean).length > 0 &&
                  <p className="text-[12px] text-[#4A6357]">{[e.location, e.start && `${e.start} – ${e.end || 'Present'}`].filter(Boolean).join('  ·  ')}</p>}
                <ul className="mt-1 list-disc pl-5 text-[13.5px] leading-relaxed">{e.bullets.filter(b => b.trim()).map((b, i) => <li key={i}>{b}</li>)}</ul>
              </div>)}</>}
            {r.education.some(e => e.degree || e.school) && <><h3 className={`mt-5 pb-1 text-[13px] font-bold uppercase tracking-widest ${headingCls}`}>Education</h3>
              {r.education.filter(e => e.degree || e.school).map(e => <p key={e.id} className="mt-2 break-inside-avoid text-[13.5px]"><strong>{e.degree}</strong>{e.school ? ` — ${e.school}` : ''}{e.year ? ` (${e.year})` : ''}{e.details ? <><br />{e.details}</> : null}</p>)}</>}
            {r.projects.some(p => p.name) && <><h3 className={`mt-5 pb-1 text-[13px] font-bold uppercase tracking-widest ${headingCls}`}>Projects</h3>
              {r.projects.filter(p => p.name).map(p => <p key={p.id} className="mt-2 break-inside-avoid text-[13.5px]"><strong>{p.name}</strong>{p.link ? ` — ${p.link}` : ''}{p.description ? <><br />{p.description}</> : null}</p>)}</>}
          </article>
          <p className="mt-2 text-center text-[12px] text-[var(--color-ink-secondary)] print:hidden">PDF ke liye upar “Print / Save PDF” dabao, phir print dialog mein Destination: “Save as PDF” chuno. PDF mein text select hoga — ATS padh sakta hai.</p>
        </div>

        {/* ATS panel — sticky on desktop like the preview, own scroll if the
            keyword lists run long. */}
        <aside className={`${sectionCls} h-fit min-w-0 print:hidden lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto`}>
          <h2 className="font-bold text-[#0E3B2E]">ATS check vs job</h2>
          <p className="mt-1 text-[12px] text-[var(--color-ink-secondary)]">Catalog job chuno ya job description paste karo.</p>
          <input className={inputCls + ' mt-3'} placeholder="Search catalog jobs…" aria-label="Search catalog jobs"
            value={jobQuery} disabled={atsLoading} onChange={e => setJobQuery(e.target.value)} />
          <select className={`${inputBaseCls} mt-2 border-[var(--color-border-strong)] ${selectedJobId ? 'text-[var(--color-ink)]' : 'text-[var(--color-ink-secondary)]'}`}
            value={selectedJobId} onChange={e => setSelectedJobId(e.target.value)} aria-label="Catalog job"
            aria-busy={atsLoading} disabled={atsLoading || catalogJobs.length === 0}>
            <option value="">{atsLoading ? 'Loading jobs…' : catalogJobs.length === 0 ? 'No catalog jobs available' : 'Select a job…'}</option>
            {jobOptions.map(j => <option key={j.id} value={j.id}>{j.title} — {j.company}</option>)}
          </select>
          {atsLoading && <p className="mt-2 text-[12px] text-[var(--color-ink-secondary)]" role="status">Resume load ho raha hai — jobs ek second mein…</p>}
          {!atsLoading && catalogJobs.length === 0 && (
            <p className="mt-2 text-[12px] text-[var(--color-ink-secondary)]" role="status">Catalog jobs abhi available nahi hain — neeche job description paste karke ATS check karo.</p>)}
          {selectedJob && (
            <p className="mt-2 text-[12px] text-[var(--color-ink-secondary)] [overflow-wrap:anywhere]" role="status">
              Selected: <strong className="text-[var(--color-ink)]">{selectedJob.title} — {selectedJob.company}</strong>
              {' '}· Search karne se selection nahi badlega.
              <button onClick={() => setSelectedJobId('')}
                className="ml-1 min-h-[36px] font-semibold text-[#174D38] underline">Clear</button>
            </p>)}
          {!atsLoading && jobQuery.trim() && filteredJobs.length === 0 && (
            <p className="mt-2 text-[12px] text-[var(--color-ink-secondary)] [overflow-wrap:anywhere]" role="status">
              “{jobQuery.trim()}” se koi catalog job match nahi hua.{selectedJob ? ' Selected job waisa hi hai.' : ' Search badlo ya JD paste karo.'}</p>)}
          <textarea className={inputCls + ' mt-2 py-2'} rows={4} placeholder="…or paste job description" aria-label="Paste job description" value={pastedJd} onChange={e => setPastedJd(e.target.value)} />
          {ats.hasJob ? (
            <>
              <p className="mt-4 text-[28px] font-bold text-[#0E3B2E]">{ats.score}<span className="text-[14px] text-[#4A6357]">/100</span></p>
              <p className="text-[12px] text-[#4A6357]">Profile completeness {ats.completeness}%</p>
              <p className="mt-2 text-[12px] font-semibold uppercase text-[#174D38]">Matched ({ats.matched.length})</p>
              <div className="mt-1 flex flex-wrap gap-1.5">{ats.matched.map(k => <span key={k} className="max-w-full rounded-full bg-[#D6F7E8] px-2.5 py-1 text-[12px] font-medium text-[#0E3B2E] [overflow-wrap:anywhere]">{k}</span>)}</div>
              <p className="mt-3 text-[12px] font-semibold uppercase text-amber-700">Missing ({ats.missing.length})</p>
              <div className="mt-1 flex flex-wrap gap-1.5">{ats.missing.map(k => (
                <button key={k} title="Add to skills (only if true)" onClick={() => addMissingSkill(k)}
                  className="min-h-[36px] max-w-full rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-[12px] font-medium text-amber-800 [overflow-wrap:anywhere]">{k} +</button>))}</div>
              <p className="mt-2 text-[11px] text-[#4A6357]">Missing keyword sirf tab add karo jab sach mein aata ho.</p>
            </>
          ) : (
            <>
              <p className="mt-4 text-[28px] font-bold text-[#0E3B2E]">—<span className="text-[14px] text-[#4A6357]">/100</span></p>
              <p className="text-[13px] text-[#4A6357]">Job select karte hi asli ATS score aur matched/missing keywords dikhenge. Bina job ke score ka koi matlab nahi.</p>
              <p className="mt-2 text-[12px] text-[#4A6357]">Profile completeness: <strong className="text-[#0E3B2E]">{ats.completeness}%</strong> (ye ATS score nahi hai)</p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
