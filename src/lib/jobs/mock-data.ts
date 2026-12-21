/**
 * Hire Hunt - Rich Mock Dataset
 * Realistic Indian & remote tech/entry-level roles
 */

import { Job, Specialization, ExperienceLevel, WorkMode, FreshnessTag, GhostRiskLevel, JobFilters } from '@/types/job';

const COMPANIES = [
  { name: 'Zerodha', type: 'product' as const, location: 'Bengaluru' },
  { name: 'Razorpay', type: 'product' as const, location: 'Bengaluru' },
  { name: 'CRED', type: 'product' as const, location: 'Bengaluru' },
  { name: 'PhonePe', type: 'product' as const, location: 'Bengaluru' },
  { name: 'Swiggy', type: 'product' as const, location: 'Bengaluru' },
  { name: 'Meesho', type: 'product' as const, location: 'Bengaluru' },
  { name: 'Freshworks', type: 'product' as const, location: 'Chennai' },
  { name: 'Chargebee', type: 'product' as const, location: 'Chennai' },
  { name: 'Postman', type: 'product' as const, location: 'Bengaluru' },
  { name: 'BrowserStack', type: 'product' as const, location: 'Mumbai' },
  { name: 'HackerRank', type: 'product' as const, location: 'Bengaluru' },
  { name: 'Tata 1mg', type: 'product' as const, location: 'Gurugram' },
  { name: 'Unacademy', type: 'product' as const, location: 'Bengaluru' },
  { name: 'PhysicsWallah', type: 'product' as const, location: 'Noida' },
  { name: 'Zepto', type: 'startup' as const, location: 'Mumbai' },
  { name: 'Blinkit', type: 'startup' as const, location: 'Delhi NCR' },
  { name: 'Urban Company', type: 'product' as const, location: 'Gurugram' },
  { name: 'Lenskart', type: 'product' as const, location: 'Gurugram' },
  { name: 'Mamaearth', type: 'startup' as const, location: 'Gurugram' },
  { name: 'boAt', type: 'startup' as const, location: 'Delhi NCR' },
  { name: 'TCS', type: 'enterprise' as const, location: 'Mumbai' },
  { name: 'Infosys', type: 'enterprise' as const, location: 'Bengaluru' },
  { name: 'Wipro', type: 'enterprise' as const, location: 'Bengaluru' },
  { name: 'HCL Tech', type: 'enterprise' as const, location: 'Noida' },
  { name: 'Tech Mahindra', type: 'enterprise' as const, location: 'Pune' },
  { name: 'Accenture', type: 'service' as const, location: 'Bengaluru' },
  { name: 'Capgemini', type: 'service' as const, location: 'Pune' },
  { name: 'Cognizant', type: 'service' as const, location: 'Chennai' },
  { name: 'LTIMindtree', type: 'service' as const, location: 'Mumbai' },
  { name: 'Persistent Systems', type: 'service' as const, location: 'Pune' },
  { name: 'Zoho', type: 'product' as const, location: 'Chennai' },
  { name: 'Kissflow', type: 'product' as const, location: 'Chennai' },
  { name: 'Whatfix', type: 'product' as const, location: 'Bengaluru' },
  { name: 'Hasura', type: 'startup' as const, location: 'Bengaluru' },
  { name: 'Supabase', type: 'startup' as const, location: 'Remote' },
  { name: 'Vercel', type: 'product' as const, location: 'Remote' },
  { name: 'Netlify', type: 'product' as const, location: 'Remote' },
  { name: 'Linear', type: 'startup' as const, location: 'Remote' },
  { name: 'Notion', type: 'product' as const, location: 'Remote' },
  { name: 'Figma', type: 'product' as const, location: 'Remote' },
  { name: 'Stripe', type: 'product' as const, location: 'Remote' },
  { name: 'GitHub', type: 'product' as const, location: 'Remote' },
  { name: 'GitLab', type: 'product' as const, location: 'Remote' },
];

const JOB_TEMPLATES = [
  // Frontend
  {
    title: 'Frontend Engineer',
    specialization: ['frontend'] as Specialization[],
    techStack: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'GraphQL'],
    experienceLevel: 'fresher' as ExperienceLevel,
    baseDescription: 'Build beautiful, performant user interfaces for our core product. Work closely with design and backend teams to ship features that delight millions of users.',
    baseRequirements: [
      'Strong proficiency in React and TypeScript',
      'Experience with modern CSS (Tailwind, CSS Modules)',
      'Understanding of web performance optimization',
      'Familiarity with state management (Zustand, Redux, React Query)',
      'Git and CI/CD workflows',
    ],
  },
  {
    title: 'Frontend Intern',
    specialization: ['frontend'] as Specialization[],
    techStack: ['React', 'JavaScript', 'HTML/CSS', 'Git'],
    experienceLevel: 'internship' as ExperienceLevel,
    baseDescription: 'Learn and contribute to our frontend codebase under mentorship. Great opportunity to work on real production features.',
    baseRequirements: [
      'Basic knowledge of React and JavaScript',
      'HTML/CSS fundamentals',
      'Eagerness to learn and grow',
      'Some personal projects or coursework',
    ],
  },
  // Backend
  {
    title: 'Backend Engineer',
    specialization: ['backend'] as Specialization[],
    techStack: ['Node.js', 'TypeScript', 'PostgreSQL', 'Redis', 'Docker', 'AWS'],
    experienceLevel: 'fresher' as ExperienceLevel,
    baseDescription: 'Design and build scalable APIs and microservices. Work on high-throughput systems handling millions of requests daily.',
    baseRequirements: [
      'Strong Node.js/TypeScript or Go/Python skills',
      'Database design (PostgreSQL, MongoDB)',
      'Caching strategies (Redis)',
      'Container orchestration (Docker, Kubernetes basics)',
      'API design (REST, GraphQL)',
    ],
  },
  {
    title: 'Backend Intern',
    specialization: ['backend'] as Specialization[],
    techStack: ['Python', 'FastAPI', 'PostgreSQL', 'Docker'],
    experienceLevel: 'internship' as ExperienceLevel,
    baseDescription: 'Build and maintain backend services. Learn from senior engineers working on distributed systems.',
    baseRequirements: [
      'Python fundamentals',
      'Basic SQL and database concepts',
      'Understanding of REST APIs',
      'Willingness to learn new technologies',
    ],
  },
  // Full Stack
  {
    title: 'Full Stack Engineer',
    specialization: ['fullstack'] as Specialization[],
    techStack: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'AWS', 'Docker'],
    experienceLevel: 'junior' as ExperienceLevel,
    baseDescription: 'Own features end-to-end from database to UI. Collaborate across the stack to deliver complete product experiences.',
    baseRequirements: [
      'Full stack development experience',
      'React + Node.js/TypeScript proficiency',
      'Database design and optimization',
      'Cloud services (AWS/GCP)',
      'Testing and deployment pipelines',
    ],
  },
  // Data & AI
  {
    title: 'Data Engineer',
    specialization: ['data-ai'] as Specialization[],
    techStack: ['Python', 'SQL', 'Spark', 'Airflow', 'AWS', 'Kafka'],
    experienceLevel: 'fresher' as ExperienceLevel,
    baseDescription: 'Build and maintain data pipelines that power analytics and ML across the organization.',
    baseRequirements: [
      'Strong Python and SQL',
      'Data pipeline concepts (ETL/ELT)',
      'Cloud data warehouses (Snowflake, BigQuery, Redshift)',
      'Streaming platforms (Kafka, Kinesis)',
      'Orchestration tools (Airflow, Prefect)',
    ],
  },
  {
    title: 'ML Engineer Intern',
    specialization: ['data-ai'] as Specialization[],
    techStack: ['Python', 'PyTorch', 'TensorFlow', 'MLOps', 'Docker'],
    experienceLevel: 'internship' as ExperienceLevel,
    baseDescription: 'Research and productionize ML models. Work on recommendation systems, NLP, or computer vision projects.',
    baseRequirements: [
      'ML fundamentals and deep learning',
      'PyTorch or TensorFlow experience',
      'Data preprocessing and feature engineering',
      'Model deployment basics',
      'Strong mathematical foundation',
    ],
  },
  // QA/Testing
  {
    title: 'QA Engineer',
    specialization: ['qa-testing'] as Specialization[],
    techStack: ['Cypress', 'Playwright', 'Jest', 'TypeScript', 'CI/CD'],
    experienceLevel: 'fresher' as ExperienceLevel,
    baseDescription: 'Ensure product quality through automated testing. Build testing frameworks and improve release confidence.',
    baseRequirements: [
      'Test automation frameworks (Cypress, Playwright)',
      'Unit/Integration testing (Jest, Vitest)',
      'CI/CD integration',
      'Bug tracking and reporting',
      'Basic programming skills',
    ],
  },
  // DevOps/Cloud
  {
    title: 'DevOps Engineer',
    specialization: ['devops-cloud'] as Specialization[],
    techStack: ['AWS', 'Kubernetes', 'Terraform', 'Docker', 'Prometheus', 'Grafana'],
    experienceLevel: 'junior' as ExperienceLevel,
    baseDescription: 'Build and maintain cloud infrastructure. Implement CI/CD pipelines and observability for microservices.',
    baseRequirements: [
      'Cloud provider expertise (AWS/GCP/Azure)',
      'Container orchestration (Kubernetes)',
      'Infrastructure as Code (Terraform)',
      'Monitoring and observability',
      'Scripting (Bash, Python)',
    ],
  },
  // UI/UX Design
  {
    title: 'Product Designer',
    specialization: ['ui-ux-design'] as Specialization[],
    techStack: ['Figma', 'Prototyping', 'Design Systems', 'User Research'],
    experienceLevel: 'fresher' as ExperienceLevel,
    baseDescription: 'Design intuitive user experiences for complex products. Collaborate with PMs and engineers from concept to launch.',
    baseRequirements: [
      'Strong portfolio showcasing product design',
      'Figma expertise',
      'Design system experience',
      'User research methodologies',
      'Prototyping and interaction design',
    ],
  },
];

const LOCATIONS = [
  'Bengaluru', 'Mumbai', 'Delhi NCR', 'Gurugram', 'Noida', 'Hyderabad', 'Pune', 'Chennai',
  'Kolkata', 'Ahmedabad', 'Remote India', 'Remote Global',
];

const SOURCE_BOARDS = [
  'Company Career Page', 'LinkedIn', 'Wellfound (AngelList)', 'Cutshort', 'Internshala',
  'Naukri', 'Indeed', 'Glassdoor', 'GitHub Jobs', 'Stack Overflow Jobs',
];

// Deterministic slug generation using a simple hash
function generateSlug(title: string, company: string, index: number): string {
  const base = `${company.toLowerCase().replace(/\s+/g, '-')}-${title.toLowerCase().replace(/\s+/g, '-')}`;
  // Use index to create a deterministic suffix
  const suffix = index.toString(36).padStart(6, '0');
  return `${base}-${suffix}`;
}

// Deterministic seeded PRNG (mulberry32) so catalog & counts are identical across all requests/lambdas
function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIXED_ANCHOR_MS = Date.parse('2026-12-21T12:00:00.000Z');

function seededDateWithin(rng: () => number, days: number): string {
  const past = new Date(FIXED_ANCHOR_MS - rng() * days * 24 * 60 * 60 * 1000);
  return past.toISOString();
}

function calculateFreshnessTag(postedAt: string): FreshnessTag {
  const hoursDiff = (FIXED_ANCHOR_MS - new Date(postedAt).getTime()) / (1000 * 60 * 60);
  if (hoursDiff <= 24) return '24h';
  if (hoursDiff <= 72) return '3d';
  if (hoursDiff <= 168) return '7d';
  if (hoursDiff <= 720) return '30d';
  return 'older';
}

function calculateGhostRisk(freshnessTag: FreshnessTag, sourceBoard: string, rng: () => number): { score: number; level: GhostRiskLevel } {
  const baseScore = freshnessTag === '24h' ? 10 : freshnessTag === '3d' ? 25 : freshnessTag === '7d' ? 45 : freshnessTag === '30d' ? 70 : 90;
  const sourceBonus = SOURCE_BOARDS.indexOf(sourceBoard) < 3 ? -10 : 0; // Direct career pages more trusted
  const score = Math.max(0, Math.min(100, baseScore + sourceBonus + Math.floor(rng() * 15)));

  let level: GhostRiskLevel = 'verified';
  if (score > 60) level = 'stale';
  else if (score > 30) level = 'likely';

  return { score, level };
}

export function generateMockJobs(count: number = 150): Job[] {
  const rng = createSeededRng(20261221);
  const jobs: Job[] = [];

  for (let i = 0; i < count; i++) {
    const template = JOB_TEMPLATES[Math.floor(rng() * JOB_TEMPLATES.length)];
    const company = COMPANIES[Math.floor(rng() * COMPANIES.length)];
    const location = company.location === 'Remote' ? 'Remote India' :
      (rng() > 0.3 ? company.location : LOCATIONS[Math.floor(rng() * LOCATIONS.length)]);
    const workMode = location.includes('Remote') ? 'remote' :
      (rng() > 0.6 ? 'hybrid' : 'onsite') as WorkMode;
    const postedAt = seededDateWithin(rng, 45);
    const freshnessTag = calculateFreshnessTag(postedAt);
    const sourceBoard = SOURCE_BOARDS[Math.floor(rng() * SOURCE_BOARDS.length)];
    const { score: ghostRiskScore, level: ghostRiskLevel } = calculateGhostRisk(freshnessTag, sourceBoard, rng);
    const slug = generateSlug(template.title, company.name, i);

    // Add some variation to tech stack without duplicating existing entries
    const techSet = new Set(template.techStack);
    if (rng() > 0.5) {
      techSet.add('Git');
      techSet.add('CI/CD');
    }
    if (rng() > 0.7) techSet.add('Docker');
    const techStack = Array.from(techSet);

    jobs.push({
      id: `job-${i + 1}`,
      slug,
      title: template.title,
      company: company.name,
      companyType: company.type,
      location,
      workMode,
      experienceLevel: template.experienceLevel,
      specialization: template.specialization,
      techStack,
      postedAt,
      freshnessTag,
      ghostRiskScore,
      ghostRiskLevel,
      sourceBoard: 'Sample Catalog',
      // Do not fabricate fake employer /careers/<slug> URLs that 404.
      // Live API jobs supply their real posting URL via /api/public-jobs.
      applyUrl: '',
      description: template.baseDescription,
      requirements: template.baseRequirements,
      highlights: [
        'Competitive salary & equity',
        'Health insurance & wellness',
        'Learning & development budget',
        'Flexible work arrangements',
        'Modern tech stack',
      ],
      salaryRange: template.experienceLevel === 'internship' ? { min: 15000, max: 40000, currency: 'INR' } :
                   template.experienceLevel === 'fresher' ? { min: 800000, max: 1800000, currency: 'INR' } :
                   { min: 1500000, max: 3000000, currency: 'INR' },
      isRemoteIndia: location === 'Remote India',
    });
  }

  return jobs;
}

export const MOCK_JOBS = generateMockJobs(200);

export function getMockJobs(): Job[] {
  return MOCK_JOBS;
}

export function getJobBySlug(slug: string): Job | undefined {
  return MOCK_JOBS.find(job => job.slug === slug);
}

export function getJobsByCollection(collectionSlug: string): Job[] {
  const collections = getCollections();
  const collection = collections.find(c => c.slug === collectionSlug);
  if (!collection) return [];

  return MOCK_JOBS.filter(job => {
    if (collection.filters.specialization && !collection.filters.specialization!.some(s => job.specialization.includes(s))) return false;
    if (collection.filters.experienceLevel && !collection.filters.experienceLevel!.includes(job.experienceLevel)) return false;
    if (collection.filters.workMode && !collection.filters.workMode!.includes(job.workMode)) return false;
    if (collection.filters.location && !collection.filters.location!.some(l => job.location.includes(l))) return false;
    if (collection.filters.techStack && !collection.filters.techStack!.some(t => job.techStack.includes(t))) return false;
    return true;
  });
}

export function getCollections() {
  return [
    {
      id: 'coll-1',
      slug: 'remote-india',
      title: 'Remote India',
      description: 'Fully remote roles from Indian companies and global companies hiring in India',
      icon: 'globe',
      type: 'region' as const,
      jobCount: MOCK_JOBS.filter(j => j.isRemoteIndia).length,
      filters: { workMode: ['remote' as WorkMode], location: ['India'] } as JobFilters,
    },
    {
      id: 'coll-2',
      slug: 'bengaluru',
      title: 'Bengaluru',
      description: 'Silicon Valley of India - 5000+ tech companies',
      icon: 'map-pin',
      type: 'region' as const,
      jobCount: MOCK_JOBS.filter(j => j.location === 'Bengaluru').length,
      filters: { location: ['Bengaluru'] } as JobFilters,
    },
    {
      id: 'coll-3',
      slug: 'delhi-ncr',
      title: 'Delhi NCR / Noida',
      description: 'Growing tech hub with startups and enterprises',
      icon: 'map-pin',
      type: 'region' as const,
      jobCount: MOCK_JOBS.filter(j => j.location === 'Delhi NCR' || j.location === 'Noida' || j.location === 'Gurugram').length,
      filters: { location: ['Delhi NCR', 'Noida', 'Gurugram'] } as JobFilters,
    },
    {
      id: 'coll-4',
      slug: 'hyderabad',
      title: 'Hyderabad',
      description: 'HITEC City and Cyberabad tech corridor',
      icon: 'map-pin',
      type: 'region' as const,
      jobCount: MOCK_JOBS.filter(j => j.location === 'Hyderabad').length,
      filters: { location: ['Hyderabad'] } as JobFilters,
    },
    {
      id: 'coll-5',
      slug: 'pune',
      title: 'Pune',
      description: 'Auto, IT, and manufacturing tech hub',
      icon: 'map-pin',
      type: 'region' as const,
      jobCount: MOCK_JOBS.filter(j => j.location === 'Pune').length,
      filters: { location: ['Pune'] } as JobFilters,
    },
    {
      id: 'coll-6',
      slug: 'react',
      title: 'React',
      description: 'Frontend roles with React ecosystem',
      icon: 'code',
      type: 'tech-stack' as const,
      jobCount: MOCK_JOBS.filter(j => j.techStack.includes('React')).length,
      filters: { techStack: ['React'] } as JobFilters,
    },
    {
      id: 'coll-7',
      slug: 'nodejs',
      title: 'Node.js',
      description: 'Backend roles with Node.js runtime',
      icon: 'server',
      type: 'tech-stack' as const,
      jobCount: MOCK_JOBS.filter(j => j.techStack.includes('Node.js')).length,
      filters: { techStack: ['Node.js'] } as JobFilters,
    },
    {
      id: 'coll-8',
      slug: 'python',
      title: 'Python',
      description: 'Backend, Data, and ML roles with Python',
      icon: 'brain',
      type: 'tech-stack' as const,
      jobCount: MOCK_JOBS.filter(j => j.techStack.includes('Python')).length,
      filters: { techStack: ['Python'] } as JobFilters,
    },
    {
      id: 'coll-9',
      slug: 'typescript',
      title: 'TypeScript',
      description: 'Type-safe JavaScript across the stack',
      icon: 'code',
      type: 'tech-stack' as const,
      jobCount: MOCK_JOBS.filter(j => j.techStack.includes('TypeScript')).length,
      filters: { techStack: ['TypeScript'] } as JobFilters,
    },
    {
      id: 'coll-10',
      slug: 'sql',
      title: 'SQL',
      description: 'Database and data engineering roles',
      icon: 'database',
      type: 'tech-stack' as const,
      jobCount: MOCK_JOBS.filter(j => j.techStack.includes('SQL') || j.techStack.includes('PostgreSQL')).length,
      filters: { techStack: ['SQL', 'PostgreSQL'] } as JobFilters,
    },
    {
      id: 'coll-11',
      slug: 'cloud-devops',
      title: 'DevOps / Cloud',
      description: 'Infrastructure, CI/CD, and platform engineering roles',
      icon: 'cloud',
      type: 'role-track' as const,
      jobCount: MOCK_JOBS.filter(j => j.specialization.includes('devops-cloud')).length,
      filters: { specialization: ['devops-cloud' as Specialization] } as JobFilters,
    },
    {
      id: 'coll-12',
      slug: 'ai-data',
      title: 'Data & AI',
      description: 'Machine Learning, Data Engineering, Analytics',
      icon: 'brain',
      type: 'role-track' as const,
      jobCount: MOCK_JOBS.filter(j => j.specialization.includes('data-ai')).length,
      filters: { specialization: ['data-ai' as Specialization] } as JobFilters,
    },
    {
      id: 'coll-13',
      slug: 'fresher-internships',
      title: 'Fresher & Internships',
      description: 'Entry-level roles for students and fresh graduates',
      icon: 'graduation-cap',
      type: 'role-track' as const,
      jobCount: MOCK_JOBS.filter(j => j.experienceLevel === 'internship' || j.experienceLevel === 'fresher').length,
      filters: { experienceLevel: ['internship' as ExperienceLevel, 'fresher' as ExperienceLevel] } as JobFilters,
    },
  ];
}