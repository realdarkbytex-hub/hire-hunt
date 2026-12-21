'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Plus, Sparkles, Trash2, X, Check } from 'lucide-react';
import { atsCheck, emptyResume, parseResume, uid, RESUME_STORAGE_KEY, type ResumeData } from '@/lib/resume';
import { saveUserSkills } from '@/lib/user-skills';

export interface CatalogJobOption { id: string; title: string; company: string; skills: string[]; description: string; }

const inputCls = 'w-full min-h-[44px] rounded-[10px] border border-[rgba(23,77,56,0.2)] bg-white px-3 text-[14px] text-[#071D16] outline-none focus:ring-2 focus:ring-[#2E7D5B]';
const labelCls = 'block text-[12px] font-semibold uppercase tracking-wide text-[#4A6357] mb-1';
const sectionCls = 'rounded-[16px] border border-[rgba(23,77,56,0.14)] bg-white p-4 shadow-[0_10px_30px_-20px_rgba(14,59,46,0.35)]';

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <label className="block"><span className={labelCls}>{label}</span>
    <input className={inputCls} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} /></label>;
}

export function ResumePageClient({ catalogJobs }: { catalogJobs: CatalogJobOption[] }) {
  const [r, setR] = useState<ResumeData>(emptyResume);
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [jobQuery, setJobQuery] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('');
  const [pastedJd, setPastedJd] = useState('');
  const [suggestion, setSuggestion] = useState<{ expId: string; idx: number; text: string; source: string } | null>(null);
  const [improving, setImproving] = useState('');
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const local = parseResume(localStorage.getItem(RESUME_STORAGE_KEY));
    setR(local); setLoaded(true);
    fetch('/api/resume').then(res => res.ok ? res.json() : null).then(d => {
      if (d?.resume && !local.name) setR(parseResume(JSON.stringify(d.resume)));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify(r));
    if (r.skills.length) saveUserSkills(r.skills);
    setSavedAt('Saved on this device');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      fetch('/api/resume', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resume: r }) })
        .then(res => { if (res.ok) setSavedAt('Saved to your account'); }).catch(() => {});
    }, 1500);
  }, [r, loaded]);

  const set = (patch: Partial<ResumeData>) => setR(prev => ({ ...prev, ...patch }));
  const selectedJob = catalogJobs.find(j => j.id === selectedJobId);
  const ats = useMemo(() => atsCheck(r, selectedJob?.title ?? '', pastedJd || selectedJob?.description || '', selectedJob?.skills ?? []),
    [r, selectedJob, pastedJd]);
  const filteredJobs = catalogJobs.filter(j => `${j.title} ${j.company}`.toLowerCase().includes(jobQuery.toLowerCase())).slice(0, 30);

  async function improve(expId: string, idx: number, bullet: string, role: string) {
    if (bullet.trim().length < 3) return;
    setImproving(`${expId}-${idx}`);
    try {
      const res = await fetch('/api/ai/improve-bullet', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bullet, role }) });
      const d = await res.json();
      if (d.suggestion) setSuggestion({ expId, idx, text: d.suggestion, source: d.source });
    } catch { /* keep original */ } finally { setImproving(''); }
  }
  const acceptSuggestion = () => {
    if (!suggestion) return;
    set({ experience: r.experience.map(e => e.id === suggestion.expId ? { ...e, bullets: e.bullets.map((b, i) => i === suggestion.idx ? suggestion.text : b) } : e) });
    setSuggestion(null);
  };
  const addSkill = () => {
    const s = skillInput.trim(); if (!s) return;
    if (!r.skills.some(x => x.toLowerCase() === s.toLowerCase())) set({ skills: [...r.skills, s].slice(0, 20) });
    setSkillInput('');
  };

  const tpl = r.template;
  const headingCls = tpl === 'classic' ? 'text-[#071D16] border-b border-gray-300' : tpl === 'compact' ? 'text-[#174D38]' : 'text-[#0E3B2E] border-b-2 border-[#5EBE97]';
  const nameCls = tpl === 'compact' ? 'text-[22px]' : 'text-[28px]';

  return (
    <main className="mx-auto max-w-[1400px] px-4 py-6" style={{ background: '#F4FBF7' }}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-[26px] font-bold text-[#0E3B2E]">ATS Resume Builder</h1>
          <p className="text-[13px] text-[#4A6357]">{savedAt || 'Fresher-first, every profession'} · Skills sync to your AI Fit Score</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2" aria-label={`ATS score ${ats.score}`}>
            <svg width="52" height="52" viewBox="0 0 52 52"><circle cx="26" cy="26" r="22" fill="none" stroke="#D6F7E8" strokeWidth="6" />
              <circle cx="26" cy="26" r="22" fill="none" stroke="#2E7D5B" strokeWidth="6" strokeLinecap="round"
                strokeDasharray={`${(ats.score / 100) * 138.2} 138.2`} transform="rotate(-90 26 26)" />
              <text x="26" y="30" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0E3B2E">{ats.score}</text></svg>
            <span className="text-[12px] font-semibold text-[#4A6357]">ATS<br />score</span>
          </div>
          <button onClick={() => window.print()} className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#174D38] px-4 text-[14px] font-semibold text-white hover:bg-[#2E7D5B]">
            <Download size={16} /> Download PDF</button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_minmax(0,3fr)]">
        {/* Form */}
        <div className="space-y-4 print:hidden">
          <section className={sectionCls}><h2 className="font-bold text-[#0E3B2E] mb-3">Personal details</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name" value={r.name} onChange={v => set({ name: v })} placeholder="Your name" />
              <Field label="Headline" value={r.headline} onChange={v => set({ headline: v })} placeholder="Sales Executive | Fresher" />
              <Field label="Email" value={r.email} onChange={v => set({ email: v })} />
              <Field label="Phone" value={r.phone} onChange={v => set({ phone: v })} />
              <Field label="Location" value={r.location} onChange={v => set({ location: v })} placeholder="Bareilly, UP" />
              <Field label="LinkedIn" value={r.linkedin} onChange={v => set({ linkedin: v })} />
              <Field label="GitHub" value={r.github} onChange={v => set({ github: v })} />
              <Field label="Portfolio" value={r.portfolio} onChange={v => set({ portfolio: v })} />
            </div>
            <label className="block mt-3"><span className={labelCls}>Summary</span>
              <textarea className={inputCls + ' py-2'} rows={3} value={r.summary} onChange={e => set({ summary: e.target.value })} placeholder="2-3 lines about you and what you bring" /></label>
          </section>

          <section className={sectionCls}><h2 className="font-bold text-[#0E3B2E] mb-3">Skills</h2>
            <div className="flex flex-wrap gap-2 mb-3">
              {r.skills.map(s => <span key={s} className="inline-flex items-center gap-1 rounded-full bg-[#D6F7E8] px-3 py-1.5 text-[13px] font-medium text-[#0E3B2E]">{s}
                <button aria-label={`Remove ${s}`} onClick={() => set({ skills: r.skills.filter(x => x !== s) })}><X size={14} /></button></span>)}
            </div>
            <div className="flex gap-2"><input className={inputCls} value={skillInput} placeholder="Excel, Communication, React…"
              onChange={e => setSkillInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }} />
              <button onClick={addSkill} className="min-h-[44px] shrink-0 rounded-[10px] bg-[#174D38] px-4 text-white font-semibold">Add</button></div>
          </section>

          <section className={sectionCls}>
            <div className="flex items-center justify-between mb-3"><h2 className="font-bold text-[#0E3B2E]">Experience</h2>
              <button className="inline-flex min-h-[44px] items-center gap-1 text-[13px] font-semibold text-[#174D38]"
                onClick={() => set({ experience: [...r.experience, { id: uid(), role: '', company: '', location: '', start: '', end: '', bullets: [''] }] })}><Plus size={15} /> Add role</button></div>
            {r.experience.map(exp => (
              <div key={exp.id} className="mb-4 rounded-[12px] border border-[rgba(23,77,56,0.12)] p-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Role" value={exp.role} onChange={v => set({ experience: r.experience.map(e => e.id === exp.id ? { ...e, role: v } : e) })} />
                  <Field label="Company" value={exp.company} onChange={v => set({ experience: r.experience.map(e => e.id === exp.id ? { ...e, company: v } : e) })} />
                  <Field label="Start" value={exp.start} onChange={v => set({ experience: r.experience.map(e => e.id === exp.id ? { ...e, start: v } : e) })} placeholder="Jan 2026" />
                  <Field label="End" value={exp.end} onChange={v => set({ experience: r.experience.map(e => e.id === exp.id ? { ...e, end: v } : e) })} placeholder="Present" />
                </div>
                {exp.bullets.map((b, i) => (
                  <div key={i} className="mt-2">
                    <div className="flex gap-2">
                      <input className={inputCls} value={b} placeholder="What did you do? (only true facts)"
                        onChange={e => set({ experience: r.experience.map(x => x.id === exp.id ? { ...x, bullets: x.bullets.map((bb, ii) => ii === i ? e.target.value : bb) } : x) })} />
                      <button onClick={() => improve(exp.id, i, b, exp.role)} disabled={improving === `${exp.id}-${i}`}
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-[10px] border border-[#2E7D5B] px-3 text-[12px] font-semibold text-[#174D38] disabled:opacity-50">
                        <Sparkles size={14} />{improving === `${exp.id}-${i}` ? '…' : 'Improve with AI'}</button>
                    </div>
                    {suggestion?.expId === exp.id && suggestion.idx === i && (
                      <div className="mt-2 rounded-[10px] bg-[#D6F7E8] p-3 text-[13px] text-[#0E3B2E]">
                        <p>{suggestion.text}</p>
                        <p className="mt-1 text-[11px] text-[#4A6357]">{suggestion.source === 'ai' ? 'AI (NVIDIA)' : 'Keyword polish'} · No new facts added</p>
                        <div className="mt-2 flex gap-2">
                          <button onClick={acceptSuggestion} className="inline-flex min-h-[44px] items-center gap-1 rounded-[8px] bg-[#174D38] px-3 font-semibold text-white"><Check size={14} /> Accept</button>
                          <button onClick={() => setSuggestion(null)} className="min-h-[44px] rounded-[8px] border border-[#174D38] px-3 font-semibold text-[#174D38]">Reject</button>
                        </div>
                      </div>)}
                  </div>))}
                <div className="mt-2 flex gap-3">
                  <button className="min-h-[44px] text-[13px] font-semibold text-[#174D38]"
                    onClick={() => set({ experience: r.experience.map(e => e.id === exp.id ? { ...e, bullets: [...e.bullets, ''] } : e) })}>+ Bullet</button>
                  {r.experience.length > 1 && <button className="inline-flex min-h-[44px] items-center gap-1 text-[13px] font-semibold text-red-700"
                    onClick={() => set({ experience: r.experience.filter(e => e.id !== exp.id) })}><Trash2 size={14} /> Remove role</button>}
                </div>
              </div>))}
          </section>

          <section className={sectionCls}><h2 className="font-bold text-[#0E3B2E] mb-3">Education</h2>
            {r.education.map(ed => <div key={ed.id} className="grid gap-3 sm:grid-cols-2 mb-3">
              <Field label="Degree" value={ed.degree} onChange={v => set({ education: r.education.map(e => e.id === ed.id ? { ...e, degree: v } : e) })} placeholder="BCA" />
              <Field label="School / University" value={ed.school} onChange={v => set({ education: r.education.map(e => e.id === ed.id ? { ...e, school: v } : e) })} />
              <Field label="Year" value={ed.year} onChange={v => set({ education: r.education.map(e => e.id === ed.id ? { ...e, year: v } : e) })} placeholder="2027" />
              <Field label="Details" value={ed.details} onChange={v => set({ education: r.education.map(e => e.id === ed.id ? { ...e, details: v } : e) })} />
            </div>)}
            <button className="min-h-[44px] text-[13px] font-semibold text-[#174D38]"
              onClick={() => set({ education: [...r.education, { id: uid(), degree: '', school: '', year: '', details: '' }] })}>+ Add education</button>
          </section>

          <section className={sectionCls}><h2 className="font-bold text-[#0E3B2E] mb-3">Projects & links</h2>
            {r.projects.map(p => <div key={p.id} className="grid gap-3 sm:grid-cols-2 mb-3">
              <Field label="Project" value={p.name} onChange={v => set({ projects: r.projects.map(x => x.id === p.id ? { ...x, name: v } : x) })} />
              <Field label="Link" value={p.link} onChange={v => set({ projects: r.projects.map(x => x.id === p.id ? { ...x, link: v } : x) })} />
              <div className="sm:col-span-2"><Field label="Description" value={p.description} onChange={v => set({ projects: r.projects.map(x => x.id === p.id ? { ...x, description: v } : x) })} /></div>
            </div>)}
            <button className="min-h-[44px] text-[13px] font-semibold text-[#174D38]"
              onClick={() => set({ projects: [...r.projects, { id: uid(), name: '', link: '', description: '' }] })}>+ Add project</button>
          </section>
        </div>

        {/* Live A4 preview (print target, text-selectable) */}
        <div>
          <div className="mb-3 flex gap-2 print:hidden" role="tablist" aria-label="Template">
            {(['emerald', 'classic', 'compact'] as const).map(t => (
              <button key={t} role="tab" aria-selected={tpl === t} onClick={() => set({ template: t })}
                className={`min-h-[44px] rounded-[10px] px-4 text-[13px] font-semibold capitalize ${tpl === t ? 'bg-[#174D38] text-white' : 'border border-[rgba(23,77,56,0.25)] bg-white text-[#174D38]'}`}>{t}</button>))}
          </div>
          <article id="resume-print" className="mx-auto w-full max-w-[794px] bg-white p-[42px] text-[#071D16] shadow-[0_18px_50px_-24px_rgba(14,59,46,0.45)]" style={{ minHeight: 900 }}>
            <h2 className={`${nameCls} font-bold leading-tight`}>{r.name || 'Your Name'}</h2>
            {r.headline && <p className="text-[15px] font-medium text-[#2E7D5B]">{r.headline}</p>}
            <p className="mt-1 text-[12px] text-[#4A6357]">{[r.email, r.phone, r.location, r.linkedin, r.github, r.portfolio].filter(Boolean).join('  |  ')}</p>
            {r.summary && <><h3 className={`mt-5 pb-1 text-[13px] font-bold uppercase tracking-widest ${headingCls}`}>Summary</h3><p className="mt-2 text-[13.5px] leading-relaxed">{r.summary}</p></>}
            {r.skills.length > 0 && <><h3 className={`mt-5 pb-1 text-[13px] font-bold uppercase tracking-widest ${headingCls}`}>Skills</h3><p className="mt-2 text-[13.5px]">{r.skills.join('  ·  ')}</p></>}
            {r.experience.some(e => e.role || e.company) && <><h3 className={`mt-5 pb-1 text-[13px] font-bold uppercase tracking-widest ${headingCls}`}>Experience</h3>
              {r.experience.filter(e => e.role || e.company).map(e => <div key={e.id} className="mt-3">
                <p className="text-[14.5px] font-bold">{e.role}{e.company ? ` — ${e.company}` : ''}</p>
                <p className="text-[12px] text-[#4A6357]">{[e.location, e.start && `${e.start} – ${e.end || 'Present'}`].filter(Boolean).join('  ·  ')}</p>
                <ul className="mt-1 list-disc pl-5 text-[13.5px] leading-relaxed">{e.bullets.filter(Boolean).map((b, i) => <li key={i}>{b}</li>)}</ul>
              </div>)}</>}
            {r.education.some(e => e.degree || e.school) && <><h3 className={`mt-5 pb-1 text-[13px] font-bold uppercase tracking-widest ${headingCls}`}>Education</h3>
              {r.education.filter(e => e.degree || e.school).map(e => <p key={e.id} className="mt-2 text-[13.5px]"><strong>{e.degree}</strong>{e.school ? ` — ${e.school}` : ''}{e.year ? ` (${e.year})` : ''}{e.details ? <><br />{e.details}</> : null}</p>)}</>}
            {r.projects.some(p => p.name) && <><h3 className={`mt-5 pb-1 text-[13px] font-bold uppercase tracking-widest ${headingCls}`}>Projects</h3>
              {r.projects.filter(p => p.name).map(p => <p key={p.id} className="mt-2 text-[13.5px]"><strong>{p.name}</strong>{p.link ? ` — ${p.link}` : ''}{p.description ? <><br />{p.description}</> : null}</p>)}</>}
          </article>
          <p className="mt-2 text-center text-[12px] text-[#4A6357] print:hidden">PDF mein text select hoga — ATS padh sakta hai. Print dialog mein “Save as PDF” chuno.</p>
        </div>

        {/* ATS panel */}
        <aside className={`${sectionCls} h-fit print:hidden`}>
          <h2 className="font-bold text-[#0E3B2E]">ATS check vs job</h2>
          <p className="mt-1 text-[12px] text-[#4A6357]">Catalog job chuno ya job description paste karo.</p>
          <input className={inputCls + ' mt-3'} placeholder="Search catalog jobs…" value={jobQuery} onChange={e => setJobQuery(e.target.value)} />
          <select className={inputCls + ' mt-2'} value={selectedJobId} onChange={e => setSelectedJobId(e.target.value)} aria-label="Catalog job">
            <option value="">Select a job…</option>
            {filteredJobs.map(j => <option key={j.id} value={j.id}>{j.title} — {j.company}</option>)}
          </select>
          <textarea className={inputCls + ' mt-2 py-2'} rows={4} placeholder="…or paste job description" value={pastedJd} onChange={e => setPastedJd(e.target.value)} />
          <p className="mt-4 text-[28px] font-bold text-[#0E3B2E]">{ats.score}<span className="text-[14px] text-[#4A6357]">/100</span></p>
          {ats.keywords.length === 0
            ? <p className="text-[13px] text-[#4A6357]">Job select karte hi matched/missing keywords dikhenge. Score abhi profile completeness par hai.</p>
            : <>
              <p className="mt-2 text-[12px] font-semibold uppercase text-[#2E7D5B]">Matched ({ats.matched.length})</p>
              <div className="mt-1 flex flex-wrap gap-1.5">{ats.matched.map(k => <span key={k} className="rounded-full bg-[#D6F7E8] px-2.5 py-1 text-[12px] font-medium text-[#0E3B2E]">{k}</span>)}</div>
              <p className="mt-3 text-[12px] font-semibold uppercase text-amber-700">Missing ({ats.missing.length})</p>
              <div className="mt-1 flex flex-wrap gap-1.5">{ats.missing.map(k => (
                <button key={k} title="Add to skills (only if true)" onClick={() => { if (!r.skills.some(s => s.toLowerCase() === k.toLowerCase())) set({ skills: [...r.skills, k] }); }}
                  className="min-h-[32px] rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-[12px] font-medium text-amber-800">{k} +</button>))}</div>
              <p className="mt-2 text-[11px] text-[#4A6357]">Missing keyword sirf tab add karo jab sach mein aata ho.</p>
            </>}
        </aside>
      </div>
    </main>
  );
}
