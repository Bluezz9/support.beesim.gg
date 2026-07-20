import "server-only";
import {
  CATEGORY_LABELS,
  STAFF_ROLE_LABELS,
  shortTicketId,
  type Message,
  type Ticket,
} from "@/lib/types";

/** Escapes user content for safe embedding in the HTML transcript. */
function esc(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmt(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

const ROLE_COLORS: Record<string, string> = {
  volunteer: "#A7FF83",
  jr_mod: "#70D6FF",
  mod: "#D4E400",
  sr_mod: "#a855f7",
  manager: "#ED2939",
  owner: "#D4E400",
};

function renderMessage(
  m: Message,
  owner: { username: string; avatar_url: string | null }
): string {
  const time = esc(fmt(m.created_at));

  if (m.sender_type === "system") {
    return `<div class="system"><span class="system-pill">&#9432; ${esc(
      m.content
    )}</span></div>`;
  }

  if (m.sender_type === "user") {
    const avatar =
      owner.avatar_url ??
      "https://i.ibb.co/RpBmmz7t/beesim-logo-idea-last-one.png";
    return [
      `<div class="row right">`,
      `<div class="stack">`,
      `<div class="meta"><span class="name" style="color:#70D6FF">${esc(
        owner.username
      )}</span><span class="time">${time}</span></div>`,
      `<div class="bubble user">${esc(m.content)}</div>`,
      `</div>`,
      `<img class="avatar" src="${esc(
        avatar
      )}" alt="" onerror="this.style.visibility='hidden'" />`,
      `</div>`,
    ].join("\n");
  }

  const role = m.staff_role ?? "mod";
  const roleLabel = STAFF_ROLE_LABELS[role] ?? "Staff";
  const roleColor = ROLE_COLORS[role] ?? "#D4E400";

  return [
    `<div class="row">`,
    `<div class="staff-avatar">STAFF</div>`,
    `<div class="stack">`,
    `<div class="meta"><span class="role" style="background:${roleColor};color:${
      role === "sr_mod" || role === "manager" ? "#fff" : "#000"
    }">${esc(roleLabel)}</span><span class="time">${time}</span></div>`,
    `<div class="bubble staff">${esc(m.content)}</div>`,
    `</div>`,
    `</div>`,
  ].join("\n");
}

/**
 * Builds a self-contained, portal-styled HTML snapshot of the ticket
 * conversation. All CSS is inlined; the only external asset is the logo.
 */
export function buildTranscriptHtml(
  ticket: Ticket,
  messages: Message[],
  owner: { username: string; avatar_url: string | null }
): string {
  const bubbles = messages
    .map((m) => renderMessage(m, owner))
    .join("\n");

  const meta = [
    ["Ticket ID", shortTicketId(ticket.id)],
    ["Subject", ticket.subject],
    ["Category", CATEGORY_LABELS[ticket.category]],
    ["In-Game Name", ticket.in_game_name],
    ["Player", owner.username],
    ["Opened", fmt(ticket.created_at)],
    ["Closed", ticket.closed_at ? fmt(ticket.closed_at) : "—"],
  ]
    .map(
      ([label, value]) =>
        `<div class="meta-cell"><div class="meta-label">${esc(
          label
        )}</div><div class="meta-value">${esc(value)}</div></div>`
    )
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Bee Sim Support — Ticket ${esc(shortTicketId(ticket.id))}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap');
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Plus Jakarta Sans', sans-serif; background: #1A1A1B; color: #fff; padding: 32px 16px; }
.page { max-width: 800px; margin: 0 auto; }
.brand { display: flex; align-items: center; gap: 12px; padding-bottom: 20px; margin-bottom: 20px; border-bottom: 4px solid #D4E400; }
.brand img { width: 44px; height: 44px; border-radius: 9999px; border: 2px solid #000; }
.brand .title { font-size: 22px; font-weight: 800; letter-spacing: -0.5px; color: #70D6FF; }
.brand .sub { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; background: #D4E400; color: #000; border: 2px solid #000; padding: 2px 6px; }
.meta-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; background: #2a2a2c; border: 4px solid #000; box-shadow: 4px 4px 0 rgba(0,0,0,.2); padding: 16px; margin-bottom: 24px; }
.meta-label { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; color: #D4E400; margin-bottom: 2px; }
.meta-value { font-size: 14px; font-weight: 700; word-break: break-word; }
.thread { background: #1f1f21; border: 4px solid #000; box-shadow: 4px 4px 0 rgba(0,0,0,.2); padding: 20px 16px; }
.row { display: flex; gap: 12px; margin: 16px 0; align-items: flex-end; }
.row.right { flex-direction: row-reverse; }
.avatar { width: 36px; height: 36px; border-radius: 9999px; border: 2px solid #000; object-fit: cover; }
.staff-avatar { width: 36px; height: 36px; border-radius: 9999px; border: 2px solid #000; background: #D4E400; color: #000; font-size: 9px; font-weight: 800; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.stack { max-width: 72%; display: flex; flex-direction: column; }
.row.right .stack { align-items: flex-end; }
.meta { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; padding: 0 4px; flex-wrap: wrap; }
.name { font-size: 11px; font-weight: 800; }
.role { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; border: 2px solid #000; padding: 1px 6px; }
.time { font-size: 10px; font-weight: 700; color: #777; }
.bubble { padding: 12px 16px; font-size: 14px; font-weight: 700; line-height: 1.55; white-space: pre-wrap; word-break: break-word; box-shadow: 3px 3px 0 rgba(0,0,0,.35); text-align: left; }
.bubble.user { background: #70D6FF; color: #000; border-radius: 16px 16px 4px 16px; }
.bubble.staff { background: #2e2e31; color: #fff; border: 1px solid rgba(255,255,255,.1); border-radius: 16px 16px 16px 4px; }
.system { display: flex; justify-content: center; margin: 18px 0; }
.system-pill { font-size: 11px; font-weight: 700; color: #9ca3af; background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.1); border-radius: 9999px; padding: 4px 14px; }
.footer { text-align: center; margin-top: 24px; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; color: #555; }
</style>
</head>
<body>
<div class="page">
  <div class="brand">
    <img src="https://i.ibb.co/RpBmmz7t/beesim-logo-idea-last-one.png" alt="Bee Sim" onerror="this.style.display='none'" />
    <span class="title">BEE SIM</span>
    <span class="sub">Support Transcript</span>
  </div>
  <div class="meta-grid">
${meta}
  </div>
  <div class="thread">
${bubbles}
  </div>
  <div class="footer">End of Transcript — Bee Sim Support</div>
</div>
</body>
</html>`;
}
