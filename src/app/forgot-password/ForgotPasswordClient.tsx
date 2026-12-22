'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Logo } from '@/components/ui/Logo';

export function ForgotPasswordClient() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setIsSubmitting(true);
    const email = String(new FormData(event.currentTarget).get('email') || '').trim();
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        setErrorMessage(data.error || 'Request failed. Please try again.');
        return;
      }
      // Server message is deliberately generic (anti-enumeration) and does
      // not claim an email was sent when delivery is not configured.
      setInfoMessage(data.message || 'If an account with that email exists, a reset link will be sent.');
    } catch {
      setErrorMessage('Request failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--color-bg)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex justify-center" aria-label="HireHunt Home">
            <Logo size="lg" showText tone="light" />
          </Link>
          <h1 className="font-display text-[26px] font-bold text-[var(--color-ink)] pt-2">
            Forgot your password?
          </h1>
          <p className="text-[14px] text-[var(--color-ink-secondary)]">
            Enter the email you signed up with. Reset links expire in 1 hour and can be used once.
          </p>
        </div>

        <div className="rounded-[var(--radius-lg)] hh-glass-card p-6 space-y-5">
          {errorMessage && (
            <div role="alert" className="rounded-[8px] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--color-danger)] flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}
          {infoMessage && (
            <div role="status" className="rounded-[8px] border border-[#C8E2DC] bg-[var(--color-primary-soft)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--color-primary)] flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{infoMessage}</span>
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email address"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
            />
            <Button type="submit" variant="primary" fullWidth loading={isSubmitting}>
              Send reset link
            </Button>
          </form>
          <p className="text-[13px] text-[var(--color-ink-secondary)] text-center">
            Remembered it?{' '}
            <Link href="/sign-in" className="font-medium text-[var(--color-primary)] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
