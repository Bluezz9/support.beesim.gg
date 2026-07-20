"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { closeTicketPipeline } from "@/lib/close-ticket";
import { sanitizeText, validateTicketInput } from "@/lib/validate";
import {
  uploadMessageAttachment,
  type UploadedAttachment,
} from "@/lib/attachments";
import { MAX_OPEN_TICKETS, type TicketCategory } from "@/lib/types";

export type ActionResult = { ok: boolean; error?: string };

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return { supabase, user };
}

export async function createTicket(input: {
  in_game_name: string;
  category: TicketCategory;
  subject: string;
  description: string;
}): Promise<ActionResult & { ticketId?: string }> {
  try {
    const { supabase, user } = await requireUser();

    const fields = {
      in_game_name: sanitizeText(input.in_game_name),
      category: input.category,
      subject: sanitizeText(input.subject),
      description: sanitizeText(input.description),
    };
    const validationError = validateTicketInput(fields);
    if (validationError) return { ok: false, error: validationError };

    // Enforce the 3-open-ticket limit server-side.
    const { count } = await supabase
      .from("tickets")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .in("status", ["open", "close_requested"]);
    if ((count ?? 0) >= MAX_OPEN_TICKETS) {
      return {
        ok: false,
        error:
          "You have reached the maximum of 3 open tickets. Please close an existing ticket before opening a new one.",
      };
    }

    const { data: ticket, error: ticketErr } = await supabase
      .from("tickets")
      .insert({
        user_id: user.id,
        in_game_name: fields.in_game_name,
        category: fields.category,
        subject: fields.subject,
      })
      .select("id")
      .single();
    if (ticketErr || !ticket) {
      return { ok: false, error: "Could not create the ticket. Please try again." };
    }

    // The description becomes the first message of the thread.
    const { error: msgErr } = await supabase.from("messages").insert({
      ticket_id: ticket.id,
      sender_type: "user",
      sender_id: user.id,
      content: fields.description,
    });
    if (msgErr) {
      return { ok: false, error: "Ticket created but the first message failed to save." };
    }

    revalidatePath("/support");
    return { ok: true, ticketId: ticket.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unexpected error" };
  }
}

export async function replyToTicket(
  ticketId: string,
  content: string,
  attachment?: File | null
): Promise<ActionResult> {
  try {
    const { supabase, user } = await requireUser();
    const clean = sanitizeText(content);
    if ((!clean && !attachment) || clean.length > 2000)
      return {
        ok: false,
        error: "Write a message or attach a file (max 2000 characters).",
      };

    // Ownership + status check (RLS also guards this).
    const { data: ticket } = await supabase
      .from("tickets")
      .select("id, status")
      .eq("id", ticketId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!ticket) return { ok: false, error: "Ticket not found." };
    if (ticket.status === "closed")
      return { ok: false, error: "This ticket is closed." };
    if (ticket.status === "close_requested")
      return {
        ok: false,
        error: "Staff has requested closure — dismiss the close request to continue.",
      };

    // Upload first so a failed upload doesn't leave an orphaned message.
    let uploaded: UploadedAttachment | null = null;
    if (attachment) {
      const res = await uploadMessageAttachment(
        createAdminClient(),
        ticketId,
        attachment
      );
      if (!res.ok) return { ok: false, error: res.error };
      uploaded = res.attachment;
    }

    const { error } = await supabase.from("messages").insert({
      ticket_id: ticketId,
      sender_type: "user",
      sender_id: user.id,
      content: clean,
      attachment_path: uploaded?.path ?? null,
      attachment_type: uploaded?.type ?? null,
      attachment_name: uploaded?.name ?? null,
    });
    if (error) return { ok: false, error: "Failed to send your reply." };

    revalidatePath(`/support/ticket/${ticketId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unexpected error" };
  }
}

export async function closeOwnTicket(ticketId: string): Promise<ActionResult> {
  try {
    const { supabase, user } = await requireUser();

    const { data: ticket } = await supabase
      .from("tickets")
      .select("id, status")
      .eq("id", ticketId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!ticket) return { ok: false, error: "Ticket not found." };
    if (ticket.status === "closed") return { ok: true };

    await closeTicketPipeline(ticketId);

    revalidatePath("/support");
    revalidatePath(`/support/ticket/${ticketId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unexpected error" };
  }
}

export async function dismissCloseRequest(ticketId: string): Promise<ActionResult> {
  try {
    const { supabase, user } = await requireUser();

    const { data: ticket } = await supabase
      .from("tickets")
      .select("id, status")
      .eq("id", ticketId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!ticket) return { ok: false, error: "Ticket not found." };
    if (ticket.status !== "close_requested")
      return { ok: false, error: "There is no close request to dismiss." };

    const { error: updateErr } = await supabase
      .from("tickets")
      .update({ status: "open" })
      .eq("id", ticketId);
    if (updateErr) return { ok: false, error: "Could not dismiss the close request." };

    // System messages bypass RLS via the service role (ownership verified above).
    await createAdminClient().from("messages").insert({
      ticket_id: ticketId,
      sender_type: "system",
      sender_id: user.id,
      content: "User dismissed the close request and wishes to continue.",
    });

    revalidatePath(`/support/ticket/${ticketId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unexpected error" };
  }
}

export async function markNotificationRead(
  notificationId: string
): Promise<ActionResult> {
  try {
    const { supabase, user } = await requireUser();
    await supabase
      .from("notifications")
      .update({ read: true })
      .eq("id", notificationId)
      .eq("user_id", user.id);
    revalidatePath("/support/notifications");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not update notification." };
  }
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  try {
    const { supabase, user } = await requireUser();
    await supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", user.id)
      .eq("read", false);
    revalidatePath("/support/notifications");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not update notifications." };
  }
}

/** Poll-friendly message fetch for the ticket owner (RLS-guarded). */
export async function getUserTicketMessages(
  ticketId: string
): Promise<import("@/lib/types").Message[]> {
  const { supabase, user } = await requireUser();
  const { data: ticket } = await supabase
    .from("tickets")
    .select("id")
    .eq("id", ticketId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!ticket) return [];

  const { data } = await supabase
    .from("messages")
    .select("*")
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: true });
  return (data as import("@/lib/types").Message[]) ?? [];
}

/** Poll-friendly ticket status fetch for the owner. */
export async function getUserTicketStatus(
  ticketId: string
): Promise<import("@/lib/types").TicketStatus | null> {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("tickets")
    .select("status")
    .eq("id", ticketId)
    .eq("user_id", user.id)
    .maybeSingle();
  return (data?.status as import("@/lib/types").TicketStatus) ?? null;
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
