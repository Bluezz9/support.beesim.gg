"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Lock, Wifi, WifiOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  closeOwnTicket,
  getUserTicketMessages,
  getUserTicketStatus,
  replyToTicket,
} from "@/lib/actions/tickets";
import { CategoryBadge, StatusBadge } from "@/components/ui/Badges";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { toast } from "@/components/ui/Toaster";
import { MessageThread } from "./MessageThread";
import { CloseRequestBanner } from "./CloseRequestBanner";
import { ReplyBox } from "./ReplyBox";
import { formatDateTime } from "@/lib/format";
import { shortTicketId, type Message, type Ticket, type TicketStatus } from "@/lib/types";

interface UserTicketViewProps {
  ticket: Ticket;
  initialMessages: Message[];
  ownerName: string;
  ownerAvatar: string | null;
}

export function UserTicketView({
  ticket,
  initialMessages,
  ownerName,
  ownerAvatar,
}: UserTicketViewProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [status, setStatus] = useState<TicketStatus>(ticket.status);
  const [live, setLive] = useState(true);
  const [confirmClose, setConfirmClose] = useState(false);
  const [closing, setClosing] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const poll = useCallback(async () => {
    const [msgs, st] = await Promise.all([
      getUserTicketMessages(ticket.id),
      getUserTicketStatus(ticket.id),
    ]);
    setMessages(msgs);
    if (st) setStatus(st);
  }, [ticket.id]);

  // Realtime subscriptions with a 10s polling fallback.
  useEffect(() => {
    const supabase = createClient();
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const startPolling = () => {
      setLive(false);
      if (!pollTimer) pollTimer = setInterval(poll, 10_000);
    };

    const channel = supabase
      .channel(`user-ticket-${ticket.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `ticket_id=eq.${ticket.id}`,
        },
        (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "tickets",
          filter: `id=eq.${ticket.id}`,
        },
        (payload) => {
          setStatus((payload.new as Ticket).status);
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setLive(true);
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") startPolling();
      });

    return () => {
      if (pollTimer) clearInterval(pollTimer);
      supabase.removeChannel(channel);
    };
  }, [ticket.id, poll]);

  const downloadTranscript = async () => {
    setDownloading(true);
    try {
      const res = await fetch(`/api/transcripts/${ticket.id}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Download failed");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `beesim-ticket-${ticket.id.replace(/-/g, "").slice(0, 8)}-transcript.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast("Transcript downloaded.");
    } catch (e) {
      toast(
        e instanceof Error ? e.message : "Could not download transcript.",
        "error"
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleClose = async () => {
    setClosing(true);
    const result = await closeOwnTicket(ticket.id);
    setClosing(false);
    setConfirmClose(false);
    if (result.ok) {
      setStatus("closed");
      toast("Ticket closed. A transcript has been saved to your notifications.");
    } else {
      toast(result.error ?? "Could not close the ticket.", "error");
    }
  };

  return (
    <div>
      {/* Ticket metadata header */}
      <div className="bg-[#2a2a2c] border-4 border-black pixel-border p-6 mb-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <p className="text-[11px] font-black text-gray-500 uppercase tracking-widest mb-1">
              Ticket {shortTicketId(ticket.id)}
            </p>
            <h1 className="text-2xl md:text-3xl font-black tracking-tighter break-words">
              {ticket.subject}
            </h1>
            <p className="text-sm font-bold text-gray-400 mt-2">
              IGN: <span className="text-bee-sky">{ticket.in_game_name}</span> ·
              Opened {formatDateTime(ticket.created_at)}
            </p>
          </div>
          <div className="flex gap-2 flex-wrap shrink-0 items-start">
            <CategoryBadge category={ticket.category} />
            <StatusBadge status={status} />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap mt-4 pt-4 border-t-2 border-white/10">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest ${
              live ? "text-bee-lime" : "text-bee-yellow"
            }`}
          >
            {live ? <Wifi size={14} /> : <WifiOff size={14} />}
            {live ? "Live" : "Live updates paused — reconnecting…"}
          </span>

          {status !== "closed" && (
            <button
              onClick={() => setConfirmClose(true)}
              className="inline-flex items-center gap-2 bg-bee-red text-white px-4 py-2 minecraft-btn font-black text-xs uppercase transition-all hover:brightness-110"
            >
              <Lock size={14} /> Close My Ticket
            </button>
          )}
        </div>
      </div>

      {/* Close request banner */}
      {status === "close_requested" && (
        <CloseRequestBanner ticketId={ticket.id} onResolved={() => poll()} />
      )}

      {/* Message thread */}
      <div className="mb-6">
        <MessageThread
          messages={messages}
          ownerName={ownerName}
          ownerAvatar={ownerAvatar}
        />
      </div>

      {/* Reply area */}
      {status === "open" && (
        <ReplyBox
          onSend={(content, attachment) =>
            replyToTicket(ticket.id, content, attachment)
          }
        />
      )}
      {status === "close_requested" && (
        <p className="text-center text-bee-yellow font-bold text-sm bg-bee-yellow/10 border-2 border-bee-yellow/30 rounded-xl px-4 py-3 animate-fade-in">
          Staff has requested to close this ticket. Dismiss the close request
          above to continue the conversation.
        </p>
      )}
      {status === "closed" && (
        <div className="text-center bg-white/5 border-2 border-white/10 rounded-xl px-4 py-4 animate-fade-in">
          <p className="text-gray-400 font-bold text-sm mb-3">
            This ticket is closed. Open a new ticket if you need further
            assistance.
          </p>
          <button
            onClick={downloadTranscript}
            disabled={downloading}
            className="inline-flex items-center gap-2 bg-bee-sky text-black px-5 py-2.5 minecraft-btn font-black text-xs uppercase transition-all hover:brightness-110 disabled:opacity-50"
          >
            <Download size={14} />
            {downloading ? "Preparing…" : "Download Transcript"}
          </button>
        </div>
      )}

      <ConfirmDialog
        open={confirmClose}
        title="Close Ticket"
        message="Are you sure you want to close this ticket? This cannot be undone."
        confirmLabel="Close Ticket"
        destructive
        loading={closing}
        onConfirm={handleClose}
        onCancel={() => setConfirmClose(false)}
      />
    </div>
  );
}
