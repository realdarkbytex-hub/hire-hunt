'use client';

import Link from 'next/link';
import {
  Zap,
  Mail,
  Globe,
  Briefcase,
  Database,
  Target,
  GraduationCap,
  Code,
  Link as LinkIcon,
  Send,
  TrendingUp,
  LogIn,
  User,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';

const FOOTER_LINKS = {
  product: [
    { label: 'Job Explorer', href: '/', icon: Briefcase },
    { label: 'Collections', href: '/collections', icon: Globe },
    { label: 'Live Pipeline', href: '/pipeline', icon: Database },
    { label: 'Placement Toolkit', href: '/tracker', icon: Target },
  ],
  collections: [
    { label: 'Remote India', href: '/collections?collection=remote-india', icon: Globe },
    { label: 'Bengaluru', href: '/collections?collection=bengaluru', icon: Briefcase },
    { label: 'Delhi NCR / Noida', href: '/collections?collection=delhi-ncr', icon: Briefcase },
    { label: 'Hyderabad', href: '/collections?collection=hyderabad', icon: Briefcase },
    { label: 'Pune', href: '/collections?collection=pune', icon: Briefcase },
    { label: 'React Jobs', href: '/collections?collection=react', icon: Target },
    { label: 'Node.js Jobs', href: '/collections?collection=nodejs', icon: Target },
    { label: 'Python Jobs', href: '/collections?collection=python', icon: Target },
    { label: 'Fresher & Internships', href: '/collections?collection=fresher-internships', icon: GraduationCap },
  ],
  resources: [
    { label: 'Industry & Growth', href: '/industry', icon: TrendingUp },
    { label: 'Skill Matcher', href: '/tracker', icon: Target },
    { label: 'Workspace Profile', href: '/profile', icon: User },
    { label: 'Sign In', href: '/sign-in', icon: LogIn },
  ],
};

const SOCIAL_LINKS = [
  { label: 'GitHub', href: 'https://github.com', icon: Code },
  { label: 'Twitter', href: 'https://twitter.com', icon: Send },
  { label: 'LinkedIn', href: 'https://linkedin.com', icon: LinkIcon },
  { label: 'Email', href: 'mailto:hello@hirehunt.dev', icon: Mail },
];

export function Footer() {
  return (
    <footer className="bg-[#0E0E0E] border-t border-white/10 text-white relative z-10">
      <div className="container-hh py-12 lg:py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-12">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-2">
            <Link href="/" className="flex items-center gap-2 text-text-parchment mb-4" aria-label="Hire Hunt Home">
              <Logo size="lg" showText />
            </Link>
            <p className="text-body text-muted-sage max-w-sm mb-6">
              Job discovery &amp; placement readiness platform for Indian tech talent.
              Direct career-page listings, anti-ghost filters, skill-gap matching, and application tracking.
            </p>
            <div className="flex gap-4">
              {SOCIAL_LINKS.map((social, i) => (
                <a
                  key={`${social.href}-${social.label}-${i}`}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-sage hover:text-text-parchment transition-colors"
                  aria-label={social.label}
                >
                  <social.icon className="h-5 w-5" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* Product */}
          <div>
            <h4 className="font-display text-heading-sm text-text-parchment mb-4">Product</h4>
            <nav aria-label="Product links">
              <ul className="space-y-3">
                {FOOTER_LINKS.product.map((link, i) => (
                  <li key={`${link.href}-${link.label}-${i}`}>
                    <Link
                      href={link.href}
                      className="flex items-center gap-2 text-body-sm text-muted-sage hover:text-text-parchment transition-colors"
                    >
                      <link.icon className="h-4 w-4" aria-hidden="true" />
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Collections */}
          <div>
            <h4 className="font-display text-heading-sm text-text-parchment mb-4">Collections</h4>
            <nav aria-label="Collection links">
              <ul className="space-y-2 max-h-64 overflow-y-auto">
                {FOOTER_LINKS.collections.map((link, i) => (
                  <li key={`${link.href}-${link.label}-${i}`}>
                    <Link
                      href={link.href}
                      className="flex items-center gap-2 text-body-sm text-muted-sage hover:text-text-parchment transition-colors"
                    >
                      <link.icon className="h-3 w-3" aria-hidden="true" />
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Resources */}
          <div>
            <h4 className="font-display text-heading-sm text-text-parchment mb-4">Resources</h4>
            <nav aria-label="Resource links">
              <ul className="space-y-3">
                {FOOTER_LINKS.resources.map((link, i) => (
                  <li key={`${link.href}-${link.label}-${i}`}>
                    <Link
                      href={link.href}
                      className="flex items-center gap-2 text-body-sm text-muted-sage hover:text-text-parchment transition-colors"
                    >
                      <link.icon className="h-4 w-4" aria-hidden="true" />
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-accent-moss/20">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <p className="text-body-sm text-muted-sage">
              © {new Date().getFullYear()} Hire Hunt. Built for Indian tech talent.
            </p>

            <div className="flex items-center gap-6 text-caption text-muted-sage">
              <span>Made with Next.js, TypeScript &amp; Tailwind CSS</span>
              <span className="flex items-center gap-1">
                <Zap className="h-3 w-3" aria-hidden="true" />
                Open source
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
