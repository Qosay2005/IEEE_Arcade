-- Reset rankings by recording a cutoff. Attempts and profiles remain intact.
create table public.leaderboard_resets (
  id uuid primary key default gen_random_uuid(),
  game_id text references public.games(id),
  player_id uuid references public.players(id),
  reset_at timestamptz not null default now()
);
create index leaderboard_resets_scope_idx on public.leaderboard_resets(game_id, player_id, reset_at desc);
create function public.arcade_reset_leaderboard(p_game text default null, p_players uuid[] default null)
returns void language plpgsql as $$
begin
  if p_game is not null and not exists(select 1 from public.games where id = p_game) then
    raise exception 'Unknown game';
  end if;
  if p_players is null then
    insert into public.leaderboard_resets(game_id) values (p_game);
  else
    if cardinality(p_players) = 0 or exists (
      select 1 from unnest(p_players) p(id) left join public.players x on x.id = p.id where x.id is null
    ) then raise exception 'Invalid players'; end if;
    insert into public.leaderboard_resets(game_id, player_id)
      select p_game, id from (select distinct unnest(p_players) as id) s;
  end if;
end $$;
create or replace function public.arcade_leaderboard(p_game text default null, p_limit integer default 20, p_offset integer default 0)
returns table(player_id uuid, display_name text, rank bigint, score bigint, games_played bigint, attempts bigint, statistics jsonb)
language sql stable as $$
  with eligible as (
    select a.* from public.game_attempts a
    where (p_game is null or a.game_id = p_game) and not exists (
      select 1 from public.leaderboard_resets r
      where (r.game_id is null or r.game_id = a.game_id)
        and (r.player_id is null or r.player_id = a.player_id)
        and (a.created_at <= r.reset_at or a.completed_at <= r.reset_at)
    )
  ), best as (
    select a.player_id, a.game_id, max(a.score) as best_score, count(*) as n
    from eligible a group by a.player_id, a.game_id
  ), totals as (
    select b.player_id, sum(b.best_score)::bigint as score, count(*) as games_played, sum(b.n)::bigint as attempts
    from best b group by b.player_id
  ), ranked as (
    select t.*, dense_rank() over (order by t.score desc) as rank from totals t
  )
  select r.player_id, p.display_name, r.rank, r.score, r.games_played, r.attempts,
    case when p_game is null then '{}'::jsonb else coalesce((
      select a.statistics from eligible a where a.player_id = r.player_id
      order by a.score desc, a.completed_at desc limit 1
    ), '{}'::jsonb) end
  from ranked r join public.players p on p.id = r.player_id
  order by r.rank, p.display_name, r.player_id
  limit greatest(1, least(p_limit, 100)) offset greatest(0, p_offset);
$$;

-- Search ranked results before pagination while retaining their global rank.
create function public.arcade_rankings_search(p_game text, p_search text, p_limit integer, p_offset integer)
returns table(player_id uuid, display_name text, rank bigint, score bigint, games_played bigint, attempts bigint, statistics jsonb)
language sql stable as $$
  with eligible as (
    select a.* from public.game_attempts a
    where (p_game is null or a.game_id = p_game) and not exists (
      select 1 from public.leaderboard_resets r
      where (r.game_id is null or r.game_id = a.game_id)
        and (r.player_id is null or r.player_id = a.player_id) and (a.created_at <= r.reset_at or a.completed_at <= r.reset_at)
    )
  ), best as (
    select player_id, game_id, max(score) as best_score, count(*) as n from eligible group by player_id, game_id
  ), totals as (
    select player_id, sum(best_score)::bigint as score, count(*) as games_played, sum(n)::bigint as attempts
    from best group by player_id
  ), ranked as (
    select t.*, dense_rank() over (order by t.score desc) as rank from totals t
  )
  select r.player_id, p.display_name, r.rank, r.score, r.games_played, r.attempts,
    case when p_game is null then '{}'::jsonb else coalesce((
      select a.statistics from eligible a where a.player_id = r.player_id order by a.score desc, a.completed_at desc limit 1
    ), '{}'::jsonb) end
  from ranked r join public.players p on p.id = r.player_id
  where p_search = '' or position(lower(p_search) in lower(p.display_name)) > 0
  order by r.rank, p.display_name, r.player_id
  limit greatest(1, least(p_limit, 100)) offset greatest(0, p_offset);
$$;
-- Keep the profile's global ranking score aligned with reset cutoffs.
create or replace function public.arcade_player_summary(p_player uuid)
returns jsonb language sql stable as $$
  with per_game as (
    select a.game_id, max(a.score) as best_score, count(*) as attempts
    from public.game_attempts a where a.player_id = p_player group by a.game_id
  ), ranking_best as (
    select a.game_id, max(a.score) as best_score from public.game_attempts a
    where a.player_id = p_player and not exists (
      select 1 from public.leaderboard_resets r
      where (r.game_id is null or r.game_id = a.game_id)
        and (r.player_id is null or r.player_id = a.player_id) and (a.created_at <= r.reset_at or a.completed_at <= r.reset_at)
    ) group by a.game_id
  ), recent as (
    select id, game_id, score, completed_at, statistics
    from public.game_attempts where player_id = p_player order by completed_at desc limit 10
  )
  select jsonb_build_object(
    'attempts', coalesce((select sum(attempts) from per_game), 0),
    'games_played', (select count(*) from per_game),
    'global_score', coalesce((select sum(best_score) from ranking_best), 0),
    'per_game', coalesce((select jsonb_agg(to_jsonb(g)) from per_game g), '[]'::jsonb),
    'recent', coalesce((select jsonb_agg(to_jsonb(r) order by r.completed_at desc) from recent r), '[]'::jsonb),
    'achievements', coalesce((select jsonb_agg(to_jsonb(pa)) from public.player_achievements pa where pa.player_id = p_player), '[]'::jsonb)
  );
$$;

