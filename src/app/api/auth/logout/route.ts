// AUTH_RESTRICTION_REENABLED
// Logout endpoint that clears the auth cookie and redirects to login

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { clearAuthCookie, getAuthUser } from '@/lib/auth';
import { pool } from '@/lib/db';

export async function POST(req: NextRequest) {
  // Get current user to clear their session
  const user = await getAuthUser(req);
  
  // Clear session token in database
  if (user) {
    try {
      await pool.query(
        'UPDATE users SET session_token = NULL WHERE user_id = $1',
        [user.user_id]
      );
      console.log('[LOGOUT]', { userId: user.user_id, at: new Date().toISOString() });
    } catch (error) {
      console.error('[LOGOUT_ERROR]', error);
    }
  }
  
  // Return JSON response instead of redirect so the cookie is properly cleared
  // The client will handle the redirect after receiving the response
  const response = NextResponse.json({ 
    success: true, 
    redirect: '/login' 
  }, { status: 200 });
  
  // Clear the auth cookie
  clearAuthCookie(response);
  
  return response;
}

// Also handle GET requests for direct navigation
export async function GET(req: NextRequest) {
  return POST(req);
}