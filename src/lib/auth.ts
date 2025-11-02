// AUTH_RESTRICTION_REENABLED
// Centralized auth utilities for local JWT authentication

import { jwtVerify, SignJWT } from 'jose';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET_LOCAL || 'dev-secret-change-me'
);

const COOKIE_NAME = 'auth_token';
const JWT_EXPIRES_IN = '24h';

interface AuthUser {
  user_id: string;
  name?: string;
  session_token?: string;
}

export async function signToken(payload: AuthUser): Promise<string> {
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRES_IN)
    .sign(JWT_SECRET);
  
  return token;
}

interface JWTPayload {
  user_id: string;
  name?: string;
  session_token?: string;
  [key: string]: unknown;
}

export async function verifyToken(token: string): Promise<AuthUser | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const jwtPayload = payload as JWTPayload;
    
    if (!jwtPayload.user_id) {
      return null;
    }
    
    return {
      user_id: jwtPayload.user_id,
      name: jwtPayload.name,
      session_token: jwtPayload.session_token
    };
  } catch (error) {
    return null;
  }
}

export async function getAuthUser(req: NextRequest): Promise<AuthUser | null> {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  
  // Log cookie read attempt
  console.log('[COOKIE_READ]', {
    at: new Date().toISOString(),
    tokenPresent: !!token
  });
  
  if (!token) return null;
  
  const user = await verifyToken(token);
  
  if (user) {
    console.log('[TOKEN_VALIDATED]', {
      at: new Date().toISOString(),
      userId: user.user_id
    });
  } else {
    console.log('[TOKEN_INVALID]', {
      at: new Date().toISOString()
    });
  }
  
  return user;
}

/**
 * Validate session token against database
 * Returns true if session is valid, false if user logged in on another device
 * 
 * Note: This uses fetch to call an API route because middleware runs in Edge Runtime
 * which doesn't support direct database connections
 */
export async function validateSession(user: AuthUser, request: NextRequest): Promise<boolean> {
  try {
    // Call internal API route to validate session
    // Build absolute URL from request origin for Edge Runtime compatibility
    const validateUrl = new URL('/api/auth/validate-session', request.nextUrl.origin);
    
    const response = await fetch(validateUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-call': 'true',
      },
      body: JSON.stringify({
        user_id: user.user_id,
        session_token: user.session_token
      })
    });
    
    if (!response.ok) {
      console.log('[SESSION_INVALID]', { reason: 'api_error', userId: user.user_id, status: response.status });
      return false;
    }
    
    const data = await response.json();
    
    if (data.valid) {
      console.log('[SESSION_VALID]', { userId: user.user_id });
      return true;
    } else {
      console.log('[SESSION_INVALID]', { 
        reason: data.reason || 'unknown', 
        userId: user.user_id
      });
      return false;
    }
  } catch (error) {
    console.error('[SESSION_VALIDATION_ERROR]', error);
    return false;
  }
}

export function setAuthCookie(response: NextResponse, token: string, req?: NextRequest): void {
  // Determine if the incoming request used HTTPS. Prefer the actual request URL,
  // then x-forwarded-proto header, then nextUrl.protocol. This prevents setting
  // `secure` on plain HTTP (e.g., LAN IP in dev or next start).
  let isHttps = false;
  let detectedProtocol = '';

  if (req) {
    try {
      detectedProtocol = new URL(req.url).protocol.replace(':', '').toLowerCase();
    } catch {}
    if (!detectedProtocol) {
      const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
      detectedProtocol = forwardedProto || req.nextUrl.protocol.replace(':', '').toLowerCase();
    }
    isHttps = detectedProtocol === 'https';
  } else {
    // Fallback to NODE_ENV only if request is not available
    isHttps = process.env.NODE_ENV === 'production';
  }

  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax', // lax works well for auth flows across redirects and form posts
    path: '/',
    maxAge: 60 * 60 * 24, // 24 hours
  });
  
  // Log cookie set
  console.log('[COOKIE_SET]', {
    at: new Date().toISOString(),
    secure: isHttps,
    sameSite: 'lax',
    protocol: detectedProtocol || (process.env.NODE_ENV === 'production' ? 'https?' : 'http?')
  });
}

export function clearAuthCookie(response: NextResponse): void {
  response.cookies.delete(COOKIE_NAME);
  
  // Log cookie cleared
  console.log('[COOKIE_CLEARED]', {
    at: new Date().toISOString()
  });
}

export async function requireAuth(req: NextRequest): Promise<{ user: AuthUser | null; redirect?: NextResponse }> {
  const user = await getAuthUser(req);
  
  if (!user) {
    // Build an absolute redirect from the request origin so this function
    // can be safely used from middleware (which requires absolute URLs)
    const from = encodeURIComponent(req.nextUrl.pathname || '/');
    const redirectUrl = new URL(`/login?from=${from}`, req.nextUrl.origin);
    return {
      user: null,
      redirect: NextResponse.redirect(redirectUrl)
    };
  }

  return { user };
}

// Client-side auth check
export async function checkAuthStatus(): Promise<AuthUser | null> {
  try {
    const res = await fetch('/api/auth/check');
    if (!res.ok) return null;
    const data = await res.json();
    return data.user;
  } catch (error) {
    return null;
  }
}