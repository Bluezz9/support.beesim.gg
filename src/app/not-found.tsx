import Link from "next/link";
import { Home, LifeBuoy } from "lucide-react";
import { LOGO_URL, MAIN_SITE_URL } from "@/lib/constants";

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 bg-[url('https://www.transparenttextures.com/patterns/pollen.png')]">
      {/* Visual accents (same treatment as the hero) */}
      <div className="absolute top-20 right-[10%] w-32 h-32 bg-bee-yellow opacity-20 border-4 border-black rotate-12 -z-10" />
      <div className="absolute bottom-40 left-[5%] w-24 h-24 bg-bee-lime opacity-20 border-4 border-black -rotate-12 -z-10" />

      <div className="text-center flex flex-col items-center max-w-2xl animate-fade-in">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={LOGO_URL}
          alt="Bee Sim Logo"
          className="w-20 h-20 object-cover rounded-full border-4 border-black mb-8"
        />

        <h1 className="text-8xl md:text-9xl font-black tracking-tighter mb-4 leading-[0.85] drop-shadow-[6px_6px_0px_rgba(0,0,0,1)]">
          <span className="text-bee-yellow">4</span>
          <span className="text-bee-sky">0</span>
          <span className="text-bee-red">4</span>
        </h1>

        <p className="text-2xl md:text-3xl font-black tracking-tighter mb-4 uppercase">
          This page flew out of the hive
        </p>
        <p className="text-gray-400 font-bold mb-10 max-w-md leading-relaxed">
          The link you followed doesn&apos;t exist — it may have been moved,
          deleted, or never existed at all.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/"
            className="w-full sm:w-auto bg-bee-yellow text-black px-8 py-4 minecraft-btn font-black text-lg flex items-center justify-center gap-2 transition-all hover:scale-105 active:scale-95 uppercase shadow-[8px_8px_0px_0px_rgba(0,0,0,0.3)]"
          >
            <Home size={22} />
            Support Home
          </Link>
          <a
            href={MAIN_SITE_URL}
            className="w-full sm:w-auto bg-bee-sky text-black px-8 py-4 minecraft-btn font-black text-lg flex items-center justify-center gap-2 transition-all hover:scale-105 active:scale-95 uppercase shadow-[8px_8px_0px_0px_rgba(0,0,0,0.3)]"
          >
            <LifeBuoy size={22} />
            beesim.gg
          </a>
        </div>

        <div className="mt-12 flex gap-2">
          <div className="w-3 h-3 bg-bee-sky border border-black/20" />
          <div className="w-3 h-3 bg-bee-yellow border border-black/20" />
          <div className="w-3 h-3 bg-bee-lime border border-black/20" />
          <div className="w-3 h-3 bg-bee-red border border-black/20" />
        </div>
      </div>
    </main>
  );
}
