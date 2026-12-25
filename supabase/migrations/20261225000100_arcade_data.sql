-- Ordinary application data model. No access-control configuration is included.
-- Apply only in an appropriate development environment until access controls are supplied separately.
create table public.players (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (char_length(trim(display_name)) between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.games (
  id text primary key,
  name_ar text not null,
  name_en text not null,
  description text not null default '',
  is_active boolean not null default true,
  display_order integer not null default 0,
  configuration jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id),
  game_id text not null references public.games(id),
  started_at timestamptz not null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  check (completed_at is null or completed_at >= started_at)
);
create table public.game_attempts (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.game_sessions(id),
  player_id uuid not null references public.players(id),
  game_id text not null references public.games(id),
  score integer not null,
  started_at timestamptz not null,
  completed_at timestamptz not null,
  duration_seconds numeric not null check (duration_seconds >= 0),
  statistics jsonb not null default '{}'::jsonb,
  outcome text not null default 'completed' check (outcome in ('completed','failed')),
  verification_status text not null default 'unverified' check (verification_status = 'unverified'),
  created_at timestamptz not null default now(),
  check (completed_at >= started_at)
);
create index game_attempts_player_time_idx on public.game_attempts(player_id, completed_at desc);
create index game_attempts_game_player_score_idx on public.game_attempts(game_id, player_id, score desc);
create index game_sessions_player_time_idx on public.game_sessions(player_id, started_at desc);
create table public.achievements (
  id text primary key,
  name_ar text not null,
  description_ar text not null,
  icon text not null,
  created_at timestamptz not null default now()
);
create table public.player_achievements (
  player_id uuid not null references public.players(id),
  achievement_id text not null references public.achievements(id),
  unlocked_at timestamptz not null default now(),
  primary key (player_id, achievement_id)
);
create table public.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
create table public.brain_rush_questions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) > 0),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index brain_rush_questions_order_idx on public.brain_rush_questions(display_order, created_at);
create table public.reaction_challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) > 0),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reaction_challenges_order_idx on public.reaction_challenges(display_order, created_at);
create table public.memory_content (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) > 0),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index memory_content_order_idx on public.memory_content(display_order, created_at);
create table public.escape_room_content (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) > 0),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index escape_room_content_order_idx on public.escape_room_content(display_order, created_at);

insert into public.games(id,name_ar,name_en,description,display_order) values
 ('brain-rush','تحدي سرعة الدماغ','Brain Rush','خمسة أسئلة متدرجة',1),
 ('reaction','لا تكبس الغلط!','Reaction','تحديات سرعة الاستجابة',2),
 ('memory','اختبر ذاكرتك','Memory','مطابقة أزواج البطاقات',3),
 ('escape-room','اهرب من الغرفة','Escape Room','ألغاز الغرفة المترابطة',4);
insert into public.achievements(id,name_ar,description_ar,icon) values
 ('first-victory','أول انتصار','أكمل تحديًا بنجاح للمرة الأولى','trophy'),
 ('brain-master','إتقان تحدي الدماغ','احصل على ١٠٠ نقطة في تحدي الدماغ','brain'),
 ('speed-demon','سرعة استثنائية','أكمل مستويات الاستجابة العشرة','zap'),
 ('memory-champion','بطل الذاكرة','أكمل مستويات الذاكرة الثلاثة','memory'),
 ('escape-artist','خبير الهروب','اهرب من الغرفة بنجاح','key'),
 ('arcade-explorer','تجربة جميع الألعاب','العب الألعاب الأربع','compass');
insert into public.settings(key,value) values ('arcade',
 '{"title":"ITRIPLE ARCADE","welcomeMessage":"أهلًا بك في عالم التحديات","soundEffects":false,"boothMode":false,"idleSeconds":90,"leaderboardVisible":true}'::jsonb);

-- Read-only aggregates over the records visible to the caller.
create function public.arcade_leaderboard(p_game text default null, p_limit integer default 20, p_offset integer default 0)
returns table(player_id uuid, display_name text, rank bigint, score bigint, games_played bigint, attempts bigint, statistics jsonb)
language sql stable as $$
  with best as (
    select a.player_id, a.game_id, max(a.score) as best_score, count(*) as n
    from public.game_attempts a
    where p_game is null or a.game_id = p_game
    group by a.player_id, a.game_id
  ), totals as (
    select b.player_id, sum(b.best_score)::bigint as score, count(*) as games_played, sum(b.n)::bigint as attempts
    from best b group by b.player_id
  ), ranked as (
    select t.*, dense_rank() over (order by t.score desc) as rank from totals t
  )
  select r.player_id, p.display_name, r.rank, r.score, r.games_played, r.attempts,
    case when p_game is null then '{}'::jsonb else coalesce((
      select a.statistics from public.game_attempts a
      where a.player_id = r.player_id and a.game_id = p_game
      order by a.score desc, a.completed_at desc limit 1
    ), '{}'::jsonb) end
  from ranked r join public.players p on p.id = r.player_id
  order by r.rank, p.display_name, r.player_id
  limit greatest(1, least(p_limit, 100)) offset greatest(0, p_offset);
$$;
create function public.arcade_player_summary(p_player uuid)
returns jsonb language sql stable as $$
  with per_game as (
    select a.game_id, max(a.score) as best_score, count(*) as attempts
    from public.game_attempts a where a.player_id = p_player group by a.game_id
  ), recent as (
    select id, game_id, score, completed_at, statistics
    from public.game_attempts where player_id = p_player order by completed_at desc limit 10
  )
  select jsonb_build_object(
    'attempts', coalesce((select sum(attempts) from per_game), 0),
    'games_played', (select count(*) from per_game),
    'global_score', coalesce((select sum(best_score) from per_game), 0),
    'per_game', coalesce((select jsonb_agg(to_jsonb(g)) from per_game g), '[]'::jsonb),
    'recent', coalesce((select jsonb_agg(to_jsonb(r) order by r.completed_at desc) from recent r), '[]'::jsonb),
    'achievements', coalesce((select jsonb_agg(to_jsonb(pa)) from public.player_achievements pa where pa.player_id = p_player), '[]'::jsonb)
  );
$$;

create function public.arcade_dashboard_summary()
returns jsonb language sql stable as $$
  with counts as (
    select g.id, g.name_ar, count(a.id) as n
    from public.games g left join public.game_attempts a on a.game_id = g.id
    group by g.id, g.name_ar, g.display_order
  )
  select jsonb_build_object(
    'players', (select count(*) from public.players),
    'attempts', (select count(*) from public.game_attempts),
    'completed', (select count(*) from public.game_attempts where outcome = 'completed'),
    'average_score', coalesce((select round(avg(score), 1) from public.game_attempts), 0),
    'counts', coalesce((select jsonb_agg(jsonb_build_object('game', name_ar, 'count', n) order by n desc, id) from counts), '[]'::jsonb)
  );
$$;
