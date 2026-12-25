-- Review existing duplicates before creating the unique index.
-- Run this query separately to list the affected records:
-- select lower(btrim(regexp_replace(display_name, '[[:space:]]+', ' ', 'g'))) as normalized_name,
--        array_agg(id order by created_at) as player_ids, count(*)
-- from public.players group by 1 having count(*) > 1;
do $$
begin
  if exists (
    select 1 from public.players
    group by lower(btrim(regexp_replace(display_name, '[[:space:]]+', ' ', 'g')))
    having count(*) > 1
  ) then
    raise exception 'Duplicate normalized player names exist. Review and rename records before applying this migration. No records were changed.';
  end if;
end $$;
create unique index players_normalized_name_unique
on public.players (lower(btrim(regexp_replace(display_name, '[[:space:]]+', ' ', 'g'))));


