"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BellOff,
  CheckCheck,
  Download,
  MailOpen,
  MessageSquareReply,
  TicketCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/actions/tickets";
import { toast } from "@/components/ui/Toaster";
import { formatDateTime } from "@/lib/format";
import type { AppNotification } from "@/lib/types";

const TYPE_ICONS = {
  ticket_closed: TicketCheck,
  close_requested: MailOpen,
  new_reply: MessageSquareReply,
} as const;

interface NotificationsListProps {
  userId: string;
  initialNotifications: AppNotification[];
}

export function NotificationsList({
  userId,
  initialNotifications,
}: NotificationsListProps) {
  const router = useRouter();
  const [notifications, setNotifications] = useState(initialNotifications);

  // Live notifications via Realtime.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`notifications-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const incoming = payload.new as AppNotification;
          setNotifications((prev) =>
            prev.some((n) => n.id === incoming.id) ? prev : [incoming, ...prev]
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const open = async (n: AppNotification) => {
    if (!n.read) {
      setNotifications((prev) =>
        prev.map((x) => (x.id === n.id ? { ...x, read: true } : x))
      );
      await markNotificationRead(n.id);
    }
    if (n.ticket_id) router.push(`/support/ticket/${n.ticket_id}`);
  };

  const downloadTranscript = async (e: React.MouseEvent, ticketId: string) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/transcripts/${ticketId}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Download failed");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `beesim-ticket-${ticketId
        .replace(/-/g, "")
        .slice(0, 8)}-transcript.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast("Transcript downloaded.");
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Could not download transcript.",
        "error"
      );
    }
  };

  const markAll = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    const result = await markAllNotificationsRead();
    if (!result.ok) toast("Could not mark all as read.", "error");
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-4 flex-wrap mb-8">
        <h1 className="text-3xl md:text-4xl font-black tracking-tighter">
          <span className="text-bee-yellow">NOTIF</span>
          <span className="text-bee-sky">ICATIONS</span>
        </h1>
        <button
          onClick={markAll}
          className="inline-flex items-center gap-2 bg-[#2a2a2c] text-white px-4 py-2 minecraft-btn font-black text-xs uppercase transition-all hover:brightness-110"
        >
          <CheckCheck size={16} /> Mark All Read
        </button>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-[#2a2a2c] border-4 border-black pixel-border p-12 text-center">
          <BellOff size={48} className="mx-auto mb-4 text-bee-yellow" />
          <p className="font-black text-xl mb-2">No notifications yet</p>
          <p className="text-gray-400 font-bold">
            Replies and ticket updates will show up here.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {notifications.map((n) => {
            const Icon = TYPE_ICONS[n.type] ?? MailOpen;
            return (
              <li key={n.id}>
                <button
                  onClick={() => open(n)}
                  className={`w-full text-left bg-[#2a2a2c] border-4 border-black pixel-border p-5 flex items-start gap-4 transition-all hover:border-bee-yellow ${
                    n.read ? "opacity-60" : "border-l-8 border-l-bee-yellow"
                  }`}
                >
                  <div
                    className={`w-10 h-10 shrink-0 border-2 border-black flex items-center justify-center ${
                      n.read ? "bg-gray-600" : "bg-bee-yellow"
                    }`}
                  >
                    <Icon size={20} className={n.read ? "text-white" : "text-black"} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm leading-relaxed">{n.message}</p>
                    <p className="text-[11px] font-bold text-gray-500 mt-1">
                      {formatDateTime(n.created_at)}
                      {!n.read && (
                        <span className="ml-2 text-bee-yellow font-black uppercase tracking-widest">
                          ● New
                        </span>
                      )}
                    </p>
                  </div>
                  {n.type === "ticket_closed" && n.ticket_id && n.transcript_url && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => downloadTranscript(e, n.ticket_id!)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter")
                          downloadTranscript(e as unknown as React.MouseEvent, n.ticket_id!);
                      }}
                      className="shrink-0 inline-flex items-center gap-2 bg-bee-sky text-black px-3 py-2 minecraft-btn font-black text-[11px] uppercase transition-all hover:brightness-110"
                    >
                      <Download size={14} /> Download Transcript
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
