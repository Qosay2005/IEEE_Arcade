-- Archived players retain their history but no longer reserve a display name.
-- Keep the same normalization and uniqueness rule for active players.
begin;
create unique index players_active_normalized_name_unique
  on public.players (lower(btrim(regexp_replace(display_name, '[[:space:]]+', ' ', 'g'))))
  where archived_at is null;
drop index public.players_normalized_name_unique;

create or replace view public.player_name_duplicates as
select lower(btrim(regexp_replace(display_name, '[[:space:]]+', ' ', 'g'))) as normalized_name,
       array_agg(id order by created_at, id) as player_ids,
       count(*) as player_count
from public.players
where archived_at is null
group by 1
having count(*) > 1;
commit;
