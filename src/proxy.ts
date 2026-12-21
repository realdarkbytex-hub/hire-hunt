import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import { authConfig } from '@/auth.config';

const { auth } = NextAuth(authConfig);

function buildOriginUrl(req: Request, path: string): URL {
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  const proto = req.headers.get('x-forwarded-proto') || (req.url.startsWith('https://') ? 'https' : 'http');
  if (host) {
    return new URL(path, `${proto}://${host}`);
  }
  return new URL(path, req.url);
}

export const proxy = auth((req) => {
  const isLoggedIn = Boolean(req.auth);
  const { pathname, search } = req.nextUrl;

  if (pathname.startsWith('/profile') && !isLoggedIn) {
    const signInUrl = buildOriginUrl(req, '/sign-in');
    signInUrl.searchParams.set('callbackUrl', `${pathname}${search}`);
    return NextResponse.redirect(signInUrl);
  }

  if (pathname === '/sign-in' && isLoggedIn) {
    const callbackUrl = req.nextUrl.searchParams.get('callbackUrl');
    const safeTarget =
      callbackUrl && callbackUrl.startsWith('/') && !callbackUrl.startsWith('//')
        ? callbackUrl
        : '/tracker';
    return NextResponse.redirect(buildOriginUrl(req, safeTarget));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/profile/:path*', '/sign-in'],
};
