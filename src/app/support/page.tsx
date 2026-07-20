import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPortalUser } from "@/lib/auth";
import { MyTickets } from "@/components/tickets/MyTickets";
import type { Ticket } from "@/lib/types";

export default async function SupportDashboardPage() {
  const user = await getPortalUser();
  if (!user) redirect("/?login=required");

  const supabase = await createClient();
  const { data: tickets } = await supabase
    .from("tickets")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <MyTickets userId={user.id} initialTickets={(tickets as Ticket[]) ?? []} />
  );
}
