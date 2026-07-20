"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, Paperclip, Send, X } from "lucide-react";
import { toast } from "@/components/ui/Toaster";
import { MAX_ATTACHMENT_BYTES } from "@/lib/constants";

const ACCEPTED_TYPES =
  "image/png,image/jpeg,image/gif,image/webp,.pdf,.txt,.csv,.json,.zip";

interface ReplyBoxProps {
  onSend: (
    content: string,
    attachment: File | null
  ) => Promise<{ ok: boolean; error?: string }>;
  placeholder?: string;
}

export function ReplyBox({ onSend, placeholder = "Type your reply…" }: ReplyBoxProps) {
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Build / clean up an object URL preview for image attachments.
  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pickFile = (selected: File | null) => {
    if (!selected) return;
    if (selected.size > MAX_ATTACHMENT_BYTES) {
      toast("Attachments are limited to 5 MB.", "error");
      return;
    }
    setFile(selected);
  };

  const clearFile = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if ((!trimmed && !file) || sending) return;

    setSending(true);
    const result = await onSend(trimmed, file);
    setSending(false);

    if (result.ok) {
      setContent("");
      clearFile();
    } else {
      toast(result.error ?? "Failed to send reply.", "error");
    }
  };

  return (
    <div>
      {/* Attachment preview */}
      {file && (
        <div className="mb-3 inline-flex items-center gap-3 bg-[#1a1a1b] border-2 border-black pixel-border px-3 py-2 animate-fade-in">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt={file.name}
              className="w-12 h-12 object-cover border-2 border-black"
            />
          ) : (
            <FileText size={20} className="text-bee-yellow shrink-0" />
          )}
          <div className="min-w-0">
            <p className="font-black text-xs truncate max-w-[220px]">
              {file.name}
            </p>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
              {(file.size / 1024).toFixed(0)} KB
            </p>
          </div>
          <button
            type="button"
            onClick={clearFile}
            aria-label="Remove attachment"
            className="ml-2 text-gray-400 hover:text-bee-red transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <form onSubmit={submit} className="flex gap-3">
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
          onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={sending}
          aria-label="Attach an image or file"
          title="Attach an image or file (max 5 MB)"
          className="bg-[#1a1a1b] text-bee-yellow px-4 minecraft-btn transition-all hover:brightness-110 disabled:opacity-40 flex items-center self-stretch"
        >
          <Paperclip size={18} />
        </button>
        <label htmlFor="reply-input" className="sr-only">
          Reply
        </label>
        <textarea
          id="reply-input"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={placeholder}
          maxLength={2000}
          rows={2}
          className="flex-1 bg-[#1a1a1b] border-2 border-black pixel-border px-4 py-3 font-bold text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-bee-yellow resize-none"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit(e);
            }
          }}
        />
        <button
          type="submit"
          disabled={sending || (!content.trim() && !file)}
          aria-label="Send reply"
          className="bg-bee-yellow text-black px-5 minecraft-btn font-black uppercase text-sm transition-all hover:brightness-110 disabled:opacity-40 flex items-center gap-2 self-stretch"
        >
          <Send size={18} />
          <span className="hidden sm:inline">{sending ? "Sending…" : "Send"}</span>
        </button>
      </form>
    </div>
  );
}
