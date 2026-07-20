import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/staff-auth";
import { getStaffTickets } from "@/lib/actions/staff";
import { StaffDashboard } from "@/components/staff/StaffDashboard";

export default async function StaffDashboardPage() {
  const session = await getStaffSession();
  if (!session) redirect("/staff/login");

  const tickets = await getStaffTickets({});

  return <StaffDashboard role={session.role} initialTickets={tickets} />;
}
