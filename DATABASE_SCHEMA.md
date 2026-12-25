# Application data model

Existing tables include players, games, game_sessions, game_attempts, achievements, player_achievements, settings and four game content tables. Game metadata, lifecycle and rules live in games.configuration. Each content table is scoped by game_id after the lifecycle migration.

New migrations:
- 20261227000100_game_lifecycle.sql adds game references and indexes to existing content tables. Existing rows retain their original game IDs.
- 20261227000200_leaderboard_resets.sql adds reset cutoffs and ranking and summary functions. A reset excludes previous attempts from rankings without deleting attempts or players. The best eligible score per game contributes to global rank.
- 20261227000300_audio_library.sql adds audio asset references and scoped audio profiles.

Earlier migrations include the website settings extension and normalized player-name uniqueness. Review player_name_duplicates before the unique index migration. It stops on duplicates without changing records.

Apply migrations in order to a suitable development database before using the new features. No migration was deployed by this work. Rankings and timestamps remain client-submitted and unverified.


