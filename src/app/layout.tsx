import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, Inter, Fraunces } from 'next/font/google';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import nextDynamic from 'next/dynamic';

// Install prompt renders nothing until beforeinstallprompt fires; keep it
// out of the shared layout chunk every page downloads first.
const InstallPrompt = nextDynamic(
  () => import('@/components/phase5/InstallPrompt').then((m) => m.InstallPrompt),
  { loading: () => null }
);
import { AuthProvider } from '@/components/providers/AuthProvider';
import { AppPrefsProvider, PREFS_INIT_SCRIPT } from '@/components/providers/AppPrefs';
import { MotionConfig } from 'motion/react';
import { bingSiteVerification } from '@/lib/seo-bing';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
  preload: true,
});

const fraunces = Fraunces({ subsets:['latin'], weight:['400','500','600'], style:['normal','italic'], variable:'--font-serif', display:'swap' });
const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
  display: 'swap',
  preload: true,
});

export const metadata: Metadata = {
  title: {
    default: 'Fresher Jobs in India — Every Profession | HireHunt',
    template: '%s | HireHunt',
  },
  description:
    'Find fresher jobs in India across every profession — sales, software, healthcare, finance, HR and more. Real roles refreshed daily, direct apply links, estimated salaries clearly labeled.',
  keywords: [
    'fresher jobs India',
    'internships India',
    'entry level jobs india',
    'remote jobs India',
    'company career pages',
    'sales jobs India', 'healthcare jobs India', 'finance jobs India',
    'HR jobs India', 'jobs in Bengaluru', 'jobs in Delhi', 'jobs in Mumbai',
    'software engineer jobs', 'BCA placement jobs', 'jobs near me India',
    'application tracker',
  ],
  authors: [{ name: 'HireHunt' }],
  creator: 'HireHunt',
  publisher: 'HireHunt',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  // No canonical / og:url here: layout metadata is inherited, so a homepage
  // value would claim every page is the homepage. Each page sets its own
  // canonical + og:url (see seoMetadata in lib/phase5).
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: 'HireHunt',
    title: 'HireHunt — Every Profession, Fresher First',
    description:
      'Built for Indian freshers first (0–5 years). Real jobs refreshed daily; estimated salaries clearly labeled.',
    // PNG share card (app/opengraph-image.tsx) — SVG OG images do not
    // render in WhatsApp/LinkedIn previews.
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'HireHunt — Every Profession, Fresher First',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HireHunt — Every Profession, Fresher First',
    description:
      'Built for Indian freshers first (0–5 years). Real jobs refreshed daily; estimated salaries clearly labeled.',
    images: ['/opengraph-image'],
  },
  metadataBase: new URL('https://gethirehunt.dev'),
  // Bing Webmaster Tools ownership meta; omitted until the env var is set
  // (see docs/seo-bing-indexnow.md). Canonical host stays gethirehunt.dev.
  ...(bingSiteVerification()
    ? { verification: { other: { 'msvalidate.01': bingSiteVerification() as string } } }
    : {}),
  alternates: { languages: { 'en-IN': 'https://gethirehunt.dev', 'x-default': 'https://gethirehunt.dev' } },
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'HireHunt', statusBarStyle: 'black-translucent' },
};

// Footer copy reflects live catalog state (real vs sample), so render per request.
export const dynamic = 'force-dynamic';

export const viewport: Viewport = {
  themeColor: '#FAF6EC',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en-IN"
      data-theme="light"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${inter.variable} ${fraunces.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[var(--color-bg)] text-[var(--color-ink)] font-body antialiased flex flex-col"
      >
        <script dangerouslySetInnerHTML={{ __html: PREFS_INIT_SCRIPT }} />
        <AuthProvider><AppPrefsProvider>
          <MotionConfig reducedMotion="user">
            {/* Shared subtle SVG refraction filter for Liquid Glass edges (disabled on mobile & reduced-motion) */}
            <svg
              aria-hidden="true"
              focusable="false"
              width="0"
              height="0"
              className="pointer-events-none fixed opacity-0"
              style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
            >
              <defs>
                <filter id="hh-liquid-glass" x="-5%" y="-5%" width="110%" height="110%">
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.015 0.025"
                    numOctaves="2"
                    seed="7"
                    result="noise"
                  />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="noise"
                    scale="10"
                    xChannelSelector="R"
                    yChannelSelector="G"
                  />
                </filter>
              </defs>
            </svg>
            <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-[var(--color-primary-action)] focus:px-4 focus:py-2 focus:text-[var(--color-on-primary-action)]">Skip to jobs</a>
            <Header />
            <main id="main-content" className="flex-1 w-full">
              {children}
            </main>
            <Footer />
            <MobileBottomNav />
            <InstallPrompt />
          </MotionConfig>
        </AppPrefsProvider></AuthProvider>
        {/* Vercel Web Analytics + Speed Insights: aggregate, cookieless;
            collect only on Vercel once enabled in the project dashboard. */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
