-- Whereabouts – database schema for Supabase (Postgres).
-- Not used yet: the app runs in demo mode until the sign-in step.
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
--
-- One row per person per day. A day is either:
--   off = true  -> "Not working" (optional note, e.g. 'Vacation'), no blocks
--   off = false -> 1..8 time blocks, each On-site, Remote or Away, sorted, no overlaps:
--                  [{"start":"08:00","end":"12:00","kind":"onsite","note":""}, ...]

-- Checks the blocks array. Same rules as src/js/store/validate.js.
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

  for b in select * from jsonb_array_elements(blocks) loop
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

create table if not exists public.schedules (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 200),
  email       text not null check (email = lower(email)),
  date        date not null,
  off         boolean not null default false,
  note        text not null default '' check (char_length(note) <= 140),  -- reason for a day off
  blocks      jsonb not null default '[]'::jsonb,
  updated_at  timestamptz not null default now(),
  check (public.valid_blocks(blocks, off)),
  unique (email, date)                                                   -- one entry per person per day
);

create index if not exists schedules_date_idx on public.schedules (date);

-- Row-level security: nobody gets access unless a policy below allows it.
alter table public.schedules enable row level security;

-- The signed-in user's email, taken from their verified token (never from the request body).
create or replace function public.current_email() returns text
language sql stable as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

-- Read: any signed-in user can see everyone's schedule.
create policy "signed-in users can read"
  on public.schedules for select
  to authenticated
  using (true);

-- Write: only your own rows.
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

-- Live updates in the add-in (Supabase Realtime).
alter publication supabase_realtime add table public.schedules;
