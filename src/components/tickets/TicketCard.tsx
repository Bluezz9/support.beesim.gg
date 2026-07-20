import Link from "next/link";
import { Eye } from "lucide-react";
import { CategoryBadge, StatusBadge } from "@/components/ui/Badges";
import { formatDateTime } from "@/lib/format";
import { shortTicketId, type Ticket } from "@/lib/types";

interface TicketCardProps {
  ticket: Ticket;
  href: string;
  /** Highlights staff_report tickets (staff dashboard). */
  highlight?: boolean;
}

export function TicketCard({ ticket, href, highlight = false }: TicketCardProps) {
  return (
    <div
      className={`bg-[#2a2a2c] border-4 border-black pixel-border p-5 flex flex-col gap-3 ${
        highlight ? "border-l-8 border-l-purple-500" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <p className="text-[11px] font-black text-gray-500 uppercase tracking-widest">
            {shortTicketId(ticket.id)}
          </p>
          <h3 className="font-black text-lg truncate">{ticket.subject}</h3>
        </div>
        <div className="flex gap-2 flex-wrap shrink-0">
          <CategoryBadge category={ticket.category} />
          <StatusBadge status={ticket.status} />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap text-sm font-bold text-gray-400">
        <span>
          IGN: <span className="text-bee-sky">{ticket.in_game_name}</span>
        </span>
        <span>{formatDateTime(ticket.created_at)}</span>
      </div>

      <div className="mt-auto pt-2">
        <Link
          href={href}
          className="inline-flex items-center gap-2 bg-bee-yellow text-black px-4 py-2 minecraft-btn font-black text-xs uppercase transition-all hover:brightness-110"
        >
          <Eye size={14} /> View
        </Link>
      </div>
    </div>
  );
}
