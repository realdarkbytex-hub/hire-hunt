'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Logo } from '@/components/ui/Logo';
import { oauthErrorMessage, safeCallbackUrl } from '@/lib/auth-errors';
import { GATE_COPY, type GateReason } from '@/lib/gate';

interface SignInClientProps {
  oauthEnabled: {
    google: boolean;
    github: boolean;
  };
}

export function SignInClient({ oauthEnabled }: SignInClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = safeCallbackUrl(searchParams.get('callbackUrl'));
  const reason = searchParams.get('reason') as GateReason | null;
  const gateCopy = reason && reason in GATE_COPY ? GATE_COPY[reason] : null;

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(() => oauthErrorMessage(searchParams.get('error')));
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get('email') || '').trim();
    const password = String(formData.get('password') || '');
    const name = String(formData.get('name') || '').trim();

    try {
      if (mode === 'signup') {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password }),
        });

        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) {
          setErrorMessage(data.error || 'Could not create your account. Please check your details.');
          return;
        }
      }

      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        if (mode === 'signup') {
          setMode('signin');
          setInfoMessage('Account created. Sign in with your email and password to continue.');
        } else {
          setErrorMessage('Invalid email or password. Please try again.');
        }
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      setErrorMessage('Authentication request failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOAuth = async (provider: 'google' | 'github') => {
    setErrorMessage(null);
    setInfoMessage(null);
    setIsSubmitting(true);
    try {
      const result = await signIn(provider, { callbackUrl, redirect: false });
      if (result?.error) {
        setErrorMessage(oauthErrorMessage(result.error));
        setIsSubmitting(false);
        return;
      }
      // redirect:false returns the provider URL; navigate to it ourselves.
      if (result?.url) {
        window.location.href = result.url;
        return;
      }
      setErrorMessage('Sign-in did not complete. Please try again.');
      setIsSubmitting(false);
    } catch {
      setErrorMessage('Sign-in request failed. Please try again.');
      setIsSubmitting(false);
    }
  };

  const hasAnyOAuth = oauthEnabled.google || oauthEnabled.github;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--color-bg)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex justify-center" aria-label="HireHunt Home">
            <Logo size="lg" showText tone="light" />
          </Link>
          <h1 className="font-display text-[26px] font-bold text-[var(--color-ink)] pt-2">
            {mode === 'signin' ? 'Sign in to HireHunt' : 'Create your free account'}
          </h1>
          <p className="text-[14px] text-[var(--color-ink-secondary)]">
            {gateCopy ?? (mode === 'signin'
              ? 'Apply, save, AI aur tracker ke liye sign in karo — ek click Google se.'
              : 'Save openings and track every application from saved to offer.')}
          </p>
        </div>

        <div className="rounded-[var(--radius-lg)] hh-glass-card p-6 space-y-5">
          {/* Mode Toggle */}
          <div
            className="grid grid-cols-2 rounded-[10px] bg-[var(--color-surface-muted)] p-1 border border-[var(--color-border)]"
            role="tablist"
            aria-label="Authentication mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => {
                setMode('signin');
                setErrorMessage(null);
                setInfoMessage(null);
              }}
              className={`min-h-[44px] rounded-[8px] text-[14px] font-medium transition-colors cursor-pointer ${
                mode === 'signin'
                  ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-[var(--shadow-sm)]'
                  : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                setErrorMessage(null);
                setInfoMessage(null);
              }}
              className={`min-h-[44px] rounded-[8px] text-[14px] font-medium transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-[var(--shadow-sm)]'
                  : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
              }`}
            >
              Create account
            </button>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-[8px] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--color-danger)] flex items-start gap-2"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="rounded-[8px] border border-[#C8E2DC] bg-[var(--color-primary-soft)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--color-primary)] flex items-start gap-2"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{infoMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <Input
                label="Full name"
                name="name"
                type="text"
                autoComplete="name"
                required
                placeholder="Aarav Sharma"
              />
            )}

            <Input
              label="Email address"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
            />

            <div>
              <label
                htmlFor="auth-password"
                className="block text-[14px] font-medium text-[var(--color-ink)] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  required
                  minLength={mode === 'signup' ? 8 : 1}
                  placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter your password'}
                  className="w-full min-h-[44px] bg-[var(--color-surface)] border border-[var(--color-border-strong)] text-[var(--color-ink)] placeholder:text-[var(--color-ink-secondary)] rounded-[10px] pl-3.5 pr-11 py-2.5 text-[16px] sm:text-[14px] focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-emerald-mid)]/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-0 top-0 h-[44px] w-[44px] inline-flex items-center justify-center text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {mode === 'signin' && (
              <p className="text-[13px] text-[var(--color-ink-secondary)]">
                <Link href="/forgot-password" className="font-medium text-[var(--color-primary)] hover:underline">
                  Forgot your password?
                </Link>
                {hasAnyOAuth
                  ? ' If you signed up with Google or GitHub, use that button below.'
                  : ''}
              </p>
            )}

            <Button type="submit" variant="primary" fullWidth loading={isSubmitting}>
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </Button>
          </form>

          {hasAnyOAuth && (
            <>
              <div className="relative flex items-center py-1">
                <div className="flex-1 border-t border-[var(--color-border)]" />
                <span className="px-3 text-[12px] text-[var(--color-ink-secondary)]">
                  or continue with
                </span>
                <div className="flex-1 border-t border-[var(--color-border)]" />
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {oauthEnabled.google && (
                  <Button
                    type="button"
                    variant="secondary"
                    fullWidth
                    disabled={isSubmitting}
                    onClick={() => handleOAuth('google')}
                  >
                    Continue with Google
                  </Button>
                )}
                {oauthEnabled.github && (
                  <Button
                    type="button"
                    variant="secondary"
                    fullWidth
                    disabled={isSubmitting}
                    onClick={() => handleOAuth('github')}
                  >
                    Continue with GitHub
                  </Button>
                )}
              </div>
            </>
          )}
        </div>

        <p className="text-[12px] text-[var(--color-ink-secondary)] text-center flex items-center justify-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
          <span>HireHunt is free for candidates. Never pay for a job offer.</span>
        </p>
      </div>
    </div>
  );
}
