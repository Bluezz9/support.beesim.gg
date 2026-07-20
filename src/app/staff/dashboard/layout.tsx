import { redirect } from "next/navigation";
import { StaffHeader } from "@/components/site/StaffHeader";
import { getStaffSession } from "@/lib/staff-auth";

export default async function StaffDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getStaffSession();
  if (!session) redirect("/staff/login");

  return (
    <main className="min-h-screen flex flex-col">
      <StaffHeader />
      <div className="flex-1 container mx-auto px-6 pt-24 pb-20 w-full">
        {children}
      </div>
    </main>
  );
}
