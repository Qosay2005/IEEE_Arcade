# Frontend deployment

```sh
npm ci
npm run typecheck
npm run test:data
npm run build
```

Publish `dist/` on a static host configured to serve `index.html` for application routes. Preview the build with `npm run preview`.

Vite environment variables are read at build time. The data schema and setup notes are in SUPABASE_SETUP.md. The current database model and unprotected development workspace are not suitable for production administration. The workspace is included only in development builds.

No Supabase migrations or deployments were performed.
