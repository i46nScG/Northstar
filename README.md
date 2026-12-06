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
cp .env.example .env
```

Set these variables in `.env`:

```dotenv
DATABASE_URL=your-postgresql-connection-string
UPSTASH_REDIS_REST_URL=https://your-database.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-upstash-redis-rest-token
SESSION_SECRET=your-random-secret-at-least-32-characters
```

Apply the checked-in database migrations, then start the app:

```bash
npx prisma migrate deploy
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:3000

The Vite development server proxies `/api` requests to Express. `npm run build` generates Prisma Client and builds the frontend.

## Deploy to Vercel

1. Import the repository as a Vercel project. The build command and output directory are configured in `vercel.json`.
2. Set `DATABASE_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `SESSION_SECRET` in Vercel Project Settings for every environment you use.
3. Use the pooled PostgreSQL connection URL from Neon for serverless runtime access. Keep all credentials in Vercel environment variables, never in source control.
4. Run `npx prisma migrate deploy` against the target database whenever new migrations are added, then deploy the app.

The `api/express.js` function forwards API requests to the Express application through an explicit rewrite in `vercel.json`. This avoids relying on catch-all function file mapping. Vercel serves the Vite build from `dist`; the second rewrite supports direct navigation to React Router pages.

If a deployed function reports that `DATABASE_URL` is missing, add the Neon PostgreSQL connection string as the `DATABASE_URL` environment variable in Vercel for the affected environment (Production, Preview, or Development), then redeploy. Do not expose the connection string in source control or logs.

## Features

- Account registration, login, and session-based authentication
- Text-only posts, replies, likes, and feed
- Public/private profiles and follow requests
- User and post search
- Notifications
- Dark and light themes
- Responsive layout and page/interactions animations
