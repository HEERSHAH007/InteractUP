"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Briefcase,
  CheckCircle2,
  Lock,
  Mic,
  Rocket,
  Shield,
  Sparkles,
  Trophy,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./AuthContext";

export type NotificationCategory =
  | "auth"
  | "competition"
  | "project"
  | "speaking"
  | "profile"
  | "security"
  | "campus"
  | "launchpad"
  | "immersion"
  | "committee"
  | "admin"
  | "info";

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: NotificationCategory;
  href?: string;
  createdAt: string;
  read: boolean;
}

export interface NotifyInput {
  title: string;
  message: string;
  type?: NotificationCategory;
  href?: string;
  showToast?: boolean;
}

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  notify: (input: NotifyInput) => void;
  markAsRead: (id: string) => void;
  markAllRead: () => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
}

const MAX_NOTIFICATIONS = 40;
const NotificationContext = createContext<NotificationContextValue | null>(null);

function storageKeyFor(userId?: string | null): string {
  return userId ? `interactup_notifications_${userId}` : "interactup_notifications_guest";
}

function defaultWelcome(): AppNotification[] {
  return [
    {
      id: "welcome-iu",
      title: "Welcome to InteractUp",
      message: "All your event registrations, pitch scores, and account alerts appear right here.",
      type: "info",
      href: "/ecosystem",
      createdAt: new Date().toISOString(),
      read: false,
    },
  ];
}

export function getNotificationIcon(type: NotificationCategory) {
  switch (type) {
    case "competition":
      return Trophy;
    case "project":
      return Briefcase;
    case "speaking":
      return Mic;
    case "profile":
      return User;
    case "security":
      return Lock;
    case "launchpad":
    case "immersion":
      return Rocket;
    case "admin":
      return Shield;
    case "auth":
      return CheckCircle2;
    case "campus":
    case "committee":
      return Sparkles;
    default:
      return Bell;
  }
}

export function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 45) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const key = useMemo(() => storageKeyFor(user?.id), [user?.id]);

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [toast, setToast] = useState<AppNotification | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const hydratedKeyRef = useRef<string | null>(null);

  // Load notifications for current user (or guest)
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as AppNotification[];
        if (Array.isArray(parsed)) {
          setNotifications(parsed.slice(0, MAX_NOTIFICATIONS));
          hydratedKeyRef.current = key;
          return;
        }
      }
    } catch {
      // ignore invalid storage
    }
    const seed = defaultWelcome();
    setNotifications(seed);
    hydratedKeyRef.current = key;
  }, [key]);

  // Persist changes
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (hydratedKeyRef.current !== key) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(notifications.slice(0, MAX_NOTIFICATIONS)));
    } catch {
      // ignore quota errors
    }
  }, [key, notifications]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const notify = useCallback((input: NotifyInput) => {
    const item: AppNotification = {
      id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: input.title,
      message: input.message,
      type: input.type ?? "info",
      href: input.href,
      createdAt: new Date().toISOString(),
      read: false,
    };

    setNotifications((prev) => [item, ...prev].slice(0, MAX_NOTIFICATIONS));

    if (input.showToast !== false) {
      setToast(item);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToast((curr) => (curr?.id === item.id ? null : curr));
      }, 3600);
    }
  }, []);

  // Listen for custom global events so any module/context can push notifications cleanly
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handler = (event: Event) => {
      const custom = event as CustomEvent<NotifyInput>;
      if (custom.detail?.title && custom.detail?.message) {
        notify(custom.detail);
      }
    };
    window.addEventListener("interactup-notify", handler);
    return () => window.removeEventListener("interactup-notify", handler);
  }, [notify]);

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => (n.read ? n : { ...n, read: true })));
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  const unreadCount = useMemo(
    () => notifications.reduce((acc, n) => acc + (n.read ? 0 : 1), 0),
    [notifications]
  );

  const ToastIcon = toast ? getNotificationIcon(toast.type) : Bell;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        notify,
        markAsRead,
        markAllRead,
        removeNotification,
        clearAll,
      }}
    >
      {children}

      {/* Sleek transient toast anchored near header bell (never collides with bottom-right 3D robot!) */}
      <div className="pointer-events-none fixed right-4 top-16 z-[75] flex max-w-sm flex-col items-end gap-2 sm:right-6">
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-auto flex w-80 max-w-[calc(100vw-2rem)] items-start gap-2.5 rounded-2xl border border-indigo-200 bg-white/98 p-3 shadow-[0_18px_45px_-14px_rgba(15,23,42,0.22)] backdrop-blur-xl dark:border-cyan-400/35 dark:bg-[#090e20]/98 dark:shadow-[0_20px_50px_-14px_rgba(0,0,0,0.88)]"
            >
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 dark:bg-cyan-400/15 dark:text-cyan-300">
                <ToastIcon className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 dark:text-white">{toast.title}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                  {toast.message}
                </p>
                {toast.href && (
                  <Link
                    href={toast.href}
                    onClick={() => setToast(null)}
                    className="mt-1 inline-block text-[10.5px] font-bold text-indigo-600 hover:underline dark:text-cyan-300"
                  >
                    View →
                  </Link>
                )}
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </NotificationContext.Provider>
  );
}

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used inside <NotificationProvider>");
  }
  return ctx;
}

/** Convenience emitter callable anywhere in the browser without requiring hook context. */
export function emitAppNotification(input: NotifyInput): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<NotifyInput>("interactup-notify", { detail: input }));
}
