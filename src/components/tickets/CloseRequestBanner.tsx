"use client";

import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { toast } from "@/components/ui/Toaster";
import { closeOwnTicket, dismissCloseRequest } from "@/lib/actions/tickets";

interface CloseRequestBannerProps {
  ticketId: string;
  onResolved: () => void;
}

export function CloseRequestBanner({ ticketId, onResolved }: CloseRequestBannerProps) {
  const [busy, setBusy] = useState(false);

  const act = async (fn: typeof closeOwnTicket, errorMsg: string) => {
    setBusy(true);
    const result = await fn(ticketId);
    setBusy(false);
    if (result.ok) {
      onResolved();
    } else {
      toast(result.error ?? errorMsg, "error");
    }
  };

  return (
    <div className="bg-bee-yellow text-black border-4 border-black pixel-border p-5 mb-6">
      <p className="font-black uppercase tracking-tighter text-sm mb-1">
        Close Request
      </p>
      <p className="font-bold text-sm leading-relaxed mb-4">
        We believe this issue has been resolved. Click{" "}
        <strong>Close Ticket</strong> to confirm closure, or click{" "}
        <strong>Dismiss</strong> to continue the conversation.
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={() => act(closeOwnTicket, "Could not close the ticket.")}
          disabled={busy}
          className="flex-1 inline-flex items-center justify-center gap-2 bg-black text-bee-lime px-4 py-2 minecraft-btn font-black text-xs uppercase transition-all hover:brightness-125 disabled:opacity-50"
        >
          <CheckCircle2 size={16} /> Close Ticket
        </button>
        <button
          onClick={() => act(dismissCloseRequest, "Could not dismiss the request.")}
          disabled={busy}
          className="flex-1 inline-flex items-center justify-center gap-2 bg-white text-black px-4 py-2 minecraft-btn font-black text-xs uppercase transition-all hover:brightness-110 disabled:opacity-50"
        >
          <XCircle size={16} /> Dismiss
        </button>
      </div>
    </div>
  );
}
