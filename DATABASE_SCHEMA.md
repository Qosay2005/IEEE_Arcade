# Application data model

The first migration creates players, games, game_sessions, game_attempts, achievements, player_achievements, settings, brain_rush_questions, reaction_challenges, memory_content and escape_room_content. The second seeds the catalog. Aggregate functions supply paginated rankings and player and dashboard summaries.

Additional migrations extend the existing arcade settings record with website fields, create a duplicate-name review view and add a normalized player-name unique index. The unique index migration stops if duplicates exist. Review `player_name_duplicates`, rename records after reviewing their history, then retry the migration. No records are merged or deleted by these migrations.

Game configuration lives in `games.configuration`. Game-specific content lives in each game's content table as structured JSON. Settings live in the `settings` row with key `arcade`.

The migrations have not been applied by this work. Apply them in a development database before relying on new database behavior.

