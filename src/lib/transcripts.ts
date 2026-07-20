import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  CATEGORY_LABELS,
  STAFF_ROLE_LABELS,
  type Message,
  type Ticket,
} from "@/lib/types";

function fmt(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(
    d.getMonth() + 1
  )}/${d.getFullYear()}`;
}

/** Builds the .txt transcript body for a closed ticket. */
export function buildTranscript(
  ticket: Ticket,
  messages: (Message & { users?: { username: string } | null })[]
): string {
  const divider = "===================================";
  const lines: string[] = [
    divider,
    "  BeeSimulator Support Transcript",
    divider,
    `Ticket ID:    ${ticket.id}`,
    `Subject:      ${ticket.subject}`,
    `Category:     ${CATEGORY_LABELS[ticket.category]}`,
    `In-Game Name: ${ticket.in_game_name}`,
    `Opened:       ${fmt(ticket.created_at)}`,
    `Closed:       ${ticket.closed_at ? fmt(ticket.closed_at) : fmt(new Date().toISOString())}`,
    divider,
    "",
  ];

  for (const m of messages) {
    let label: string;
    if (m.sender_type === "system") label = "[SYSTEM]";
    else if (m.sender_type === "staff")
      label = `[Staff: ${m.staff_role ? STAFF_ROLE_LABELS[m.staff_role] : "Staff"}]`;
    else label = `[User: ${m.users?.username ?? "Unknown"}]`;
    lines.push(`[${fmt(m.created_at)}] ${label}: ${m.content}`);
  }

  lines.push("", divider, "  End of Transcript", divider);
  return lines.join("\n");
}

/**
 * Generates the transcript, uploads it to the private `transcripts` bucket and
 * returns the storage path. Overwrites any previous upload for the ticket.
 */
export async function uploadTranscript(ticketId: string): Promise<string> {
  const admin = createAdminClient();

  const { data: ticket, error: ticketErr } = await admin
    .from("tickets")
    .select("*")
    .eq("id", ticketId)
    .single();
  if (ticketErr || !ticket) throw new Error("Ticket not found");

  const { data: rawMessages, error: msgErr } = await admin
    .from("messages")
    .select("*")
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: true });
  if (msgErr) throw msgErr;

  // Resolve usernames for user messages only (staff stay anonymous by design).
  const userIds = [
    ...new Set(
      (rawMessages as Message[])
        .filter((m) => m.sender_type === "user" && m.sender_id)
        .map((m) => m.sender_id as string)
    ),
  ];
  const { data: users } = userIds.length
    ? await admin.from("users").select("id, username").in("id", userIds)
    : { data: [] };
  const usernameById = new Map((users ?? []).map((u) => [u.id, u.username]));

  const messages = (rawMessages as Message[]).map((m) => ({
    ...m,
    users:
      m.sender_type === "user" && m.sender_id
        ? { username: usernameById.get(m.sender_id) ?? "Unknown" }
        : null,
  }));

  const body = buildTranscript(ticket as Ticket, messages);
  const path = `transcripts/${ticketId}.txt`;

  const { error: uploadErr } = await admin.storage
    .from("transcripts")
    .upload(path, new Blob([body], { type: "text/plain" }), {
      contentType: "text/plain; charset=utf-8",
      upsert: true,
    });
  if (uploadErr) throw uploadErr;

  return path;
}
