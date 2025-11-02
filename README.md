# Let Us Hack - CTF Platform

A modern cybersecurity CTF (Capture The Flag) challenge platform built with Next.js 15, PostgreSQL, and local JWT authentication.

## Features

- 🔐 **Single-Device Authentication** - Users can only be logged in on one device at a time
- 🎯 **CTF Challenges** - Browse and solve cybersecurity challenges with difficulty levels
- 🏆 **Leaderboard** - Real-time rankings based on challenge completions
- 📱 **Responsive Design** - Mobile-friendly interface with hamburger menu
- 🔔 **Notifications** - In-app notification system for important updates
- 👤 **User Profiles** - Track progress and points across multiple challenge categories

## Tech Stack

- **Frontend**: Next.js 15.5.4 (App Router), React, TailwindCSS
- **Backend**: Next.js API Routes, PostgreSQL
- **Authentication**: JWT with HTTP-only cookies, bcrypt password hashing
- **Database**: PostgreSQL with `pg` driver
- **Deployment**: Supports network IP access for LAN testing

## Quick Start

### Prerequisites

- Node.js 18+ 
- PostgreSQL 12+
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd basic-website
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment variables**

Create a `.env.local` file in the root directory:

```bash
# PostgreSQL Connection
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=your_password_here
PGDATABASE=letushack_db

# Optional: Root database for initial setup
PGROOTDATABASE=postgres

# JWT Secret (change in production!)
JWT_SECRET_LOCAL=your-super-secret-key-change-in-production

# Optional: Default IP for test users
DEFAULT_IP_ADDRESS=0.0.0.0
```

4. **Initialize database**

The database will be automatically initialized when you run the dev server:

```bash
npm run dev
```

Or manually run:
```bash
node scripts/init-db.js
```

5. **Create test users** (optional)
```bash
node scripts/create-test-users.js
```

This creates 5 test users. Credentials are saved in `test-users-credentials.txt`.

6. **Access the application**
```bash
# Local development
http://localhost:3000

# Network access (for testing on other devices)
http://192.168.x.x:3000
```

## Database Schema

### Users Table
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255),
  ip_address VARCHAR(255),
  last_activity TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  session_token VARCHAR(255)  -- For single-device auth
);
```

### Points Table
```sql
CREATE TABLE points (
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
```

### Notifications Table
```sql
CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) DEFAULT 'info',
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);
```

### Labs & Lab Scores Tables
```sql
CREATE TABLE labs (
  lab_id SERIAL PRIMARY KEY,
  lab_name VARCHAR(255) NOT NULL,
  lab_description TEXT,
  lab_tags TEXT[],
  level INT,
  max_score INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE lab_scores (
  score_id SERIAL PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL,
  lab_id INT NOT NULL,
  score INT DEFAULT 0,
  solved BOOLEAN DEFAULT FALSE,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  FOREIGN KEY (lab_id) REFERENCES labs(lab_id) ON DELETE CASCADE
);
```

## Key Features

### Single-Device Authentication

Users can only maintain one active session. When logging in from a new device:
- Previous session is automatically invalidated
- Old device is logged out on next request
- User sees "session expired" message

**How it works:**
- Each login generates a unique `session_token` (256-bit cryptographically secure)
- Token is stored in database and embedded in JWT
- Middleware validates token on every protected route
- Token mismatch triggers automatic logout

### Registration Status

⚠️ **Registration is currently disabled** for security reasons. Contact an administrator for access.

To re-enable registration:
1. Uncomment code in `src/app/register/page.tsx`
2. Remove 403 response in `src/app/api/register/route.ts`
3. Uncomment registration link in `src/app/login/page.tsx`

See `REGISTRATION_DISABLED.md` for detailed rollback instructions.

## Project Structure

```
basic-website/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── api/               # API routes
│   │   │   ├── auth/          # Authentication endpoints
│   │   │   ├── login/         # Login API
│   │   │   ├── register/      # Registration API (disabled)
│   │   │   ├── notifications/ # Notifications API
│   │   │   └── leaderboard/   # Leaderboard API
│   │   ├── components/        # Shared components
│   │   ├── dashboard/         # Dashboard page & components
│   │   ├── leaderboard/       # Leaderboard page
│   │   ├── login/            # Login page
│   │   └── register/          # Register page (disabled)
│   ├── lib/                   # Utility functions
│   │   ├── auth.ts           # JWT authentication
│   │   ├── db.ts             # Database connection
│   │   └── encryption.ts     # Encryption utilities
│   └── middleware.ts         # Auth & session middleware
├── scripts/
│   ├── init-db.js            # Database initialization
│   ├── create-test-users.js  # Create test users
│   └── add-session-tracking.js # Session migration (legacy)
└── public/                   # Static assets
    ├── luh_logo.png         # Platform logo
    └── favicon.ico          # Browser favicon
```

## Development Scripts

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Initialize database
node scripts/init-db.js

# Create test users
node scripts/create-test-users.js
```

## API Endpoints

### Authentication
- `POST /api/login` - User login
- `POST /api/register` - User registration (disabled)
- `POST /api/auth/logout` - User logout
- `GET /api/auth/check` - Check auth status
- `POST /api/auth/validate-session` - Internal session validation

### User Data
- `GET /api/notifications` - Fetch user notifications
- `POST /api/notifications` - Mark notifications as read
- `GET /api/leaderboard` - Fetch leaderboard rankings

### Labs & Challenges
- `GET /api/labs` - Fetch available labs
- `GET /api/lab_scores` - Fetch user lab scores
- `POST /api/lab_scores/update` - Update lab score

### Points
- `POST /api/points/update` - Update user points

## Security Features

- ✅ HTTP-only JWT cookies
- ✅ bcrypt password hashing (12 salt rounds)
- ✅ Session token validation
- ✅ Single-device enforcement
- ✅ CSRF protection via SameSite cookies
- ✅ SQL injection prevention (parameterized queries)
- ✅ XSS protection (React auto-escaping)

## Deployment

### Environment Variables for Production

Update `.env.local` or configure environment variables:

```bash
# Database (update for production)
PGHOST=your-production-db-host
PGPORT=5432
PGUSER=your-db-user
PGPASSWORD=your-secure-password
PGDATABASE=letushack_db

# JWT Secret (REQUIRED - generate a strong secret!)
JWT_SECRET_LOCAL=your-very-strong-secret-key-here

# Node Environment
NODE_ENV=production
```

### Build & Run

```bash
# Build the application
npm run build

# Start production server
npm start
```

### Network Access

The application supports network IP access for LAN testing:
- Local: `http://localhost:3000`
- Network: `http://192.168.x.x:3000`

## Troubleshooting

### Database Connection Errors
- Verify PostgreSQL is running
- Check `.env.local` credentials
- Ensure database exists: `createdb letushack_db`

### Session Validation Errors
- Clear browser cookies
- Check console for `[SESSION_INVALID]` logs
- Verify `session_token` column exists in users table

### Asset Loading Issues
- Ensure static files are in `/public` directory
- Check middleware allows file extensions (.png, .jpg, etc.)
- Clear Next.js cache: `rm -rf .next`

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit changes: `git commit -am 'Add new feature'`
4. Push to branch: `git push origin feature/your-feature`
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For issues or questions:
- Open a GitHub issue
- Contact the development team

---

**Built with ❤️ for cybersecurity education**