import { Metadata } from 'next';
import { seoMetadata } from '@/lib/phase5';
import Link from 'next/link';
export const metadata: Metadata = seoMetadata('Terms of Use', 'Simple, honest terms for using HireHunt job listings, AI features and resume builder.', '/terms');
const H = 'font-display text-[18px] font-semibold text-[var(--color-heading)] mt-7';
const P = 'mt-2 text-[14.5px] leading-relaxed text-[var(--color-ink-secondary)]';
export default function TermsPage() {
  return (
    <div className="container-hh py-10 max-w-3xl">
      <h1 className="font-display text-[28px] sm:text-[34px] font-bold text-[var(--color-heading)]">Terms of Use</h1>
      <p className={P}>Last updated: 22 December 2026. By using HireHunt you agree to these simple terms.</p>

      <h2 className={H}>What HireHunt is</h2>
      <p className={P}>HireHunt collects job listings from company career pages and job APIs (including Adzuna — Jobs by Adzuna, Jobicy and Himalayas) and links you to the original posting to apply. We are not the employer and we do not hire on anyone&apos;s behalf.</p>

      <h2 className={H}>Honesty of listings</h2>
      <p className={P}>We refresh listings daily and label estimated salaries and summary-only listings clearly, but a job may close or change on the source site before we update. Always check details on the employer&apos;s page before applying. AI features (fit score, assistant, resume help) are guidance only, based on the listing text — they are not a guarantee of selection.</p>

      <h2 className={H}>Never pay for a job</h2>
      <p className={P}>HireHunt is free. No genuine employer asks candidates to pay for an offer letter, training kit or interview slot. If someone asks for money in our name or an employer&apos;s name, it is a scam — do not pay.</p>

      <h2 className={H}>Your account and content</h2>
      <p className={P}>Keep your account details accurate and your sign-in secure. Your resume and tracker data belong to you; we only store them to provide the service (see the <Link className="font-semibold text-[var(--color-primary)] hover:underline" href="/privacy">Privacy Policy</Link>). Do not misuse the site — no scraping at scale, spam, or trying to break security.</p>

      <h2 className={H}>Availability</h2>
      <p className={P}>HireHunt is provided as-is, free of charge. We may change or stop features, and we are not liable for decisions made based on listings or AI suggestions.</p>

      <h2 className={H}>Contact</h2>
      <p className={P}><a className="font-semibold text-[var(--color-primary)] hover:underline" href="mailto:naitikkashyap007@gmail.com">naitikkashyap007@gmail.com</a></p>
    </div>
  );
}
