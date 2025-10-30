import { NextRequest, NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: parseInt(process.env.PGPORT || '5432'),
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE || 'letushack_db',
});

export async function GET(req: NextRequest) {
  try {
    // Query to get leaderboard data by joining users and points tables
    const result = await pool.query(`
      SELECT 
        u.roll_number,
        u.name,
        COALESCE(p.xl1, 0) + COALESCE(p.xl2, 0) + COALESCE(p.xl3, 0) + 
        COALESCE(p.xl4, 0) + COALESCE(p.xl5, 0) + COALESCE(p.cl1, 0) + 
        COALESCE(p.cl2, 0) + COALESCE(p.cl3, 0) + COALESCE(p.cl4, 0) + 
        COALESCE(p.cl5, 0) as total_score
      FROM users u
      LEFT JOIN points p ON u.roll_number = p.roll_number
      ORDER BY total_score DESC, u.name ASC
    `);

    // Add rank to each user (1-based index)
    const leaderboard = result.rows.map((row, index) => ({
      rank: index + 1,
      roll_number: row.roll_number,
      name: row.name || 'Anonymous',
      total_score: parseInt(row.total_score) || 0
    }));

    return NextResponse.json({
      success: true,
      data: leaderboard,
      count: leaderboard.length
    }, { status: 200 });
  } catch (err: any) {
    console.error('[LEADERBOARD_ERROR]', err);
    return NextResponse.json({
      error: true,
      message: 'Failed to fetch leaderboard data',
      details: err.message
    }, { status: 500 });
  }
}
