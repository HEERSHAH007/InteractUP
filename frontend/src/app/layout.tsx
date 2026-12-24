import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { MascotProvider } from "@/components/MascotContext";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/context/AuthContext";
import { NotificationProvider } from "@/context/NotificationContext";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "InteractUp — India's Live 3D Student Arena",
  description:
    "Compete in national hackathons, debate leagues, live industry projects, and practice pitches in the AI Speaker Booth at interactup.in.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full font-sans selection:bg-cyan-400/30 selection:text-cyan-100">
        <ThemeProvider>
          <AuthProvider>
            <NotificationProvider>
              <MascotProvider>
                <AppShell>{children}</AppShell>
              </MascotProvider>
            </NotificationProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
