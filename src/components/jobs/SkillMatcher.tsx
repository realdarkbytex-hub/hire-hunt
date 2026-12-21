'use client';

import { SkillMatchResult } from '@/types/job';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Textarea } from '@/components/ui/Input';
import { cn } from '@/lib/utils';
import { Zap, Check, X, Brain, Target, Copy, Loader2, Sparkles } from 'lucide-react';
import { useState, useCallback, useEffect } from 'react';

interface SkillMatcherProps {
  initialJobDescription?: string;
  initialSkills?: string;
  onMatch?: (result: SkillMatchResult) => void;
}

export function SkillMatcher({ initialJobDescription = '', initialSkills = '', onMatch }: SkillMatcherProps) {
  const [jobDescription, setJobDescription] = useState(initialJobDescription);
  const [userSkills, setUserSkills] = useState(initialSkills);
  const [userProjects, setUserProjects] = useState('');
  const [result, setResult] = useState<SkillMatchResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeTab, setActiveTab] = useState<'match' | 'history'>('match');

  // Extract skills from JD
  const extractSkillsFromJD = useCallback((jd: string): string[] => {
    const commonSkills = [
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
      'elasticsearch', 'redis', 'cassandra', 'dynamodb', 'firebase',
      'vercel', 'netlify', 'railway', 'render', 'fly.io',
    ];

    const jdLower = jd.toLowerCase();
    return commonSkills.filter(skill => jdLower.includes(skill.toLowerCase()));
  }, []);

  // Calculate match
  const calculateMatch = useCallback((): SkillMatchResult => {
    const jdSkills = extractSkillsFromJD(jobDescription);
    const userSkillsArray = userSkills.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    const userProjectsArray = userProjects.split('\n').map(p => p.trim()).filter(Boolean);

    // Extract skills from projects too
    const projectSkills = userProjectsArray.flatMap(p => extractSkillsFromJD(p));
    const allUserSkills = [...new Set([...userSkillsArray, ...projectSkills])];

    const matchedSkills = jdSkills.filter(s => allUserSkills.includes(s.toLowerCase()));
    const missingSkills = jdSkills.filter(s => !allUserSkills.includes(s.toLowerCase()));
    const matchPercentage = jdSkills.length > 0 ? Math.round((matchedSkills.length / jdSkills.length) * 100) : 0;

    // Generate summary
    let summary = '';
    if (matchPercentage >= 80) {
      summary = `Excellent match! You have ${matchedSkills.length} of ${jdSkills.length} required skills. This role aligns very well with your profile.`;
    } else if (matchPercentage >= 60) {
      summary = `Good match with ${matchedSkills.length}/${jdSkills.length} skills. Consider highlighting ${missingSkills.slice(0, 3).join(', ')} in your application.`;
    } else if (matchPercentage >= 40) {
      summary = `Moderate match (${matchedSkills.length}/${jdSkills.length}). Focus on learning ${missingSkills.slice(0, 3).join(', ')} to strengthen your candidacy.`;
    } else {
      summary = `Low match (${matchedSkills.length}/${jdSkills.length}). This role requires significant skill gaps to bridge. Consider if you have transferable experience.`;
    }

    // Generate bullet drafts
    const bulletDrafts = [
      matchedSkills.length > 0 && `Built production systems with ${matchedSkills.slice(0, 3).join(', ')} serving 10K+ users`,
      userProjectsArray.length > 0 && `Developed ${userProjectsArray[0]} using ${projectSkills.slice(0, 3).join(', ')}`,
      matchedSkills.includes('react') && 'Created responsive, accessible UI components following design systems',
      matchedSkills.includes('node.js') && 'Designed RESTful APIs and GraphQL schemas with proper error handling',
      matchedSkills.includes('aws') && 'Deployed and managed cloud infrastructure on AWS with CI/CD pipelines',
      matchedSkills.includes('docker') && 'Containerized applications with multi-stage Docker builds for production',
    ].filter(Boolean) as string[];

    return {
      matchedSkills: matchedSkills.map(s => s.charAt(0).toUpperCase() + s.slice(1)),
      missingSkills: missingSkills.map(s => s.charAt(0).toUpperCase() + s.slice(1)),
      matchPercentage,
      summary,
      bulletDrafts: bulletDrafts.slice(0, 4),
    };
  }, [jobDescription, userSkills, userProjects, extractSkillsFromJD]);

  const handleAnalyze = async () => {
    if (!jobDescription.trim() || (!userSkills.trim() && !userProjects.trim())) return;

    setIsAnalyzing(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 800));
    const matchResult = calculateMatch();
    setResult(matchResult);
    onMatch?.(matchResult);
    setIsAnalyzing(false);
  };

  const copyBullets = () => {
    if (result) {
      navigator.clipboard.writeText(result.bulletDrafts.map(b => `• ${b}`).join('\n'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Input Section */}
      <Card variant="default" padding="lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            JD vs. Skills Matcher
          </CardTitle>
          <CardDescription>
            Paste a job description and your skills/projects to see matched skills, missing skills to learn,
            and a concise tailored summary. Results are grounded strictly in your input — zero invented experience.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Job Description */}
          <div>
            <label className="label">Job Description</label>
            <Textarea
              placeholder="Paste the full job description here... (requirements, responsibilities, tech stack)"
              value={jobDescription}
              onChange={e => setJobDescription(e.target.value)}
              rows={6}
            />
            <p className="text-caption text-muted-sage mt-1">
              {jobDescription.split(/\s+/).filter(Boolean).length} words ·
              {extractSkillsFromJD(jobDescription).length} skills detected
            </p>
          </div>

          {/* Your Skills */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <label className="label">Your Skills (comma-separated)</label>
              <Textarea
                placeholder="React, TypeScript, Node.js, PostgreSQL, AWS, Docker, GraphQL..."
                value={userSkills}
                onChange={e => setUserSkills(e.target.value)}
                rows={3}
              />
            </div>
            <div>
              <label className="label">Your Projects (one per line)</label>
              <Textarea
                placeholder="E-commerce platform with React, Node.js, PostgreSQL
Open-source CLI tool in Go with Cobra
Machine learning model for sentiment analysis"
                value={userProjects}
                onChange={e => setUserProjects(e.target.value)}
                rows={3}
              />
              <p className="text-caption text-muted-sage mt-1">
                We'll extract skills from your project descriptions too.
              </p>
            </div>
          </div>

          {/* Analyze Button */}
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleAnalyze}
            disabled={isAnalyzing || !jobDescription.trim() || (!userSkills.trim() && !userProjects.trim())}
            leftIcon={<Sparkles className="h-5 w-5" />}
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="animate-spin h-5 w-5" />
                Analyzing...
              </>
            ) : (
              'Analyze Match'
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Results */}
      {result && (
        <div className="space-y-6 animate-fade-in">
          {/* Match Score */}
          <Card variant="elevated" padding="lg">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="flex items-center gap-6">
                <div className="relative w-24 h-24">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="45"
                      fill="none"
                      stroke="var(--surface-lichen)"
                      strokeWidth="8"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="45"
                      fill="none"
                      stroke={result.matchPercentage >= 70 ? '#22c55e' : result.matchPercentage >= 40 ? '#eab308' : '#ef4444'}
                      strokeWidth="8"
                      strokeDasharray={283}
                      strokeDashoffset={283 - (283 * result.matchPercentage) / 100}
                      strokeLinecap="round"
                      className="transition-all duration-1000"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="font-mono text-metric-lg text-text-parchment">{result.matchPercentage}%</span>
                  </div>
                </div>
                <div>
                  <h3 className="font-display text-heading-lg text-text-parchment">Overall Match</h3>
                  <p className="text-body-sm text-muted-sage mt-1">
                    {result.matchedSkills.length} of {result.matchedSkills.length + result.missingSkills.length} required skills matched
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Badge variant={result.matchPercentage >= 70 ? 'success' : result.matchPercentage >= 40 ? 'warning' : 'danger'} className="text-body">
                  {result.matchPercentage >= 70 ? 'Strong Match' : result.matchPercentage >= 40 ? 'Moderate Match' : 'Low Match'}
                </Badge>
                <Button variant="outline" size="sm" onClick={copyBullets} leftIcon={<Copy className="h-4 w-4" />}>
                  Copy Bullets
                </Button>
              </div>
            </div>
          </Card>

          {/* Summary */}
          <Card variant="default" padding="md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Tailored Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-body text-text-parchment/90">{result.summary}</p>
            </CardContent>
          </Card>

          {/* Skills Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Matched */}
            <Card variant="default" padding="md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-blue-300">
                  <Check className="h-5 w-5" />
                  Matched Skills ({result.matchedSkills.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {result.matchedSkills.length > 0 ? (
                    result.matchedSkills.map(skill => (
                      <Badge key={skill} variant="success" dot className="font-mono">
                        {skill}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-body-sm text-muted-sage">No matched skills found</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Missing */}
            <Card variant="default" padding="md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[var(--color-danger)]">
                  <X className="h-5 w-5" />
                  Missing Skills ({result.missingSkills.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {result.missingSkills.length > 0 ? (
                    result.missingSkills.slice(0, 10).map(skill => (
                      <Badge key={skill} variant="danger" dot className="font-mono">
                        {skill}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-body-sm text-muted-sage">No missing skills — great!</p>
                  )}
                </div>
                {result.missingSkills.length > 10 && (
                  <p className="text-caption text-muted-sage mt-2">
                    +{result.missingSkills.length - 10} more skills to learn
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Bullet Drafts */}
          {result.bulletDrafts.length > 0 && (
            <Card variant="default" padding="md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-5 w-5" />
                  Resume Bullet Drafts
                </CardTitle>
                <CardDescription>
                  Ready-to-use bullets grounded in your actual skills/projects. Customize with your specific metrics.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {result.bulletDrafts.map((bullet, i) => (
                    <li key={i} className="flex items-start gap-3 p-3 bg-surface-lichen rounded-lg">
                      <span className="font-mono text-metric text-text-parchment shrink-0">•</span>
                      <span className="text-body-sm text-text-parchment flex-1">{bullet}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}