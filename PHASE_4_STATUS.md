# Website and workspace upgrade

## Implemented locally

The welcome hero displays the event identity. The development workspace includes website and general settings, game-specific configuration forms, content editors and player management. New game runs capture configured values. Existing results are unchanged.

Three migrations extend website settings, provide duplicate-name review and enforce normalized name uniqueness after existing duplicates are resolved.

## Verification

TypeScript, local data tests and the production build passed. The local browser showed the welcome hero, website editor, game list and game configuration form. No live writes or migrations were performed.

## Limits

The admin workspace remains development-only and is not a production administration interface. Escape Room interactions retain their fixed sequence. Live persistence, concurrent registration and migration execution remain unverified. Apply migrations in a suitable development database and review duplicates before enabling the unique index.

