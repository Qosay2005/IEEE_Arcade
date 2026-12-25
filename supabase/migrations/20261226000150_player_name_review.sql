-- Read-only review of existing names. No player records are changed.
create view public.player_name_duplicates as
select lower(btrim(regexp_replace(display_name, '[[:space:]]+', ' ', 'g'))) as normalized_name,
       array_agg(id order by created_at, id) as player_ids,
       count(*) as player_count
from public.players
group by 1
having count(*) > 1;

