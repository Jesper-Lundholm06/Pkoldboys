-- PK Oldboys Bowling — database schema
--
-- HOW TO RUN: open the Supabase dashboard for this project, go to
-- SQL Editor, paste this entire file, and click "Run". Safe to re-run
-- (uses "if not exists" / "or replace" where possible), but it will error
-- on the CREATE TABLE / CREATE POLICY statements if they already exist.
--
-- If you already ran earlier versions of this file, you only need to run the
-- NEWEST "Added in Step N" table + its policies (search for "Added in Step"
-- below) — running the whole file again will error on already-existing
-- tables/policies. Added in Step 4: "matches". Added in Step 12: "events".
-- Added in Step 17: "site_content" (at the end of the file, safe to re-run).
-- Added after that, also at the end and safe to re-run: "board_members"
-- (Styrelse) and "info_events" (Kalender).
--
-- Auth model assumed by the policies below:
--   - One ADMIN account: admin@pkoldboys.se (full write access everywhere)
--   - One shared MEMBER account: medlem@pkoldboys.se (read-only, member content)
--   - Public (anonymous) visitors can read news and documents

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

create table if not exists news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  file_path text not null, -- path in Storage
  category text,           -- e.g. 'dokument', 'tavlingar'
  created_at timestamptz not null default now()
);

create table if not exists member_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

-- Added in Step 4: exchange matches shown on "Våra aktiviteter" (public read)
create table if not exists matches (
  id bigint generated always as identity primary key,
  date text not null,
  time text not null,
  home text not null,
  away text not null,
  location text not null,
  result text not null default ''
);

-- Added in Step 12: upcoming events shown on Home (public read)
create table if not exists events (
  id bigint generated always as identity primary key,
  title text not null,
  event_date date not null,
  event_time text,
  location text,
  description text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------

alter table news enable row level security;
alter table documents enable row level security;
alter table member_posts enable row level security;
alter table matches enable row level security;
alter table events enable row level security;

-- news: public read, admin-only write
create policy "news_select_public"
  on news for select
  using (true);

create policy "news_insert_admin"
  on news for insert
  with check ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

create policy "news_update_admin"
  on news for update
  using ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se')
  with check ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

create policy "news_delete_admin"
  on news for delete
  using ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

-- documents: public read, admin-only write
create policy "documents_select_public"
  on documents for select
  using (true);

create policy "documents_insert_admin"
  on documents for insert
  with check ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

create policy "documents_update_admin"
  on documents for update
  using ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se')
  with check ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

create policy "documents_delete_admin"
  on documents for delete
  using ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

-- member_posts: any authenticated user can read, admin-only write
create policy "member_posts_select_authenticated"
  on member_posts for select
  using (auth.role() = 'authenticated');

create policy "member_posts_insert_admin"
  on member_posts for insert
  with check ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

create policy "member_posts_update_admin"
  on member_posts for update
  using ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se')
  with check ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

create policy "member_posts_delete_admin"
  on member_posts for delete
  using ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

-- matches: public read, admin-only write
create policy "matches_select_public"
  on matches for select
  using (true);

create policy "matches_insert_admin"
  on matches for insert
  with check ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

create policy "matches_update_admin"
  on matches for update
  using ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se')
  with check ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

create policy "matches_delete_admin"
  on matches for delete
  using ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

-- events: public read, admin-only write
create policy "events_select_public"
  on events for select
  using (true);

create policy "events_insert_admin"
  on events for insert
  with check ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

create policy "events_update_admin"
  on events for update
  using ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se')
  with check ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

create policy "events_delete_admin"
  on events for delete
  using ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

-- ---------------------------------------------------------------------
-- Added in Step 17: site_content — key/value store for admin-editable
-- single text blocks (rendered by EditableText, e.g. "intro" on Home,
-- "contact" for the contact page). Self-contained and safe to re-run on
-- its own: table + RLS + policies (dropped before being re-created).
-- Seed rows are data, not schema, and are intentionally not included.
-- ---------------------------------------------------------------------

create table if not exists site_content (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table site_content enable row level security;

-- site_content: public read, admin-only write
drop policy if exists "site_content_select_public" on site_content;
create policy "site_content_select_public"
  on site_content for select
  to anon, authenticated
  using (true);

drop policy if exists "site_content_write_admin" on site_content;
create policy "site_content_write_admin"
  on site_content for all
  to authenticated
  using ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se')
  with check ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

-- ---------------------------------------------------------------------
-- Added for the Styrelse page (/styrelse): board_members — same card shape
-- as the Kontakt page's contacts. Self-contained and safe to re-run on its
-- own: table + RLS + policies (dropped before being re-created).
-- Seed rows are data, not schema, and are intentionally not included.
-- ---------------------------------------------------------------------

create table if not exists board_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text,
  phone text,
  email text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table board_members enable row level security;

-- board_members: public read, admin-only write
drop policy if exists "board_members_select_public" on board_members;
create policy "board_members_select_public"
  on board_members for select
  to anon, authenticated
  using (true);

drop policy if exists "board_members_write_admin" on board_members;
create policy "board_members_write_admin"
  on board_members for all
  to authenticated
  using ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se')
  with check ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

-- ---------------------------------------------------------------------
-- Added for the Kalender page (/kalender): info_events — free-text events
-- (no category tags) for the second, independent calendar. Self-contained
-- and safe to re-run on its own. No seed rows.
-- ---------------------------------------------------------------------

create table if not exists info_events (
  id uuid primary key default gen_random_uuid(),
  event_date date not null,
  start_time text,
  title text not null,
  description text,
  created_at timestamptz not null default now()
);

alter table info_events enable row level security;

-- info_events: public read, admin-only write
drop policy if exists "info_events_select_public" on info_events;
create policy "info_events_select_public"
  on info_events for select
  to anon, authenticated
  using (true);

drop policy if exists "info_events_write_admin" on info_events;
create policy "info_events_write_admin"
  on info_events for all
  to authenticated
  using ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se')
  with check ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

-- ---------------------------------------------------------------------
-- contacts — contact cards on the Kontakt page (/kontakt). Self-contained
-- and safe to re-run on its own: table + RLS + policies (dropped before
-- being re-created). Seed rows are data and intentionally not included.
-- ---------------------------------------------------------------------

create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text,
  phone text,
  email text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table contacts enable row level security;

-- contacts: public read, admin-only write
drop policy if exists "contacts_read" on contacts;
create policy "contacts_read"
  on contacts for select
  to anon, authenticated
  using (true);

drop policy if exists "contacts_admin_write" on contacts;
create policy "contacts_admin_write"
  on contacts for all
  to authenticated
  using ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se')
  with check ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');

-- ---------------------------------------------------------------------
-- calendar_events — the original month/agenda calendar on "Våra
-- aktiviteter" (with end time, location and category tags). Self-contained
-- and safe to re-run on its own. No seed rows.
-- ---------------------------------------------------------------------

create table if not exists calendar_events (
  id bigint generated by default as identity primary key,
  title text not null,
  event_date date not null,
  start_time text,
  end_time text,
  location text,
  tag text,
  created_at timestamptz not null default now()
);

alter table calendar_events enable row level security;

-- calendar_events: public read, admin-only write
drop policy if exists "calendar_events_read" on calendar_events;
create policy "calendar_events_read"
  on calendar_events for select
  to anon, authenticated
  using (true);

drop policy if exists "calendar_events_admin_write" on calendar_events;
create policy "calendar_events_admin_write"
  on calendar_events for all
  to authenticated
  using ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se')
  with check ((auth.jwt() ->> 'email') = 'admin@pkoldboys.se');
