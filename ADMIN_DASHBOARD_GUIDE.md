# Development workspace

Run `npm run dev` and open `/admin`. The workspace is available in development builds only. Production builds do not include its routes.

- Overview shows database totals and recent activity.
- Players supports search, editing names, paginated history and duplicate review. Deletion requires confirmation and fails if related records remain. Resolve duplicates by reviewing and renaming individual records.
- Games links to each game's metadata, visibility, instructions and time/scoring controls.
- The four content pages support editing, duplication, ordering, activation and confirmed deletion. Brain Rush supports four options and an explanation. Reaction has a button editor.
- Website content includes a preview. General settings control registration, maintenance, profile and leaderboard visibility, and Booth Mode.

Saving uses the configured Supabase client. Errors are displayed in the workspace. Live writes require a database with the existing application schema.

