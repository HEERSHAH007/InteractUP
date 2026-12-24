"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { FloatingChatButton } from "./FloatingChatButton";
import { Footer } from "./Footer";
import { HeroAtmosphere } from "./HeroAtmosphere";
import { Navbar } from "./Navbar";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <div className="relative flex min-h-[100dvh] flex-col midnight-backdrop overflow-x-clip">
      {/* Slow-moving GPU-accelerated cosmic gas / nebula atmosphere (no grid) */}
      <HeroAtmosphere />

      {/* Left collapsible vertical icon rail + clean minimal top strip */}
      <Navbar />

      {/* Content & Footer cleanly offset by the 64px (md:pl-16) collapsed sidebar rail */}
      <main
        className={`relative z-10 flex-1 pointer-events-auto md:pl-16 ${
          isHome ? "" : "pb-16"
        }`}
      >
        {children}
      </main>
      <div className="relative z-10 md:pl-16">
        <Footer />
      </div>

      {/* Compact 3D circular robot AI assistant button across all routes including / */}
      <FloatingChatButton />
    </div>
  );
}
