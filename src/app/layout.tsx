import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/Toaster";

export const metadata: Metadata = {
  title: "Bee Sim Support | Player Support Portal",
  description:
    "Get help from the Bee Sim team. Create support tickets, track replies, and download transcripts for the BeeSimulator Minecraft server.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
