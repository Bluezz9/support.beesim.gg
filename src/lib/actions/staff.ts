"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { closeTicketPipeline } from "@/lib/close-ticket";
import { destroyStaffSession, getStaffSession } from "@/lib/staff-auth";
import { sanitizeText } from "@/lib/validate";
import {
  uploadMessageAttachment,
  type UploadedAttachment,
} from "@/lib/attachments";
import {
  messageHasFile,
  messageHasImage,
  messageHasLink,
  parseSearchQuery,
  type SearchableMessage,
} from "@/lib/search";
import { STAFF_REPORT_VIEWERS, type StaffSession } from "@/lib/types";

export type ActionResult = { ok: boolean; error?: string };

async function requireStaff(): Promise<StaffSession> {
  const session = await getStaffSession();
  if (!session) throw new Error("Not authenticated as staff");
  return session;
}

/** Loads a ticket if (and only if) the staff role may access it. */
async function loadTicketForStaff(session: StaffSession, ticketId: string) {
  const admin = createAdminClient();
  const { data: ticket } = await admin
    .from("tickets")
    .select("id, status, category, subject, user_id")
    .eq("id", ticketId)
    .maybeSingle();

  if (!ticket) return { error: "Ticket not found." as const, ticket: null };
  if (
    ticket.category === "staff_report" &&
    !STAFF_REPORT_VIEWERS.includes(session.role)
  ) {
    return { error: "You do not have access to staff reports." as const, ticket: null };
  }
  return { error: null, ticket };
}

export async function staffReply(
  ticketId: string,
  content: string,
  attachment?: File | null
): Promise<ActionResult> {
  try {
    const session = await requireStaff();
    const { error, ticket } = await loadTicketForStaff(session, ticketId);
    if (error || !ticket) return { ok: false, error: error ?? "Ticket not found." };
    if (ticket.status === "closed")
      return { ok: false, error: "This ticket is closed." };

    const clean = sanitizeText(content);
    if ((!clean && !attachment) || clean.length > 2000)
      return {
        ok: false,
        error: "Write a message or attach a file (max 2000 characters).",
      };

    const admin = createAdminClient();

    // Upload first so a failed upload doesn't leave an orphaned message.
    let uploaded: UploadedAttachment | null = null;
    if (attachment) {
      const res = await uploadMessageAttachment(admin, ticketId, attachment);
      if (!res.ok) return { ok: false, error: res.error };
      uploaded = res.attachment;
    }

    const { error: insertErr } = await admin.from("messages").insert({
      ticket_id: ticketId,
      sender_type: "staff",
      sender_id: session.staff_id,
      staff_role: session.role,
      content: clean,
      attachment_path: uploaded?.path ?? null,
      attachment_type: uploaded?.type ?? null,
      attachment_name: uploaded?.name ?? null,
    });
    if (insertErr) return { ok: false, error: "Failed to send reply." };

    // Notify the ticket owner of the new reply.
    await admin.from("notifications").insert({
      user_id: ticket.user_id,
      ticket_id: ticketId,
      type: "new_reply",
      message: `Staff replied to your ticket "${ticket.subject}".`,
    });

    revalidatePath(`/staff/dashboard/ticket/${ticketId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unexpected error" };
  }
}

export async function staffCloseTicket(ticketId: string): Promise<ActionResult> {
  try {
    const session = await requireStaff();
    const { error, ticket } = await loadTicketForStaff(session, ticketId);
    if (error || !ticket) return { ok: false, error: error ?? "Ticket not found." };
    if (ticket.status === "closed") return { ok: true };

    await closeTicketPipeline(ticketId);

    revalidatePath("/staff/dashboard");
    revalidatePath(`/staff/dashboard/ticket/${ticketId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unexpected error" };
  }
}

export async function staffSendCloseRequest(ticketId: string): Promise<ActionResult> {
  try {
    const session = await requireStaff();
    const { error, ticket } = await loadTicketForStaff(session, ticketId);
    if (error || !ticket) return { ok: false, error: error ?? "Ticket not found." };
    if (ticket.status !== "open")
      return { ok: false, error: "Only open tickets can receive a close request." };

    const admin = createAdminClient();
    const { error: updateErr } = await admin
      .from("tickets")
      .update({ status: "close_requested" })
      .eq("id", ticketId);
    if (updateErr) return { ok: false, error: "Could not send the close request." };

    await admin.from("messages").insert({
      ticket_id: ticketId,
      sender_type: "system",
      sender_id: session.staff_id,
      staff_role: session.role,
      content: "Staff has marked this issue as resolved and has requested closure.",
    });

    await admin.from("notifications").insert({
      user_id: ticket.user_id,
      ticket_id: ticketId,
      type: "close_requested",
      message: `Staff believes your ticket "${ticket.subject}" is resolved. Please review and close or continue.`,
    });

    revalidatePath("/staff/dashboard");
    revalidatePath(`/staff/dashboard/ticket/${ticketId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unexpected error" };
  }
}

export async function staffDeleteTicket(ticketId: string): Promise<ActionResult> {
  try {
    const session = await requireStaff();
    const { error, ticket } = await loadTicketForStaff(session, ticketId);
    if (error || !ticket) return { ok: false, error: error ?? "Ticket not found." };

    const admin = createAdminClient();
    // Messages/notifications cascade with the ticket; remove any transcript.
    await admin.storage.from("transcripts").remove([`transcripts/${ticketId}.txt`]);
    const { error: deleteErr } = await admin
      .from("tickets")
      .delete()
      .eq("id", ticketId);
    if (deleteErr) return { ok: false, error: "Could not delete the ticket." };

    revalidatePath("/staff/dashboard");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unexpected error" };
  }
}

/** Poll-friendly message fetch for staff (role-guarded). */
export async function getStaffTicketMessages(
  ticketId: string
): Promise<import("@/lib/types").Message[]> {
  const session = await requireStaff();
  const { error } = await loadTicketForStaff(session, ticketId);
  if (error) return [];

  const admin = createAdminClient();
  const { data } = await admin
    .from("messages")
    .select("*")
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: true });
  return (data as import("@/lib/types").Message[]) ?? [];
}

/** Poll-friendly ticket list fetch for the staff dashboard. */
export async function getStaffTickets(filters: {
  category?: string;
  status?: string;
  search?: string;
}): Promise<import("@/lib/types").TicketWithUser[]> {
  const session = await requireStaff();
  const admin = createAdminClient();
  const canSeeStaffReports = STAFF_REPORT_VIEWERS.includes(session.role);

  // A role without clearance asking for staff reports gets nothing.
  if (filters.category === "staff_report" && !canSeeStaffReports) return [];

  let query = admin
    .from("tickets")
    .select("*, users(username, discord_id, avatar_url)")
    .order("updated_at", { ascending: false })
    .limit(200);

  // Staff reports are invisible below Sr. Mod — enforced at the query layer.
  if (!canSeeStaffReports) {
    query = query.neq("category", "staff_report");
  }
  if (filters.category && filters.category !== "all") {
    query = query.eq("category", filters.category);
  }
  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }

  const { data } = await query;
  let tickets = (data as import("@/lib/types").TicketWithUser[]) ?? [];

  // Search by subject, IGN or (short) ticket ID.
  const search = filters.search?.trim().toLowerCase().replace(/^#/, "");
  if (search) {
    tickets = tickets.filter(
      (t) =>
        t.subject.toLowerCase().includes(search) ||
        t.in_game_name.toLowerCase().includes(search) ||
        t.id.replace(/-/g, "").toLowerCase().startsWith(search)
    );
  }

  return tickets;
}

export async function staffLogout(): Promise<void> {
  await destroyStaffSession();
  redirect("/staff/login");
}

/**
 * Discord-style global search across tickets AND message content.
 * Supports `from:<name>`, `has:link|image|file` filters plus free text.
 * Staff reports stay invisible to roles without clearance (query layer).
 */
export async function searchStaffTickets(
  rawQuery: string
): Promise<import("@/lib/types").TicketWithUser[]> {
  const session = await requireStaff();
  const { from, has, text } = parseSearchQuery(rawQuery);
  if (!from && has.length === 0 && !text) return [];

  const admin = createAdminClient();
  const canSeeStaffReports = STAFF_REPORT_VIEWERS.includes(session.role);

  let query = admin
    .from("tickets")
    .select("*, users(username, discord_id, avatar_url)")
    .order("updated_at", { ascending: false })
    .limit(200);

  if (!canSeeStaffReports) {
    query = query.neq("category", "staff_report");
  }

  const { data } = await query;
  let tickets = (data as import("@/lib/types").TicketWithUser[]) ?? [];

  // from: matches the ticket owner's Discord username or in-game name.
  if (from) {
    const f = from.toLowerCase();
    tickets = tickets.filter(
      (t) =>
        t.in_game_name.toLowerCase().includes(f) ||
        (t.users?.username ?? "").toLowerCase().includes(f)
    );
  }

  // has:* and free text need message content — one batch query, then filter.
  const term = text.replace(/^#/, "");
  if ((has.length > 0 || term) && tickets.length > 0) {
    const { data: msgs } = await admin
      .from("messages")
      .select("ticket_id, content, attachment_type")
      .in(
        "ticket_id",
        tickets.map((t) => t.id)
      )
      .limit(10000);

    const byTicket = new Map<string, SearchableMessage[]>();
    for (const m of msgs ?? []) {
      const list = byTicket.get(m.ticket_id) ?? [];
      list.push(m as SearchableMessage);
      byTicket.set(m.ticket_id, list);
    }

    tickets = tickets.filter((t) => {
      const list = byTicket.get(t.id) ?? [];

      if (
        term &&
        !(
          t.subject.toLowerCase().includes(term) ||
          t.in_game_name.toLowerCase().includes(term) ||
          t.id.replace(/-/g, "").toLowerCase().startsWith(term) ||
          list.some((m) => m.content.toLowerCase().includes(term))
        )
      ) {
        return false;
      }

      return has.every((h) => {
        if (h === "link") return list.some(messageHasLink);
        if (h === "image") return list.some(messageHasImage);
        return list.some(messageHasFile);
      });
    });
  }

  return tickets;
}
