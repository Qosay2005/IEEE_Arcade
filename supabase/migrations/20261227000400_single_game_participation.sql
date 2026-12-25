-- Existing sessions retain their original values. New starts reserve one slot.
alter table public.game_sessions add column participation_start boolean not null default false;
alter table public.game_sessions alter column participation_start set default true;
create unique index game_sessions_one_participation_idx
  on public.game_sessions(player_id, game_id) where participation_start;

-- Historical attempts also count, including failed games and leaderboard resets.
create function public.arcade_played_games(p_player uuid)
returns table(game_id text) language sql stable as $$
  select s.game_id from public.game_sessions s
    where s.player_id = p_player and s.participation_start
  union
  select a.game_id from public.game_attempts a where a.player_id = p_player;
$$;

create function public.arcade_start_game(p_player uuid, p_game text)
returns table(session_id uuid, started_at timestamptz) language plpgsql as $$
declare
  v_id uuid;
  v_start timestamptz := now();
begin
  if p_player is null or p_game is null or
     not exists (select 1 from public.players where id = p_player) then
    raise exception 'INVALID_GAME_START';
  end if;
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
  exception when unique_violation then
    raise exception 'GAME_ALREADY_PLAYED';
  end;
  return query select v_id, v_start;
end $$;
