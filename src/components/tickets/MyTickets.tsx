"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Archive, ChevronDown, PlusCircle, TicketX } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TicketCard } from "./TicketCard";
import type { Ticket } from "@/lib/types";

interface MyTicketsProps {
  userId: string;
  initialTickets: Ticket[];
}

export function MyTickets({ userId, initialTickets }: MyTicketsProps) {
  const [tickets, setTickets] = useState<Ticket[]>(initialTickets);
  const [closedOpen, setClosedOpen] = useState(false);

  // Live status badge updates for the player's own tickets.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`my-tickets-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "tickets",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const updated = payload.new as Ticket;
          setTickets((prev) =>
            prev.map((t) => (t.id === updated.id ? updated : t))
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const current = tickets.filter((t) => t.status !== "closed");
  const closed = tickets.filter((t) => t.status === "closed");

  return (
    <div>
      <h1 className="text-3xl md:text-4xl font-black tracking-tighter mb-2">
        <span className="text-bee-yellow">CURRENT</span>{" "}
        <span className="text-bee-sky">TICKETS</span>
      </h1>
      <p className="text-gray-400 font-bold mb-8">
        You can have up to 3 open tickets at a time.
      </p>

      {current.length === 0 ? (
        <div className="bg-[#2a2a2c] border-4 border-black pixel-border p-12 text-center mb-12">
          <TicketX size={48} className="mx-auto mb-4 text-bee-yellow" />
          <p className="font-black text-xl mb-2">No tickets yet</p>
          <p className="text-gray-400 font-bold mb-6">
            Create your first one and our staff team will jump on it.
          </p>
          <Link
            href="/support/new"
            className="inline-flex items-center gap-2 bg-bee-yellow text-black px-6 py-3 minecraft-btn font-black text-sm uppercase transition-all hover:brightness-110"
          >
            <PlusCircle size={18} /> Create a Ticket
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6 mb-12">
          {current.map((t) => (
            <TicketCard key={t.id} ticket={t} href={`/support/ticket/${t.id}`} />
          ))}
        </div>
      )}

      {/* Closed tickets (collapsible) */}
      <div className="bg-[#2a2a2c] border-4 border-black pixel-border">
        <button
          onClick={() => setClosedOpen((v) => !v)}
          aria-expanded={closedOpen}
          className="w-full flex items-center justify-between gap-4 p-5 font-black uppercase tracking-tighter text-sm hover:text-bee-yellow transition-colors"
        >
          <span className="flex items-center gap-2">
            <Archive size={18} className="text-bee-yellow" />
            Closed Tickets ({closed.length})
          </span>
          <ChevronDown
            size={20}
            className={`text-bee-yellow transition-transform ${
              closedOpen ? "rotate-180" : ""
            }`}
          />
        </button>
        {closedOpen && (
          <div className="p-5 pt-0 grid md:grid-cols-2 xl:grid-cols-3 gap-6">
            {closed.length === 0 ? (
              <p className="text-gray-500 font-bold text-sm col-span-full">
                Nothing here yet.
              </p>
            ) : (
              closed.map((t) => (
                <TicketCard
                  key={t.id}
                  ticket={t}
                  href={`/support/ticket/${t.id}`}
                />
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
