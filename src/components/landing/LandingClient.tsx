"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, PlusCircle } from "lucide-react";
import { LoginRequiredModal } from "@/components/auth/LoginRequiredModal";
import { LoginButton } from "@/components/auth/LoginButton";
import { toast } from "@/components/ui/Toaster";

const FAQ_ITEMS = [
  {
    q: "How do I create a support ticket?",
    a: "Log in with your Discord account, then click \"Create a Ticket\". Fill in your in-game name, pick a category, and describe your issue. You can have up to 3 open tickets at once.",
  },
  {
    q: "How long does it take to get a reply?",
    a: "Our staff team aims to respond within 24–48 hours. You'll get a notification in this portal as soon as a staff member replies to your ticket.",
  },
  {
    q: "Who can see my staff report?",
    a: "Staff reports are strictly confidential — they are only visible to Sr. Mods, Managers and the Owner. Regular moderators and volunteers cannot see them.",
  },
  {
    q: "What happens when my ticket is closed?",
    a: "When a ticket is closed, a full transcript of the conversation is generated. You can download it anytime from the Notifications tab in your dashboard.",
  },
];

interface LandingClientProps {
  isLoggedIn: boolean;
}

export function LandingClient({ isLoggedIn }: LandingClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Middleware redirects here with ?login=required when an anonymous visitor
  // tries to reach /support.
  useEffect(() => {
    if (searchParams.get("login") === "required") setLoginModalOpen(true);

    const authError = searchParams.get("auth_error");
    if (authError === "profile") {
      toast(
        "Signed in, but we couldn't set up your account profile. Please try again or contact staff.",
        "error"
      );
    } else if (authError) {
      toast("Discord login failed. Please try again.", "error");
    }
  }, [searchParams]);

  const onCreateTicket = () => {
    if (isLoggedIn) {
      router.push("/support/new");
    } else {
      setLoginModalOpen(true);
    }
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 lg:gap-8 w-full sm:w-auto">
        {!isLoggedIn && (
          <LoginButton className="w-full sm:w-auto bg-bee-sky text-black px-10 py-5 minecraft-btn font-black text-2xl flex items-center justify-center gap-3 transition-all hover:scale-105 active:scale-95 uppercase shadow-[8px_8px_0px_0px_rgba(0,0,0,0.3)]" />
        )}
        <button
          onClick={onCreateTicket}
          className="w-full sm:w-auto bg-bee-yellow text-black px-10 py-5 minecraft-btn font-black text-2xl flex items-center justify-center gap-3 transition-all hover:scale-105 active:scale-95 uppercase shadow-[8px_8px_0px_0px_rgba(0,0,0,0.3)]"
        >
          <PlusCircle size={32} />
          Create a Ticket
        </button>
      </div>

      {/* FAQ */}
      <section className="container mx-auto px-6 py-24 max-w-3xl">
        <h2 className="text-4xl md:text-5xl font-black tracking-tighter text-center mb-4 drop-shadow-[4px_4px_0px_rgba(0,0,0,1)]">
          <span className="text-bee-yellow">FREQUENTLY</span>{" "}
          <span className="text-bee-sky">ASKED</span>
        </h2>
        <p className="text-center text-gray-400 font-bold mb-12">
          Quick answers before you open a ticket.
        </p>

        <div className="space-y-4">
          {FAQ_ITEMS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div
                key={idx}
                className="bg-[#2a2a2c] border-4 border-black pixel-border"
              >
                <button
                  onClick={() => setOpenFaq(open ? null : idx)}
                  aria-expanded={open}
                  className="w-full flex items-center justify-between gap-4 p-5 text-left font-black uppercase tracking-tighter text-sm md:text-base hover:text-bee-yellow transition-colors"
                >
                  {item.q}
                  <ChevronDown
                    size={20}
                    className={`shrink-0 text-bee-yellow transition-transform ${
                      open ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {open && (
                  <p className="px-5 pb-5 font-bold text-sm text-gray-300 leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <LoginRequiredModal
        open={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
      />
    </>
  );
}
