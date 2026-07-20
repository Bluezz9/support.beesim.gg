import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/Footer";
import { SupportNav } from "@/components/site/SupportNav";
import { getPortalUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function SupportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getPortalUser();
  if (!user) redirect("/?login=required");

  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("read", false);

  return (
    <main className="min-h-screen flex flex-col">
      <SiteHeader user={user} />
      <div className="flex-1 container mx-auto px-6 pt-32 pb-20 w-full">
        <SupportNav userId={user.id} initialUnread={count ?? 0} />
        {children}
      </div>
      <SiteFooter />
    </main>
  );
}
