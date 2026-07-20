"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, ShieldCheck, WifiOff } from "lucide-react";
import {
  getStaffTickets,
  searchStaffTickets,
  staffLogout,
} from "@/lib/actions/staff";
import { GlobalSearch } from "@/components/staff/GlobalSearch";
import { CategoryBadge, RoleBadge, StatusBadge } from "@/components/ui/Badges";
import { formatDateTime } from "@/lib/format";
import {
  STAFF_REPORT_VIEWERS,
  STAFF_ROLE_LABELS,
  shortTicketId,
  type StaffRole,
  type TicketWithUser,
} from "@/lib/types";

const CATEGORY_TABS = [
  { value: "all", label: "All" },
  { value: "bug", label: "Bug" },
  { value: "general", label: "General" },
  { value: "store_issues", label: "Store Issues" },
  { value: "staff_report", label: "Staff Reports" },
] as const;

const STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "close_requested", label: "Close Requested" },
  { value: "closed", label: "Closed" },
] as const;

interface StaffDashboardProps {
  role: StaffRole;
  initialTickets: TicketWithUser[];
}

export function StaffDashboard({ role, initialTickets }: StaffDashboardProps) {
  const router = useRouter();
  const [tickets, setTickets] = useState(initialTickets);
  const [category, setCategory] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<TicketWithUser[] | null>(
    null
  );
  const [searching, setSearching] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const canSeeStaffReports = STAFF_REPORT_VIEWERS.includes(role);

  const searchActive = search.trim().length > 0;
  const searchRef = useRef(search);
  searchRef.current = search;

  // Staff clients can't use anon-key Realtime (RLS), so poll every 10s.
  const poll = useCallback(async () => {
    const all = await getStaffTickets({});
    setTickets(all);
    const q = searchRef.current.trim();
    if (q) setSearchResults(await searchStaffTickets(q));
  }, []);

  useEffect(() => {
    const timer = setInterval(poll, 10_000);
    return () => clearInterval(timer);
  }, [poll]);

  // Debounced global search (message content, from:/has: filters) via the
  // server; category/status tabs still apply client-side on the results.
  useEffect(() => {
    const q = search.trim();
    if (!q) {
      setSearchResults(null);
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(async () => {
      setSearchResults(await searchStaffTickets(q));
      setSearching(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Usernames + IGNs for from: autocomplete, derived from the queue.
  const usernames = useMemo(() => {
    const set = new Set<string>();
    for (const t of tickets) {
      if (t.users?.username) set.add(t.users.username);
      if (t.in_game_name) set.add(t.in_game_name);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [tickets]);

  const filtered = useMemo(() => {
    const base = searchActive ? (searchResults ?? []) : tickets;
    return base.filter((t) => {
      if (category !== "all" && t.category !== category) return false;
      if (status !== "all" && t.status !== status) return false;
      return true;
    });
  }, [tickets, searchResults, searchActive, category, status]);

  const countFor = (cat: string) =>
    cat === "all"
      ? tickets.length
      : tickets.filter((t) => t.category === cat).length;

  const sidebar = (
    <div className="flex flex-col h-full">
      <div>
        <p className="font-black uppercase tracking-widest text-[11px] text-bee-yellow mb-3">
          Category
        </p>
        <div className="space-y-2">
          {CATEGORY_TABS.filter(
            (t) => t.value !== "staff_report" || canSeeStaffReports
          ).map((tab) => (
            <button
              key={tab.value}
              onClick={() => {
                setCategory(tab.value);
                setSidebarOpen(false);
              }}
              aria-pressed={category === tab.value}
              className={`w-full flex items-center justify-between px-4 py-2.5 minecraft-btn font-black text-xs uppercase tracking-wider transition-all hover:brightness-110 ${
                category === tab.value
                  ? tab.value === "staff_report"
                    ? "bg-purple-500 text-white"
                    : "bg-bee-yellow text-black"
                  : "bg-[#1a1a1b] text-white"
              }`}
            >
              {tab.label}
              <span className="opacity-70">{countFor(tab.value)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        <p className="font-black uppercase tracking-widest text-[11px] text-bee-yellow mb-3">
          Status
        </p>
        <div className="space-y-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => {
                setStatus(tab.value);
                setSidebarOpen(false);
              }}
              aria-pressed={status === tab.value}
              className={`w-full text-left px-4 py-2.5 minecraft-btn font-black text-xs uppercase tracking-wider transition-all hover:brightness-110 ${
                status === tab.value
                  ? "bg-bee-sky text-black"
                  : "bg-[#1a1a1b] text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-auto pt-8">
        <div className="bg-[#1a1a1b] border-2 border-black pixel-border p-4 mb-3">
          <p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-gray-400 mb-2">
            <ShieldCheck size={14} className="text-bee-lime" /> Logged in as
          </p>
          <RoleBadge role={role} />
        </div>
        <button
          onClick={() => staffLogout()}
          className="w-full inline-flex items-center justify-center gap-2 bg-bee-red text-white px-4 py-3 minecraft-btn font-black text-xs uppercase transition-all hover:brightness-110"
        >
          <LogOut size={14} /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex gap-6">
      {/* Sidebar — desktop */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[#2a2a2c] border-4 border-black pixel-border p-5 self-start sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto">
        {sidebar}
      </aside>

      {/* Sidebar — mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-[120] lg:hidden">
          <div
            className="absolute inset-0 bg-black/70"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="absolute left-0 top-0 bottom-0 w-72 bg-[#2a2a2c] border-r-4 border-black p-5 overflow-y-auto">
            {sidebar}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
          <div>
            <h1 className="text-3xl md:text-4xl font-black tracking-tighter">
              <span className="text-bee-yellow">TICKET</span>{" "}
              <span className="text-bee-sky">QUEUE</span>
            </h1>
            <span className="inline-flex items-center gap-1.5 mt-2 text-[11px] font-black uppercase tracking-widest text-bee-yellow">
              <WifiOff size={14} /> Polling every 10s
            </span>
          </div>
          {/* Discord-style global search — top-right corner */}
          <div className="w-full sm:w-96">
            <GlobalSearch
              value={search}
              onChange={setSearch}
              usernames={usernames}
              searching={searching}
            />
          </div>
        </div>

        <div className="flex gap-3 flex-wrap mb-6 lg:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            className="bg-bee-yellow text-black px-4 py-2 minecraft-btn font-black text-xs uppercase"
          >
            Filters
          </button>
        </div>

        {/* Ticket table (horizontal scroll on small screens) */}
        <div className="bg-[#2a2a2c] border-4 border-black pixel-border overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b-4 border-black bg-bee-dark text-left">
                {["ID", "Subject", "Category", "IGN", "Status", "Created", "Updated"].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-4 py-3 font-black uppercase tracking-widest text-[11px] text-bee-yellow"
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-gray-500 font-bold"
                  >
                    {searching
                      ? "Searching all tickets and messages…"
                      : "No tickets match your filters."}
                  </td>
                </tr>
              ) : (
                filtered.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => router.push(`/staff/dashboard/ticket/${t.id}`)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter")
                        router.push(`/staff/dashboard/ticket/${t.id}`);
                    }}
                    tabIndex={0}
                    className={`border-b-2 border-black/40 cursor-pointer transition-colors hover:bg-bee-yellow/10 focus:bg-bee-yellow/10 focus:outline-none ${
                      t.category === "staff_report"
                        ? "border-l-4 border-l-purple-500 bg-purple-500/5"
                        : ""
                    }`}
                  >
                    <td className="px-4 py-3 font-black text-gray-400 whitespace-nowrap">
                      {shortTicketId(t.id)}
                    </td>
                    <td className="px-4 py-3 font-bold max-w-[220px] truncate">
                      {t.subject}
                    </td>
                    <td className="px-4 py-3">
                      <CategoryBadge category={t.category} />
                    </td>
                    <td className="px-4 py-3 font-bold text-bee-sky whitespace-nowrap">
                      {t.in_game_name}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-4 py-3 font-bold text-gray-400 whitespace-nowrap">
                      {formatDateTime(t.created_at)}
                    </td>
                    <td className="px-4 py-3 font-bold text-gray-400 whitespace-nowrap">
                      {formatDateTime(t.updated_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
