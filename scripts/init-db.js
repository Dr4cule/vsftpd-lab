const { Pool } = require('pg');
require('dotenv').config({ path: '.env.local' });

async function initializeDatabase() {
  // First, connect to default postgres database to create our database
  const rootPool = new Pool({
    host: process.env.PGHOST || 'localhost',
    port: parseInt(process.env.PGPORT || '5432'),
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD,
    database: 'postgres' // Connect to default database first
  });

  try {
    // Check if database exists
    const { rows } = await rootPool.query(`
      SELECT datname FROM pg_database WHERE datname = 'letushack_db'
    `);
    
    if (rows.length === 0) {
      // Disconnect all other clients first
      await rootPool.query(`
        SELECT pg_terminate_backend(pg_stat_activity.pid)
        FROM pg_stat_activity
        WHERE pg_stat_activity.datname = 'letushack_db'
        AND pid <> pg_backend_pid();
      `);
      
      // Create the database
      await rootPool.query('CREATE DATABASE letushack_db');
    }
    
    console.log('✅ Database checked/created successfully');
    await rootPool.end();

    // Now connect to our database to create tables
    const appPool = new Pool({
      host: process.env.PGHOST || 'localhost',
      port: parseInt(process.env.PGPORT || '5432'),
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD,
      database: 'letushack_db'
    });

    // Create users table
    await appPool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        roll_number VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        pin VARCHAR(255) NOT NULL,
        ip_address VARCHAR(255),
        last_activity TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    console.log('✅ Tables created successfully');
    await appPool.end();
  } catch (err) {
    console.error('❌ Database initialization failed:', err);
    process.exit(1);
  }
}

initializeDatabase().catch(console.error);