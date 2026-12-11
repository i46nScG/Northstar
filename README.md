# Northstar

Northstar is a text-only social network with a responsive interface inspired by X. Users can publish posts and replies, follow public or private accounts, and take part in conversations. The application also includes search, notifications, account settings, legal pages, and an administrator panel for moderation and analytics.

## Features

- Account registration, login, and session-based authentication
- Text-only posts and replies, with editing, deletion, likes, and a paginated feed
- Public and private profiles, follow requests, and follower/following lists
- User and post search
- Notifications and unread counts
- Account settings and light/dark themes
- Responsive desktop and mobile navigation, plus a mobile post composer
- Terms of Service and Privacy Policy pages with registration consent
- Admin roles, account moderation, content moderation, and analytics at `/panel`
- Loading skeletons for supported data-driven pages

## Technology

- **Frontend:** React 19, React Router 7, Vite, Tailwind CSS 4, Radix/shadcn-style UI primitives, Motion, and CSS-variable themes
- **Backend:** Node.js and Express 5
- **Database:** PostgreSQL with Prisma ORM 7 and checked-in SQL migrations
- **Sessions:** `express-session` with an Upstash Redis-backed store
- **Validation and security:** Zod, CSRF protection, rate limiting, Helmet, and Cloudflare Turnstile
- **Testing:** Vitest, Supertest, and Testing Library
- **Deployment:** Vercel serves the Vite build and forwards API routes to the Express handler

Shared controls and interactive overlays use Tailwind-based shadcn-style components and Radix primitives. Existing page-specific styles remain in `src/styles.css` for the established layouts and admin visualizations.

## Project layout

```text
api/                 Vercel Express function entry point
prisma/              Prisma schema and database migrations
server/
  config/            Prisma and Redis/session setup
  controllers/       HTTP controllers
  middlewares/       Authentication, CSRF, and Turnstile checks
  routes/            Express API route definitions
  utils/             Shared validation, privacy, pagination, and response helpers
src/
  components/        Shared React UI components
    ui/              Reusable shadcn-style primitives
  context/           Theme context
  hooks/             Shared React hooks
  pages/             Route-level pages
  utils/             Shared frontend API helper
tests/               Unit and HTTP integration regression tests
```

Recent maintenance work consolidated shared privacy and pagination checks on the server, added a shared frontend API helper, and extracted unread-notification polling into a hook. Regression tests cover these shared behaviors alongside key authentication, posting, privacy, and admin API flows.

## Requirements

- Node.js 20.19+, 22.12+, or 24+
- npm
- PostgreSQL
- An Upstash Redis database for local application sessions
- Cloudflare Turnstile keys for registration and login in a real environment

## Local development

1. Install dependencies and make a private development environment file from the single checked-in template:

    ```bash
    npm install
    cp .env.example .env.development
    ```

2. Create a **separate local development database** (do not use a production database):

    ```bash
    createdb northstar_dev
    ```

3. Edit `.env.development`. Set `DATABASE_URL` to the local `northstar_dev` database, and provide development-only Upstash credentials, a session secret of at least 32 characters, and Turnstile keys. Keep `.env.development` private; it is ignored by Git.

    The required variables are:

    ```dotenv
    DATABASE_URL="postgresql://<user>:<password>@localhost:5432/northstar_dev?schema=public"
    UPSTASH_REDIS_REST_URL=https://<your-development-database>.upstash.io
    UPSTASH_REDIS_REST_TOKEN=<development-token>
    SESSION_SECRET=<random-secret-at-least-32-characters>
    VITE_TURNSTILE_SITE_KEY=<turnstile-site-key>
    TURNSTILE_SECRET_KEY=<turnstile-secret-key>
    ```

    `VITE_TURNSTILE_SITE_KEY` is included in the frontend build and is public. `TURNSTILE_SECRET_KEY` is server-only; do not expose it with a `VITE_` prefix.

4. Apply migrations to the development database and start the API and frontend:

    ```bash
    npm run dev:db:deploy
    npm run dev
    ```

    - Frontend: http://localhost:5173
    - API: http://localhost:3000

    Vite proxies `/api` requests to Express. Check the development migration connection with `npm run dev:db:status`.

The development server and development database scripts load `.env.development`. The checked-in `.env.example` is the shared template; copy it to the filename required by the environment you are configuring.

## Tests and build

Run the automated regression suite and production build with:

```bash
npm test
npm run build
```

The integration tests modify and clean records in a dedicated PostgreSQL database named `northstar_test`. They refuse to run if the configured database URL does not identify that exact database. Do not point tests at development or production data.

Create and migrate a local test database before running the suite:

```bash
createdb northstar_test
export TEST_DATABASE_URL="postgresql://<local-user>@localhost/northstar_test?host=/var/run/postgresql&schema=public"
DATABASE_URL="$TEST_DATABASE_URL" npx prisma migrate deploy
npm test
```

Use your local PostgreSQL role and socket in `TEST_DATABASE_URL`. Its database name must be exactly `northstar_test`; test setup checks both the URL and the actual connected database before any test runs. The test suite uses an in-memory session store and mocks Turnstile; it does not verify connectivity to external Redis or Cloudflare services.

`npm run build` generates the Prisma Client and creates the Vite production build in `dist/`.

## Deployment to Vercel

1. Import the repository as a Vercel project. `vercel.json` configures `npm run build`, the `dist` output directory, API forwarding, and client-side route fallback.
2. Configure `DATABASE_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `SESSION_SECRET`, `TURNSTILE_SECRET_KEY`, and `VITE_TURNSTILE_SITE_KEY` in Vercel for each required environment. The frontend site key is public; keep all other credentials private.
3. Use a pooled PostgreSQL connection suitable for serverless runtime access. Keep secrets in Vercel environment variables, never in source control.
4. Whenever migrations are added, apply them to the intended deployment database with `npx prisma migrate deploy`, then deploy the application.

Configure the Cloudflare Turnstile widget to allow the deployed hostname. If `DATABASE_URL` is reported missing by a deployed function, set it for the affected Vercel environment and redeploy. Never include connection strings in source control or logs.
