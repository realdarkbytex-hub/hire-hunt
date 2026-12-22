import { Metadata } from 'next';
import { seoMetadata } from '@/lib/phase5';
export const metadata: Metadata = seoMetadata('Privacy Policy', 'What data HireHunt collects, why, and how to get it deleted. We do not sell your data.', '/privacy');
const H = 'font-display text-[18px] font-semibold text-[var(--color-heading)] mt-7';
const P = 'mt-2 text-[14.5px] leading-relaxed text-[var(--color-ink-secondary)]';
export default function PrivacyPage() {
  return (
    <div className="container-hh py-10 max-w-3xl">
      <h1 className="font-display text-[28px] sm:text-[34px] font-bold text-[var(--color-heading)]">Privacy Policy</h1>
      <p className={P}>Last updated: 22 December 2026. HireHunt is a job aggregator for India, built and run by Naitik Kashyap.</p>

      <h2 className={H}>What we collect</h2>
      <p className={P}><strong>Account (Google sign-in or email):</strong> your name, email address and profile picture from Google, only to create your account and sign you in. We never see or store your Google password.</p>
      <p className={P}><strong>What you save:</strong> resume details you type into the resume builder, saved jobs, application tracker entries, job alerts, skills and interview-prep progress. Signed-in data is stored in our database; guest data stays in your browser (localStorage) on your device.</p>
      <p className={P}><strong>Basic technical data:</strong> standard server logs (pages visited, browser type) kept by our hosting provider to keep the site working and secure.</p>

      <h2 className={H}>Analytics</h2>
      <p className={P}>We use Vercel Web Analytics and Vercel Speed Insights, provided by our hosting provider, to understand in aggregate how many people visit, which pages they view, where they came from, and how fast pages load. This measurement is privacy-friendly: it does not use cookies to track you across other websites, and we do not receive your name or email address from it. We use it only to see whether HireHunt is reaching people and to fix slow pages — never for advertising or profiling.</p>

      <h2 className={H}>What we do not do</h2>
      <p className={P}>We do not sell your data. We do not run ads or ad trackers. We never ask for money, bank details, Aadhaar or OTPs — anyone asking in our name is a fraud. Never pay for an offer letter.</p>

      <h2 className={H}>Job listings and third parties</h2>
      <p className={P}>Jobs come from company career pages and job APIs, including Adzuna (Jobs by Adzuna), Jobicy and Himalayas. When you click Apply you leave HireHunt and the employer&apos;s or source site&apos;s privacy policy applies. AI features (fit score, assistant, resume bullet help) send only the text needed for that feature to our AI provider to generate the reply; they do not send your account password or contact details.</p>

      <h2 className={H}>Your choices</h2>
      <p className={P}>You can browse jobs without an account. Applying, saving, AI, resume, tracker and alerts need sign-in so your data stays saved to your account. To delete your account and saved data, email us and we will delete it.</p>

      <h2 className={H}>Contact</h2>
      <p className={P}>Questions or deletion requests: <a className="font-semibold text-[var(--color-primary)] hover:underline" href="mailto:naitikkashyap007@gmail.com">naitikkashyap007@gmail.com</a></p>
    </div>
  );
}
