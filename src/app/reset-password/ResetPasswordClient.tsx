'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';

const inputClass =
  'w-full min-h-[44px] bg-[var(--color-surface)] border border-[var(--color-border-strong)] text-[var(--color-ink)] placeholder:text-[var(--color-ink-secondary)] rounded-[10px] pl-3.5 pr-11 py-2.5 text-[16px] sm:text-[14px] focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-emerald-mid)]/40';

export function ResetPasswordClient() {
  const token = useSearchParams().get('token') ?? '';
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    const formData = new FormData(event.currentTarget);
    const password = String(formData.get('password') || '');
    const confirm = String(formData.get('confirmPassword') || '');
    if (password !== confirm) {
      setErrorMessage('Passwords do not match.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setErrorMessage(data.error || 'Unable to reset your password right now.');
        return;
      }
      setDone(true);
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
            Set a new password
          </h1>
          <p className="text-[14px] text-[var(--color-ink-secondary)]">
            At least 8 characters. This link can be used only once.
          </p>
        </div>

        <div className="rounded-[var(--radius-lg)] hh-glass-card p-6 space-y-5">
          {done ? (
            <>
              <div role="status" className="rounded-[8px] border border-[#C8E2DC] bg-[var(--color-primary-soft)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--color-primary)] flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>Password updated. Sign in with your new password.</span>
              </div>
              <Link href="/sign-in" className="block">
                <Button type="button" variant="primary" fullWidth>Sign in</Button>
              </Link>
            </>
          ) : !token ? (
            <>
              <div role="alert" className="rounded-[8px] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--color-danger)] flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>This reset link is invalid or has expired. Request a new one.</span>
              </div>
              <Link href="/forgot-password" className="block">
                <Button type="button" variant="primary" fullWidth>Request a new link</Button>
              </Link>
            </>
          ) : (
            <>
              {errorMessage && (
                <div role="alert" className="rounded-[8px] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--color-danger)] flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="reset-password" className="block text-[14px] font-medium text-[var(--color-ink)] mb-1.5">
                    New password
                  </label>
                  <div className="relative">
                    <input
                      id="reset-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      maxLength={128}
                      placeholder="At least 8 characters"
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-0 top-0 h-[44px] w-[44px] inline-flex items-center justify-center text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer"
                    >
                      {showPassword
                        ? <EyeOff className="h-4 w-4" aria-hidden="true" />
                        : <Eye className="h-4 w-4" aria-hidden="true" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label htmlFor="reset-confirm-password" className="block text-[14px] font-medium text-[var(--color-ink)] mb-1.5">
                    Confirm new password
                  </label>
                  <input
                    id="reset-confirm-password"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={128}
                    placeholder="Repeat your new password"
                    className={inputClass}
                  />
                </div>
                <Button type="submit" variant="primary" fullWidth loading={isSubmitting}>
                  Update password
                </Button>
              </form>
              <p className="text-[13px] text-[var(--color-ink-secondary)] text-center">
                Link expired?{' '}
                <Link href="/forgot-password" className="font-medium text-[var(--color-primary)] hover:underline">
                  Request a new one
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
