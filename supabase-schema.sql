-- Run this in your Supabase SQL editor (Database → SQL Editor → New query)

-- Settings table (stores PIN hash and any future app settings)
create table if not exists settings (
  key   text primary key,
  value text not null
);

-- People table (one row per person whose plan you manage)
create table if not exists people (
  id           uuid primary key default gen_random_uuid(),
  name         text not null default 'Unnamed',
  relationship text not null default '',
  current_data jsonb not null default '{}',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Versions table (append-only history of saved snapshots)
create table if not exists versions (
  id         uuid primary key default gen_random_uuid(),
  person_id  uuid not null references people(id) on delete cascade,
  note       text not null default 'Manual save',
  data       jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Index for fast version lookups
create index if not exists versions_person_id_idx on versions(person_id, created_at);

-- Auto-update updated_at on people
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger people_updated_at
  before update on people
  for each row execute function update_updated_at();

-- RLS: Disable row-level security (this app uses a single-owner PIN model via API routes,
-- not per-user Supabase auth. All access goes through your API routes using the service role key.)
alter table settings disable row level security;
alter table people   disable row level security;
alter table versions disable row level security;
