import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { uploadTranscript } from "@/lib/transcripts";

/**
 * Full ticket-close pipeline (service role, server-side only):
 *  1. generate + upload transcript
 *  2. mark ticket closed
 *  3. notify the ticket owner (with transcript path)
 */
export async function closeTicketPipeline(ticketId: string): Promise<void> {
  const admin = createAdminClient();

  const transcriptPath = await uploadTranscript(ticketId);
  const closedAt = new Date().toISOString();

  const { data: ticket, error } = await admin
    .from("tickets")
    .update({
      status: "closed",
      closed_at: closedAt,
      transcript_url: transcriptPath,
    })
    .eq("id", ticketId)
    .select("user_id, subject")
    .single();
  if (error || !ticket) throw new Error("Failed to close ticket");

  await admin.from("notifications").insert({
    user_id: ticket.user_id,
    ticket_id: ticketId,
    type: "ticket_closed",
    message: `Your ticket "${ticket.subject}" has been closed. A transcript has been saved.`,
    transcript_url: transcriptPath,
  });
}
