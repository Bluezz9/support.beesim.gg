"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, MailQuestion, Trash2, WifiOff } from "lucide-react";
import {
  getStaffTicketMessages,
  staffCloseTicket,
  staffDeleteTicket,
  staffReply,
  staffSendCloseRequest,
} from "@/lib/actions/staff";
import { CategoryBadge, StatusBadge } from "@/components/ui/Badges";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { toast } from "@/components/ui/Toaster";
import { MessageThread } from "./MessageThread";
import { ReplyBox } from "./ReplyBox";
import { formatDateTime } from "@/lib/format";
import {
  shortTicketId,
  type Message,
  type TicketStatus,
  type TicketWithUser,
} from "@/lib/types";

interface StaffTicketViewProps {
  ticket: TicketWithUser;
  initialMessages: Message[];
}

export function StaffTicketView({ ticket, initialMessages }: StaffTicketViewProps) {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [status, setStatus] = useState<TicketStatus>(ticket.status);
  const [confirm, setConfirm] = useState<"close" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);

  const ownerName = ticket.users?.username ?? "Unknown user";
  const ownerAvatar = ticket.users?.avatar_url ?? null;

  // Staff clients can't use anon-key Realtime (RLS), so poll every 10s.
  const poll = useCallback(async () => {
    const msgs = await getStaffTicketMessages(ticket.id);
    setMessages(msgs);
  }, [ticket.id]);

  useEffect(() => {
    const timer = setInterval(poll, 10_000);
    return () => clearInterval(timer);
  }, [poll]);

  const run = async (
    fn: () => Promise<{ ok: boolean; error?: string }>,
    successMsg: string,
    after?: () => void
  ) => {
    setBusy(true);
    const result = await fn();
    setBusy(false);
    setConfirm(null);
    if (result.ok) {
      toast(successMsg);
      after?.();
    } else {
      toast(result.error ?? "Action failed.", "error");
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
              Player: <span className="text-bee-sky">{ownerName}</span> · IGN:{" "}
              <span className="text-bee-sky">{ticket.in_game_name}</span> ·
              Opened {formatDateTime(ticket.created_at)}
            </p>
          </div>
          <div className="flex gap-2 flex-wrap shrink-0 items-start">
            <CategoryBadge category={ticket.category} />
            <StatusBadge status={status} />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap mt-4 pt-4 border-t-2 border-white/10">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-bee-yellow">
            <WifiOff size={14} /> Polling every 10s
          </span>

          {status !== "closed" && (
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setConfirm("close")}
                disabled={busy}
                className="inline-flex items-center gap-2 bg-bee-lime text-black px-4 py-2 minecraft-btn font-black text-xs uppercase transition-all hover:brightness-110 disabled:opacity-50"
              >
                <Lock size={14} /> Close
              </button>
              {status === "open" && (
                <button
                  onClick={() =>
                    run(
                      () => staffSendCloseRequest(ticket.id),
                      "Close request sent.",
                      () => setStatus("close_requested")
                    )
                  }
                  disabled={busy}
                  className="inline-flex items-center gap-2 bg-bee-yellow text-black px-4 py-2 minecraft-btn font-black text-xs uppercase transition-all hover:brightness-110 disabled:opacity-50"
                >
                  <MailQuestion size={14} /> Send Close Request
                </button>
              )}
            </div>
          )}
          <button
            onClick={() => setConfirm("delete")}
            disabled={busy}
            className="inline-flex items-center gap-2 bg-bee-red text-white px-4 py-2 minecraft-btn font-black text-xs uppercase transition-all hover:brightness-110 disabled:opacity-50"
          >
            <Trash2 size={14} /> Delete Ticket
          </button>
        </div>
      </div>

      {/* Message thread */}
      <div className="mb-6">
        <MessageThread
          messages={messages}
          ownerName={ownerName}
          ownerAvatar={ownerAvatar}
        />
      </div>

      {/* Reply area */}
      {status !== "closed" ? (
        <ReplyBox
          onSend={async (content, attachment) => {
            const result = await staffReply(ticket.id, content, attachment);
            if (result.ok) await poll();
            return result;
          }}
        />
      ) : (
        <p className="text-center text-gray-400 font-bold text-sm bg-white/5 border-2 border-white/10 rounded-xl px-4 py-3 animate-fade-in">
          This ticket is closed.
        </p>
      )}

      <ConfirmDialog
        open={confirm === "close"}
        title="Close Ticket"
        message="Close this ticket? A transcript will be generated and sent to the player."
        confirmLabel="Close Ticket"
        loading={busy}
        onConfirm={() =>
          run(
            () => staffCloseTicket(ticket.id),
            "Ticket closed and transcript sent.",
            () => setStatus("closed")
          )
        }
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "delete"}
        title="Delete Ticket"
        message="This will permanently delete this ticket and cannot be undone."
        confirmLabel="Delete Forever"
        destructive
        loading={busy}
        onConfirm={() =>
          run(
            () => staffDeleteTicket(ticket.id),
            "Ticket deleted.",
            () => router.push("/staff/dashboard")
          )
        }
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
