import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getStaffSession } from "@/lib/staff-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { StaffTicketView } from "@/components/tickets/StaffTicketView";
import { STAFF_REPORT_VIEWERS, type Message, type TicketWithUser } from "@/lib/types";

export default async function StaffTicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getStaffSession();
  if (!session) redirect("/staff/login");

  const admin = createAdminClient();
  const { data: ticket } = await admin
    .from("tickets")
    .select("*, users(username, discord_id, avatar_url)")
    .eq("id", id)
    .maybeSingle();

  // Staff reports are only visible to Sr. Mod+ (enforced at the query layer).
  if (
    !ticket ||
    (ticket.category === "staff_report" &&
      !STAFF_REPORT_VIEWERS.includes(session.role))
  ) {
    notFound();
  }

  const { data: messages } = await admin
    .from("messages")
    .select("*")
    .eq("ticket_id", id)
    .order("created_at", { ascending: true });

  return (
    <div className="max-w-4xl mx-auto">
      <Link
        href="/staff/dashboard"
        className="inline-flex items-center gap-2 mb-6 font-black text-xs uppercase tracking-widest text-gray-400 hover:text-bee-yellow transition-colors"
      >
        <ArrowLeft size={16} /> Back to queue
      </Link>
      <StaffTicketView
        ticket={ticket as TicketWithUser}
        initialMessages={(messages as Message[]) ?? []}
      />
    </div>
  );
}
