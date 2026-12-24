"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Bell,
  Briefcase,
  CheckCheck,
  ChevronDown,
  Flame,
  Globe2,
  Home,
  Layers,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Mic,
  Moon,
  Rocket,
  Search,
  Settings,
  Sun,
  Swords,
  Trash2,
  Trophy,
  User,
  Users,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useMascot } from "./MascotContext";
import {
  formatRelativeTime,
  getNotificationIcon,
  useNotifications,
} from "@/context/NotificationContext";
import { fetchMyStreak, type StreakResponse } from "@/lib/api";
import { CommandPalette } from "./CommandPalette";

const SIDEBAR_LINKS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/ecosystem", label: "Ecosystem", icon: Layers },
  { href: "/speak", label: "Speak", icon: Mic },
  { href: "/compete", label: "Compete", icon: Trophy },
  { href: "/projects", label: "Projects", icon: Briefcase },
  { href: "/campuses", label: "Campuses", icon: Globe2 },
  { href: "/immersion", label: "Immersion", icon: MapPin },
  { href: "/committee", label: "Committee", icon: Users },
  { href: "/arena", label: "Streak Arena", icon: Swords },
  { href: "/launchpad", label: "Launchpad", icon: Rocket },
] as const;

function InteractUpLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
      <img
        src="/images/branding/logo-mark.png"
        alt="InteractUp logo"
        width={34}
        height={34}
        className="h-8 w-8 shrink-0 object-contain dark:hidden"
      />
      <img
        src="/images/branding/logo-mark-dark.png"
        alt="InteractUp logo"
        width={34}
        height={34}
        className="hidden h-8 w-8 shrink-0 object-contain dark:block"
      />
      {!compact && (
        <span className="text-[14px] font-extrabold tracking-[0.13em] text-slate-900 dark:text-white">
          INTERACT<span className="text-neon-gradient">UP</span>
        </span>
      )}
    </span>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const { user, signOut } = useAuth();
  const { introPhase } = useMascot();
  const isIntroHolding = pathname === "/" && (introPhase === "drop" || introPhase === "greet");
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllRead,
    removeNotification,
    clearAll,
  } = useNotifications();
  const [mounted, setMounted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [hoveredTip, setHoveredTip] = useState<{ label: string; top: number } | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [streakOpen, setStreakOpen] = useState(false);
  const [streakData, setStreakData] = useState<StreakResponse | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const streakRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Load daily streak (server-backed when signed in, graceful 1-day guest preview otherwise)
  useEffect(() => {
    let active = true;
    fetchMyStreak()
      .then((res) => {
        if (active) setStreakData(res);
      })
      .catch(() => {
        if (!active) return;
        const today = new Date();
        const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        const week_days = Array.from({ length: 7 }, (_, i) => {
          const d = new Date(today);
          d.setDate(today.getDate() - (6 - i));
          return {
            date: d.toISOString().slice(0, 10),
            label: labels[d.getDay()],
            day_num: d.getDate(),
            active: i === 6,
            is_today: i === 6,
          };
        });
        setStreakData({
          is_guest: !user,
          current_streak: 1,
          longest_streak: 1,
          last_active_date: today.toISOString().slice(0, 10),
          week_days,
          message: user
            ? "Daily Streak • Come back tomorrow to keep it going!"
            : "Sign in to build and save your daily streak!",
        });
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAccountMenuOpen(false);
        setNotifOpen(false);
        setStreakOpen(false);
        setSearchOpen((prev) => !prev);
        return;
      }
      if (e.key === "Escape") {
        setSidebarOpen(false);
        setAccountMenuOpen(false);
        setNotifOpen(false);
        setStreakOpen(false);
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!accountMenuOpen && !notifOpen && !streakOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (accountMenuOpen && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
      if (notifOpen && notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (streakOpen && streakRef.current && !streakRef.current.contains(e.target as Node)) {
        setStreakOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [accountMenuOpen, notifOpen, streakOpen]);

  const streakCount = streakData?.current_streak ?? 1;
  const streakLabel = `${streakCount} ${streakCount === 1 ? "Day" : "Days"}`;

  const isDark = resolvedTheme !== "light";

  const handleSignOut = () => {
    signOut();
    setAccountMenuOpen(false);
    setSidebarOpen(false);
  };

  const firstName = user?.full_name.split(/\s+/)[0] ?? "";
  const initial = user?.full_name.charAt(0).toUpperCase() ?? "U";
  const nextQuery =
    pathname && pathname !== "/signin" && pathname !== "/signup"
      ? `?next=${encodeURIComponent(pathname)}`
      : "";

  return (
    <>
      {/* Subtle click-outside backdrop when sidebar slider is expanded */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px]"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Left-Side Vertical Collapsible Sidebar (Slim Icon Rail <-> Expanded Slider) */}
      <aside
        aria-label="Primary Sidebar Navigation"
        className={`fixed inset-y-0 left-0 z-50 flex h-[100dvh] flex-col border-r border-slate-900/10 bg-white/92 shadow-[4px_0_24px_-12px_rgba(15,23,42,0.12)] backdrop-blur-xl transition-all duration-500 ease-out dark:border-white/10 dark:bg-[#05060f]/94 dark:shadow-none ${
          sidebarOpen
            ? "w-64 translate-x-0 shadow-[12px_0_48px_-12px_rgba(5,6,15,0.75)]"
            : isIntroHolding
              ? "-translate-x-full md:w-16 md:translate-x-0 md:opacity-25"
              : "-translate-x-full md:w-16 md:translate-x-0 md:opacity-100"
        }`}
      >
        {/* Top Row: Hamburger Toggle + Logo when expanded */}
        <div
          className={`flex h-14 shrink-0 items-center border-b border-slate-200/70 dark:border-white/10 ${
            sidebarOpen ? "justify-between px-3.5" : "justify-center px-2"
          }`}
        >
          {sidebarOpen && (
            <Link
              href="/"
              onClick={() => setSidebarOpen(false)}
              className="focus:outline-none"
            >
              <InteractUpLogo />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setSidebarOpen((o) => !o)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-300/70 bg-white/60 text-slate-700 transition hover:border-cyan-400/60 hover:text-indigo-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-cyan-400/50 dark:hover:text-cyan-300 cursor-pointer"
            aria-label={sidebarOpen ? "Collapse navigation sidebar" : "Expand navigation sidebar"}
            aria-expanded={sidebarOpen}
            title={sidebarOpen ? "Collapse menu" : "Expand menu"}
          >
            {sidebarOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
          </button>
        </div>

        {/* Vertical Route Icons & Labels */}
        <nav
          className="flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-visible px-2 py-3"
          aria-label="Sidebar links"
        >
          {SIDEBAR_LINKS.map((link, idx) => {
            const Icon = link.icon;
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname === link.href || pathname.startsWith(`${link.href}/`);
            const showDivider = idx === 8; // Subtle divider before Streak Arena / Launchpad

            return (
              <div key={link.href}>
                {showDivider && (
                  <div className="mx-2 my-2 h-px bg-slate-200/80 dark:bg-white/10" />
                )}
                <Link
                  href={link.href}
                  onClick={() => {
                    setSidebarOpen(false);
                    setHoveredTip(null);
                  }}
                  onMouseEnter={(e) => {
                    if (!sidebarOpen) {
                      const rect = e.currentTarget.getBoundingClientRect();
                      setHoveredTip({ label: link.label, top: rect.top + rect.height / 2 });
                    }
                  }}
                  onMouseLeave={() => setHoveredTip(null)}
                  aria-label={link.label}
                  className={`group relative flex h-10 items-center rounded-xl transition-all duration-150 ${
                    sidebarOpen ? "gap-3 px-3" : "justify-center px-0"
                  } ${
                    active
                      ? "bg-indigo-500/15 text-indigo-600 shadow-[0_0_18px_rgba(34,211,238,0.22)] dark:bg-cyan-400/15 dark:text-cyan-300"
                      : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.08] dark:hover:text-white"
                  }`}
                >
                  {/* Cyan neon active left indicator pill */}
                  {active && (
                    <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-gradient-to-b from-indigo-400 to-cyan-400 shadow-[0_0_10px_#22d3ee]" />
                  )}

                  <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2.3 : 1.9} />

                  {sidebarOpen && (
                    <span className="truncate whitespace-nowrap text-[13px] font-semibold">
                      {link.label}
                    </span>
                  )}
                </Link>
              </div>
            );
          })}
        </nav>

        {/* Bottom Compact Auth Section (shown in expanded slider) */}
        {sidebarOpen && (
          <div className="shrink-0 border-t border-slate-200/70 p-3 dark:border-white/10">
            {mounted && user ? (
              <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-cyan-400 text-xs font-extrabold text-slate-950">
                    {initial}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {user.full_name}
                    </p>
                    <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                      {user.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/10 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-300 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <Link
                  href={`/signup${nextQuery}`}
                  onClick={() => setSidebarOpen(false)}
                  className="flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 py-2 text-xs font-bold text-slate-950 hover:brightness-110"
                >
                  Sign Up
                </Link>
                <p className="text-center text-[11px] text-slate-600 dark:text-slate-400">
                  Already have an account?{" "}
                  <Link
                    href={`/signin${nextQuery}`}
                    onClick={() => setSidebarOpen(false)}
                    className="font-bold text-indigo-600 hover:underline dark:text-cyan-300"
                  >
                    Sign In
                  </Link>
                </p>
              </div>
            )}
          </div>
        )}
      </aside>

      {/* Unclipped crisp hover tooltip for collapsed desktop icon rail */}
      {!sidebarOpen && hoveredTip && (
        <div
          style={{ top: hoveredTip.top }}
          className="pointer-events-none fixed left-[4.5rem] z-[60] hidden -translate-y-1/2 whitespace-nowrap rounded-lg border border-cyan-400/35 bg-slate-950/95 px-2.5 py-1 text-xs font-semibold text-cyan-200 shadow-xl md:block"
        >
          {hoveredTip.label}
        </div>
      )}

      {/* Clean Minimal Top Strip (No horizontal center nav links!) */}
      <header
        className={`sticky top-0 z-30 h-14 w-full border-b border-slate-900/10 bg-white/88 shadow-[0_2px_14px_-8px_rgba(15,23,42,0.1)] backdrop-blur-lg transition-all duration-700 ease-out md:pl-16 dark:border-white/[0.08] dark:bg-[#05060f]/60 dark:shadow-none ${
          isIntroHolding ? "opacity-25" : "opacity-100"
        }`}
      >
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Mobile hamburger + InteractUp wordmark */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300/80 bg-white/70 text-slate-700 md:hidden dark:border-white/15 dark:bg-white/5 dark:text-slate-200 cursor-pointer"
              aria-label="Open navigation sidebar"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <Link href="/" className="focus:outline-none">
              <InteractUpLogo />
            </Link>
          </div>

          {/* Center: Expanded Quick Search Bar on tablet/desktop */}
          <div className="hidden min-w-0 flex-1 items-center justify-center px-3 md:flex lg:px-8">
            <button
              type="button"
              onClick={() => {
                setAccountMenuOpen(false);
                setNotifOpen(false);
                setStreakOpen(false);
                setSearchOpen(true);
              }}
              aria-label="Search competitions, projects, campuses, and pages"
              title="Quick search (Ctrl + K)"
              className="group flex h-9 w-full max-w-xl items-center justify-between gap-3 rounded-full border border-slate-300/85 bg-white/80 px-4 text-xs text-slate-600 backdrop-blur-md transition hover:border-indigo-400/70 hover:text-indigo-700 hover:shadow-[0_0_18px_rgba(79,70,229,0.18)] dark:border-white/15 dark:bg-white/[0.045] dark:text-slate-300 dark:hover:border-[#00F2FE]/60 dark:hover:text-[#00F2FE] dark:hover:shadow-[0_0_22px_rgba(0,242,254,0.22)] cursor-pointer"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Search className="h-4 w-4 shrink-0 text-indigo-600 transition group-hover:scale-105 dark:text-[#00F2FE]" />
                <span className="truncate text-[13px] font-medium">
                  Search competitions, projects, campuses...
                </span>
              </span>
              <kbd className="shrink-0 rounded-md border border-slate-300/90 bg-slate-100/90 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-500 dark:border-white/15 dark:bg-white/[0.07] dark:text-slate-300">
                Ctrl K
              </kbd>
            </button>
          </div>

          {/* Right: Compact utility cluster (Mobile Search + Streak + Notifications + Theme + Auth) */}
          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
            {/* Compact Search Icon (mobile only) */}
            <button
              type="button"
              onClick={() => {
                setAccountMenuOpen(false);
                setNotifOpen(false);
                setStreakOpen(false);
                setSearchOpen(true);
              }}
              aria-label="Search competitions, projects, and pages"
              title="Quick search (Ctrl + K)"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-300/85 bg-white/75 text-indigo-600 backdrop-blur-md transition hover:border-indigo-400/70 md:hidden dark:border-white/15 dark:bg-white/[0.04] dark:text-[#00F2FE] dark:hover:border-[#00F2FE]/60 cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
            </button>

            {/* Live Streak Counter Pill */}
            <div className="relative" ref={streakRef}>
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  setNotifOpen(false);
                  setStreakOpen((o) => !o);
                }}
                title="Daily Streak • Come back tomorrow to keep it going!"
                aria-label={`Daily streak: ${streakLabel}`}
                aria-expanded={streakOpen}
                className="animate-streak-glow flex h-8 shrink-0 items-center gap-1 rounded-full border border-amber-400/60 bg-gradient-to-r from-amber-500/15 via-orange-500/15 to-rose-500/12 px-2.5 text-[11.5px] font-extrabold text-orange-700 backdrop-blur-md transition hover:scale-[1.03] hover:border-orange-400 sm:gap-1.5 sm:px-3 dark:border-amber-400/50 dark:from-amber-500/20 dark:via-orange-500/18 dark:to-rose-500/15 dark:text-amber-200 cursor-pointer"
              >
                <Flame className="animate-flame-flicker h-3.5 w-3.5 shrink-0 fill-orange-500 text-amber-400" />
                <span className="tabular-nums">{mounted ? streakLabel : "1 Day"}</span>
              </button>

              <AnimatePresence>
                {streakOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.96 }}
                    className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-amber-300/60 bg-white/98 p-3.5 shadow-[0_22px_55px_-14px_rgba(15,23,42,0.24)] backdrop-blur-xl dark:border-amber-400/35 dark:bg-[#090e20]/98 dark:shadow-[0_24px_65px_-16px_rgba(0,0,0,0.92),0_0_26px_-10px_rgba(251,146,60,0.3)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
                          <Flame className="h-4 w-4 fill-orange-500 text-amber-400" />
                          {streakLabel} Daily Streak
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-600 whitespace-normal dark:text-slate-300">
                          {streakData?.message ?? "Daily Streak • Come back tomorrow to keep it going!"}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-orange-700 dark:text-amber-300">
                        Best {streakData?.longest_streak ?? streakCount}
                      </span>
                    </div>

                    {/* 7-day calendar streak view */}
                    <div className="mt-3.5 grid grid-cols-7 gap-1.5">
                      {(streakData?.week_days ?? []).map((day) => (
                        <div key={day.date} className="flex flex-col items-center gap-1">
                          <span className="text-[9.5px] font-semibold text-slate-500 dark:text-slate-400">
                            {day.label}
                          </span>
                          <span
                            className={`flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-extrabold transition ${
                              day.active
                                ? "bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-[0_0_12px_rgba(251,146,60,0.55)]"
                                : "border border-slate-200 bg-slate-100 text-slate-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-500"
                            } ${day.is_today ? "ring-2 ring-indigo-500/50 dark:ring-[#00F2FE]/70" : ""}`}
                          >
                            {day.day_num}
                          </span>
                        </div>
                      ))}
                    </div>

                    <Link
                      href="/arena"
                      onClick={() => setStreakOpen(false)}
                      className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-cyan-400 py-2 text-xs font-bold text-slate-950 shadow-[0_0_20px_rgba(0,242,254,0.22)] transition hover:brightness-110"
                    >
                      Open Streak Arena
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Notification Bell (immediately to the left of appearance toggle) */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  setStreakOpen(false);
                  setNotifOpen((o) => !o);
                }}
                className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-300/80 bg-white/70 text-slate-700 transition hover:border-indigo-400/50 hover:text-indigo-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-cyan-400/50 dark:hover:text-cyan-300 cursor-pointer"
                aria-label="Open notifications"
                aria-expanded={notifOpen}
                title="Notifications"
              >
                <Bell className="h-3.5 w-3.5" />
                {mounted && unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500 px-1 text-[9px] font-extrabold text-white shadow-[0_0_10px_rgba(34,211,238,0.65)] dark:from-cyan-400 dark:to-indigo-400 dark:text-slate-950">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.96 }}
                    className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white/98 shadow-[0_22px_55px_-14px_rgba(15,23,42,0.24)] backdrop-blur-xl sm:w-88 dark:border-cyan-400/25 dark:bg-[#090e20]/98 dark:shadow-[0_24px_65px_-16px_rgba(0,0,0,0.92)]"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200/80 px-3.5 py-2.5 dark:border-white/10">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                          Notifications
                        </span>
                        {unreadCount > 0 && (
                          <span className="rounded-full bg-indigo-500/12 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-cyan-400/15 dark:text-cyan-300">
                            {unreadCount} new
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllRead}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-cyan-300 dark:hover:bg-cyan-400/10 cursor-pointer"
                            title="Mark all as read"
                          >
                            <CheckCheck className="h-3 w-3" />
                            Read all
                          </button>
                        )}
                        {notifications.length > 0 && (
                          <button
                            type="button"
                            onClick={clearAll}
                            className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-300 cursor-pointer"
                            title="Clear all notifications"
                            aria-label="Clear all notifications"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="max-h-80 overflow-y-auto p-1.5">
                      {notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
                          <Bell className="mb-2 h-6 w-6 text-slate-300 dark:text-slate-600" />
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            You&apos;re all caught up!
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            New alerts and updates will appear here.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {notifications.map((item) => {
                            const NIcon = getNotificationIcon(item.type);
                            const rowBody = (
                              <div
                                className={`group flex items-start gap-2.5 rounded-xl px-2.5 py-2.5 transition whitespace-normal ${
                                  item.read
                                    ? "hover:bg-slate-100/80 dark:hover:bg-white/[0.04]"
                                    : "bg-indigo-50/75 hover:bg-indigo-50 dark:bg-cyan-400/[0.08] dark:hover:bg-cyan-400/[0.12]"
                                }`}
                              >
                                <span
                                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                                    item.read
                                      ? "bg-slate-200/70 text-slate-500 dark:bg-white/10 dark:text-slate-400"
                                      : "bg-indigo-500/15 text-indigo-600 dark:bg-cyan-400/20 dark:text-cyan-300"
                                  }`}
                                >
                                  <NIcon className="h-3.5 w-3.5" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                                      {item.title}
                                    </p>
                                    <span className="shrink-0 text-[9.5px] font-medium text-slate-400 dark:text-slate-500">
                                      {formatRelativeTime(item.createdAt)}
                                    </span>
                                  </div>
                                  <p className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                                    {item.message}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    removeNotification(item.id);
                                  }}
                                  className="mt-0.5 rounded-md p-0.5 text-slate-400 opacity-0 transition hover:bg-slate-200/80 hover:text-slate-700 group-hover:opacity-100 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
                                  aria-label="Remove notification"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            );

                            return item.href ? (
                              <Link
                                key={item.id}
                                href={item.href}
                                onClick={() => {
                                  markAsRead(item.id);
                                  setNotifOpen(false);
                                }}
                                className="block"
                              >
                                {rowBody}
                              </Link>
                            ) : (
                              <div
                                key={item.id}
                                onClick={() => markAsRead(item.id)}
                                className="cursor-pointer"
                              >
                                {rowBody}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => setTheme(isDark ? "light" : "dark")}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-300/80 bg-white/70 text-slate-700 transition hover:border-indigo-400/50 hover:text-indigo-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-cyan-400/50 dark:hover:text-cyan-300 cursor-pointer"
              aria-label="Toggle color theme"
            >
              {mounted && isDark ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>

            {mounted && user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    setStreakOpen(false);
                    setAccountMenuOpen((o) => !o);
                  }}
                  className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-cyan-400/35 bg-cyan-500/10 py-1 pl-1 pr-2.5 text-[13px] font-semibold text-slate-900 transition hover:border-cyan-400/60 dark:text-white cursor-pointer"
                  aria-expanded={accountMenuOpen}
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-cyan-400 text-[11px] font-extrabold text-slate-950">
                    {initial}
                  </span>
                  <span className="hidden max-w-[96px] truncate sm:inline">{firstName}</span>
                  <ChevronDown className="h-3 w-3 text-slate-500 dark:text-slate-300" />
                </button>

                <AnimatePresence>
                  {accountMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.96 }}
                      className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white/98 p-2 shadow-[0_20px_50px_-14px_rgba(15,23,42,0.22)] backdrop-blur-xl dark:border-cyan-400/25 dark:bg-[#090e20]/98 dark:shadow-[0_24px_60px_-16px_rgba(0,0,0,0.9)]"
                    >
                      <div className="border-b border-slate-200/80 px-2.5 pb-2.5 pt-2 dark:border-white/10">
                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {user.full_name}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {user.email}
                        </p>
                        <span className="mt-1.5 inline-flex rounded-full bg-indigo-500/12 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-700 dark:bg-cyan-400/15 dark:text-cyan-300">
                          {user.role}
                        </span>
                      </div>

                      <div className="mt-1.5 space-y-0.5">
                        {[
                          { href: "/profile?tab=overview", label: "View Profile", icon: User },
                          { href: "/profile?tab=activity", label: "My Activity", icon: Activity },
                          {
                            href: "/profile?tab=speaking",
                            label: "Speaker Booth History",
                            icon: Mic,
                          },
                          {
                            href: "/profile?tab=security",
                            label: "Security & Password",
                            icon: Lock,
                          },
                          {
                            href: "/profile?tab=settings",
                            label: "Settings & Preferences",
                            icon: Settings,
                          },
                        ].map((item) => {
                          const ItemIcon = item.icon;
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setAccountMenuOpen(false)}
                              className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700 dark:text-slate-200 dark:hover:bg-cyan-400/12 dark:hover:text-cyan-200"
                            >
                              <ItemIcon className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-cyan-300" />
                              <span>{item.label}</span>
                            </Link>
                          );
                        })}
                      </div>

                      <div className="mt-1.5 border-t border-slate-200/80 pt-1.5 dark:border-white/10">
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/10 dark:text-rose-300 cursor-pointer"
                        >
                          <LogOut className="h-3.5 w-3.5 shrink-0" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link
                href={`/signup${nextQuery}`}
                className="shrink-0 whitespace-nowrap rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-cyan-400 px-4 py-1.5 text-[13px] font-semibold text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.28)] transition hover:brightness-110"
              >
                Sign Up
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Global Ctrl+K Command Palette */}
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
