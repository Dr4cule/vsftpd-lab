/* CHALLENGE_PRUNE_TEMP
   ROLLBACK_INSTRUCTIONS: Restore backup file `data/challenges-backup-<timestamp>.json` and run the restore script. */

const fs = require('fs');
const path = require('path');

function backupAndPruneTSFile() {
  const target = path.join(process.cwd(), 'src', 'app', 'dashboard', 'data', 'challenges.ts');
  if (!fs.existsSync(target)) return false;
  const ts = fs.readFileSync(target, 'utf8');
  const backupDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir);
  const backupPath = path.join(backupDir, `challenges-backup-${Date.now()}.json`);

  // naive extraction: not parsing TS; just save the whole file content as backup
  fs.writeFileSync(backupPath, JSON.stringify({ note: 'raw ts backup', content: ts }, null, 2));

  const replacement = `import { Challenge } from '../types/challenge';

/* CHALLENGE_PRUNE_TEMP
   ROLLBACK_INSTRUCTIONS: Restore backup file data/challenges-backup-<timestamp>.json and run the restore script. */

export const challenges: Challenge[] = [
  { id: 'csrf', title: 'CSRF Challenge', description: 'Understand and exploit CSRF safely.', category: 'Web', difficulty: 'Easy', points: 100, solved: false, attempts: 0, createdAt: new Date(), updatedAt: new Date() },
  { id: 'xss', title: 'XSS Challenge', description: 'Craft safe XSS PoCs and learn mitigations.', category: 'Web', difficulty: 'Medium', points: 200, solved: false, attempts: 0, createdAt: new Date(), updatedAt: new Date() },
  { id: 'metasploit', title: 'Metasploit Challenge', description: 'Explore Metasploit basics.', category: 'Exploitation', difficulty: 'Medium', points: 250, solved: false, attempts: 0, createdAt: new Date(), updatedAt: new Date() },
];
`;
  fs.writeFileSync(target, replacement, 'utf8');
  console.log('Pruned TS challenges and created backup at', backupPath);
  return true;
}

async function pruneDatabaseIfPresent() {
  try {
    const { Client } = require('pg');
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) return false;
    const client = new Client({ connectionString: url });
    await client.connect();
    await client.query('CREATE TABLE IF NOT EXISTS challenges (id SERIAL PRIMARY KEY, slug TEXT UNIQUE, title TEXT, active BOOLEAN DEFAULT true)');
    const backup = await client.query('SELECT slug, title, active FROM challenges');
    const backupDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir);
    const backupPath = path.join(backupDir, `challenges-backup-db-${Date.now()}.json`);
    fs.writeFileSync(backupPath, JSON.stringify(backup.rows, null, 2));
    await client.query('TRUNCATE TABLE challenges');
    await client.query("INSERT INTO challenges (slug, title, active) VALUES ('csrf','CSRF Challenge', true), ('xss','XSS Challenge', true), ('metasploit','Metasploit Challenge', true)");
    await client.end();
    console.log('Pruned DB challenges and created backup at', backupPath);
    return true;
  } catch (e) {
    console.warn('Skipping DB prune (no DB or error):', e.message);
    return false;
  }
}

(async () => {
  const tsPruned = backupAndPruneTSFile();
  const dbPruned = await pruneDatabaseIfPresent();
  if (!tsPruned && !dbPruned) {
    console.log('No challenges source found to prune.');
  }
})();


