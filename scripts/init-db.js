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

    // Drop old tables with wrong schema if they exist
    console.log('🔄 Checking for old schema tables...');
    await appPool.query(`DROP TABLE IF EXISTS notifications CASCADE;`);
    await appPool.query(`DROP TABLE IF EXISTS points CASCADE;`);
    
    console.log('📝 Creating tables with new schema...');

    // Create users table with user_id as primary key
    await appPool.query(`
      CREATE TABLE IF NOT EXISTS users (
        user_id VARCHAR(50) PRIMARY KEY,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(255),
        ip_address VARCHAR(255),
        last_activity TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Create points table with foreign key reference to users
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

    // Create notifications table
    await appPool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(50) REFERENCES users(user_id) ON DELETE CASCADE,
        message TEXT NOT NULL,
        type VARCHAR(50) DEFAULT 'info',
        is_read BOOLEAN DEFAULT false,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Create index for faster queries on user notifications
    await appPool.query(`
      CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
    `);

    // Create labs table
    await appPool.query(`
      CREATE TABLE IF NOT EXISTS labs (
        lab_id SERIAL PRIMARY KEY,
        lab_name VARCHAR(255) NOT NULL,
        lab_description TEXT,
        lab_tags TEXT[],
        level INT,
        max_score INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create lab_scores table for tracking individual challenge scores
    await appPool.query(`
      CREATE TABLE IF NOT EXISTS lab_scores (
        score_id SERIAL PRIMARY KEY,
        user_id VARCHAR(50) NOT NULL,
        lab_id INT NOT NULL,
        score INT DEFAULT 0,
        solved BOOLEAN DEFAULT FALSE,
        submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
        FOREIGN KEY (lab_id) REFERENCES labs(lab_id) ON DELETE CASCADE,
        UNIQUE(user_id, lab_id)
      );
    `);

    // Create indexes for lab_scores
    await appPool.query(`
      CREATE INDEX IF NOT EXISTS idx_lab_scores_user_id ON lab_scores(user_id);
      CREATE INDEX IF NOT EXISTS idx_lab_scores_lab_id ON lab_scores(lab_id);
    `);

    console.log('✅ Tables created successfully');
    await appPool.end();
  } catch (err) {
    console.error('❌ Database initialization failed:', err);
    process.exit(1);
  }
}

initializeDatabase().catch(console.error);