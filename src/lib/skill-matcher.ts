import type { SkillMatchResult } from '@/types/job';

/**
 * Skill matching grounded strictly in text the user supplied.
 * Bullet drafts are the user's own project lines verbatim, or an explicit
 * [placeholder] template — never invented experience, users, or metrics.
 */

const COMMON_SKILLS = [
  'react', 'typescript', 'javascript', 'node.js', 'python', 'sql', 'postgresql',
  'mongodb', 'aws', 'docker', 'kubernetes', 'graphql', 'rest api', 'next.js',
  'vue.js', 'angular', 'express', 'fastapi', 'django', 'spring boot', 'go',
  'java', 'c#', '.net', 'redis', 'kafka', 'rabbitmq', 'git', 'ci/cd',
  'jest', 'cypress', 'playwright', 'tailwind css', 'styled components',
  'figma', 'sketch', 'adobe xd', 'notion', 'jira', 'linear',
  'html', 'css', 'sass', 'less', 'webpack', 'vite', 'esbuild',
  'redux', 'zustand', 'react query', 'swr', 'apollo', 'relay',
  'prisma', 'typeorm', 'sequelize', 'mongoose', 'sqlalchemy',
  'pytest', 'junit', 'testing library', 'vitest', 'storybook',
  'terraform', 'ansible', 'prometheus', 'grafana', 'datadog',
  'elasticsearch', 'cassandra', 'dynamodb', 'firebase',
  'vercel', 'netlify', 'railway', 'render', 'fly.io',
];

/** Spellings users/sources write that mean a canonical skill above. */
const SKILL_ALIASES: Record<string, string> = {
  reactjs: 'react',
  'react.js': 'react',
  nodejs: 'node.js',
  node: 'node.js',
  nextjs: 'next.js',
  vuejs: 'vue.js',
  vue: 'vue.js',
  tailwind: 'tailwind css',
  postgres: 'postgresql',
  golang: 'go',
  'rest apis': 'rest api',
  'restful api': 'rest api',
  'restful apis': 'rest api',
};

export function normalizeSkill(raw: string): string {
  const clean = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  return SKILL_ALIASES[clean] ?? clean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Whole-token match, so "go" does not fire inside "going" and "java"
 * does not fire inside "javascript".
 */
function mentionsSkill(textLower: string, skill: string): boolean {
  const pattern = new RegExp(
    `(?<![a-z0-9+#.])${escapeRegExp(skill)}(?![a-z0-9+#])`,
    'i',
  );
  return pattern.test(textLower);
}

export function extractSkillsFromText(text: string): string[] {
  const lower = ` ${text.toLowerCase()} `;
  const found = new Set<string>();
  for (const skill of COMMON_SKILLS) {
    if (mentionsSkill(lower, skill)) found.add(skill);
  }
  for (const [alias, canonical] of Object.entries(SKILL_ALIASES)) {
    if (mentionsSkill(lower, alias)) found.add(canonical);
  }
  // Stable order: the canonical list order, not discovery order.
  return COMMON_SKILLS.filter((s) => found.has(s));
}

function displaySkill(skill: string): string {
  return skill.charAt(0).toUpperCase() + skill.slice(1);
}

export function buildSkillMatch(input: {
  jobDescription: string;
  userSkills: string;
  userProjects: string;
}): SkillMatchResult {
  const jdSkills = extractSkillsFromText(input.jobDescription);
  const declaredSkills = input.userSkills
    .split(',')
    .map(normalizeSkill)
    .filter(Boolean);
  const projectLines = input.userProjects
    .split('\n')
    .map((p) => p.trim())
    .filter(Boolean);
  const projectSkills = projectLines.flatMap((p) => extractSkillsFromText(p));
  const allUserSkills = new Set([...declaredSkills, ...projectSkills]);

  const matched = jdSkills.filter((s) => allUserSkills.has(s));
  const missing = jdSkills.filter((s) => !allUserSkills.has(s));
  const matchPercentage = jdSkills.length > 0
    ? Math.round((matched.length / jdSkills.length) * 100)
    : 0;

  let summary: string;
  if (jdSkills.length === 0) {
    summary = 'No recognised skills were detected in this job description, so no match score can be computed from it.';
  } else if (matchPercentage >= 80) {
    summary = `Strong overlap on detected skills: ${matched.length} of ${jdSkills.length} skills named in the description also appear in your skills/projects.`;
  } else if (matchPercentage >= 40) {
    summary = `${matched.length} of ${jdSkills.length} detected skills match. Highlight ${matched.slice(0, 3).map(displaySkill).join(', ') || 'your closest experience'}; ${missing.slice(0, 3).map(displaySkill).join(', ')} ${missing.length === 1 ? 'is' : 'are'} not in your input.`;
  } else {
    summary = `Low overlap on detected skills (${matched.length} of ${jdSkills.length}). The description names ${missing.slice(0, 3).map(displaySkill).join(', ')} that do not appear in your skills/projects.`;
  }

  // Honest bullets only: the user's project lines unchanged, or one
  // explicit placeholder template when they gave skills but no projects.
  const bulletDrafts = projectLines.length > 0
    ? projectLines.slice(0, 4)
    : matched.length > 0
      ? [`[Your project] using ${matched.slice(0, 3).map(displaySkill).join(', ')} — add what you built and a result you can verify`]
      : [];

  return {
    matchedSkills: matched.map(displaySkill),
    missingSkills: missing.map(displaySkill),
    matchPercentage,
    summary,
    bulletDrafts,
  };
}
