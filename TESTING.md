# Testing

Run `npm run typecheck`, `npm run test:data` and `npm run build`.

The local tests cover catalog conversion, configuration bounds, website defaults, name normalization, editor validation and database service query construction using a stub client.

The local browser was used to inspect the welcome page and the website, game list and game configuration screens in the development workspace. No live database writes were made.

For persistence testing, use a separate development Supabase project with the migrations applied. Check saving and reloading website settings, editing a catalog item, starting a new game with changed timing and points, and reviewing duplicate names before the unique index migration. Check mobile and desktop layouts in the browser. Production admin routes remain disabled.

