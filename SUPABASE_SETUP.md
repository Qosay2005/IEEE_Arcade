# Supabase data setup

The frontend reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from its environment. The existing `VITE_SUPABASE_ANON_KEY` name is also supported as a fallback. Do not put private keys or database passwords in frontend environment variables.

## Current connection check

```sh
npm run data:check
```

This performs a read of the games catalog and prints only the HTTP status and database error code. A 404 with PGRST205 means the requested table was not found in the API schema cache. The configured project returned that response during implementation. It does not establish whether any other table exists.

## Migrations

The two files under `supabase/migrations/` create the ordinary data model and seed the game catalog. They have not been applied to the configured project. Review them and apply them in a disposable local Supabase environment first using the Supabase CLI migration workflow.

This schema deliberately excludes authentication, access-control configuration and trusted result validation. Do not use it as a production data store or expose the development workspace as a production administration interface.

After a suitable local database has the migrations, configure the frontend with that environment's URL and public client key and restart Vite. The browser creates an ordinary player record when a name is entered. If the write fails, the welcome page offers local-only play.

## Catalog

The seed contains 45 Brain Rush questions, 30 Reaction challenges, three Memory levels and five Escape Room descriptions. The development workspace edits these records. Catalog changes are loaded at the start of a new game; incomplete catalogs fall back to the local definitions with a notice. Escape Room retains its fixed puzzle mechanics and solutions.

No live migrations, writes or deployments were performed.
