create table public.audio_assets (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  path text not null unique,
  kind text not null check (kind in ('music', 'effect')),
  category text not null default '',
  duration_seconds numeric check (duration_seconds is null or duration_seconds >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.audio_profiles (
  scope text primary key,
  configuration jsonb not null default '{}'::jsonb check (jsonb_typeof(configuration) = 'object'),
  updated_at timestamptz not null default now()
);

