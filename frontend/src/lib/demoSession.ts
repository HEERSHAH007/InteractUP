export const DEMO_SESSION_KEY = "interactup_demo_session";

export interface DemoUserSession {
  name: string;
  email: string;
  college: string;
  mode: "signin" | "join";
  signedInAt: string;
}

export function loadDemoSession(): DemoUserSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DemoUserSession>;
    if (!parsed.email || !parsed.name) return null;
    return {
      name: parsed.name,
      email: parsed.email,
      college: parsed.college ?? "",
      mode: parsed.mode === "signin" ? "signin" : "join",
      signedInAt: parsed.signedInAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveDemoSession(session: DemoUserSession): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
    window.dispatchEvent(new Event("interactup-demo-session-change"));
  } catch {
    // ignore storage errors
  }
}

export function clearDemoSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DEMO_SESSION_KEY);
    window.dispatchEvent(new Event("interactup-demo-session-change"));
  } catch {
    // ignore storage errors
  }
}
