-- Whereabouts – database schema for Supabase (Postgres).
-- Run once in Supabase: SQL Editor > New query > paste all of this > Run.
-- Safe to run again: it only creates what's missing and refreshes the rules.
--
-- One row per person per day. A day is either:
--   off = true  -> "Not working" (optional note, e.g. 'Vacation'), no blocks
--   off = false -> 1..8 time blocks, each On-site, Remote or Away, sorted, no overlaps:
--                  [{"start":"08:00","end":"12:00","kind":"onsite","note":""}, ...]
--
-- Stored per row: name, email, date, off + note, time blocks, updated_at. Nothing else.

-- ---------------------------------------------------------------------------
-- 1. Who is asking? The signed-in user's email from their verified login token
--    (never from what the browser sends).
-- ---------------------------------------------------------------------------
create or replace function public.current_email() returns text
language sql stable as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

-- ---------------------------------------------------------------------------
-- 2. Checks the blocks array. Same rules as src/js/store/validate.js.
-- ---------------------------------------------------------------------------
create or replace function public.valid_blocks(blocks jsonb, off boolean)
returns boolean language plpgsql immutable as $$
declare
  b jsonb;
  prev_end text := '';
  has_work boolean := false;
begin
  if jsonb_typeof(blocks) <> 'array' then return false; end if;
  if off then return jsonb_array_length(blocks) = 0; end if;
  if jsonb_array_length(blocks) not between 1 and 8 then return false; end if;

  for b in select value from jsonb_array_elements(blocks) loop
    if not (b ->> 'start' ~ '^([01]\d|2[0-3]):[0-5]\d$' and b ->> 'end' ~ '^([01]\d|2[0-3]):[0-5]\d$') then
      return false;
    end if;
    if b ->> 'start' >= b ->> 'end' then return false; end if;           -- end after start
    if b ->> 'start' < prev_end then return false; end if;               -- sorted, no overlap
    if b ->> 'kind' not in ('onsite', 'remote', 'away') then return false; end if;
    if char_length(coalesce(b ->> 'note', '')) > 140 then return false; end if;
    if b ->> 'kind' <> 'away' then has_work := true; end if;
    prev_end := b ->> 'end';
  end loop;
  return has_work;                                                       -- at least one On-site/Remote block
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. The table
-- ---------------------------------------------------------------------------
create table if not exists public.schedules (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 200),
  email       text not null default public.current_email() check (email = lower(email)),
  date        date not null,
  off         boolean not null default false,
  note        text not null default '' check (char_length(note) <= 140),  -- reason for a day off
  blocks      jsonb not null default '[]'::jsonb,
  updated_at  timestamptz not null default now(),
  check (public.valid_blocks(blocks, off)),
  unique (email, date)                                                   -- one entry per person per day
);

create index if not exists schedules_date_idx on public.schedules (date);

-- Keep updated_at current on every change.
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists schedules_touch on public.schedules;
create trigger schedules_touch before update on public.schedules
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Row Level Security: nobody gets access unless a policy below allows it.
--    Not signed in (the public "anon" key alone) = no access at all.
-- ---------------------------------------------------------------------------
alter table public.schedules enable row level security;

drop policy if exists "signed-in users can read" on public.schedules;
drop policy if exists "insert own rows" on public.schedules;
drop policy if exists "update own rows" on public.schedules;
drop policy if exists "delete own rows" on public.schedules;

-- Read: any signed-in user can see everyone's schedule.
create policy "signed-in users can read"
  on public.schedules for select
  to authenticated
  using (true);

-- Write: only your own rows (matched on the email in your login token).
create policy "insert own rows"
  on public.schedules for insert
  to authenticated
  with check (email = public.current_email());

create policy "update own rows"
  on public.schedules for update
  to authenticated
  using (email = public.current_email())
  with check (email = public.current_email());

create policy "delete own rows"
  on public.schedules for delete
  to authenticated
  using (email = public.current_email());

-- Table rights. Signed-in users may use the table (the policies above still decide
-- WHICH rows); not-signed-in visitors get no rights at all.
-- Written out explicitly because new Supabase projects may not grant API access automatically.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.schedules to authenticated;
-- Supabase's defaults also give TRUNCATE/REFERENCES/TRIGGER; RLS doesn't cover TRUNCATE, so remove them.
revoke truncate, references, trigger on public.schedules from authenticated;
revoke all on public.schedules from anon;

-- Everyone who has shared at least one day: the "Notify team" recipients (one row per person).
-- security invoker = runs with the caller's rights, so the read policy above still applies.
create or replace function public.list_user_emails()
returns table (email text) language sql stable security invoker as $$
  select distinct s.email from public.schedules s order by 1
$$;
revoke all on function public.list_user_emails() from public, anon;
grant execute on function public.list_user_emails() to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Live updates in the add-in (Supabase Realtime). Realtime also obeys the rules above.
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'schedules'
  ) then
    alter publication supabase_realtime add table public.schedules;
  end if;
end;
$$;
