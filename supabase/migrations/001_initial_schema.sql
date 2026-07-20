-- ============================================================================
-- BeeSimulator Support Portal — Initial Schema
-- Apply with: supabase db push  (or paste into the Supabase SQL editor)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- Portal users. `id` mirrors the Supabase Auth user id (auth.users.id) so RLS
-- can use auth.uid() directly.
create table if not exists public.users (
  id          uuid primary key default gen_random_uuid(),
  discord_id  text unique not null,
  username    text not null,
  avatar_url  text,
  created_at  timestamptz not null default now()
);

-- Staff accounts. Accessible ONLY via the service role key (server-side).
create table if not exists public.staff_accounts (
  id                   uuid primary key default gen_random_uuid(),
  discord_id           text unique not null,
  role                 text not null check (role in ('volunteer','jr_mod','mod','sr_mod','manager','owner')),
  password_hash        text,
  password_expires_at  timestamptz,
  created_at           timestamptz not null default now()
);

create table if not exists public.tickets (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.users(id) on delete cascade,
  in_game_name   text not null,
  category       text not null check (category in ('bug','staff_report','general','store_issues')),
  subject        text not null,
  status         text not null default 'open' check (status in ('open','close_requested','closed')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  closed_at      timestamptz,
  transcript_url text
);

create table if not exists public.messages (
  id          uuid primary key default gen_random_uuid(),
  ticket_id   uuid not null references public.tickets(id) on delete cascade,
  sender_type text not null check (sender_type in ('user','staff','system')),
  sender_id   uuid,
  staff_role  text,
  content     text not null,
  created_at  timestamptz not null default now()
);

create table if not exists public.notifications (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.users(id) on delete cascade,
  ticket_id      uuid references public.tickets(id) on delete cascade,
  type           text not null check (type in ('ticket_closed','close_requested','new_reply')),
  message        text not null,
  transcript_url text,
  read           boolean not null default false,
  created_at     timestamptz not null default now()
);

-- Staff sessions. Accessible ONLY via the service role key (server-side).
create table if not exists public.staff_sessions (
  id            uuid primary key default gen_random_uuid(),
  staff_id      uuid not null references public.staff_accounts(id) on delete cascade,
  session_token text unique not null,
  expires_at    timestamptz not null,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists idx_tickets_user_id        on public.tickets(user_id);
create index if not exists idx_tickets_status         on public.tickets(status);
create index if not exists idx_tickets_category       on public.tickets(category);
create index if not exists idx_tickets_updated_at     on public.tickets(updated_at desc);
create index if not exists idx_messages_ticket_id     on public.messages(ticket_id);
create index if not exists idx_notifications_user_id  on public.notifications(user_id);
create index if not exists idx_staff_sessions_token   on public.staff_sessions(session_token);
create index if not exists idx_staff_sessions_expiry  on public.staff_sessions(expires_at);

-- ---------------------------------------------------------------------------
-- updated_at trigger for tickets
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists tickets_touch_updated_at on public.tickets;
create trigger tickets_touch_updated_at
  before update on public.tickets
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
--
-- Player-facing access (Discord OAuth via Supabase Auth) uses the anon key and
-- is locked down here. The staff portal NEVER uses the anon key: all staff
-- queries go through server-side code using the service role key (which
-- bypasses RLS), and the staff_report restriction is enforced at the query
-- layer in src/lib/staff-data.ts based on the role stored in staff_sessions.
-- ---------------------------------------------------------------------------

alter table public.users           enable row level security;
alter table public.staff_accounts  enable row level security;
alter table public.tickets         enable row level security;
alter table public.messages        enable row level security;
alter table public.notifications   enable row level security;
alter table public.staff_sessions  enable row level security;

-- users: a player can read + update their own row (upsert happens via a
-- security-definer function below so it works on first login).
drop policy if exists users_select_own on public.users;
create policy users_select_own on public.users
  for select using (auth.uid() = id);

drop policy if exists users_update_own on public.users;
create policy users_update_own on public.users
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- tickets: players can see/create/update only their own tickets.
drop policy if exists tickets_select_own on public.tickets;
create policy tickets_select_own on public.tickets
  for select using (auth.uid() = user_id);

drop policy if exists tickets_insert_own on public.tickets;
create policy tickets_insert_own on public.tickets
  for insert with check (auth.uid() = user_id);

drop policy if exists tickets_update_own on public.tickets;
create policy tickets_update_own on public.tickets
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- messages: players can read/post on tickets they own.
drop policy if exists messages_select_own on public.messages;
create policy messages_select_own on public.messages
  for select using (
    exists (
      select 1 from public.tickets t
      where t.id = messages.ticket_id and t.user_id = auth.uid()
    )
  );

drop policy if exists messages_insert_own on public.messages;
create policy messages_insert_own on public.messages
  for insert with check (
    sender_type = 'user'
    and exists (
      select 1 from public.tickets t
      where t.id = messages.ticket_id and t.user_id = auth.uid()
    )
  );

-- notifications: players can read their own and mark them read.
drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own on public.notifications
  for select using (auth.uid() = user_id);

drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- staff_accounts / staff_sessions: no policies -> denied for anon &
-- authenticated roles; only the service role can touch them.

-- ---------------------------------------------------------------------------
-- Helper: upsert the player profile on OAuth login (called from the
-- /auth/callback route with the user's own session).
-- ---------------------------------------------------------------------------
create or replace function public.upsert_portal_user(
  p_discord_id text,
  p_username   text,
  p_avatar_url text
)
returns public.users
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user public.users;
begin
  insert into public.users (id, discord_id, username, avatar_url)
  values (auth.uid(), p_discord_id, p_username, p_avatar_url)
  on conflict (discord_id) do update
    set username   = excluded.username,
        avatar_url = excluded.avatar_url
  returning * into v_user;
  return v_user;
end $$;

-- ---------------------------------------------------------------------------
-- Storage: private transcripts bucket (downloads via short-lived signed URLs)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('transcripts', 'transcripts', false)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Realtime: broadcast ticket/message/notification changes to subscribed
-- clients (player side uses the anon key + RLS).
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.tickets;
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.notifications;
