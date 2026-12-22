import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Homepage design previews',
  description: 'Three working HireHunt homepage design variants with real jobs.',
  robots: { index: false, follow: false },
};

const DESIGNS = [
  {
    n: 1,
    name: 'Midnight Emerald',
    note: 'Dark · Premium · Confident',
    card: 'bg-[#06231F] text-white',
    accent: 'text-[#5EBE97]',
    btn: 'bg-[#8EF0C6] text-[#06231F]',
  },
  {
    n: 2,
    name: 'Clean Light Professional',
    note: 'White / Pale Mint · Corporate · Trustworthy',
    card: 'bg-white text-[#0B2A22] border border-[#0B4D3A]/15',
    accent: 'text-[#0B7A55]',
    btn: 'bg-[#0B4D3A] text-white',
  },
  {
    n: 3,
    name: 'Bold Modern',
    note: 'Cream · Playful · Fresher-first · Bento',
    card: 'bg-[#FFF8E8] text-[#0B3D26] border border-[#0F5132]/12',
    accent: 'text-[#0B7A55]',
    btn: 'bg-[#0F5132] text-white',
  },
] as const;

export default function DesignIndexPage() {
  return (
    <div className="hh-design-variant min-h-screen bg-[#F4FBF7] text-[#071D16]">
      <style>{`body:has(.hh-design-variant) .hh-glass-header,body:has(.hh-design-variant) .hh-footer-premium,body:has(.hh-design-variant) .hh-mobile-nav{display:none!important}`}</style>
      <main className="mx-auto max-w-[1536px] px-4 py-12 sm:px-6">
        <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#0B7A55]">HireHunt homepage concepts</p>
        <h1 className="mt-2 font-display text-[34px] font-bold leading-tight sm:text-[44px]">
          Teen design, teeno working.
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-slate-600">
          Har variant mein real catalog jobs, working search, profession / level / remote filters,
          save aur direct Apply hai. Jo pasand aaye, uska number batao — wahi homepage banega.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {DESIGNS.map((d) => (
            <article key={d.n} className={`flex flex-col rounded-3xl p-6 shadow-[0_14px_40px_rgba(7,29,22,0.10)] ${d.card}`}>
              <p className={`text-[13px] font-bold uppercase tracking-[0.14em] ${d.accent}`}>Design {d.n}</p>
              <h2 className="mt-2 font-display text-[24px] font-bold leading-snug">{d.name}</h2>
              <p className="mt-1 text-[14px] opacity-75">{d.note}</p>
              <Link
                href={`/design/${d.n}`}
                className={`mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-5 text-[14px] font-semibold ${d.btn}`}
              >
                Design {d.n} dekho <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
        <p className="mt-8 text-[14px] text-slate-500">
          Current homepage abhi waisa hi hai:{' '}
          <Link href="/" className="font-semibold text-[#0B4D3A] underline underline-offset-4">
            hirehunt home
          </Link>
        </p>
      </main>
    </div>
  );
}
