# Application data model

The first migration defines these ordinary application tables.

| Table | Purpose |
|---|---|
| players | Display names and creation timestamps |
| games | Game names, ordering, activity and configuration |
| game_sessions | Client-described play sessions |
| game_attempts | One unverified result per session, with statistics |
| achievements | Achievement names, descriptions and icons |
| player_achievements | Provisional achievement history |
| settings | Arcade and Booth Mode preferences |
| brain_rush_questions | Question text, choices and configuration |
| reaction_challenges | Instructions, choices and timing |
| memory_content | Level dimensions, timing and points |
| escape_room_content | Ordered descriptions, clues and hints |

The second migration seeds the catalog. The schema includes primary and foreign keys, timestamps, checks and indexes. The ordinary aggregate functions `arcade_leaderboard`, `arcade_player_summary` and `arcade_dashboard_summary` return summaries without downloading all attempts.

Global scores sum the best recorded score in each game. Individual rankings use the best score for the selected game. All records are unverified and player IDs are ordinary database identifiers, not authenticated identities.

Achievements are provisional client-calculated milestones. First Victory uses a score threshold of 60 in Brain Rush or 200 in Reaction, or the default maximum in Memory or Escape Room. The remaining milestones use the default maximum scores or participation in all four games. The player-achievement primary key avoids duplicate rows.
