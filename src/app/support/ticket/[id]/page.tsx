import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPortalUser } from "@/lib/auth";
import { UserTicketView } from "@/components/tickets/UserTicketView";
import type { Message, Ticket } from "@/lib/types";

export default async function UserTicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getPortalUser();
  if (!user) redirect("/?login=required");

  const supabase = await createClient();
  const { data: ticket } = await supabase
    .from("tickets")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!ticket) notFound();

  const { data: messages } = await supabase
    .from("messages")
    .select("*")
    .eq("ticket_id", id)
    .order("created_at", { ascending: true });

  return (
    <div className="max-w-4xl mx-auto">
      <UserTicketView
        ticket={ticket as Ticket}
        initialMessages={(messages as Message[]) ?? []}
        ownerName={user.username}
        ownerAvatar={user.avatar_url}
      />
    </div>
  );
}
