import Link from "next/link";
import { LOGO_URL } from "@/lib/constants";

/** Slim header for the staff portal (no public nav / login button). */
export function StaffHeader() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-[100] bg-bee-dark/95 border-b-4 border-bee-yellow py-3">
      <div className="container mx-auto px-6 flex items-center justify-between">
        <Link href="/staff/dashboard" className="flex items-center gap-3 group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={LOGO_URL}
            alt="Bee Sim Logo"
            className="w-10 h-10 object-cover rounded-full border-2 border-black group-hover:scale-110 transition-transform"
          />
          <span className="text-xl font-black tracking-tighter text-bee-sky">
            BEE SIM
          </span>
          <span className="text-[10px] font-black uppercase tracking-widest bg-bee-red text-white px-2 py-0.5 border-2 border-black">
            Staff Portal
          </span>
        </Link>
      </div>
    </nav>
  );
}
