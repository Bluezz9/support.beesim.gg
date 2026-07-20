export type StaffRole =
  | "volunteer"
  | "jr_mod"
  | "mod"
  | "sr_mod"
  | "manager"
  | "owner";

export type TicketCategory = "bug" | "staff_report" | "general" | "store_issues";

export type TicketStatus = "open" | "close_requested" | "closed";

export type SenderType = "user" | "staff" | "system";

export type AttachmentType = "image" | "file";

export type NotificationType = "ticket_closed" | "close_requested" | "new_reply";

export interface PortalUser {
  id: string;
  discord_id: string;
  username: string;
  avatar_url: string | null;
  created_at: string;
}

export interface StaffAccount {
  id: string;
  discord_id: string;
  role: StaffRole;
  password_hash: string | null;
  password_expires_at: string | null;
  created_at: string;
}

export interface Ticket {
  id: string;
  user_id: string;
  in_game_name: string;
  category: TicketCategory;
  subject: string;
  status: TicketStatus;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
  transcript_url: string | null;
}

export interface TicketWithUser extends Ticket {
  users: Pick<PortalUser, "username" | "discord_id" | "avatar_url"> | null;
}

export interface Message {
  id: string;
  ticket_id: string;
  sender_type: SenderType;
  sender_id: string | null;
  staff_role: StaffRole | null;
  content: string;
  attachment_path: string | null;
  attachment_type: AttachmentType | null;
  attachment_name: string | null;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  ticket_id: string | null;
  type: NotificationType;
  message: string;
  transcript_url: string | null;
  read: boolean;
  created_at: string;
  tickets?: Pick<Ticket, "subject" | "status"> | null;
}

export interface StaffSession {
  staff_id: string;
  role: StaffRole;
  token: string;
  expires_at: string;
}

/** Roles allowed to see staff_report tickets. */
export const STAFF_REPORT_VIEWERS: StaffRole[] = ["sr_mod", "manager", "owner"];

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  volunteer: "Volunteer",
  jr_mod: "Jr. Mod",
  mod: "Mod",
  sr_mod: "Sr. Mod",
  manager: "Manager",
  owner: "Owner",
};

export const CATEGORY_LABELS: Record<TicketCategory, string> = {
  bug: "Bug Report",
  staff_report: "Staff Report",
  general: "General",
  store_issues: "Store Issues",
};

export const STATUS_LABELS: Record<TicketStatus, string> = {
  open: "Open",
  close_requested: "Close Requested",
  closed: "Closed",
};

export const MAX_OPEN_TICKETS = 3;

/** Short, human-friendly ticket id (#a3f9b21c). */
export function shortTicketId(id: string): string {
  return `#${id.replace(/-/g, "").slice(0, 8)}`;
}
