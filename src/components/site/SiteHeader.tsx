"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  MessageSquare,
  LayoutGrid,
  ShoppingBag,
  Vote as VoteIcon,
  Play,
  Menu,
  X,
  LifeBuoy,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { DISCORD_URL, LOGO_URL, MAIN_SITE_URL, STORE_URL } from "@/lib/constants";
import { signOut } from "@/lib/actions/tickets";
import { LoginButton } from "@/components/auth/LoginButton";
import type { PortalUser } from "@/lib/types";

interface SiteHeaderProps {
  user: PortalUser | null;
}

export function SiteHeader({ user }: SiteHeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? "hidden" : "unset";
  }, [isMobileMenuOpen]);

  // Close the user dropdown when clicking elsewhere.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const navItems = [
    { label: "About", href: `${MAIN_SITE_URL}#about`, icon: LayoutGrid },
    { label: "Store", href: `${MAIN_SITE_URL}#store`, icon: ShoppingBag },
    { label: "Join", href: `${MAIN_SITE_URL}#join`, icon: Play },
    { label: "Vote", href: `${MAIN_SITE_URL}#vote`, icon: VoteIcon },
    { label: "Support", href: "/", icon: LifeBuoy },
  ];

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-[100] transition-all duration-300 ${
        isScrolled || isMobileMenuOpen
          ? "bg-bee-dark/95 border-b-4 border-bee-yellow py-3"
          : "bg-transparent py-6"
      }`}
    >
      <div className="container mx-auto px-6 flex items-center justify-between">
        <a href={MAIN_SITE_URL} className="flex items-center gap-3 group z-50">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={LOGO_URL}
            alt="Bee Sim Logo"
            className="w-10 h-10 md:w-12 md:h-12 object-cover rounded-full border-2 border-black group-hover:scale-110 transition-transform"
          />
          <span className="text-xl md:text-2xl font-black tracking-tighter text-bee-sky">
            BEE SIM
          </span>
          <span className="hidden sm:inline-block text-[10px] font-black uppercase tracking-widest bg-bee-yellow text-black px-2 py-0.5 border-2 border-black">
            Support
          </span>
        </a>

        {/* Desktop Navigation */}
        <div className="hidden lg:flex items-center gap-8">
          {navItems.map((item) =>
            item.href.startsWith("/") ? (
              <Link
                key={item.label}
                href={item.href}
                className="text-white hover:text-bee-yellow font-bold flex items-center gap-2 transition-colors text-sm uppercase tracking-widest"
              >
                <item.icon size={16} />
                {item.label}
              </Link>
            ) : (
              <a
                key={item.label}
                href={item.href}
                className="text-white hover:text-bee-yellow font-bold flex items-center gap-2 transition-colors text-sm uppercase tracking-widest"
              >
                <item.icon size={16} />
                {item.label}
              </a>
            )
          )}

          {user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setIsUserMenuOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={isUserMenuOpen}
                className="flex items-center gap-2 bg-[#2a2a2c] border-2 border-black pixel-border px-3 py-1.5 hover:border-bee-yellow transition-colors"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={user.avatar_url ?? LOGO_URL}
                  alt=""
                  className="w-8 h-8 rounded-full border-2 border-black object-cover"
                />
                <span className="font-black text-sm max-w-[120px] truncate">
                  {user.username}
                </span>
                <ChevronDown size={16} className="text-bee-yellow" />
              </button>
              {isUserMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-48 bg-[#2a2a2c] border-4 border-black pixel-border shadow-[8px_8px_0px_0px_rgba(0,0,0,0.5)]"
                >
                  <Link
                    href="/support"
                    role="menuitem"
                    className="flex items-center gap-2 px-4 py-3 font-bold text-sm uppercase tracking-wider text-white hover:bg-bee-yellow hover:text-black transition-colors"
                    onClick={() => setIsUserMenuOpen(false)}
                  >
                    <LifeBuoy size={16} /> Dashboard
                  </Link>
                  <button
                    role="menuitem"
                    onClick={() => signOut()}
                    className="w-full flex items-center gap-2 px-4 py-3 font-bold text-sm uppercase tracking-wider text-white hover:bg-bee-red transition-colors"
                  >
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <LoginButton />
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="lg:hidden z-50 p-2 text-white bg-bee-dark border-2 border-black pixel-border hover:bg-bee-yellow hover:text-black transition-colors"
          aria-label="Toggle Menu"
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        {/* Mobile Menu Overlay */}
        <div
          className={`fixed inset-0 bg-black/90 backdrop-blur-xl transition-all duration-500 lg:hidden ${
            isMobileMenuOpen
              ? "opacity-100 translate-x-0"
              : "opacity-0 translate-x-full pointer-events-none"
          }`}
        >
          <div className="flex flex-col h-full pt-32 pb-12 px-8">
            <div className="space-y-4">
              {navItems.map((item, idx) =>
                item.href.startsWith("/") ? (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center justify-between p-6 bg-[#2a2a2c] border-4 border-black pixel-border text-white hover:bg-bee-yellow hover:text-black transition-all group shadow-[8px_8px_0px_0px_rgba(0,0,0,0.5)]"
                    style={{ transitionDelay: `${idx * 50}ms` }}
                  >
                    <div className="flex items-center gap-4">
                      <item.icon size={24} className="text-bee-sky group-hover:text-black" />
                      <span className="text-2xl font-black uppercase tracking-tighter">
                        {item.label}
                      </span>
                    </div>
                    <Play size={20} className="text-bee-yellow group-hover:text-black" />
                  </Link>
                ) : (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center justify-between p-6 bg-[#2a2a2c] border-4 border-black pixel-border text-white hover:bg-bee-yellow hover:text-black transition-all group shadow-[8px_8px_0px_0px_rgba(0,0,0,0.5)]"
                    style={{ transitionDelay: `${idx * 50}ms` }}
                  >
                    <div className="flex items-center gap-4">
                      <item.icon size={24} className="text-bee-sky group-hover:text-black" />
                      <span className="text-2xl font-black uppercase tracking-tighter">
                        {item.label}
                      </span>
                    </div>
                    <Play size={20} className="text-bee-yellow group-hover:text-black" />
                  </a>
                )
              )}
            </div>

            <div className="mt-auto space-y-4">
              {user ? (
                <>
                  <div className="flex items-center gap-3 p-4 bg-[#2a2a2c] border-4 border-black pixel-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={user.avatar_url ?? LOGO_URL}
                      alt=""
                      className="w-10 h-10 rounded-full border-2 border-black object-cover"
                    />
                    <span className="font-black truncate">{user.username}</span>
                  </div>
                  <button
                    onClick={() => signOut()}
                    className="flex items-center justify-center gap-3 bg-bee-red text-white p-6 border-4 border-black minecraft-btn font-black text-xl uppercase w-full shadow-[8px_8px_0px_0px_rgba(0,0,0,0.3)]"
                  >
                    <LogOut size={24} />
                    Logout
                  </button>
                </>
              ) : (
                <LoginButton className="flex items-center justify-center gap-3 bg-bee-sky text-black p-6 border-4 border-black minecraft-btn font-black text-xl uppercase w-full shadow-[8px_8px_0px_0px_rgba(0,0,0,0.3)]" />
              )}
              <div className="flex gap-4">
                <div className="flex-1 h-2 bg-bee-red border border-black" />
                <div className="flex-1 h-2 bg-bee-yellow border border-black" />
                <div className="flex-1 h-2 bg-bee-sky border border-black" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
