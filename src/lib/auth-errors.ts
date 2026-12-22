/** Friendly copy for Auth.js `?error=` codes landing on /sign-in. */
const OAUTH_ERRORS: Record<string, string> = {
  OAuthAccountNotLinked:
    'This email is already registered with a different sign-in method. Sign in the way you originally signed up.',
  OAuthSignin: 'Could not start sign-in with that provider. Please try again.',
  OAuthCallback: 'Sign-in with that provider did not complete. Please try again.',
  OAuthCreateAccount: 'Could not create your account with that provider. Please try again.',
  Callback: 'Sign-in did not complete. Please try again.',
  AccessDenied: 'Sign-in was cancelled or access was denied. Please try again.',
  Verification: 'That sign-in link has expired. Please sign in again.',
  CredentialsSignin: 'Invalid email or password. Please try again.',
  SessionRequired: 'Please sign in to continue.',
  Configuration: 'Sign-in is not configured correctly right now. Please try again later.',
};

export function oauthErrorMessage(code: string | null | undefined): string | null {
  if (!code) return null;
  return OAUTH_ERRORS[code] ?? 'Sign-in did not complete. Please try again.';
}

/** Only same-site paths may be post-login destinations (no open redirect). */
export function safeCallbackUrl(raw: string | null | undefined, fallback = '/tracker'): string {
  if (!raw) return fallback;
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return fallback;
  return raw;
}
