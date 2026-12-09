-- Add a database-managed creation timestamp for automatic package ordering.
-- Existing packages keep their previous sort order during the one-time backfill.
alter table public.packages
  add column if not exists created_at timestamptz;

with ranked as (
  select
    id,
    row_number() over (order by sort asc nulls last, name asc, id asc) as position
  from public.packages
  where created_at is null
)
update public.packages as packages
set created_at = timestamptz '2000-01-01 00:00:00+00' + ranked.position * interval '1 second'
from ranked
where packages.id = ranked.id;

alter table public.packages
  alter column created_at set default now(),
  alter column created_at set not null;
