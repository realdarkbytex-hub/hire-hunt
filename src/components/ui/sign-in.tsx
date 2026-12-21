'use client';

import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const GitHubIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
);

const GoogleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s12-5.373 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-2.641-.21-5.236-.611-7.743z" />
    <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
    <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
    <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.19 5.238C42.022 35.026 44 30.038 44 24c0-2.641-.21-5.236-.611-7.743z" />
  </svg>
);

export interface Testimonial {
  avatarSrc: string;
  name: string;
  handle: string;
  text: string;
}

interface SignInPageProps {
  mode?: 'signin' | 'signup';
  title?: React.ReactNode;
  description?: React.ReactNode;
  heroImageSrc?: string;
  testimonials?: Testimonial[];
  errorMessage?: string | null;
  infoMessage?: string | null;
  isSubmitting?: boolean;
  oauthEnabled?: { google: boolean; github: boolean };
  onSignIn?: (event: React.FormEvent<HTMLFormElement>) => void;
  onGoogleSignIn?: () => void;
  onGitHubSignIn?: () => void;
  onResetPassword?: () => void;
  onCreateAccount?: () => void;
}

const GlassInputWrapper = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-[14px] border border-white/10 bg-[#151515] transition-colors focus-within:border-[#2F6BFF] focus-within:bg-[#191922]">
    {children}
  </div>
);

const TestimonialCard = ({ testimonial, delay }: { testimonial: Testimonial; delay: string }) => (
  <div className={`animate-testimonial ${delay} flex items-start gap-3 rounded-2xl bg-[#151515]/85 backdrop-blur-xl border border-white/10 shadow-[0_12px_30px_rgba(0,0,0,0.45)] p-4 w-64 text-white`}>
    <img src={testimonial.avatarSrc} className="h-10 w-10 object-cover rounded-xl shrink-0" alt={`${testimonial.name} avatar`} />
    <div className="text-sm leading-snug">
      <p className="font-medium text-white">{testimonial.name}</p>
      <p className="text-[#8C8C8C] text-xs">{testimonial.handle}</p>
      <p className="mt-1.5 text-white/80 text-xs leading-relaxed">{testimonial.text}</p>
    </div>
  </div>
);

export const SignInPage: React.FC<SignInPageProps> = ({
  mode = 'signin',
  title = <span className="font-semibold text-white tracking-tight">Welcome back</span>,
  description = 'Access your account and continue your journey with us',
  heroImageSrc,
  testimonials = [],
  errorMessage,
  infoMessage,
  isSubmitting = false,
  oauthEnabled = { google: false, github: false },
  onSignIn,
  onGoogleSignIn,
  onGitHubSignIn,
  onResetPassword,
  onCreateAccount,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="min-h-[calc(100dvh-4rem)] flex flex-col md:flex-row font-sans w-full bg-[#0E0E0E] text-white relative">
      <div className="iris-top-glow" aria-hidden="true" />

      {/* Left column: sign-in form */}
      <section className="flex-1 flex items-center justify-center p-6 sm:p-10 relative z-10">
        <div className="w-full max-w-md">
          <div className="flex flex-col gap-6">
            <h1 className="animate-element animate-delay-100 text-3xl md:text-4xl font-semibold leading-tight text-white">
              {title}
            </h1>
            <p className="animate-element animate-delay-200 text-[#8C8C8C]">{description}</p>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
              >
                {errorMessage}
              </div>
            )}

            {infoMessage && (
              <div
                role="status"
                className="rounded-xl border border-blue-500/40 bg-blue-500/10 px-4 py-3 text-sm text-blue-200"
              >
                {infoMessage}
              </div>
            )}

            <form className="space-y-5" onSubmit={onSignIn}>
              {mode === 'signup' && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-name" className="text-sm font-medium text-[#8C8C8C]">
                    Full Name
                  </label>
                  <GlassInputWrapper>
                    <input
                      id="auth-name"
                      name="name"
                      type="text"
                      required
                      minLength={2}
                      placeholder="Aarav Sharma"
                      className="w-full bg-transparent text-sm text-white placeholder:text-[#6E6E6E] p-4 rounded-[14px] focus:outline-none"
                    />
                  </GlassInputWrapper>
                </div>
              )}

              <div className="animate-element animate-delay-300 space-y-1.5">
                <label htmlFor="auth-email" className="text-sm font-medium text-[#8C8C8C]">
                  Email Address
                </label>
                <GlassInputWrapper>
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@domain.com"
                    className="w-full bg-transparent text-sm text-white placeholder:text-[#6E6E6E] p-4 rounded-[14px] focus:outline-none"
                  />
                </GlassInputWrapper>
              </div>

              <div className="animate-element animate-delay-400 space-y-1.5">
                <label htmlFor="auth-password" className="text-sm font-medium text-[#8C8C8C]">
                  Password
                </label>
                <GlassInputWrapper>
                  <div className="relative">
                    <input
                      id="auth-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={mode === 'signup' ? 8 : 1}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      placeholder={mode === 'signup' ? 'Minimum 8 characters' : 'Enter your password'}
                      className="w-full bg-transparent text-sm text-white placeholder:text-[#6E6E6E] p-4 pr-12 rounded-[14px] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-3 flex items-center cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5 text-[#8C8C8C] hover:text-white transition-colors" />
                      ) : (
                        <Eye className="w-5 h-5 text-[#8C8C8C] hover:text-white transition-colors" />
                      )}
                    </button>
                  </div>
                </GlassInputWrapper>
              </div>

              {mode === 'signin' && (
                <div className="animate-element animate-delay-500 flex items-center justify-between text-sm">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" name="rememberMe" className="custom-checkbox" />
                    <span className="text-white/90">Keep me signed in</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => onResetPassword?.()}
                    className="hover:underline text-[#2F6BFF] font-medium transition-colors cursor-pointer"
                  >
                    Demo account
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="animate-element animate-delay-600 w-full rounded-[12px] bg-gradient-to-r from-[#2F6BFF] to-[#5A4CF5] hover:brightness-110 disabled:opacity-60 py-3.5 font-medium text-white transition-all shadow-[0_8px_24px_rgba(47,107,255,0.3)] active:scale-[0.98] cursor-pointer"
              >
                {isSubmitting
                  ? mode === 'signup'
                    ? 'Creating account...'
                    : 'Signing in...'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Sign In'}
              </button>
            </form>

            <div className="animate-element animate-delay-700 relative flex items-center justify-center">
              <span className="w-full border-t border-white/10" />
              <span className="px-4 text-xs uppercase tracking-wider text-[#6E6E6E] bg-[#0E0E0E] absolute">
                Or continue with
              </span>
            </div>

            <div className="animate-element animate-delay-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={isSubmitting}
                title={oauthEnabled.google ? 'Sign in with Google' : 'Set AUTH_GOOGLE_ID & AUTH_GOOGLE_SECRET in .env'}
                className="w-full flex items-center justify-center gap-2.5 bg-[#151515] border border-white/10 rounded-[12px] py-3 text-sm font-medium text-white hover:bg-[#1D1D1D] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <GoogleIcon />
                Google
              </button>

              <button
                type="button"
                onClick={onGitHubSignIn}
                disabled={isSubmitting}
                title={oauthEnabled.github ? 'Sign in with GitHub' : 'Set AUTH_GITHUB_ID & AUTH_GITHUB_SECRET in .env'}
                className="w-full flex items-center justify-center gap-2.5 bg-[#151515] border border-white/10 rounded-[12px] py-3 text-sm font-medium text-white hover:bg-[#1D1D1D] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <GitHubIcon />
                GitHub
              </button>
            </div>

            <p className="animate-element animate-delay-900 text-center text-sm text-[#8C8C8C]">
              {mode === 'signin' ? 'New to Hire Hunt?' : 'Already have an account?'}{' '}
              <button
                type="button"
                onClick={() => onCreateAccount?.()}
                className="text-[#2F6BFF] font-medium hover:underline transition-colors cursor-pointer"
              >
                {mode === 'signin' ? 'Create Account' : 'Sign In'}
              </button>
            </p>
          </div>
        </div>
      </section>

      {/* Right column: hero image + testimonials */}
      {heroImageSrc && (
        <section className="hidden md:block flex-1 relative p-4 z-10">
          <div
            className="animate-slide-right animate-delay-300 absolute inset-4 rounded-3xl bg-cover bg-center border border-white/10 shadow-2xl"
            style={{ backgroundImage: `url(${heroImageSrc})` }}
          />
          {testimonials.length > 0 && (
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-4 px-8 w-full justify-center">
              <TestimonialCard testimonial={testimonials[0]} delay="animate-delay-1000" />
              {testimonials[1] && (
                <div className="hidden xl:flex">
                  <TestimonialCard testimonial={testimonials[1]} delay="animate-delay-1200" />
                </div>
              )}
              {testimonials[2] && (
                <div className="hidden 2xl:flex">
                  <TestimonialCard testimonial={testimonials[2]} delay="animate-delay-1400" />
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
