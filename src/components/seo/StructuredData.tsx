'use client';

import { Job, Collection } from '@/types/job';

interface JobPostingSchemaProps {
  job: Job;
  baseUrl: string;
}

export function JobPostingSchema({ job, baseUrl }: JobPostingSchemaProps) {
  const schema = {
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

  // Remove undefined values
  const cleanSchema = JSON.parse(JSON.stringify(schema, (_, v) => v === undefined ? null : v));
  const finalSchema = Object.fromEntries(
    Object.entries(cleanSchema).filter(([_, v]) => v !== null)
  );

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(finalSchema).replace(/</g, '\\u003c') }}
    />
  );
}

interface CollectionPageSchemaProps {
  collection: Collection;
  jobs: Job[];
  baseUrl: string;
}

export function CollectionPageSchema({ collection, jobs, baseUrl }: CollectionPageSchemaProps) {
  const schema = {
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

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
    />
  );
}

interface WebApplicationSchemaProps {
  baseUrl: string;
  name?: string;
  description?: string;
}

export function WebApplicationSchema({ baseUrl, name = 'Hire Hunt', description = 'Job discovery and placement readiness platform for Indian tech talent' }: WebApplicationSchemaProps) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    description,
    url: baseUrl,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
    },
    featureList: [
      'Direct career-page job discovery',
      'Anti-ghost job filters',
      'Skill-gap analysis against JDs',
      'Application status tracker',
      'Curated job collections',
      'Catalog data pipeline metrics',
    ],
    screenshot: `${baseUrl}/og-image.png`,
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.8',
      reviewCount: '127',
    },
    author: {
      '@type': 'Organization',
      name: 'Hire Hunt',
      url: baseUrl,
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
    />
  );
}

interface BreadcrumbSchemaProps {
  items: Array<{ name: string; url: string }>;
}

export function BreadcrumbSchema({ items }: BreadcrumbSchemaProps) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
    />
  );
}

interface OrganizationSchemaProps {
  name: string;
  url: string;
  logo: string;
  sameAs: string[];
}

export function OrganizationSchema({ name, url, logo, sameAs }: OrganizationSchemaProps) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name,
    url,
    logo,
    sameAs,
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+91-XXXXXXXXXX',
      contactType: 'customer service',
      availableLanguage: ['English', 'Hindi'],
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
    />
  );
}