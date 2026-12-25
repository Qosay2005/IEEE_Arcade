-- Archiving retains player IDs, names, sessions, attempts, awards and reset history.
-- The existing normalized-name unique index remains in place, including archived names.
alter table public.players add column archived_at timestamptz;

create or replace function public.arcade_start_game(p_player uuid, p_game text)
returns table(session_id uuid, started_at timestamptz) language plpgsql as $$
declare
  v_id uuid;
  v_start timestamptz := now();
  v_archived timestamptz;
begin
  if p_player is null or p_game is null then raise exception 'INVALID_GAME_START'; end if;
  -- Serialize an archive update against a new start for this player.
  select p.archived_at into v_archived from public.players p where p.id = p_player for update;
  if not found then raise exception 'INVALID_GAME_START'; end if;
  if v_archived is not null then raise exception 'PLAYER_ARCHIVED'; end if;
  if not exists (
    select 1 from public.games g where g.id = p_game and g.is_active
      and coalesce(g.configuration->>'lifecycle', 'published') = 'published'
      and (g.configuration->>'templateId' in ('brain-rush','reaction','memory','escape-room','quiz','true-false')
        or (not (g.configuration ? 'templateId') and g.id in ('brain-rush','reaction','memory','escape-room')))
  ) then raise exception 'INVALID_GAME_START'; end if;
  if exists (select 1 from public.game_attempts a where a.player_id = p_player and a.game_id = p_game) then
    raise exception 'GAME_ALREADY_PLAYED';
  end if;
  begin
    insert into public.game_sessions(player_id, game_id, started_at, participation_start)
      values (p_player, p_game, v_start, true) returning id into v_id;
  exception when unique_violation then raise exception 'GAME_ALREADY_PLAYED'; end;
  return query select v_id, v_start;
end $$;

-- Exclude archived players before calculating ranks. Historical attempts stay intact.
create or replace function public.arcade_leaderboard(p_game text default null, p_limit integer default 20, p_offset integer default 0)
returns table(player_id uuid, display_name text, rank bigint, score bigint, games_played bigint, attempts bigint, statistics jsonb)
language sql stable as $$
  with eligible as (
    select a.* from public.game_attempts a join public.players p on p.id = a.player_id
    where p.archived_at is null and (p_game is null or a.game_id = p_game) and not exists (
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

create or replace function public.arcade_rankings_search(p_game text, p_search text, p_limit integer, p_offset integer)
returns table(player_id uuid, display_name text, rank bigint, score bigint, games_played bigint, attempts bigint, statistics jsonb)
language sql stable as $$
  with eligible as (
    select a.* from public.game_attempts a join public.players p on p.id = a.player_id
    where p.archived_at is null and (p_game is null or a.game_id = p_game) and not exists (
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
