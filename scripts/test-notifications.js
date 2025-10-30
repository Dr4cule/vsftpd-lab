const { Pool } = require('pg');
require('dotenv').config({ path: '.env.local' });

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: parseInt(process.env.PGPORT || '5432'),
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE || 'letushack_db',
});

async function testNotificationSystem() {
  try {
    console.log('🧪 Testing Notification System...\n');

    // Get a random user to test with
    const userResult = await pool.query(`
      SELECT roll_number, name FROM users LIMIT 1
    `);

    if (userResult.rows.length === 0) {
      console.log('❌ No users found. Please seed the database first.');
      console.log('Run: npm run seed:leaderboard');
      await pool.end();
      return;
    }

    const testUser = userResult.rows[0];
    console.log(`📋 Test User: ${testUser.name} (${testUser.roll_number})`);

    // Get current points
    const currentPoints = await pool.query(`
      SELECT * FROM points WHERE roll_number = $1
    `, [testUser.roll_number]);

    const oldTotal = Object.values(currentPoints.rows[0] || {})
      .filter(v => typeof v === 'number')
      .reduce((sum, val) => sum + val, 0);

    console.log(`📊 Current Total Score: ${oldTotal}`);

    // Add some points
    const newXl1 = (currentPoints.rows[0]?.xl1 || 0) + 10;
    const newCl1 = (currentPoints.rows[0]?.cl1 || 0) + 5;

    console.log(`\n➕ Adding 15 points (xl1: +10, cl1: +5)...`);

    await pool.query(`
      UPDATE points
      SET xl1 = $1, cl1 = $2
      WHERE roll_number = $3
    `, [newXl1, newCl1, testUser.roll_number]);

    // Calculate new total
    const updatedPoints = await pool.query(`
      SELECT * FROM points WHERE roll_number = $1
    `, [testUser.roll_number]);

    const newTotal = Object.values(updatedPoints.rows[0] || {})
      .filter(v => typeof v === 'number')
      .reduce((sum, val) => sum + val, 0);

    // Get rank
    const rankResult = await pool.query(`
      SELECT COUNT(*) + 1 as rank
      FROM (
        SELECT 
          u.roll_number,
          COALESCE(p.xl1, 0) + COALESCE(p.xl2, 0) + COALESCE(p.xl3, 0) + 
          COALESCE(p.xl4, 0) + COALESCE(p.xl5, 0) + COALESCE(p.cl1, 0) + 
          COALESCE(p.cl2, 0) + COALESCE(p.cl3, 0) + COALESCE(p.cl4, 0) + 
          COALESCE(p.cl5, 0) as total_score
        FROM users u
        LEFT JOIN points p ON u.roll_number = p.roll_number
      ) leaderboard
      WHERE total_score > $1
    `, [newTotal]);

    const newRank = rankResult.rows[0].rank;

    console.log(`✅ Points Updated!`);
    console.log(`📊 New Total Score: ${newTotal} (+${newTotal - oldTotal})`);
    console.log(`🏆 New Rank: #${newRank}`);

    // Create notification
    const message = `🎉 Your total score increased to ${newTotal}! Your new rank is #${newRank}.`;
    
    await pool.query(`
      INSERT INTO notifications (user_roll_number, message, type, is_read)
      VALUES ($1, $2, $3, false)
    `, [testUser.roll_number, message, 'success']);

    console.log(`\n📬 Notification Created:`);
    console.log(`   "${message}"`);

    // Fetch all notifications for this user
    const notifications = await pool.query(`
      SELECT id, message, type, is_read, created_at
      FROM notifications
      WHERE user_roll_number = $1
      ORDER BY created_at DESC
      LIMIT 5
    `, [testUser.roll_number]);

    console.log(`\n📮 User's Recent Notifications:`);
    console.log('=====================================');
    notifications.rows.forEach((notif, index) => {
      const status = notif.is_read ? '✓' : '●';
      const time = new Date(notif.created_at).toLocaleTimeString();
      console.log(`${status} [${time}] ${notif.message}`);
    });

    console.log(`\n✅ Test completed successfully!`);
    console.log(`\n💡 To see notifications in the UI:`);
    console.log(`   1. Login as: ${testUser.roll_number}`);
    console.log(`   2. Look for the bell icon in the header`);
    console.log(`   3. Click it to see your notifications`);

    await pool.end();
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exit(1);
  }
}

testNotificationSystem().catch(console.error);
