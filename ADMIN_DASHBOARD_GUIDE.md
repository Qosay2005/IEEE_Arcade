# Admin workspace

Run `npm run dev` and open `/admin`. The workspace is development-only. Production admin routes are excluded.

- Overview displays database totals and recent activity.
- Players supports search, profile and history, name editing and individual or bulk deletion. Deletion is confirmed and refuses records with related history. Bulk deletion reports successful and failed items separately.
- Games supports creating drafts, editing metadata, previewing cards, publishing, enabling, hiding and archiving.
- Questions and timers link to the appropriate game editor.
- Leaderboards supports global, per-game and selected-player resets. A reset records a cutoff and preserves profiles and attempts.
- Music and sound effects manages the library and scope assignments.
- Website content and general settings persist through the settings service.

Database changes require the migrations described in DATABASE_SCHEMA.md. No live writes were performed during this upgrade.

