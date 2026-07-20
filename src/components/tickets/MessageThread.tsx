"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, MessagesSquare } from "lucide-react";
import { ChatBubble } from "./ChatBubble";
import type { Message } from "@/lib/types";

interface MessageThreadProps {
  messages: Message[];
  ownerName: string;
  ownerAvatar: string | null;
}

/** Consecutive messages within this window collapse into one group. */
const GROUP_WINDOW_MS = 10 * 60 * 1000;

/** Groups by sender identity (staff stay anonymous — role is the identity). */
function senderKey(m: Message): string {
  return `${m.sender_type}:${m.sender_id ?? m.staff_role ?? ""}`;
}

function dayLabel(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (sameDay(date, today)) return "Today";
  if (sameDay(date, yesterday)) return "Yesterday";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "full" }).format(date);
}

export function MessageThread({
  messages,
  ownerName,
  ownerAvatar,
}: MessageThreadProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const atBottomRef = useRef(true);
  const firstRenderRef = useRef(true);
  const [showJump, setShowJump] = useState(false);

  const scrollToBottom = (smooth = true) => {
    const el = containerRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    });
  };

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    atBottomRef.current = atBottom;
    if (atBottom) setShowJump(false);
  };

  // Auto-scroll on new messages only when already near the bottom; otherwise
  // surface a "jump to latest" pill so history reading isn't interrupted.
  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      scrollToBottom(false);
      return;
    }
    if (atBottomRef.current) {
      scrollToBottom();
    } else {
      setShowJump(true);
    }
  }, [messages.length]);

  // Build the render list with day dividers inserted between days, marking
  // messages that continue the previous one (same sender, ≤10 min apart).
  const items: (
    | { kind: "divider"; key: string; label: string }
    | { kind: "message"; key: string; message: Message; grouped: boolean }
  )[] = [];
  let lastDay = "";
  let prev: Message | null = null;
  for (const m of messages) {
    const day = new Date(m.created_at).toDateString();
    if (day !== lastDay) {
      lastDay = day;
      prev = null;
      items.push({
        kind: "divider",
        key: `divider-${day}`,
        label: dayLabel(m.created_at),
      });
    }
    const grouped =
      !!prev &&
      prev.sender_type !== "system" &&
      m.sender_type !== "system" &&
      senderKey(prev) === senderKey(m) &&
      new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() <=
        GROUP_WINDOW_MS;
    items.push({ kind: "message", key: m.id, message: m, grouped });
    prev = m;
  }

  return (
    <div className="relative">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="bg-[#1f1f21] border-4 border-black pixel-border px-4 md:px-6 py-4 h-[55vh] min-h-[320px] overflow-y-auto scroll-smooth"
        aria-label="Ticket conversation"
        aria-live="polite"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center animate-fade-in">
            <MessagesSquare size={40} className="text-bee-yellow mb-3" />
            <p className="font-black text-lg">No messages yet</p>
            <p className="text-gray-500 font-bold text-sm">
              Start the conversation below.
            </p>
          </div>
        ) : (
          items.map((item) =>
            item.kind === "divider" ? (
              <div
                key={item.key}
                className="flex items-center gap-3 my-5 animate-fade-in"
                role="separator"
              >
                <div className="flex-1 h-px bg-white/10" />
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">
                  {item.label}
                </span>
                <div className="flex-1 h-px bg-white/10" />
              </div>
            ) : (
              <ChatBubble
                key={item.key}
                message={item.message}
                ownerName={ownerName}
                ownerAvatar={ownerAvatar}
                grouped={item.grouped}
              />
            )
          )
        )}
      </div>

      {/* Jump-to-latest pill */}
      {showJump && (
        <button
          onClick={() => {
            scrollToBottom();
            setShowJump(false);
          }}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 inline-flex items-center gap-2 bg-bee-yellow text-black px-4 py-2 rounded-full border-2 border-black font-black text-[11px] uppercase tracking-wider shadow-[3px_3px_0px_0px_rgba(0,0,0,0.4)] transition-all hover:brightness-110 animate-jump-pulse"
        >
          <ArrowDown size={14} /> New messages
        </button>
      )}
    </div>
  );
}
