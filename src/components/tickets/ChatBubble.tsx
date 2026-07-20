import { FileText, Info } from "lucide-react";
import { RoleBadge } from "@/components/ui/Badges";
import { formatDateTime, formatTime } from "@/lib/format";
import { ImageLightbox } from "./ImageLightbox";
import type { Message } from "@/lib/types";

interface ChatBubbleProps {
  message: Message;
  ownerName: string;
  ownerAvatar: string | null;
  /**
   * Discord-style grouping: when true, this message directly continues the
   * previous one (same sender, ≤10 min apart) so the avatar, username and
   * timestamp header are omitted — the time shows on hover in the gutter.
   */
  grouped: boolean;
}

const FALLBACK_AVATAR =
  "https://i.ibb.co/RpBmmz7t/beesim-logo-idea-last-one.png";

function Attachment({ message }: { message: Message }) {
  if (!message.attachment_path) return null;
  const url = `/api/attachments/${message.attachment_path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;

  if (message.attachment_type === "image") {
    return (
      <ImageLightbox
        src={url}
        alt={message.attachment_name ?? "Image attachment"}
      />
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-1 inline-flex items-center gap-2 bg-[#2e2e31] border-2 border-black px-3 py-2 text-[11px] font-black uppercase tracking-wider text-bee-sky transition-all hover:brightness-110"
    >
      <FileText size={14} className="shrink-0" />
      <span className="truncate max-w-[240px]">
        {message.attachment_name ?? "Download file"}
      </span>
    </a>
  );
}

export function ChatBubble({
  message,
  ownerName,
  ownerAvatar,
  grouped,
}: ChatBubbleProps) {
  if (message.sender_type === "system") {
    return (
      <div className="flex justify-center my-5 animate-message-in">
        <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-1.5 text-[11px] font-bold text-gray-400 max-w-lg text-center">
          <Info size={12} className="text-bee-yellow shrink-0" />
          {message.content}
        </div>
      </div>
    );
  }

  const isUserMessage = message.sender_type === "user";

  return (
    <div
      className={`group flex gap-3 px-2 py-1 rounded animate-message-in transition-colors hover:bg-white/5 ${
        grouped ? "mt-0.5" : "mt-4"
      }`}
    >
      {/* Avatar gutter — hover timestamp for grouped continuations. */}
      <div className="w-10 shrink-0 flex justify-center">
        {grouped ? (
          <span className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-bold text-gray-500 leading-6 select-none whitespace-nowrap">
            {formatTime(message.created_at)}
          </span>
        ) : isUserMessage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ownerAvatar ?? FALLBACK_AVATAR}
            alt={ownerName}
            className="w-10 h-10 rounded-full border-2 border-black object-cover shadow-[2px_2px_0px_0px_rgba(0,0,0,0.4)]"
          />
        ) : (
          <div className="w-10 h-10 bg-bee-yellow border-2 border-black rounded-full flex items-center justify-center font-black text-black text-[9px] shadow-[2px_2px_0px_0px_rgba(0,0,0,0.4)]">
            STAFF
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        {/* Header only on the first message of a group, like Discord. */}
        {!grouped && (
          <div className="flex items-baseline gap-2 flex-wrap">
            {isUserMessage ? (
              <span className="text-sm font-black text-bee-sky tracking-wide">
                {ownerName}
              </span>
            ) : (
              // Staff identity is ONLY ever their role — never a name.
              <RoleBadge role={message.staff_role ?? "mod"} />
            )}
            <span className="text-[10px] font-bold text-gray-500">
              {formatDateTime(message.created_at)}
            </span>
          </div>
        )}

        {message.content && (
          <p className="font-bold text-sm leading-relaxed whitespace-pre-wrap break-words text-gray-100">
            {message.content}
          </p>
        )}
        <Attachment message={message} />
      </div>
    </div>
  );
}
