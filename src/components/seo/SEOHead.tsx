'use client';

import { Metadata } from 'next';
import { Job, Collection } from '@/types/job';

interface SEOHeadProps {
  title?: string;
  description?: string;
  canonicalUrl?: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  twitterCard?: 'summary' | 'summary_large_image';
  noIndex?: boolean;
  noFollow?: boolean;
  job?: Job;
  collection?: Collection;
  structuredData?: React.ReactNode;
}

export function SEOHead({
  title,
  description,
  canonicalUrl,
  ogImage = '/og-image.png',
  ogType = 'website',
  twitterCard = 'summary_large_image',
  noIndex = false,
  noFollow = false,
  job,
  collection,
  structuredData,
}: SEOHeadProps) {
  const baseUrl = 'https://hirehunt.dev';
  const fullCanonicalUrl = canonicalUrl ? `${baseUrl}${canonicalUrl}` : baseUrl;
  const fullOgImage = ogImage.startsWith('http') ? ogImage : `${baseUrl}${ogImage}`;

  const pageTitle = title ? `${title} | Hire Hunt` : 'Hire Hunt — Job Discovery & Placement Readiness';
  const pageDescription = description || 'Discover direct company career openings, track applications, and match skills to job descriptions. Built for Indian students, freshers, and early-career professionals in every field.';

  // Job-specific metadata
  let jobMeta = {};
  if (job) {
    jobMeta = {
      'job-title': job.title,
      'job-company': job.company,
      'job-location': job.location,
      'job-work-mode': job.workMode,
      'job-experience': job.experienceLevel,
      'job-posted': job.postedAt,
      'job-salary-min': job.salaryRange?.min?.toString() || '',
      'job-salary-max': job.salaryRange?.max?.toString() || '',
      'job-skills': job.techStack.join(','),
    };
  }

  return (
    <>
      <title>{pageTitle}</title>
      <meta name="description" content={pageDescription} />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="theme-color" content="#0F1F17" />

      {/* Robots */}
      <meta name="robots" content={`${noIndex ? 'noindex' : 'index'}, ${noFollow ? 'nofollow' : 'follow'}`} />
      <meta name="googlebot" content={`${noIndex ? 'noindex' : 'index'}, ${noFollow ? 'nofollow' : 'follow'}, max-video-preview:-1, max-image-preview:large, max-snippet:-1`} />

      {/* Canonical */}
      <link rel="canonical" href={fullCanonicalUrl} />

      {/* Open Graph */}
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={fullCanonicalUrl} />
      <meta property="og:title" content={title || 'Hire Hunt — Job Discovery & Placement Readiness'} />
      <meta property="og:description" content={pageDescription} />
      <meta property="og:image" content={fullOgImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={title || 'Hire Hunt Job Discovery Platform'} />
      <meta property="og:site_name" content="Hire Hunt" />
      <meta property="og:locale" content="en_IN" />

      {/* Twitter */}
      <meta name="twitter:card" content={twitterCard} />
      <meta name="twitter:site" content="@hirehunt" />
      <meta name="twitter:creator" content="@hirehunt" />
      <meta name="twitter:title" content={title || 'Hire Hunt — Job Discovery & Placement Readiness'} />
      <meta name="twitter:description" content={pageDescription} />
      <meta name="twitter:image" content={fullOgImage} />
      <meta name="twitter:image:alt" content={title || 'Hire Hunt Job Discovery Platform'} />

      {/* Job-specific meta */}
      {Object.entries(jobMeta).map(([name, content]) => (
        typeof content === 'string' && content.length > 0 && <meta key={name} name={name} content={content} />
      ))}

      {/* Collection-specific meta */}
      {collection && (
        <>
          <meta name="collection-title" content={collection.title} />
          <meta name="collection-type" content={collection.type} />
          <meta name="collection-job-count" content={collection.jobCount.toString()} />
        </>
      )}

      {/* Structured Data */}
      {structuredData}

      {/* DNS Prefetch & Preconnect */}
      <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
      <link rel="dns-prefetch" href="https://fonts.gstatic.com" />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />

      {/* Favicon */}
      <link rel="icon" href="/favicon.ico" sizes="any" />
      <link rel="icon" href="/icon.svg" type="image/svg+xml" />
      <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      <link rel="manifest" href="/manifest.json" />
    </>
  );
}

// Helper to generate job structured data
export function generateJobStructuredData(job: Job, baseUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description,
    identifier: {
      '@type': 'PropertyValue',
      name: job.company,
      value: job.id,
    },
    datePosted: job.postedAt,
    validThrough: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    employmentType: job.experienceLevel === 'internship' ? 'INTERN' : 'FULL_TIME',
    hiringOrganization: {
      '@type': 'Organization',
      name: job.company,
      sameAs: `https://${job.company.toLowerCase().replace(/\s+/g, '')}.com`,
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: job.location,
        addressCountry: 'IN',
      },
    },
    jobLocationType: job.workMode === 'remote' ? 'TELECOMMUTE' : undefined,
    applicantLocationRequirements: job.workMode === 'remote' ? {
      '@type': 'Country',
      name: 'India',
    } : undefined,
    remoteWorkAllowed: job.workMode === 'remote',
    baseSalary: job.salaryRange ? {
      '@type': 'MonetaryAmount',
      currency: job.salaryRange.currency,
      value: {
        '@type': 'QuantitativeValue',
        minValue: job.salaryRange.min,
        maxValue: job.salaryRange.max,
        unitText: 'YEAR',
      },
    } : undefined,
    skills: job.techStack,
    responsibilities: job.requirements,
    qualifications: job.requirements,
    industry: 'Information Technology',
    jobBenefits: job.highlights.join(', '),
    url: `${baseUrl}/jobs/${job.slug}`,
    applyUrl: job.applyUrl,
  };
}

// Helper to generate collection structured data
export function generateCollectionStructuredData(collection: Collection, jobs: Job[], baseUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: collection.title,
    description: collection.description,
    url: `${baseUrl}/collections/${collection.slug}`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: jobs.length,
      itemListElement: jobs.slice(0, 20).map((job, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'JobPosting',
          title: job.title,
          hiringOrganization: {
            '@type': 'Organization',
            name: job.company,
          },
          jobLocation: {
            '@type': 'Place',
            address: {
              '@type': 'PostalAddress',
              addressLocality: job.location,
              addressCountry: 'IN',
            },
          },
          datePosted: job.postedAt,
          url: `${baseUrl}/jobs/${job.slug}`,
        },
      })),
    },
  };
}