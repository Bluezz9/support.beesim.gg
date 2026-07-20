import { redirect } from "next/navigation";
import { SiteFooter } from "@/components/site/Footer";
import { SiteHeader } from "@/components/site/SiteHeader";
import { StaffLoginForm } from "@/components/staff/StaffLoginForm";
import { getStaffSession } from "@/lib/staff-auth";

export default async function StaffLoginPage() {
  const session = await getStaffSession();
  if (session) redirect("/staff/dashboard");

  return (
    <main className="min-h-screen flex flex-col">
      <SiteHeader user={null} />
      <div className="flex-1 flex items-center justify-center px-6 pt-32 pb-20 bg-[url('https://www.transparenttextures.com/patterns/pollen.png')]">
        <StaffLoginForm />
      </div>
      <SiteFooter />
    </main>
  );
}
