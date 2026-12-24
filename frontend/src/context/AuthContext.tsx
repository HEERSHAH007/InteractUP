"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Lock, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY,
  authMe,
  authSignIn,
  authSignUp,
  type AuthUser,
} from "@/lib/api";
import { emitAppNotification } from "./NotificationContext";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  signUp: (fullName: string, email: string, password: string) => Promise<AuthUser>;
  signOut: () => void;
  updateUserLocal: (patch: Partial<AuthUser>) => void;
  requireAuth: (actionLabel?: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function saveStoredAuth(token: string, user: AuthUser) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  } catch {
    // ignore storage quota errors
  }
}

function clearStoredAuth() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    window.localStorage.removeItem(AUTH_USER_KEY);
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [promptAction, setPromptAction] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (typeof window === "undefined") return;

    const storedToken = window.localStorage.getItem(AUTH_TOKEN_KEY);
    const storedUserRaw = window.localStorage.getItem(AUTH_USER_KEY);
    if (!storedToken) {
      setLoading(false);
      return;
    }

    setToken(storedToken);
    if (storedUserRaw) {
      try {
        setUser(JSON.parse(storedUserRaw) as AuthUser);
      } catch {
        // ignore bad JSON
      }
    }

    authMe(storedToken)
      .then((freshUser) => {
        if (!active) return;
        setUser(freshUser);
        saveStoredAuth(storedToken, freshUser);
      })
      .catch(() => {
        if (!active) return;
        clearStoredAuth();
        setToken(null);
        setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthUser> => {
    const res = await authSignIn({ email, password });
    saveStoredAuth(res.access_token, res.user);
    setToken(res.access_token);
    setUser(res.user);
    setPromptAction(null);
    emitAppNotification({
      title: "Signed in",
      message: `Welcome back, ${res.user.full_name.split(/\s+/)[0]}!`,
      type: "auth",
      href: "/profile?tab=overview",
    });
    return res.user;
  }, []);

  const signUp = useCallback(
    async (fullName: string, email: string, password: string): Promise<AuthUser> => {
      const res = await authSignUp({ full_name: fullName, email, password });
      saveStoredAuth(res.access_token, res.user);
      setToken(res.access_token);
      setUser(res.user);
      setPromptAction(null);
      emitAppNotification({
        title: "Account created!",
        message: `Welcome to InteractUp, ${res.user.full_name.split(/\s+/)[0]}. You're signed in!`,
        type: "auth",
        href: "/profile?tab=overview",
      });
      return res.user;
    },
    []
  );

  const signOut = useCallback(() => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
    emitAppNotification({
      title: "Signed out",
      message: "You are now browsing as a guest.",
      type: "auth",
    });
  }, []);

  const updateUserLocal = useCallback(
    (patch: Partial<AuthUser>) => {
      setUser((prev) => {
        if (!prev) return prev;
        const next = { ...prev, ...patch };
        if (token) saveStoredAuth(token, next);
        return next;
      });
    },
    [token]
  );

  const requireAuth = useCallback(
    (actionLabel = "continue with this action"): boolean => {
      if (user && token) return true;
      setPromptAction(actionLabel);
      emitAppNotification({
        title: "Sign in required",
        message: `Please sign in or sign up to ${actionLabel}.`,
        type: "security",
        showToast: false,
      });
      return false;
    },
    [token, user]
  );

  const nextParam = encodeURIComponent(pathname && pathname !== "/signin" && pathname !== "/signup" ? pathname : "/");

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        signIn,
        signUp,
        signOut,
        updateUserLocal,
        requireAuth,
      }}
    >
      {children}

      {/* Sleek Sign-In Gate Prompt Modal for Guest Actions */}
      <AnimatePresence>
        {promptAction && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-md"
            onClick={() => setPromptAction(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card relative w-full max-w-md rounded-3xl p-6 text-center sm:p-7"
            >
              <button
                type="button"
                onClick={() => setPromptAction(null)}
                className="absolute right-4 top-4 rounded-full p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
                aria-label="Close prompt"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-300/60 bg-indigo-500/12 text-indigo-600 dark:border-cyan-400/35 dark:bg-cyan-400/12 dark:text-cyan-300">
                <Lock className="h-5 w-5" />
              </div>

              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Sign in to continue
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Guests can browse freely. Please sign in or create a free account to{" "}
                <span className="font-semibold text-indigo-700 dark:text-cyan-300">
                  {promptAction}
                </span>
                .
              </p>

              <div className="mt-6 space-y-3">
                <Link
                  href={`/signup?next=${nextParam}`}
                  onClick={() => setPromptAction(null)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-cyan-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.28)] transition hover:brightness-110"
                >
                  <UserPlus className="h-4 w-4" />
                  Sign Up
                </Link>
                <p className="text-center text-xs text-slate-600 dark:text-slate-400">
                  Already have an account?{" "}
                  <Link
                    href={`/signin?next=${nextParam}`}
                    onClick={() => setPromptAction(null)}
                    className="font-bold text-indigo-600 hover:underline dark:text-cyan-300"
                  >
                    Sign In
                  </Link>
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
