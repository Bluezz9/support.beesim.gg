-- ============================================================================
-- BeeSimulator Support Portal — Attachments
-- Adds image/file attachments to ticket messages.
-- Apply with: supabase db push  (or paste into the Supabase SQL editor)
-- ============================================================================

-- Attachment metadata on messages. `attachment_path` is the object path inside
-- the private `attachments` storage bucket (`<ticket_id>/<uuid>-<name>`);
-- files are served through the authorized /api/attachments/[...path] route.
alter table public.messages
  add column if not exists attachment_path text,
  add column if not exists attachment_type text
    check (attachment_type in ('image', 'file')),
  add column if not exists attachment_name text;

create index if not exists idx_messages_attachment_type
  on public.messages(attachment_type)
  where attachment_type is not null;

-- Private bucket: access is authorized per-request by the API route (staff
-- session with category clearance, or the ticket owner via Discord OAuth).
insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', false)
on conflict (id) do nothing;
