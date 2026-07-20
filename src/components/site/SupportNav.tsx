"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, PlusCircle, Ticket } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface SupportNavProps {
  userId: string;
  initialUnread: number;
}

export function SupportNav({ userId, initialUnread }: SupportNavProps) {
  const pathname = usePathname();
  const [unread, setUnread] = useState(initialUnread);

  // Live unread badge via Realtime (anon key + RLS allows own rows).
  useEffect(() => {
    const supabase = createClient();
    const refresh = async () => {
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("read", false);
      setUnread(count ?? 0);
    };

    const channel = supabase
      .channel(`nav-notifications-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        refresh
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const items = [
    { label: "My Tickets", href: "/support", icon: Ticket, badge: 0 },
    { label: "Create Ticket", href: "/support/new", icon: PlusCircle, badge: 0 },
    { label: "Notifications", href: "/support/notifications", icon: Bell, badge: unread },
  ];

  return (
    <div className="flex flex-wrap gap-3 mb-8">
      {items.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`relative inline-flex items-center gap-2 px-5 py-3 minecraft-btn font-black text-xs uppercase tracking-wider transition-all hover:brightness-110 ${
              active ? "bg-bee-yellow text-black" : "bg-[#2a2a2c] text-white"
            }`}
          >
            <item.icon size={16} />
            {item.label}
            {item.badge > 0 && (
              <span className="absolute -top-2 -right-2 bg-bee-red text-white text-[10px] font-black min-w-5 h-5 px-1 flex items-center justify-center border-2 border-black rounded-full">
                {item.badge > 99 ? "99+" : item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}
