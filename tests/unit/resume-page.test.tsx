import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act, within } from '@testing-library/react';
import { ResumePageClient, type CatalogJobOption } from '@/app/resume/ResumePageClient';
import { emptyResume, RESUME_STORAGE_KEY } from '@/lib/resume';

const jobs: CatalogJobOption[] = [
  { id: 'j1', title: 'Sales Executive', company: 'Acme', skills: ['Excel'], description: 'Need Excel and Communication' },
  { id: 'j2', title: 'React Developer', company: 'Beta', skills: ['React'], description: 'Need React' },
];

const guestFetch = () => vi.fn(async () => ({ status: 401, ok: false, json: async () => null }));

beforeEach(() => { localStorage.clear(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('ResumePageClient QA polish', () => {
  it('ATS picker shows a loading state until the resume load settles, then enables', async () => {
    let resolveFetch: (v: unknown) => void = () => {};
    vi.stubGlobal('fetch', vi.fn(() => new Promise(r => { resolveFetch = r; })));
    render(<ResumePageClient catalogJobs={jobs} />);
    const select = screen.getByLabelText('Catalog job') as HTMLSelectElement;
    expect(select).toBeDisabled();
    expect(select).toHaveAttribute('aria-busy', 'true');
    expect(within(select).getByRole('option', { name: 'Loading jobs…' })).toBeInTheDocument();
    expect(screen.getByLabelText('Search catalog jobs')).toBeDisabled();

    await act(async () => { resolveFetch({ status: 401, ok: false, json: async () => null }); });
    expect(select).toBeEnabled();
    expect(within(select).getByRole('option', { name: 'Select a job…' })).toBeInTheDocument();
  });

  it('searching never resets the selected job, even when it leaves the results', async () => {
    vi.stubGlobal('fetch', guestFetch());
    render(<ResumePageClient catalogJobs={jobs} />);
    const select = await screen.findByLabelText('Catalog job') as HTMLSelectElement;
    await act(async () => {}); // guest load settles
    fireEvent.change(select, { target: { value: 'j1' } });
    expect(select.value).toBe('j1');
    expect(screen.getByText(/Selected:/)).toHaveTextContent('Sales Executive — Acme');

    // Search that matches only the other job, then one that matches nothing.
    fireEvent.change(screen.getByLabelText('Search catalog jobs'), { target: { value: 'React' } });
    expect(select.value).toBe('j1');
    expect(within(select).getByRole('option', { name: 'Sales Executive — Acme' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Search catalog jobs'), { target: { value: 'zzzz-nothing' } });
    expect(select.value).toBe('j1');
    expect(screen.getByText(/koi catalog job match nahi hua/)).toHaveTextContent('Selected job waisa hi hai');
    // ATS score is still computed against the selected job, not reset to —
    expect(screen.getByLabelText(/ATS score \d+ out of 100/)).toBeInTheDocument();

    // Only the explicit Clear resets it.
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(select.value).toBe('');
  });

  it('empty catalog disables the picker with an honest note, JD paste still works', async () => {
    vi.stubGlobal('fetch', guestFetch());
    render(<ResumePageClient catalogJobs={[]} />);
    const select = await screen.findByLabelText('Catalog job');
    await act(async () => {});
    expect(select).toBeDisabled();
    expect(within(select as HTMLElement).getByRole('option', { name: 'No catalog jobs available' })).toBeInTheDocument();
    expect(screen.getByLabelText('Paste job description')).toBeEnabled();
  });

  it('bullet without role/company shows in preview with a form hint', async () => {
    const draft = {
      ...emptyResume(), name: 'Naitik Kashyap',
      experience: [{ id: 'e1', role: '', company: '', location: '', start: '', end: '', bullets: ['Called 40 customers daily'] }],
    };
    localStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify(draft));
    vi.stubGlobal('fetch', guestFetch());
    const { container } = render(<ResumePageClient catalogJobs={jobs} />);
    await act(async () => {});
    const preview = container.querySelector('#resume-print') as HTMLElement;
    expect(within(preview).getByText('Experience')).toBeInTheDocument();
    expect(within(preview).getByText('Called 40 customers daily')).toBeInTheDocument();
    expect(screen.getByText(/Role\/company khali hai/)).toHaveTextContent('preview aur PDF mein phir bhi dikhega');
  });

  it('long unbroken text wraps in preview + print; preview and ATS are sticky on desktop', async () => {
    const long = 'https://example.com/' + 'a'.repeat(180);
    const draft = { ...emptyResume(), name: 'X'.repeat(90), portfolio: long, summary: 'word'.repeat(80) };
    localStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify(draft));
    vi.stubGlobal('fetch', guestFetch());
    const { container } = render(<ResumePageClient catalogJobs={jobs} />);
    await act(async () => {});
    const preview = container.querySelector('#resume-print') as HTMLElement;
    expect(preview.className).toContain('[overflow-wrap:anywhere]');
    expect(preview.className).toContain('[word-break:break-word]');
    const css = container.querySelector('style')?.textContent ?? '';
    expect(css).toContain('#resume-print, #resume-print * { overflow-wrap: anywhere; word-break: break-word;');
    expect(css).toMatch(/@media print \{[\s\S]*#resume-print, #resume-print \* \{[^}]*overflow-wrap: anywhere !important/);
    // Sticky columns (desktop only), with internal scroll + print reset.
    const col = container.querySelector('#resume-preview-col') as HTMLElement;
    expect(col.className).toContain('lg:sticky');
    expect(col.className).toContain('lg:overflow-y-auto');
    expect(css).toContain('#resume-preview-col { position: static !important;');
    const aside = screen.getByRole('complementary');
    expect(aside.className).toContain('lg:sticky');
    expect(aside.className).toContain('lg:top-20');
  });

  it('dark-mode contrast: ring number, selected template, empty inputs use flipping vars', async () => {
    vi.stubGlobal('fetch', guestFetch());
    const { container } = render(<ResumePageClient catalogJobs={jobs} />);
    await act(async () => {});
    // ATS ring number inherits --color-ink (flips), not a hardcoded dark hex.
    const ring = container.querySelector('svg') as SVGSVGElement;
    expect(ring.getAttribute('class')).toContain('text-[var(--color-ink)]');
    expect(ring.querySelector('text')?.getAttribute('fill')).toBe('currentColor');
    // Selected template is the primary-action surface + check; others are plain.
    const emerald = screen.getByRole('button', { name: /emerald/i });
    const classic = screen.getByRole('button', { name: /classic/i });
    expect(emerald).toHaveAttribute('aria-pressed', 'true');
    expect(emerald.className).toContain('bg-[var(--color-primary-action)]');
    expect(emerald.className).toContain('text-[var(--color-on-primary-action)]');
    expect(classic.className).toContain('bg-[var(--color-surface)]');
    expect(classic.className).toContain('border-[var(--color-border-strong)]');
    fireEvent.click(classic);
    expect(classic).toHaveAttribute('aria-pressed', 'true');
    expect(classic.className).toContain('bg-[var(--color-primary-action)]');
    // Empty input: strong flipping border + readable placeholder in both modes.
    const name = screen.getByLabelText(/Full name/) as HTMLInputElement;
    expect(name.className).toContain('border-[var(--color-border-strong)]');
    expect(name.className).toContain('placeholder:text-[var(--color-ink-secondary)]');
    expect(name.className).toContain('bg-[var(--color-surface)]');
    expect(screen.getByLabelText(/Email/)).toHaveAttribute('placeholder', 'you@example.com');
  });

  it('PDF button says Print / Save PDF with the dialog note, not a direct download', async () => {
    vi.stubGlobal('fetch', guestFetch());
    render(<ResumePageClient catalogJobs={jobs} />);
    await act(async () => {});
    const btn = screen.getByRole('button', { name: /Print resume or save as PDF/ });
    expect(btn).toHaveTextContent('Print / Save PDF');
    expect(screen.getByText(/seedha download nahi hoga/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Download PDF/ })).not.toBeInTheDocument();
  });
});
