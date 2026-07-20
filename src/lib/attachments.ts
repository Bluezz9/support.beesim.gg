import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MAX_ATTACHMENT_BYTES } from "@/lib/constants";
import type { AttachmentType } from "@/lib/types";

const IMAGE_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
]);

const ALLOWED_MIME = new Set([
  ...IMAGE_MIME,
  "application/pdf",
  "text/plain",
  "text/csv",
  "application/json",
  "application/zip",
  "application/x-zip-compressed",
]);

export interface UploadedAttachment {
  path: string;
  type: AttachmentType;
  name: string;
}

/**
 * Validates and uploads a message attachment to the private `attachments`
 * bucket. Caller is responsible for authorizing the ticket first.
 */
export async function uploadMessageAttachment(
  admin: SupabaseClient,
  ticketId: string,
  file: File
): Promise<
  | { ok: true; attachment: UploadedAttachment }
  | { ok: false; error: string }
> {
  if (file.size === 0) return { ok: false, error: "The attachment is empty." };
  if (file.size > MAX_ATTACHMENT_BYTES)
    return { ok: false, error: "Attachments are limited to 5 MB." };

  const mime = (file.type || "").toLowerCase();
  if (!ALLOWED_MIME.has(mime))
    return {
      ok: false,
      error: "That file type is not allowed (images, PDF, text or zip only).",
    };

  const safeName =
    file.name.replace(/[^\w.\-() ]+/g, "_").slice(-80) || "attachment";
  const path = `${ticketId}/${crypto.randomUUID()}-${safeName}`;

  const { error } = await admin.storage
    .from("attachments")
    .upload(path, file, { contentType: mime, upsert: false });
  if (error) {
    console.error("Attachment upload failed:", error.message);
    return { ok: false, error: "Could not upload the attachment." };
  }

  return {
    ok: true,
    attachment: {
      path,
      type: IMAGE_MIME.has(mime) ? "image" : "file",
      name: file.name.slice(0, 120) || "attachment",
    },
  };
}
