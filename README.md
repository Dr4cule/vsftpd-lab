## Letushack (temporary rename from "cyberlearn")

/* PROJECT_RENAME: cyberlearn -> Letushack (temporary)
   ROLLBACK_INSTRUCTIONS: Revert package.json name and any renamed references. */

Temporary local auth mode is enabled:

- Remote auth (StackAuth) is commented out.
- Local Postgres endpoints: `POST /api/register`, `POST /api/login`.
- Leaderboard is a placeholder at `/leaderboard`.
- Root (`/`) loads Dashboard; Landing is at `/landing` (logo links there).

### Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:3000 to view. Root loads Dashboard directly.

### Test Local Auth

```bash
# register
curl -s -X POST http://localhost:3000/api/register \
  -H "Content-Type: application/json" \
  -d '{"roll_number":"r1","password":"pass1234","name":"John Doe"}'

# login
curl -s -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{"roll_number":"r1","password":"pass1234"}'
```

Environment:

- Set `DATABASE_URL` (or `POSTGRES_URL`) to your local Postgres
- Set `JWT_SECRET_LOCAL` for local token signing

Rollback helper:

```bash
bash scripts/restore-auth.sh
```