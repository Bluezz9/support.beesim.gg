"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import { createTicket } from "@/lib/actions/tickets";
import { toast } from "@/components/ui/Toaster";
import type { TicketCategory } from "@/lib/types";

const CATEGORIES: { value: TicketCategory; label: string; note?: string }[] = [
  { value: "bug", label: "Bug Report" },
  {
    value: "staff_report",
    label: "Staff Report",
    note: "Staff reports are reviewed by Sr. Mod and above only",
  },
  { value: "general", label: "General" },
  { value: "store_issues", label: "Store Issues" },
];

interface CreateTicketFormProps {
  openCount: number;
}

const inputClass =
  "w-full bg-[#1a1a1b] border-2 border-black pixel-border px-4 py-3 font-bold text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-bee-yellow";

export function CreateTicketForm({ openCount }: CreateTicketFormProps) {
  const router = useRouter();
  const [inGameName, setInGameName] = useState("");
  const [category, setCategory] = useState<TicketCategory>("bug");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const limitReached = openCount >= 3;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!inGameName.trim() || inGameName.length > 32)
      return setError("In-game name is required (max 32 characters).");
    if (!subject.trim() || subject.length > 100)
      return setError("Subject is required (max 100 characters).");
    if (description.trim().length < 20 || description.length > 2000)
      return setError("Description must be between 20 and 2000 characters.");

    setSubmitting(true);
    const result = await createTicket({
      in_game_name: inGameName,
      category,
      subject,
      description,
    });
    setSubmitting(false);

    if (result.ok && result.ticketId) {
      toast("Ticket created! Staff will reply soon.");
      router.push(`/support/ticket/${result.ticketId}`);
    } else {
      setError(result.error ?? "Could not create the ticket.");
    }
  };

  if (limitReached) {
    return (
      <div className="max-w-2xl mx-auto bg-bee-red/10 border-4 border-bee-red pixel-border p-8 text-center">
        <AlertTriangle size={40} className="mx-auto mb-4 text-bee-red" />
        <p className="font-black text-lg mb-2">Ticket limit reached</p>
        <p className="font-bold text-gray-300">
          You have reached the maximum of 3 open tickets. Please close an
          existing ticket before opening a new one.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="max-w-2xl mx-auto bg-[#2a2a2c] border-4 border-black pixel-border p-6 md:p-8 space-y-6"
    >
      <div>
        <label htmlFor="ign" className="block font-black uppercase tracking-widest text-xs text-bee-yellow mb-2">
          In-Game Name *
        </label>
        <input
          id="ign"
          type="text"
          value={inGameName}
          onChange={(e) => setInGameName(e.target.value)}
          maxLength={32}
          required
          placeholder="e.g. Suffixs"
          className={inputClass}
        />
      </div>

      <div>
        <span className="block font-black uppercase tracking-widest text-xs text-bee-yellow mb-2">
          Category *
        </span>
        <div className="grid sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Category">
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              role="radio"
              aria-checked={category === c.value}
              onClick={() => setCategory(c.value)}
              className={`px-4 py-3 minecraft-btn font-black text-xs uppercase tracking-wider transition-all hover:brightness-110 ${
                category === c.value
                  ? "bg-bee-yellow text-black"
                  : "bg-[#1a1a1b] text-white"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        {category === "staff_report" && (
          <p className="mt-3 flex items-center gap-2 text-purple-300 font-bold text-xs bg-purple-500/10 border-2 border-purple-500/30 px-3 py-2">
            <ShieldAlert size={14} className="shrink-0" />
            Staff reports are reviewed by Sr. Mod and above only
          </p>
        )}
      </div>

      <div>
        <label htmlFor="subject" className="block font-black uppercase tracking-widest text-xs text-bee-yellow mb-2">
          Subject *
        </label>
        <input
          id="subject"
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          maxLength={100}
          required
          placeholder="Short summary of your issue"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="description" className="block font-black uppercase tracking-widest text-xs text-bee-yellow mb-2">
          Description / Query *
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          minLength={20}
          maxLength={2000}
          rows={7}
          required
          placeholder="Describe your issue in detail (min 20 characters)…"
          className={`${inputClass} resize-y`}
        />
        <p className="mt-1 text-[11px] font-bold text-gray-500 text-right">
          {description.length}/2000
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 bg-bee-red/10 border-2 border-bee-red px-4 py-3 font-bold text-sm text-bee-red"
        >
          <AlertTriangle size={18} className="shrink-0 mt-0.5" />
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-bee-yellow text-black px-6 py-4 minecraft-btn font-black uppercase text-sm transition-all hover:brightness-110 active:scale-95 disabled:opacity-50"
      >
        {submitting ? "Creating Ticket…" : "Submit Ticket"}
      </button>
    </form>
  );
}
