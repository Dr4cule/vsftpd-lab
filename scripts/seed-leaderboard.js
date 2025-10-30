const { Pool } = require('pg');
require('dotenv').config({ path: '.env.local' });

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: parseInt(process.env.PGPORT || '5432'),
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE || 'letushack_db',
});

async function seedLeaderboardData() {
  try {
    console.log('🌱 Seeding leaderboard test data...');

    // Sample users with points
    const sampleUsers = [
      { roll_number: 'r001', name: 'Alice Johnson', xl1: 10, xl2: 8, cl1: 15, cl2: 12 },
      { roll_number: 'r002', name: 'Bob Smith', xl1: 12, xl2: 10, cl1: 18, cl2: 14 },
      { roll_number: 'r003', name: 'Charlie Davis', xl1: 8, xl2: 6, cl1: 10, cl2: 8 },
      { roll_number: 'r004', name: 'Diana Prince', xl1: 15, xl2: 12, cl1: 20, cl2: 18 },
      { roll_number: 'r005', name: 'Eve Wilson', xl1: 5, xl2: 4, cl1: 7, cl2: 6 },
      { roll_number: 'r006', name: 'Frank Miller', xl1: 20, xl2: 18, cl1: 25, cl2: 22 },
      { roll_number: 'r007', name: 'Grace Lee', xl1: 7, xl2: 5, cl1: 9, cl2: 7 },
      { roll_number: 'r008', name: 'Henry Chen', xl1: 11, xl2: 9, cl1: 14, cl2: 11 },
      { roll_number: 'r009', name: 'Ivy Brown', xl1: 14, xl2: 11, cl1: 17, cl2: 13 },
      { roll_number: 'r010', name: 'Jack Taylor', xl1: 9, xl2: 7, cl1: 11, cl2: 9 },
    ];

    for (const user of sampleUsers) {
      // Check if user already exists
      const existingUser = await pool.query(
        'SELECT roll_number FROM users WHERE roll_number = $1',
        [user.roll_number]
      );

      if (existingUser.rows.length === 0) {
        // Create user with a default password (hashed)
        const bcrypt = require('bcryptjs');
        const password_hash = await bcrypt.hash('password123', 12);
        
        await pool.query(
          `INSERT INTO users (roll_number, password_hash, name, ip_address, last_activity)
           VALUES ($1, $2, $3, $4, NOW())`,
          [user.roll_number, password_hash, user.name, '127.0.0.1']
        );
        console.log(`✅ Created user: ${user.name} (${user.roll_number})`);

        // Create points entry
        await pool.query(
          `INSERT INTO points (roll_number, xl1, xl2, xl3, xl4, xl5, cl1, cl2, cl3, cl4, cl5)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           ON CONFLICT (roll_number) DO UPDATE SET
           xl1 = $2, xl2 = $3, cl1 = $7, cl2 = $8`,
          [
            user.roll_number,
            user.xl1, user.xl2, 0, 0, 0,
            user.cl1, user.cl2, 0, 0, 0
          ]
        );
        console.log(`✅ Created points for: ${user.name}`);
      } else {
        // Update existing points
        await pool.query(
          `INSERT INTO points (roll_number, xl1, xl2, xl3, xl4, xl5, cl1, cl2, cl3, cl4, cl5)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           ON CONFLICT (roll_number) DO UPDATE SET
           xl1 = $2, xl2 = $3, cl1 = $7, cl2 = $8`,
          [
            user.roll_number,
            user.xl1, user.xl2, 0, 0, 0,
            user.cl1, user.cl2, 0, 0, 0
          ]
        );
        console.log(`✅ Updated points for: ${user.name}`);
      }
    }

    // Display leaderboard preview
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
      LIMIT 10
    `);

    console.log('\n🏆 Current Leaderboard Top 10:');
    console.log('=====================================');
    result.rows.forEach((row, index) => {
      const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '  ';
      console.log(`${medal} #${index + 1} ${row.name.padEnd(20)} - ${row.total_score} points`);
    });

    console.log('\n✅ Seeding complete!');
    await pool.end();
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
}

seedLeaderboardData().catch(console.error);
