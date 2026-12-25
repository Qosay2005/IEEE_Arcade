# ITRIPLE ARCADE

An Arabic RTL arcade built with React 19, Vite, TypeScript, Tailwind CSS, Motion, Lucide and TanStack Query.

## Run

```sh
npm ci
npm run dev
```

```sh
npm run typecheck
npm run test:data
npm run build
npm run preview
```

## Features

- Four playable games in `src/features/`, with shared timers, result screens and local fallbacks.
- Profiles at `/profile` and rankings at `/leaderboard` and `/leaderboard/:gameId`.
- Ordinary Supabase data services in `src/data/` for unverified results, catalog, settings and provisional achievements.
- A development-only data workspace at `/admin` for editing the catalog, games and settings. It has no access control and is unsuitable for production administration.
- Booth Mode with fullscreen controls and a configurable idle timer. See [BOOTH_MODE.md](BOOTH_MODE.md).

## Setup and status

See [SUPABASE_SETUP.md](SUPABASE_SETUP.md) for the migration files and configuration, [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) for the data model, and [PHASE_4_STATUS.md](PHASE_4_STATUS.md) for verification and limitations.

The application can run locally without a database. Results submitted by the browser are unverified. No authentication, authorization, RLS or trusted score validation is implemented.

## Structure

- `src/app/` — routes
- `src/components/` — shared layout and UI
- `src/data/` — data services, queries and provisional progress calculations
- `src/features/` — games, Booth Mode and development workspace
- `supabase/migrations/` — application schema and initial catalog
- `scripts/` — local data tests, connection check and catalog seed generator
- `assets/` — original supplied images
