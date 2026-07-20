# Bee Sim Support Portal

Full-stack support portal for the **Bee Sim** Minecraft server community — a
companion site to [beesim.gg](https://beesim.gg) that replicates its visual
style exactly (same palette, typography, `minecraft-btn` / `pixel-border`
treatments, header and footer).

- **Player portal** (`/support`) — Discord OAuth2 login, ticket creation,
  live chat threads with image/file attachments, close-request handling,
  notifications with downloadable transcripts.
- **Staff portal** (`/staff`) — one-time rotating passwords issued by the
  Discord bot (`!password`), anonymous-by-role replies, ticket queue with
  filters, Discord-style global search (`from:`, `has:link/image/file`,
  message content), close / close-request / delete actions.

## Stack

- **Next.js 15** (App Router, TypeScript, server actions, middleware)
- **Tailwind CSS** with the main site's exact color tokens
- **Supabase** — Postgres (RLS), Auth (Discord provider), Realtime, Storage
- **discord.py** bot extension for OTP issuance (`bot/bot.py`)

## Setup

### 1. Install dependencies

```bash
cd support-portal
npm install
```

### 2. Create the Supabase project & apply the migration

1. Create a project at [supabase.com](https://supabase.com).
2. Run the SQL in `supabase/migrations/` in order (`001_initial_schema.sql`,
   then `002_attachments.sql`) in the Supabase SQL editor (or use
   `supabase db push` with the CLI). They create all tables, RLS policies,
   indexes, the `upsert_portal_user` function, the private `transcripts` and
   `attachments` storage buckets, message attachment columns, and enable
   Realtime on the `tickets` / `messages` / `notifications` tables.

### 3. Configure Discord OAuth (player login)

1. Create an application at
   [discord.com/developers](https://discord.com/developers/applications).
2. Under **OAuth2 → Redirects**, add
   `https://<your-project>.supabase.co/auth/v1/callback`
   (the Supabase provider callback — shown in the Supabase dashboard).
3. In **Supabase Dashboard → Authentication → Providers → Discord**, enable
   the provider and paste your Discord client ID/secret.
4. In **Authentication → URL Configuration**, set the site URL to your portal
   URL and add `https://support.beesim.gg/auth/callback` (and
   `http://localhost:3000/auth/callback` for dev) to the redirect allow-list.

### 4. Environment variables

```bash
cp .env.example .env.local
```

Fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and
`SUPABASE_SERVICE_ROLE_KEY` from **Supabase Dashboard → Project Settings →
API**. The service role key is used only in server-side code (staff auth,
transcripts, notifications) — never ship it to the browser.

### 5. Run the dev server

```bash
npm run dev
```

Portal: http://localhost:3000 · Staff login: http://localhost:3000/staff/login

### 6. Discord bot (`!password` command)

The bot lives at `bot/bot.py` in this repository. The `!password` command
has been integrated into it — no rewrite needed.

```bash
cd bot
pip install -r requirements.txt
python bot.py
```

Staff then run `!password <volunteer/jrmod/mod/srmod/manager/owner>` inside
the Bee Sim Discord server. The bot verifies they hold the matching Discord
role, generates a 10-character single-use OTP (bcrypt-hashed in
`staff_accounts`, 24h expiry, max 3 requests/day), and DMs it to them.

## Security notes

- Staff identity is **only ever their role** — staff usernames are never
  selected or rendered anywhere in the UI.
- OTPs are single-use and invalidated immediately on successful login; staff
  sessions are httpOnly cookies backed by `staff_sessions` rows that expire
  exactly when the passcode would have (≤24h from issuance) — cached
  auto-login never outlives the passcode.
- `staff_report` tickets are filtered **at the query layer**
  (`src/lib/actions/staff.ts`) — Volunteer/Jr. Mod/Mod roles can never load
  them, and RLS keeps players scoped to their own data.
- The staff login endpoint is rate-limited (5 attempts / IP / 15 min).
- Transcripts live in a **private** bucket; downloads go through
  `/api/transcripts/[ticketId]`, which authorizes the requester and issues a
  1-hour signed URL.
- Message attachments (images/files, max 5 MB) live in a **private**
  `attachments` bucket; they are served through `/api/attachments/[...path]`,
  which authorizes staff sessions (with staff-report clearance) or the ticket
  owner before streaming the file.
- The staff dashboard global search runs server-side
  (`searchStaffTickets` in `src/lib/actions/staff.ts`) so `staff_report`
  tickets remain invisible to roles without clearance.
- Player-facing pages use Supabase Realtime (anon key + RLS) with a 10s
  polling fallback; staff pages poll every 10s (RLS intentionally blocks
  anon-key access to staff data).
