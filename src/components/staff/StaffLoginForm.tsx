"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, KeyRound } from "lucide-react";

export function StaffLoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/staff/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();

      if (res.ok && data.ok) {
        router.push("/staff/dashboard");
        router.refresh();
      } else {
        setError(data.error ?? "Login failed.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="w-full max-w-md bg-[#2a2a2c] border-4 border-black pixel-border shadow-[8px_8px_0px_0px_rgba(0,0,0,0.5)] p-8 space-y-6"
    >
      <div className="text-center">
        <div className="w-16 h-16 mx-auto mb-4 bg-bee-yellow border-4 border-black flex items-center justify-center">
          <KeyRound size={32} className="text-black" />
        </div>
        <h1 className="text-3xl font-black tracking-tighter">
          <span className="text-bee-yellow">STAFF</span>{" "}
          <span className="text-bee-sky">LOGIN</span>
        </h1>
        <p className="text-gray-400 font-bold text-sm mt-2">
          Enter the one-time password from the{" "}
          <code className="bg-black px-1.5 py-0.5 text-bee-lime">!password</code>{" "}
          Discord command.
        </p>
      </div>

      <div>
        <label
          htmlFor="staff-password"
          className="block font-black uppercase tracking-widest text-xs text-bee-yellow mb-2"
        >
          One-Time Password
        </label>
        <input
          id="staff-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="one-time-code"
          placeholder="e.g. 10aC12#13"
          className="w-full bg-[#1a1a1b] border-2 border-black pixel-border px-4 py-3 font-bold text-white placeholder:text-gray-500 focus:outline-none focus:border-bee-yellow"
        />
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 bg-bee-red/10 border-2 border-bee-red px-4 py-3 font-bold text-sm text-bee-red"
        >
          <AlertTriangle size={18} className="shrink-0 mt-0.5" />
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading || !password}
        className="w-full bg-bee-yellow text-black px-6 py-4 minecraft-btn font-black uppercase text-sm transition-all hover:brightness-110 active:scale-95 disabled:opacity-50"
      >
        {loading ? "Verifying…" : "Login"}
      </button>
    </form>
  );
}
