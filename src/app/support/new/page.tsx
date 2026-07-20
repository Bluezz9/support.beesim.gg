import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPortalUser } from "@/lib/auth";
import { CreateTicketForm } from "@/components/tickets/CreateTicketForm";

export default async function NewTicketPage() {
  const user = await getPortalUser();
  if (!user) redirect("/?login=required");

  const supabase = await createClient();
  const { count } = await supabase
    .from("tickets")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .in("status", ["open", "close_requested"]);

  return (
    <div>
      <h1 className="text-3xl md:text-4xl font-black tracking-tighter mb-2 text-center">
        <span className="text-bee-yellow">CREATE</span>{" "}
        <span className="text-bee-sky">A TICKET</span>
      </h1>
      <p className="text-gray-400 font-bold mb-10 text-center">
        {3 - (count ?? 0)} of 3 ticket slots remaining.
      </p>
      <CreateTicketForm openCount={count ?? 0} />
    </div>
  );
}
