-- Additional quiz templates share the existing question table.
alter table public.brain_rush_questions
  add column game_id text not null default 'brain-rush' references public.games(id);
create index brain_questions_game_order_idx on public.brain_rush_questions(game_id, display_order);
alter table public.reaction_challenges
  add column game_id text not null default 'reaction' references public.games(id);
alter table public.memory_content
  add column game_id text not null default 'memory' references public.games(id);
alter table public.escape_room_content
  add column game_id text not null default 'escape-room' references public.games(id);
create index reaction_game_order_idx on public.reaction_challenges(game_id, display_order);
create index memory_game_order_idx on public.memory_content(game_id, display_order);
create index escape_game_order_idx on public.escape_room_content(game_id, display_order);
-- Existing game metadata and lifecycle live in games.configuration.
-- Existing rows remain published when no lifecycle value is set.

