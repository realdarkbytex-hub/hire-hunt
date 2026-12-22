/** Sign-in gate: browsing free, actions need account (user decision 22 Dec). */
export const GATED_PATHS = ['/resume', '/tracker', '/alerts', '/dashboard', '/profile', '/pipeline'] as const;
export type GateReason = 'apply' | 'save' | 'ai' | 'resume' | 'tracker' | 'alerts' | 'dashboard' | 'profile' | 'interview';
export const GATE_COPY: Record<GateReason, string> = {
  apply: 'Apply karne ke liye sign in karo — ek click Google se, phir seedha wapas yahin aaoge.',
  save: 'Job save karne ke liye sign in karo — ek click Google se.',
  ai: 'AI use karne ke liye sign in karo — ek click Google se, phir seedha wapas yahin aaoge.',
  resume: 'Resume builder ke liye sign in karo — resume account mein save rahega.',
  tracker: 'Tracker ke liye sign in karo — applications account mein save rahengi.',
  alerts: 'Job alerts ke liye sign in karo — nayi jobs ki khabar milegi.',
  dashboard: 'Dashboard ke liye sign in karo — ek click Google se.',
  profile: 'Profile ke liye sign in karo — ek click Google se.',
  interview: 'AI interview prep ke liye sign in karo — ek click Google se.',
};
export function isGatedPath(pathname: string): boolean {
  return GATED_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
export function gateReasonForPath(pathname: string): GateReason {
  if (pathname.startsWith('/resume')) return 'resume';
  if (pathname.startsWith('/tracker') || pathname.startsWith('/pipeline')) return 'tracker';
  if (pathname.startsWith('/alerts')) return 'alerts';
  if (pathname.startsWith('/dashboard')) return 'dashboard';
  return 'profile';
}
export function signInUrl(callbackUrl: string, reason: GateReason): string {
  return `/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}&reason=${reason}`;
}
