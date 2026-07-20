import { Suspense } from "react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/Footer";
import { LandingClient } from "@/components/landing/LandingClient";
import { getPortalUser } from "@/lib/auth";

export default async function LandingPage() {
  const user = await getPortalUser();

  return (
    <main className="min-h-screen flex flex-col">
      <SiteHeader user={user} />

      {/* Hero */}
      <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-24 overflow-hidden bg-[url('https://www.transparenttextures.com/patterns/pollen.png')] flex-1">
        {/* Visual accents (same treatment as the main site hero) */}
        <div className="absolute top-20 right-[10%] w-32 h-32 bg-bee-yellow opacity-20 border-4 border-black rotate-12 -z-10" />
        <div className="absolute bottom-40 left-[5%] w-24 h-24 bg-bee-lime opacity-20 border-4 border-black -rotate-12 -z-10" />

        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-4xl mx-auto text-center flex flex-col items-center">
            <div className="inline-block bg-bee-lime text-black border-2 border-black px-6 py-2 font-black text-sm mb-6 pixel-border uppercase tracking-tighter">
              Bee Sim Support Portal
            </div>

            <h1 className="text-6xl md:text-8xl font-black tracking-tighter mb-8 leading-[0.85] drop-shadow-[6px_6px_0px_rgba(0,0,0,1)]">
              <span className="text-bee-sky">NEED</span>
              <br className="md:hidden" />
              <span className="text-bee-yellow"> HELP?</span>
            </h1>

            <p className="text-xl md:text-2xl text-white mb-12 max-w-2xl mx-auto font-bold leading-relaxed">
              Ran into a <span className="text-bee-lime">bug</span>, a store
              issue, or need to reach the team? Open a ticket and chat directly
              with Bee Sim staff — right here.
            </p>

            <Suspense fallback={null}>
              <LandingClient isLoggedIn={!!user} />
            </Suspense>

            <div className="mt-20 flex flex-wrap justify-center gap-6">
              <div className="bg-bee-dark border-2 border-black p-4 flex items-center gap-3 pixel-border">
                <div className="w-4 h-4 bg-bee-lime rounded-sm animate-pulse" />
                <span className="font-bold text-bee-lime uppercase tracking-widest text-xs">
                  Staff Online Daily
                </span>
              </div>
              <div className="bg-bee-dark border-2 border-black p-4 flex items-center gap-3 pixel-border">
                <div className="w-4 h-4 bg-bee-sky rounded-sm" />
                <span className="font-bold text-bee-sky uppercase tracking-widest text-xs">
                  Discord Login
                </span>
              </div>
              <div className="bg-bee-dark border-2 border-black p-4 flex items-center gap-3 pixel-border">
                <div className="w-4 h-4 bg-bee-yellow rounded-sm" />
                <span className="font-bold text-bee-yellow uppercase tracking-widest text-xs">
                  Transcripts Saved
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
