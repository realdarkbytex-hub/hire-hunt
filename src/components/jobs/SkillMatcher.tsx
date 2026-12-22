'use client';

import { SkillMatchResult } from '@/types/job';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Textarea } from '@/components/ui/Input';
import { buildSkillMatch, extractSkillsFromText } from '@/lib/skill-matcher';
import { Zap, Check, X, Brain, Target, Copy, Loader2, Sparkles } from 'lucide-react';
import { useState } from 'react';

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

  // Quick-select from the tracker changes the JD after mount; follow it
  // instead of keeping the first (often empty) description forever.
  const [prevInitialJobDescription, setPrevInitialJobDescription] = useState(initialJobDescription);
  if (initialJobDescription !== prevInitialJobDescription) {
    setPrevInitialJobDescription(initialJobDescription);
    setJobDescription(initialJobDescription);
    setResult(null);
  }

  const handleAnalyze = async () => {
    if (!jobDescription.trim() || (!userSkills.trim() && !userProjects.trim())) return;

    setIsAnalyzing(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 800));
    const matchResult = buildSkillMatch({ jobDescription, userSkills, userProjects });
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
              {extractSkillsFromText(jobDescription).length} skills detected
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
                <CardTitle className="flex items-center gap-2 text-[var(--color-primary)]">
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
                  Your project lines, unchanged — or a [placeholder] template. Add only results you can verify; nothing here is invented for you.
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