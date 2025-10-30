/* AUTH_LOCAL_POSTGRES (REGISTER) - TEMPORARY
   ROLLBACK_INSTRUCTIONS: When restoring Supabase/StackAuth, revert to original register handler and remove this file. */
// LOCAL_JWT_AUTH_TEMP (for local testing)
// ROLLBACK_INSTRUCTIONS: Remove or comment this module and re-enable supabase/session code.

import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import { signToken, setAuthCookie } from '@/lib/auth';

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: parseInt(process.env.PGPORT || '5432'),
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE || 'letushack_db',
});

async function ensureUsersTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      roll_number VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      name VARCHAR(255),
      ip_address VARCHAR(255),
      last_activity TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  
  // Create points table with foreign key reference to users
  await pool.query(`
    CREATE TABLE IF NOT EXISTS points (
      roll_number VARCHAR(255) PRIMARY KEY REFERENCES users(roll_number) ON DELETE CASCADE,
      xl1 INT DEFAULT 0,
      xl2 INT DEFAULT 0,
      xl3 INT DEFAULT 0,
      xl4 INT DEFAULT 0,
      xl5 INT DEFAULT 0,
      cl1 INT DEFAULT 0,
      cl2 INT DEFAULT 0,
      cl3 INT DEFAULT 0,
      cl4 INT DEFAULT 0,
      cl5 INT DEFAULT 0
    );
  `);
  
  // Create notifications table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id SERIAL PRIMARY KEY,
      user_roll_number VARCHAR(255) REFERENCES users(roll_number) ON DELETE CASCADE,
      message TEXT NOT NULL,
      type VARCHAR(50) DEFAULT 'info',
      is_read BOOLEAN DEFAULT false,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_notifications_user_roll ON notifications(user_roll_number);
  `);
}

export async function POST(req: NextRequest) {
  try {
    await ensureUsersTable();
    const body = await req.json();
    const { roll_number, password, name } = body || {};

    if (!roll_number || !password) {
      return NextResponse.json({ error: true, message: 'Missing required fields' }, { status: 400 });
    }

    const saltRounds = 12;
    const password_hash = await bcrypt.hash(password, saltRounds);

    const ip = (req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()) || req.headers.get('x-real-ip') || '';

    const insertRes = await pool.query(
      `INSERT INTO users (roll_number, password_hash, name, ip_address, last_activity)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, roll_number, name, ip_address, last_activity, created_at`,
      [roll_number, password_hash, name || null, ip]
    );

    const user = insertRes.rows[0];
    
    // Automatically create a points entry for the new user with all values set to 0
    await pool.query(
      `INSERT INTO points (roll_number, xl1, xl2, xl3, xl4, xl5, cl1, cl2, cl3, cl4, cl5)
       VALUES ($1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
       ON CONFLICT (roll_number) DO NOTHING`,
      [user.roll_number]
    );
    
    const token = await signToken({ id: user.id, roll_number: user.roll_number, name: user.name });

    // Create response with redirect to dashboard
    const response = NextResponse.redirect(new URL('/dashboard', req.url), {
      status: 303  // See Other
    });
    
    // Set JWT token using our centralized auth utility
    setAuthCookie(response, token);
    
    // Log the registration and cookie setting
    console.log('[REGISTER]', { 
      roll_number, 
      ip,
      pointsCreated: true,
      at: new Date().toISOString() 
    });
    console.log('[COOKIE_SET_AFTER_REGISTER]', { 
      at: new Date().toISOString(),
      tokenLength: token.length
    });
    
    return response;
  } catch (err: any) {
    const msg = err?.message || 'Registration failed';
    return NextResponse.json({ error: true, message: msg }, { status: 500 });
  }
}


