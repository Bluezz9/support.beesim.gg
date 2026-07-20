"use client";

import { Modal } from "./Modal";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <p className="text-white font-bold leading-relaxed mb-8">{message}</p>
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={onConfirm}
          disabled={loading}
          className={`flex-1 px-6 py-3 minecraft-btn font-black uppercase text-sm transition-all hover:brightness-110 disabled:opacity-50 ${
            destructive ? "bg-bee-red text-white" : "bg-bee-yellow text-black"
          }`}
        >
          {loading ? "Working…" : confirmLabel}
        </button>
        <button
          onClick={onCancel}
          disabled={loading}
          className="flex-1 px-6 py-3 bg-white text-black minecraft-btn font-black uppercase text-sm transition-all hover:brightness-110 disabled:opacity-50"
        >
          {cancelLabel}
        </button>
      </div>
    </Modal>
  );
}
