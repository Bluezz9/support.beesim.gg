import {
  CATEGORY_LABELS,
  STAFF_ROLE_LABELS,
  STATUS_LABELS,
  type StaffRole,
  type TicketCategory,
  type TicketStatus,
} from "@/lib/types";

const CATEGORY_STYLES: Record<TicketCategory, string> = {
  bug: "bg-bee-red text-white",
  staff_report: "bg-purple-500 text-white",
  general: "bg-bee-sky text-black",
  store_issues: "bg-orange-500 text-black",
};

const STATUS_STYLES: Record<TicketStatus, string> = {
  open: "bg-bee-lime text-black",
  close_requested: "bg-bee-yellow text-black",
  closed: "bg-gray-500 text-white",
};

const ROLE_STYLES: Record<StaffRole, string> = {
  volunteer: "bg-bee-lime text-black",
  jr_mod: "bg-bee-sky text-black",
  mod: "bg-bee-yellow text-black",
  sr_mod: "bg-purple-500 text-white",
  manager: "bg-bee-red text-white",
  owner: "bg-black text-bee-yellow border border-bee-yellow",
};

function Badge({
  className,
  children,
}: {
  className: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-block px-2 py-0.5 border-2 border-black text-[11px] font-black uppercase tracking-wider ${className}`}
    >
      {children}
    </span>
  );
}

export function CategoryBadge({ category }: { category: TicketCategory }) {
  return (
    <Badge className={CATEGORY_STYLES[category]}>
      {CATEGORY_LABELS[category]}
    </Badge>
  );
}

export function StatusBadge({ status }: { status: TicketStatus }) {
  return <Badge className={STATUS_STYLES[status]}>{STATUS_LABELS[status]}</Badge>;
}

export function RoleBadge({ role }: { role: StaffRole }) {
  return (
    <Badge className={ROLE_STYLES[role]}>{STAFF_ROLE_LABELS[role]}</Badge>
  );
}
