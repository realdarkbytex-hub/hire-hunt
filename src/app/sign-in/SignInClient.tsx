'use client';

import React, { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { SignInPage, Testimonial } from '@/components/ui/sign-in';

const sampleTestimonials: Testimonial[] = [
  {
    avatarSrc:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
    name: 'Sarah Chen',
    handle: '@sarahdigital',
    text: 'Amazing platform! The user experience is seamless and the features are exactly what I needed.',
  },
  {
    avatarSrc:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
    name: 'Marcus Johnson',
    handle: '@marcustech',
    text: 'This service has transformed how I work. Clean design, powerful features, and excellent support.',
  },
  {
    avatarSrc:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80',
    name: 'David Martinez',
    handle: '@davidcreates',
    text: "I've tried many platforms, but this one stands out. Intuitive, reliable, and genuinely helpful for productivity.",
  },
];

interface SignInClientProps {
  oauthEnabled: {
    google: boolean;
    github: boolean;
  };
}

export function SignInClient({ oauthEnabled }: SignInClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCallback = searchParams.get('callbackUrl');
  const callbackUrl =
    rawCallback && rawCallback.startsWith('/') && !rawCallback.startsWith('//')
      ? rawCallback
      : '/tracker';

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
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
          setErrorMessage(data.error || 'Could not create your account');
          return;
        }
      }

      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setErrorMessage('Invalid email or password. Try demo@hirehunt.dev / HireHuntDemo123!');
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

    if (!oauthEnabled[provider]) {
      const label = provider === 'google' ? 'Google' : 'GitHub';
      setInfoMessage(
        `${label} OAuth is not configured in .env yet. Use email & password or demo@hirehunt.dev / HireHuntDemo123!`
      );
      return;
    }

    setIsSubmitting(true);
    await signIn(provider, { callbackUrl });
  };

  return (
    <div className="bg-background text-foreground overflow-x-hidden">
      <SignInPage
        mode={mode}
        title={
          <span className="font-light text-foreground tracking-tighter">
            {mode === 'signin' ? 'Welcome back' : 'Create your account'}
          </span>
        }
        description={
          mode === 'signin'
            ? 'Sign in to your Hire Hunt workspace to manage saved roles and your placement pipeline.'
            : 'Create a Hire Hunt account to persist your applications and skills across devices.'
        }
        heroImageSrc="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80"
        testimonials={sampleTestimonials}
        errorMessage={errorMessage}
        infoMessage={infoMessage}
        isSubmitting={isSubmitting}
        oauthEnabled={oauthEnabled}
        onSignIn={handleSubmit}
        onGoogleSignIn={() => void handleOAuth('google')}
        onGitHubSignIn={() => void handleOAuth('github')}
        onResetPassword={() => {
          setErrorMessage(null);
          setInfoMessage('Demo credentials: demo@hirehunt.dev / HireHuntDemo123!');
        }}
        onCreateAccount={() => {
          setErrorMessage(null);
          setInfoMessage(null);
          setMode((prev) => (prev === 'signin' ? 'signup' : 'signin'));
        }}
      />
    </div>
  );
}
