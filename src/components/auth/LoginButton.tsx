"use client";

import { useState } from "react";
import { MessageSquare } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/components/ui/Toaster";

interface LoginButtonProps {
  className?: string;
  label?: string;
}

/** Triggers Supabase Discord OAuth2. */
export function LoginButton({
  className = "bg-bee-sky text-black px-6 py-2 minecraft-btn font-black flex items-center gap-2 transition-all hover:brightness-110 active:scale-95 uppercase text-sm",
  label = "Login with Discord",
}: LoginButtonProps) {
  const [loading, setLoading] = useState(false);

  const login = async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "discord",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
    } catch {
      toast("Could not start Discord login. Please try again.", "error");
      setLoading(false);
    }
  };

  return (
    <button onClick={login} disabled={loading} className={className}>
      <MessageSquare size={18} />
      {loading ? "Redirecting…" : label}
    </button>
  );
}
