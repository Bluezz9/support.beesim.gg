import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStaffSession } from "@/lib/staff-auth";
import { buildTranscriptHtml } from "@/lib/transcript-html";
import {
  STAFF_REPORT_VIEWERS,
  shortTicketId,
  type Message,
  type Ticket,
} from "@/lib/types";

/**
 * GET /api/transcripts/[ticketId]
 * Generates a portal-styled HTML snapshot of the (closed) ticket and returns
 * it as a file download. Allowed for: the ticket owner or staff with access.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ ticketId: string }> }
) {
  try {
    const { ticketId } = await params;
    const admin = createAdminClient();

    const { data: ticket } = await admin
      .from("tickets")
      .select("*")
      .eq("id", ticketId)
      .maybeSingle();

    if (!ticket || ticket.status !== "closed") {
      return NextResponse.json(
        { error: "Transcript is only available once the ticket is closed." },
        { status: 404 }
      );
    }

    // Authorize: staff session...
    const staff = await getStaffSession();
    if (staff) {
      if (
        ticket.category === "staff_report" &&
        !STAFF_REPORT_VIEWERS.includes(staff.role)
      ) {
        return NextResponse.json({ error: "Forbidden." }, { status: 403 });
      }
    } else {
      // ...or the owning player via their Discord OAuth session.
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || user.id !== ticket.user_id) {
        return NextResponse.json({ error: "Forbidden." }, { status: 403 });
      }
    }

    const [{ data: messages }, { data: owner }] = await Promise.all([
      admin
        .from("messages")
        .select("*")
        .eq("ticket_id", ticketId)
        .order("created_at", { ascending: true }),
      admin
        .from("users")
        .select("username, avatar_url")
        .eq("id", ticket.user_id)
        .maybeSingle(),
    ]);

    const html = buildTranscriptHtml(
      ticket as Ticket,
      (messages as Message[]) ?? [],
      owner ?? { username: "Unknown", avatar_url: null }
    );

    const filename = `beesim-ticket-${shortTicketId(ticketId).slice(1)}-transcript.html`;

    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Could not generate transcript." },
      { status: 500 }
    );
  }
}
