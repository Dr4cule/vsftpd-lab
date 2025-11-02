const { Pool } = require('pg');
const path = require('path');

// Always load env from repo root (.env.local). Do NOT move this file.
// This makes the script resilient no matter where it's executed from.
require('dotenv').config({ path: path.resolve(__dirname, '../.env.local') });

async function initializeDatabase() {
  // Resolve database name from env (no hard-coded defaults)
  const DB_NAME = process.env.PGDATABASE;
  const ROOT_DB = process.env.PGROOTDATABASE || 'postgres';
  if (!DB_NAME) {
    console.error('❌ PGDATABASE is not set in .env.local. Please set it to your app database name.');
    process.exit(1);
  }
  // First, connect to default postgres database to create our database
  const rootPool = new Pool({
    host: process.env.PGHOST,
    port: process.env.PGPORT ? parseInt(process.env.PGPORT, 10) : undefined,
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: ROOT_DB // Connect to default/root database first
  });

  try {
    // Check if database exists
    const { rows } = await rootPool.query(
      `SELECT datname FROM pg_database WHERE datname = $1`,
      [DB_NAME]
    );
    
    if (rows.length === 0) {
      // Disconnect all other clients first
      await rootPool.query(
        `SELECT pg_terminate_backend(pg_stat_activity.pid)
         FROM pg_stat_activity
         WHERE pg_stat_activity.datname = $1
         AND pid <> pg_backend_pid();`,
        [DB_NAME]
      );
      
      // Create the database
      await rootPool.query(`CREATE DATABASE ${DB_NAME}`);
    }
    
    console.log('✅ Database checked/created successfully');
    await rootPool.end();

    // Now connect to our database to create tables
    const appPool = new Pool({
      host: process.env.PGHOST,
      port: process.env.PGPORT ? parseInt(process.env.PGPORT, 10) : undefined,
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
      database: DB_NAME
    });

    // Create users table
    await appPool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        ip_address VARCHAR(255),
        last_activity TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        name VARCHAR(255),
        session_token VARCHAR(255)
      );
    `);
    // Ensure session_token column exists (idempotent for older DBs)
    await appPool.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name = 'users' AND column_name = 'session_token'
        ) THEN
          ALTER TABLE users ADD COLUMN session_token VARCHAR(255);
        END IF;
      END$$;
    `);
    console.log('✅ users table created successfully (or already exists)');

    // Create notifications table
    await appPool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(50) NOT NULL,
        message TEXT NOT NULL,
        type VARCHAR(50) DEFAULT 'info',
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
      );
    `);
    console.log('✅ notifications table created successfully (or already exists)');

    // Create labs table
    await appPool.query(`
      CREATE TABLE IF NOT EXISTS labs (
        lab_id SERIAL PRIMARY KEY,
        lab_name VARCHAR(255) NOT NULL,
        lab_description TEXT,
        lab_tags TEXT[],
        level INT,
        max_score INT,
        created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ labs table created successfully (or already exists)');

    // Create lab_scores table
    await appPool.query(`
      CREATE TABLE IF NOT EXISTS lab_scores (
        score_id SERIAL PRIMARY KEY,
        user_id VARCHAR(50) NOT NULL,
        lab_id INT NOT NULL,
        score INT DEFAULT 0,
        solved BOOLEAN DEFAULT FALSE,
        submitted_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
        FOREIGN KEY (lab_id) REFERENCES labs(lab_id) ON DELETE CASCADE
      );
    `);
    console.log('✅ lab_scores table created successfully (or already exists)');

    // Create points table (used by points API and leaderboard)
    await appPool.query(`
      CREATE TABLE IF NOT EXISTS points (
        user_id VARCHAR(50) PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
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
    console.log('✅ points table created successfully (or already exists)');

    console.log('✅ All tables initialized successfully');
    await appPool.end();
  } catch (err) {
    console.error('❌ Database initialization failed:', err);
    process.exit(1);
  }
}

initializeDatabase().catch(console.error);