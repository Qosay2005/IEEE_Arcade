# Testing

Run `npm run typecheck`, `npm run test:data` and `npm run build`.

Local tests cover catalog conversion, lifecycle and quiz validation, audio profile bounds, website defaults, name normalization, editor validation and service query construction with a stub client.

The local browser displayed the welcome hero and new-game form. The audio page displayed a database loading error because the new schema was unavailable. No live writes or migrations were performed.

With a prepared development Supabase project, verify creating and publishing each template, editing content and starting a new run, all reset scopes, and audio upload and playback with licensed files. Check mobile layouts and browser autoplay behavior. Live persistence and audio playback remain unverified.

