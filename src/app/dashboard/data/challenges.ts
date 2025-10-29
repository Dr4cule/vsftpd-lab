import { Challenge } from '../types/challenge';

/* CHALLENGE_PRUNE_TEMP
   ROLLBACK_INSTRUCTIONS: Restore backup file `data/challenges-backup-<timestamp>.json` and run the restore script. */

export const challenges: Challenge[] = [
  {
    id: 'csrf',
    title: 'CSRF Challenge',
    description: 'Understand and exploit cross-site request forgery scenarios safely.',
    category: 'Web',
    difficulty: 'Easy',
    points: 100,
    solved: false,
    attempts: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'xss',
    title: 'XSS Challenge',
    description: 'Craft safe proof-of-concept XSS payloads and learn mitigations.',
    category: 'Web',
    difficulty: 'Medium',
    points: 200,
    solved: false,
    attempts: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'metasploit',
    title: 'Metasploit Challenge',
    description: 'Explore Metasploit modules and basic exploitation workflow.',
    category: 'Binary Exploitation',
    difficulty: 'Medium',
    points: 250,
    solved: false,
    attempts: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];