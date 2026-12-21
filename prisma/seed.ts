import {
  CollectionType,
  FreshnessTag,
  Prisma,
  PrismaClient,
  Specialization,
} from '@prisma/client';
import bcrypt from 'bcryptjs';
import { getCollections, MOCK_JOBS } from '../src/lib/jobs/mock-data';
import type {
  Collection as DomainCollection,
  FreshnessTag as DomainFreshnessTag,
  Specialization as DomainSpecialization,
} from '../src/types/job';

const prisma = new PrismaClient();

const SPECIALIZATION_MAP: Record<DomainSpecialization, Specialization> = {
  frontend: Specialization.frontend,
  backend: Specialization.backend,
  fullstack: Specialization.fullstack,
  'data-ai': Specialization.data_ai,
  'qa-testing': Specialization.qa_testing,
  'devops-cloud': Specialization.devops_cloud,
  'ui-ux-design': Specialization.ui_ux_design,
};

const FRESHNESS_MAP: Record<DomainFreshnessTag, FreshnessTag> = {
  '24h': FreshnessTag.h24,
  '3d': FreshnessTag.d3,
  '7d': FreshnessTag.d7,
  '30d': FreshnessTag.d30,
  older: FreshnessTag.older,
};

const COLLECTION_TYPE_MAP: Record<DomainCollection['type'], CollectionType> = {
  region: CollectionType.region,
  'tech-stack': CollectionType.tech_stack,
  'role-track': CollectionType.role_track,
};

async function main() {
  console.log('Seeding HireHunt PostgreSQL database...');

  // 1. Seed 200 mock jobs idempotently
  for (const job of MOCK_JOBS) {
    const data = {
      slug: job.slug,
      title: job.title,
      company: job.company,
      companyType: job.companyType,
      location: job.location,
      workMode: job.workMode,
      experienceLevel: job.experienceLevel,
      specialization: job.specialization.map((s) => SPECIALIZATION_MAP[s]),
      techStack: job.techStack,
      postedAt: new Date(job.postedAt),
      freshnessTag: FRESHNESS_MAP[job.freshnessTag],
      ghostRiskScore: job.ghostRiskScore,
      ghostRiskLevel: job.ghostRiskLevel,
      sourceBoard: job.sourceBoard,
      applyUrl: job.applyUrl,
      description: job.description,
      requirements: job.requirements,
      highlights: job.highlights,
      salaryMin: job.salaryRange?.min ?? null,
      salaryMax: job.salaryRange?.max ?? null,
      salaryCurrency: job.salaryRange?.currency ?? 'INR',
      isRemoteIndia: Boolean(job.isRemoteIndia),
      isActive: true,
    };

    await prisma.job.upsert({
      where: { id: job.id },
      update: data,
      create: {
        id: job.id,
        ...data,
      },
    });
  }

  // 2. Seed curated collections
  const collections = getCollections();
  for (const coll of collections) {
    const data = {
      slug: coll.slug,
      title: coll.title,
      description: coll.description,
      icon: coll.icon,
      type: COLLECTION_TYPE_MAP[coll.type],
      jobCount: coll.jobCount,
      filters: coll.filters as Prisma.InputJsonValue,
      isCurated: true,
    };

    await prisma.collection.upsert({
      where: { slug: coll.slug },
      update: data,
      create: {
        id: coll.id,
        ...data,
      },
    });
  }

  // 3. Seed demo user + profile + sample applications
  const demoPasswordHash = await bcrypt.hash('HireHuntDemo123!', 10);
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@hirehunt.dev' },
    update: {
      name: 'Aarav Sharma',
      passwordHash: demoPasswordHash,
    },
    create: {
      email: 'demo@hirehunt.dev',
      name: 'Aarav Sharma',
      passwordHash: demoPasswordHash,
    },
  });

  await prisma.userProfile.upsert({
    where: { userId: demoUser.id },
    update: {
      headline: 'Full-Stack Developer | Next.js, TypeScript & PostgreSQL',
      skills: ['TypeScript', 'React', 'Next.js', 'Node.js', 'PostgreSQL', 'Docker'],
      experience: 'Fresher (0-1 yrs)',
      preferredLocations: ['Bengaluru', 'Remote India'],
      preferredWorkModes: ['remote', 'hybrid'],
    },
    create: {
      userId: demoUser.id,
      headline: 'Full-Stack Developer | Next.js, TypeScript & PostgreSQL',
      skills: ['TypeScript', 'React', 'Next.js', 'Node.js', 'PostgreSQL', 'Docker'],
      experience: 'Fresher (0-1 yrs)',
      preferredLocations: ['Bengaluru', 'Remote India'],
      preferredWorkModes: ['remote', 'hybrid'],
    },
  });

  const sampleJobs = MOCK_JOBS.slice(0, 3);
  const sampleStatuses = ['saved', 'applied', 'interview'] as const;
  for (let i = 0; i < sampleJobs.length; i++) {
    const job = sampleJobs[i];
    await prisma.application.upsert({
      where: {
        userId_jobId: {
          userId: demoUser.id,
          jobId: job.id,
        },
      },
      update: {
        jobRefId: job.id,
        jobSlug: job.slug,
        jobTitle: job.title,
        company: job.company,
        status: sampleStatuses[i],
      },
      create: {
        userId: demoUser.id,
        jobId: job.id,
        jobRefId: job.id,
        jobSlug: job.slug,
        jobTitle: job.title,
        company: job.company,
        status: sampleStatuses[i],
        notes: `Sample tracked role at ${job.company}`,
      },
    });
  }

  const [jobCount, collectionCount, appCount] = await Promise.all([
    prisma.job.count(),
    prisma.collection.count(),
    prisma.application.count(),
  ]);

  console.log(
    `Seed complete: ${jobCount} jobs, ${collectionCount} collections, ${appCount} applications (demo user: demo@hirehunt.dev).`
  );
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
