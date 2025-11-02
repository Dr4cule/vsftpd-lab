/* AUTH_LOCAL_POSTGRES (LOGIN) - TEMPORARY
   ROLLBACK_INSTRUCTIONS: When restoring Supabase/StackAuth, revert to original login handler and remove this file. */
// LOCAL_JWT_AUTH_TEMP (for local testing)
// ROLLBACK_INSTRUCTIONS: Remove or comment this module and re-enable supabase/session code.

import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { signToken, setAuthCookie } from '@/lib/auth';
import { pool } from '@/lib/db';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { user_id, password } = body || {};

    if (!user_id || !password) {
      return NextResponse.json({ error: true, message: 'Missing required fields' }, { status: 400 });
    }

    const { rows } = await pool.query(
      'SELECT user_id, name, password_hash, ip_address, last_activity, created_at FROM users WHERE user_id = $1',
      [user_id]
    );
    if (rows.length === 0) {
      return NextResponse.json({ error: true, message: 'Invalid credentials' }, { status: 401 });
    }

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return NextResponse.json({ error: true, message: 'Invalid credentials' }, { status: 401 });
    }

    // Generate unique session token for this login
    const sessionToken = crypto.randomBytes(32).toString('hex');
    
    const ip = (req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()) || req.headers.get('x-real-ip') || '';
    
    // Update user with new session token (invalidates all other sessions)
    await pool.query(
      'UPDATE users SET last_activity = NOW(), ip_address = $1, session_token = $2 WHERE user_id = $3', 
      [ip, sessionToken, user.user_id]
    );

    // Generate JWT token with session_token included
    const token = await signToken({ 
      user_id: user.user_id, 
      name: user.name,
      session_token: sessionToken
    });

    // K_LOG: signin
    console.log('[LOGIN]', { 
      user_id, 
      ip, 
      at: new Date().toISOString(),
      tokenLength: token.length
    });
    
    // Return JSON response instead of redirect so the cookie is properly sent
    // The client will handle the redirect after receiving the response
    const response = NextResponse.json({ 
      success: true, 
      redirect: '/dashboard' 
    }, { status: 200 });
    
  // Set the auth cookie using our centralized auth utility (derive secure from request)
  setAuthCookie(response, token, req);
    
    return response;
  } catch (err: any) {
    console.error('[LOGIN_ERROR]', {
      error: err?.message,
      code: err?.code,
      detail: err?.detail,
      stack: err?.stack,
      at: new Date().toISOString()
    });
    const msg = err?.message || 'Login failed';
    return NextResponse.json({ error: true, message: msg }, { status: 500 });
  }
}


