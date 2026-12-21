import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, Inter } from 'next/font/google';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { MotionConfig } from 'motion/react';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
  preload: true,
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
  display: 'swap',
  preload: true,
});

export const metadata: Metadata = {
  title: {
    default: 'HireHunt — Real Fresher & Tech Jobs from Company Career Pages',
    template: '%s | HireHunt',
  },
  description:
    'A clean, honest job aggregator for India. Real roles pulled from official company career pages for freshers and early-career talent (0–5 years), with zero ghost jobs or fake counts.',
  keywords: [
    'fresher jobs India',
    'internships India',
    'entry level tech jobs',
    'remote jobs India',
    'company career pages',
    'software engineer jobs',
    'BCA placement jobs',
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
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://hirehunt.dev',
    siteName: 'HireHunt',
    title: 'HireHunt — Real Jobs from Company Career Pages',
    description:
      'Built for Indian freshers first (0–5 years). Direct company career-page openings, no reposts, no fake salaries.',
  },
  twitter: {
    card: 'summary',
    title: 'HireHunt — Real Jobs from Company Career Pages',
    description:
      'Built for Indian freshers first (0–5 years). Direct company career-page openings, no reposts, no fake salaries.',
  },
  metadataBase: new URL('https://hirehunt.dev'),
  alternates: {
    canonical: 'https://hirehunt.dev',
  },
};

export const viewport: Viewport = {
  themeColor: '#0D2B2E',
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
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${inter.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[var(--color-bg)] text-[var(--color-ink)] font-body antialiased flex flex-col"
      >
        <AuthProvider>
          <MotionConfig reducedMotion="user">
            <Header />
            <main id="main-content" className="flex-1 w-full">
              {children}
            </main>
            <Footer />
          </MotionConfig>
        </AuthProvider>
      </body>
    </html>
  );
}
