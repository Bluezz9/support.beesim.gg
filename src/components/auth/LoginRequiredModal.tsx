"use client";

import { Modal } from "@/components/ui/Modal";
import { LoginButton } from "./LoginButton";

interface LoginRequiredModalProps {
  open: boolean;
  onClose: () => void;
}

export function LoginRequiredModal({ open, onClose }: LoginRequiredModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Login Required">
      <p className="text-white font-bold leading-relaxed mb-8">
        You must be signed in to create a support ticket. Please log in with
        Discord to continue.
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <LoginButton className="flex-1 bg-bee-sky text-black px-6 py-3 minecraft-btn font-black flex items-center justify-center gap-2 transition-all hover:brightness-110 active:scale-95 uppercase text-sm" />
        <button
          onClick={onClose}
          className="flex-1 px-6 py-3 bg-white text-black minecraft-btn font-black uppercase text-sm transition-all hover:brightness-110"
        >
          Cancel
        </button>
      </div>
    </Modal>
  );
}
