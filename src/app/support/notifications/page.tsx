import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPortalUser } from "@/lib/auth";
import { NotificationsList } from "@/components/notifications/NotificationsList";
import type { AppNotification } from "@/lib/types";

export default async function NotificationsPage() {
  const user = await getPortalUser();
  if (!user) redirect("/?login=required");

  const supabase = await createClient();
  const { data: notifications } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <NotificationsList
      userId={user.id}
      initialNotifications={(notifications as AppNotification[]) ?? []}
    />
  );
}
