"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from "react";

export type MascotAction =
  | "intro_wave"
  | "idle"
  | "speaking"
  | "thinking"
  | "celebrate"
  | "pointing";

export type IntroPhase = "drop" | "greet" | "reveal" | "done";

export type AuthModalMode = "signin" | "join" | null;

export const WELCOME_GREETING = "Hi! Welcome to InteractUp";
export const INTRO_SEEN_KEY = "interactup_intro_seen";

interface OrbitShieldState {
  key: number;
  triggeredAt: number;
  dir: -1 | 1;
}

interface MascotContextValue {
  action: MascotAction;
  setAction: (action: MascotAction) => void;
  waveKey: number;
  replayWave: () => void;
  bubbleText: string;
  setBubbleText: (text: string) => void;
  showBubble: boolean;
  setShowBubble: (show: boolean) => void;
  speechLevelRef: MutableRefObject<number>;
  authModal: AuthModalMode;
  setAuthModal: (mode: AuthModalMode) => void;
  greetingRequestKey: number;
  shieldState: OrbitShieldState;
  shieldEventRef: MutableRefObject<OrbitShieldState>;
  triggerOrbitShield: (dir?: -1 | 1) => void;
  introPhase: IntroPhase;
  setIntroPhase: (phase: IntroPhase) => void;
  introBubbleVisible: boolean;
  setIntroBubbleVisible: (visible: boolean) => void;
  introStartedAtRef: MutableRefObject<number>;
  skipIntro: () => void;
}

const MascotContext = createContext<MascotContextValue | null>(null);

export function MascotProvider({ children }: { children: ReactNode }) {
  // Default start: stand STRAIGHT & confident with hands down at hips (no raised arm on start!)
  const [action, setActionState] = useState<MascotAction>("idle");
  const [waveKey, setWaveKey] = useState<number>(0);
  const [greetingRequestKey, setGreetingRequestKey] = useState<number>(0);
  const [bubbleText, setBubbleText] = useState<string>(`${WELCOME_GREETING} 👋`);
  const [showBubble, setShowBubble] = useState<boolean>(true);
  const [authModal, setAuthModal] = useState<AuthModalMode>(null);
  const speechLevelRef = useRef<number>(0);
  const [introPhase, setIntroPhase] = useState<IntroPhase>("done");
  const [introBubbleVisible, setIntroBubbleVisible] = useState<boolean>(false);
  const introStartedAtRef = useRef<number>(0);
  const [shieldState, setShieldState] = useState<OrbitShieldState>({
    key: 0,
    triggeredAt: 0,
    dir: 1,
  });
  const shieldEventRef = useRef<OrbitShieldState>({
    key: 0,
    triggeredAt: 0,
    dir: 1,
  });

  const skipIntro = useCallback(() => {
    setIntroBubbleVisible(false);
    setIntroPhase("done");
    setShowBubble(false);
    setActionState("idle");
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(INTRO_SEEN_KEY, "true");
      } catch {
        // Ignore storage errors in restricted browsing contexts
      }
      document.body.style.overflow = "";
    }
  }, []);

  const triggerOrbitShield = useCallback((dir?: -1 | 1) => {
    const nextDir: -1 | 1 = dir ?? (shieldEventRef.current.dir === 1 ? -1 : 1);
    const next: OrbitShieldState = {
      key: shieldEventRef.current.key + 1,
      triggeredAt: typeof performance !== "undefined" ? performance.now() : Date.now(),
      dir: nextDir,
    };
    shieldEventRef.current = next;
    setShieldState(next);
  }, []);

  const setAction = useCallback((next: MascotAction) => {
    setActionState(next);
    if (next === "intro_wave") {
      setWaveKey((k) => k + 1);
      setBubbleText(`${WELCOME_GREETING} 👋`);
      setShowBubble(true);
    }
  }, []);

  const replayWave = useCallback(() => {
    setActionState("intro_wave");
    setWaveKey((k) => k + 1);
    setGreetingRequestKey((k) => k + 1);
    setBubbleText(`${WELCOME_GREETING} 👋`);
    setShowBubble(true);
    triggerOrbitShield(-1);
  }, [triggerOrbitShield]);

  return (
    <MascotContext.Provider
      value={{
        action,
        setAction,
        waveKey,
        replayWave,
        bubbleText,
        setBubbleText,
        showBubble,
        setShowBubble,
        speechLevelRef,
        authModal,
        setAuthModal,
        greetingRequestKey,
        shieldState,
        shieldEventRef,
        triggerOrbitShield,
        introPhase,
        setIntroPhase,
        introBubbleVisible,
        setIntroBubbleVisible,
        introStartedAtRef,
        skipIntro,
      }}
    >
      {children}
    </MascotContext.Provider>
  );
}

export function useMascot() {
  const ctx = useContext(MascotContext);
  if (!ctx) {
    throw new Error("useMascot must be used inside <MascotProvider>");
  }
  return ctx;
}

export function useOrbitShield() {
  const { shieldState, shieldEventRef, triggerOrbitShield } = useMascot();
  return { shieldState, shieldEventRef, triggerOrbitShield };
}
