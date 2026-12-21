import type { Metadata, Viewport } from 'next';
import { Inter_Tight, JetBrains_Mono } from 'next/font/google';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { MotionConfig } from 'motion/react';
import './globals.css';

const interTight = Inter_Tight({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter-tight',
  display: 'swap',
  preload: true,
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
  preload: true,
});

export const metadata: Metadata = {
  title: {
    default: 'Hire Hunt — Job Discovery & Placement Readiness for Indian Tech Talent',
    template: '%s | Hire Hunt',
  },
  description: 'Discover direct company career openings, track applications, and match skills to job descriptions. Built for Indian students, freshers, and early-career tech professionals.',
  keywords: [
    'jobs', 'careers', 'placement', 'internship', 'fresher jobs', 'remote jobs India',
    'software engineer jobs', 'frontend jobs', 'backend jobs', 'data science jobs',
    'job search', 'application tracker', 'skill gap analysis', 'JD matcher'
  ],
  authors: [{ name: 'Hire Hunt' }],
  creator: 'Hire Hunt',
  publisher: 'Hire Hunt',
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
    siteName: 'Hire Hunt',
    title: 'Hire Hunt — Job Discovery & Placement Readiness',
    description: 'Discover direct company career openings, track applications, and match skills to job descriptions.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Hire Hunt - Job Discovery Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Hire Hunt — Job Discovery & Placement Readiness',
    description: 'Discover direct company career openings, track applications, and match skills to job descriptions.',
    images: ['/og-image.png'],
    creator: '@hirehunt',
  },
  verification: {
    google: 'google-site-verification-code',
  },
  metadataBase: new URL('https://hirehunt.dev'),
  alternates: {
    canonical: 'https://hirehunt.dev',
  },
};

export const viewport: Viewport = {
  themeColor: '#0E0E0E',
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
    <html lang="en-IN" suppressHydrationWarning className={`${interTight.variable} ${jetBrainsMono.variable}`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
        <link rel="dns-prefetch" href="https://fonts.gstatic.com" />
      </head>
      <body suppressHydrationWarning className="min-h-screen bg-bg-obsidian text-text-parchment font-body antialiased">
        <AuthProvider>
          <MotionConfig reducedMotion="user">
            <Header />
            <main className="min-h-[calc(100vh-16rem)]">
              {children}
            </main>
            <Footer />
          </MotionConfig>
        </AuthProvider>
      </body>
    </html>
  );
}