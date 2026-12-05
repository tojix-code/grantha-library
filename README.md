# Grantha Library — Slice 2 (real web app)

Multilingual digital library and knowledge sharing platform for
government schools. Next.js (App Router, TypeScript) + Prisma + Supabase
(PostgreSQL), deployed on Vercel. Built for Review II (Sat 12 Dec 2026).

This is the real product. The Slice 1 demo
(https://grantha-library-demo.vercel.app) stays live untouched — its
content (16 books, 83 quiz questions, 8 videos) is the seed data here.

## What is built

- **Foundation**: Next.js app, Prisma schema (PostgreSQL), real login
  (email + password, bcrypt) with roles student / teacher / admin.
- **Student flow**: dashboard, library (filters by language/subject/class,
  search, sort), reader (chapters, margin notes, saved progress), videos,
  quizzes with timer + per-question review, attempt history, leaderboard.
- **Teacher add/share**: add books, study notes and videos (go to admin
  approval first), Question Bank Builder, Teacher's Picks shelf.
- **Admin approval/usage**: approve/reject teacher content, users table,
  analytics (most-read books, language-wise usage, quiz stats).
- **Exam Prep**: timed practice sets by subject and class, mock-test style.
- **Unique touches**: reading streaks + badges/points (+10 per correct
  quiz answer, +5 for a correct Question of the Day), a daily Question of
  the Day on the dashboard, Teacher's Picks shelf.

Demo accounts (seeded): `aditya@grantha.local` / `student123` (student),
`teacher@grantha.local` / `teacher123`, `admin@grantha.local` / `admin123`.

## Setup

### 1. Create the Supabase database (free)

- Create a free project at https://supabase.com (pick the closest
  region, e.g. Mumbai or Singapore) and set a database password.
- In the project: Settings → Database → Connection string. Copy the
  **Transaction pooler** string (port 6543) and the **Direct connection**
  string (port 5432), replacing `[YOUR-DATABASE-PASSWORD]` in both with
  the password you set.

### 2. Environment variables

```sh
cp .env.example .env
# then edit .env and paste your real DATABASE_URL
# and set SESSION_SECRET to a long random string, e.g.:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

For password-reset emails, set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` to a
Resend API key and a verified sender address. Configure these in Vercel
Project Settings → Environment Variables for deployed environments.

**Never commit `.env` to GitHub and never paste its values in chat.**
`.env` is gitignored. On Vercel, set the same variables in
Project Settings → Environment Variables instead of uploading a file.

### 3. Install, migrate, seed, run

```sh
npm install
npx prisma db push               # creates all tables in Supabase (no migration files yet)
npx prisma db seed               # loads the 16 books, 83 questions, 8 videos
npm run dev                      # http://localhost:3000
```

If `npm install` fails while downloading Prisma engine binaries
(the sandbox proxy can reset the download), run
`bash scripts/fix-prisma-engines.sh` and then retry the Prisma command.

### 4. Deploy to Vercel (its own new project — not the demo)

1. Push this repo to GitHub.
2. In Vercel: Add New → Project → import this repo.
3. Set `DATABASE_URL` (pooler), `DIRECT_URL` (direct) and `SESSION_SECRET` in Environment Variables.
4. Deploy. Then run once, with the direct connection:
   `DATABASE_URL="$DIRECT_URL" npx prisma db push && DATABASE_URL="$DIRECT_URL" npx prisma db seed`
   (or add them as a Vercel Build Command — tables and seed first, then deploy).

## Project layout

- `prisma/schema.prisma` — data model (PostgreSQL)
- `prisma/seed.ts` + `prisma/seed-data/` — real Slice 1 demo content
- `src/lib/` — Prisma client, auth (JWT cookie sessions), gamification
  (points/streaks/badges), Question of the Day
- `src/app/` — pages: `/` landing, `/login`, `/register`, `/dashboard`,
  `/library`, `/videos`, `/quiz/[slug]`, `/results`, `/exam-prep`,
  `/teacher`, `/admin`
- `src/app/api/` — auth, quiz submit, progress, notes, bookmarks,
  videos, qotd, teacher + admin endpoints
- `src/components/` — Header, BookCard, QotdCard, PicksShelf,
  StreakBadges, QuizRunner, ExamRunner

## Notes

- The Prisma CLI here is v7 (`prisma` binary). Config lives in
  `prisma.config.ts`; `DATABASE_URL` must be in the process environment
  when running Prisma commands (export it, or prefix the command).
- `next build` works without a live database because
  all data pages are `force-dynamic`; `db push` and `db seed`
  need a real `DATABASE_URL` — use the direct connection for those two.
