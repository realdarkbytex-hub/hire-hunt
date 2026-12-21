import {
  CollectionType,
  FreshnessTag,
  Prisma,
  PrismaClient,
  Specialization,
} from '@prisma/client';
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
  console.log('Seeding HireHunt PostgreSQL database (jobs & collections only)...');

  // 1. Seed jobs idempotently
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
      source: 'sample',
      isSample: true,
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

  // 2. Seed curated collections idempotently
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

  const [jobCount, collectionCount] = await Promise.all([
    prisma.job.count(),
    prisma.collection.count(),
  ]);

  console.log(`Seed complete: ${jobCount} jobs, ${collectionCount} collections (no demo user created).`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
