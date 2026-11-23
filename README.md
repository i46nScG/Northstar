# Northstar — React Authentication

A simple authentication app built with React, Vite, Radix UI, Framer Motion, Express, and Upstash Redis.

## Requirements

- Node.js 20 or newer
- npm
- An Upstash Redis database

## Run locally

```bash
npm install
cp .env.example .env
```

Set your Upstash database credentials and session secret in `.env`. Generate a random `SESSION_SECRET` that is at least 32 characters long:

```bash
node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"
```

Required environment variables:

```dotenv
SESSION_SECRET=replace-with-a-random-secret-at-least-32-characters
UPSTASH_REDIS_REST_URL=https://your-database.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-upstash-redis-rest-token
```

Start the app:

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:3000

The Vite development server proxies `/api` requests to Express.

## Deploy to Vercel

1. Create an Upstash Redis database and copy its REST URL and REST token from the database page. You can also connect the database through the Upstash integration in Vercel.
2. Import this repository as a new project in Vercel. The build command and output directory are configured in `vercel.json` (`npm run build` and `dist`).
3. Add the following environment variables in **Project Settings → Environment Variables** for each environment you use:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
   - `SESSION_SECRET` — a random value of at least 32 characters; do not use the example value.
4. Deploy or redeploy the project.

The `api/[...path].js` file runs the Express endpoints as a Vercel Function. The React frontend is served as static assets, while authentication data and sessions are stored in Upstash Redis instead of the serverless filesystem.

## Run in local production mode

```bash
npm run build
npm start
```

Express serves the built React app from `dist`.

## Features

- Registration and login
- Password hashing with bcrypt
- Session-based authentication with sessions stored in Upstash Redis
- Account storage in Upstash Redis with unique usernames
- CSRF token validation for state-changing API requests
- Login and registration rate limiting
- Responsive UI, Radix UI components, and Framer Motion animations

## Notes

- Redis key prefixes: `react-auth:user:` for accounts and `react-auth:session:` for sessions.
- Existing accounts stored in QuickDB are not automatically transferred to Upstash. Recreate or migrate old accounts separately before deleting the old database.
- Registration is open by default. Restrict the registration endpoint if accounts should be invitation-only.
- Use HTTPS in production. The session cookie is marked `Secure` when `NODE_ENV=production`.
- Google Fonts are loaded from Google Fonts; the app has no additional runtime UI framework dependencies beyond those listed above.
