import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/staff-auth";

export default async function StaffIndexPage() {
  const session = await getStaffSession();
  redirect(session ? "/staff/dashboard" : "/staff/login");
}
