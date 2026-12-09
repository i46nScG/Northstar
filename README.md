# Northstar — Text-Only Social Network

Northstar is a text-only social app built with React 19, React Router 7, Vite, Express 5, Prisma ORM 7, PostgreSQL, and Upstash Redis.

## Requirements

- Node.js 20.19+, 22.12+, or 24+
- npm
- A PostgreSQL database, such as Neon
- An Upstash Redis database

## Run locally

```bash
npm install
cp .env.development.example .env.development
```

Use a **separate local PostgreSQL database** named `northstar_dev` and a **separate Upstash Redis database** for development. Do not copy production connection strings or reuse the production Upstash database. Create the local PostgreSQL database if it does not exist (for example, `createdb northstar_dev`), then set these values in `.env.development`:

```dotenv
DATABASE_URL="postgresql://postgres:your-local-password@localhost:5432/northstar_dev?schema=public"
UPSTASH_REDIS_REST_URL=https://your-development-database.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-development-upstash-redis-rest-token
SESSION_SECRET=your-random-secret-at-least-32-characters
VITE_TURNSTILE_SITE_KEY=your-cloudflare-turnstile-site-key
TURNSTILE_SECRET_KEY=your-cloudflare-turnstile-secret-key
```

Replace the example database credentials, Upstash URL/token, session secret, and Turnstile keys with development-only values. Keep `.env.development` private; it is ignored by Git. The existing `.env` is not used by the development server or the development migration commands.

Apply the checked-in migrations to the development database, then start both the Express API and Vite frontend:

```bash
npm run dev:db:deploy
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:3000

Check the migration connection with `npm run dev:db:status`. The Vite development server proxies `/api` requests to Express. `npm run build` generates Prisma Client and builds the frontend.

## Deploy to Vercel

1. Import the repository as a Vercel project. The build command and output directory are configured in `vercel.json`.
2. Set `DATABASE_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `SESSION_SECRET` in Vercel Project Settings for every environment you use. Also set `TURNSTILE_SECRET_KEY` (server-only) and `VITE_TURNSTILE_SITE_KEY` (public frontend build variable) for each environment. Set these before deploying so Vite includes the site key in the build, then redeploy whenever it changes.
3. Use the pooled PostgreSQL connection URL from Neon for serverless runtime access. Keep all credentials in Vercel environment variables, never in source control.
4. Run `npx prisma migrate deploy` against the target database whenever new migrations are added, then deploy the app.

Create a Turnstile widget in Cloudflare and allow the deployed hostname (and `localhost` for local development if needed). Put its site key in `VITE_TURNSTILE_SITE_KEY`; this key is intentionally exposed to browsers. Put its secret key in `TURNSTILE_SECRET_KEY`; never prefix the secret with `VITE_` or expose it in frontend code. For local development, set both values in the private `.env.development` file.

The `api/express.js` function forwards API requests to the Express application through an explicit rewrite in `vercel.json`. This avoids relying on catch-all function file mapping. Vercel serves the Vite build from `dist`; the second rewrite supports direct navigation to React Router pages.

If a deployed function reports that `DATABASE_URL` is missing, add the Neon PostgreSQL connection string as the `DATABASE_URL` environment variable in Vercel for the affected environment (Production, Preview, or Development), then redeploy. Do not expose the connection string in source control or logs.

## Features

- Account registration, login, and session-based authentication
- Text-only posts and replies, likes, editing and deletion, and feed
- Public/private profiles, follow requests, and follower/following lists
- User and post search
- Notifications
- Administrator role, verified Admin badge, private-account moderation access, and `/panel` dashboard with analytics charts, user/follow management, and content moderation
- Public Terms of Service and Privacy Policy pages with required registration consent
- Dark and light themes
- Responsive layout and page/interactions animations
