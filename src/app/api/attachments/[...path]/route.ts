import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStaffSession } from "@/lib/staff-auth";
import { STAFF_REPORT_VIEWERS } from "@/lib/types";

/**
 * GET /api/attachments/[...path]
 * Serves a file from the private `attachments` bucket. The first path
 * segment is the ticket id; access requires a staff session (with
 * staff_report clearance where applicable) or the owning player's
 * Discord OAuth session.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const segments = (await params).path;
    if (!segments || segments.length < 2) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    const [ticketId] = segments;
    const storagePath = segments.map(decodeURIComponent).join("/");

    const admin = createAdminClient();
    const { data: ticket } = await admin
      .from("tickets")
      .select("id, user_id, category")
      .eq("id", ticketId)
      .maybeSingle();
    if (!ticket) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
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

    const { data, error } = await admin.storage
      .from("attachments")
      .download(storagePath);
    if (error || !data) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    // Strip the UUID prefix added at upload time for nicer download names.
    const rawName = segments[segments.length - 1] ?? "attachment";
    const filename =
      rawName.replace(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i,
        ""
      ) || rawName;

    return new NextResponse(data, {
      headers: {
        "Content-Type": data.type || "application/octet-stream",
        "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(
          filename
        )}`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Could not load attachment." },
      { status: 500 }
    );
  }
}
