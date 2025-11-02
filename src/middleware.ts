// AUTH_RESTRICTION_REENABLED
// Explanation: Dashboard and internal pages now require login.
// To disable again, comment out this middleware or server-side guard.

import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { requireAuth, getAuthUser } from '@/lib/auth'

// These routes should remain accessible without authentication
const PUBLIC_FILES = [
  '/_next',     // Next.js assets
  '/favicon.ico', // Browser favicon
  '/static'     // Static files
];

const PUBLIC_ROUTES = new Set([
  '/login',
  '/register',        // REGISTRATION_DISABLED: Route remains public but redirects to login (see register/page.tsx)
  '/api/login',
  '/api/register',    // REGISTRATION_DISABLED: API returns 403 (see api/register/route.ts)
  '/api/auth/check'
]);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow Next.js assets and static files
  if (PUBLIC_FILES.some(route => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // Allow public API routes
  if (PUBLIC_ROUTES.has(pathname)) {
    // Special handling for login/register pages when already authenticated
    // NOTE: /register is disabled but handled at page level (redirects to /login)
    if (['/login', '/register'].includes(pathname)) {
      const user = await getAuthUser(request);
      if (user) {
        // Already logged in - build absolute URL from the incoming request's origin
        // so middleware receives a valid absolute redirect while preserving the
        // client's host (IP/hostname) instead of forcing 'localhost'.
        return NextResponse.redirect(new URL('/dashboard', request.nextUrl.origin));
      }
    }
    return NextResponse.next();
  }

  // If trying to access root path /, redirect to dashboard if authenticated, login otherwise
  if (pathname === '/') {
    const user = await getAuthUser(request);
    // Build an absolute redirect URL from the request origin to satisfy
    // middleware requirements while keeping the client's origin.
    return NextResponse.redirect(new URL(user ? '/dashboard' : '/login', request.nextUrl.origin));
  }

  // All other routes require authentication
  const { user, redirect } = await requireAuth(request);
  if (redirect) return redirect;

  // User is authenticated, allow access
  return NextResponse.next();
}

// Apply middleware to all routes
export const config = {
  matcher: [
    /*
     * Match all request paths except Next.js internal paths:
     * - /_next/static (static files)
     * - /_next/image (image optimization files)
     * - /_next/scripts (JS files)
     * - favicon.ico (browser icon)
     */
    '/((?!_next/static|_next/image|favicon.ico|static).*)',
  ],
}