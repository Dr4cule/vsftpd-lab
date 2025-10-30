🛠️ UPDATE INSTRUCTIONS (for Existing Repo Users)
🔹 Overview

This update adds the Leaderboard feature and modifies the Navbar and Users table schema.
If you already have the repo set up locally, follow the steps below.

🧱 1. Pull Latest Code
git pull origin letushack

🧩 2. Database Schema Update

Run the following SQL commands in your local database:

➕ Add name column to users table
ALTER TABLE users ADD COLUMN name VARCHAR(255);

➖ Drop unused pin column
ALTER TABLE users DROP COLUMN pin;


✅ Note:

The new points table will be automatically created by the updated code.

No manual migration or extra setup is needed.

🎨 3. Navbar & Leaderboard Changes

LetUsHack logo → redirects to Dashboard

Dashboard link → replaced with Leaderboard

Leaderboard page shows user rankings based on total points (xl1–cl5)

Styled exactly like the Dashboard (same colors, typography, layout)

⚙️ 4. Restart Your Local Server
npm run dev

✅ You’re Done!

Your environment is now up to date:

Updated users schema

Automatic points table

Working leaderboard

Updated navbar