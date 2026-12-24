"use client";

import React, { useEffect, useState } from "react";
import { useMascot } from "./MascotContext";

interface HeroIntroProps {
  /** Wrap your existing hero UI (headline, CTAs, stats, navbar) */
  children: React.ReactNode;
  /** Optional callback when the intro finishes or is skipped */
  onComplete?: () => void;
  /** Optional callback to trigger the 3D boy's wave/greet clip at 1.2s */
  onWaveStart?: () => void;
}

type IntroPhase = "drop" | "greet" | "reveal" | "done";

const SESSION_KEY = "interactup_intro_seen";

export default function HeroIntro({
  children,
  onComplete,
  onWaveStart,
}: HeroIntroProps) {
  const { setIntroPhase } = useMascot();
  const [phase, setPhase] = useState<IntroPhase>("drop");
  const [shouldPlay, setShouldPlay] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const forceReplay = params.get("intro") === "1";
    const alreadySeen = sessionStorage.getItem(SESSION_KEY) === "true";

    if (!forceReplay && alreadySeen) {
      setShouldPlay(false);
      setPhase("done");
      setIntroPhase("done");
      onComplete?.();
      return;
    }

    sessionStorage.setItem(SESSION_KEY, "true");
    setShouldPlay(true);
    setPhase("drop");
    setIntroPhase("drop");

    // 0.0s -> 1.2s: Drop-in landing
    const tGreet = setTimeout(() => {
      setPhase("greet");
      setIntroPhase("greet");
      onWaveStart?.();
    }, 1200);

    // 1.2s -> 3.8s: Speech bubble + wave
    const tReveal = setTimeout(() => {
      setPhase("reveal");
      setIntroPhase("reveal");
    }, 3800);

    // 3.8s -> 5.0s: Settle into live resting homepage
    const tDone = setTimeout(() => {
      setPhase("done");
      setIntroPhase("done");
      onComplete?.();
    }, 5000);

    return () => {
      clearTimeout(tGreet);
      clearTimeout(tReveal);
      clearTimeout(tDone);
      setIntroPhase("done");
    };
  }, [onComplete, onWaveStart, setIntroPhase]);

  const handleSkip = () => {
    sessionStorage.setItem(SESSION_KEY, "true");
    setPhase("done");
    setIntroPhase("done");
    onComplete?.();
  };

  const isDropping = shouldPlay && phase === "drop";
  const showBubble = shouldPlay && phase === "greet";
  const isUiDimmed = shouldPlay && (phase === "drop" || phase === "greet");

  return (
    <div className="pointer-events-none relative z-10 w-full min-h-[calc(100dvh-3.5rem)]">
      {/* Main Homepage Content */}
      <div
        className="transition-opacity duration-700 ease-out"
        style={{ opacity: isUiDimmed ? 0.25 : 1 }}
      >
        {children}
      </div>

      {/* Speech Bubble Overlay */}
      {shouldPlay && phase !== "done" && (
        <div
          className={`pointer-events-none fixed right-[28%] top-[24%] z-40 transition-all duration-500 ease-out sm:right-[30%] md:top-[22%] ${
            showBubble
              ? "translate-y-0 scale-100 opacity-100"
              : "translate-y-3 scale-95 opacity-0"
          }`}
        >
          <div className="relative rounded-2xl border border-cyan-400/30 bg-[#0b1224]/80 px-4 py-2.5 text-sm font-medium text-white shadow-lg backdrop-blur-md">
            Hi, welcome to InteractUp!
            <span className="absolute -bottom-1.5 right-6 h-3 w-3 rotate-45 border-b border-r border-cyan-400/30 bg-[#0b1224]/80" />
          </div>
        </div>
      )}

      {/* Subtle Skip Intro Pill */}
      {shouldPlay && phase !== "done" && (
        <button
          type="button"
          onClick={handleSkip}
          className="pointer-events-auto fixed bottom-6 right-6 z-50 rounded-full border border-white/15 bg-[#0b1224]/70 px-4 py-1.5 text-xs font-medium text-white/80 backdrop-blur-md transition hover:border-cyan-400/50 hover:text-white cursor-pointer"
        >
          Skip intro
        </button>
      )}

      {/* Drop-in CSS animation applied to the 3D mascot parent wrapper */}
      <style jsx global>{`
        @keyframes interactup-drop-in {
          0% {
            transform: translateY(-70vh) rotate(-4deg);
            opacity: 0;
          }
          70% {
            transform: translateY(14px) rotate(1deg);
            opacity: 1;
          }
          85% {
            transform: translateY(-6px) rotate(0deg);
          }
          100% {
            transform: translateY(0) rotate(0deg);
            opacity: 1;
          }
        }
        .intro-mascot-drop {
          animation: ${isDropping
            ? "interactup-drop-in 1.2s cubic-bezier(0.22, 1, 0.36, 1) forwards"
            : "none"};
        }
      `}</style>
    </div>
  );
}
