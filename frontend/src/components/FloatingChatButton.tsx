"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Loader2,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useVoiceAssistant } from "@/hooks/useVoiceAssistant";
import { sendAssistantChat, type ChatHistoryMessage } from "@/lib/api";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  provider?: "gemini" | "openai" | "fallback";
  navigateTo?: string | null;
}

const QUICK_PROMPTS = [
  "Upcoming hackathons",
  "Paid live projects",
  "Speaker Booth tips",
  "Launch a chapter",
];

function RobotOrbSvg({ compact = false }: { compact?: boolean }) {
  const uid = compact ? "rb-sm" : "rb-lg";
  return (
    <svg
      viewBox="0 0 64 64"
      className={compact ? "h-6 w-6" : "h-12 w-12 animate-robot-float"}
      aria-hidden="true"
    >
      <defs>
        {/* 3D Spherical Body Gradient (Light mode vs Dark mode via CSS variables) */}
        <radialGradient id={`${uid}-shell`} cx="34%" cy="28%" r="72%">
          <stop offset="0%" stopColor="var(--rb-shell-hi)" />
          <stop offset="46%" stopColor="var(--rb-shell-mid)" />
          <stop offset="100%" stopColor="var(--rb-shell-lo)" />
        </radialGradient>

        {/* Glossy Visor Glass */}
        <linearGradient id={`${uid}-visor`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="55%" stopColor="#020617" />
          <stop offset="100%" stopColor="#0b1b34" />
        </linearGradient>

        {/* Glowing Eye / Accent Gradient */}
        <linearGradient id={`${uid}-glow`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--rb-eye-a)" />
          <stop offset="100%" stopColor="var(--rb-eye-b)" />
        </linearGradient>

        {/* Subtle Bottom Shadow */}
        <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--rb-shadow)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
      </defs>

      {/* Grounding soft shadow */}
      <ellipse cx="32" cy="57" rx="14" ry="3.2" fill={`url(#${uid}-shadow)`} />

      {/* Antenna stem + pulsing tip */}
      <line
        x1="32"
        y1="14"
        x2="32"
        y2="8"
        stroke="var(--rb-trim)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle
        cx="32"
        cy="6.5"
        r="3.1"
        fill={`url(#${uid}-glow)`}
        className="animate-robot-pulse"
      />

      {/* Side ear-pods */}
      <rect x="8.5" y="29" width="5.5" height="12" rx="2.75" fill="var(--rb-trim)" />
      <rect x="50" y="29" width="5.5" height="12" rx="2.75" fill="var(--rb-trim)" />
      <rect x="9.8" y="32" width="2" height="6" rx="1" fill={`url(#${uid}-glow)`} />
      <rect x="52.2" y="32" width="2" height="6" rx="1" fill={`url(#${uid}-glow)`} />

      {/* Main glossy 3D spherical robot head/body */}
      <circle cx="32" cy="34" r="19.5" fill={`url(#${uid}-shell)`} />

      {/* Subtle rim ring */}
      <circle
        cx="32"
        cy="34"
        r="19.2"
        fill="none"
        stroke="var(--rb-rim)"
        strokeWidth="1.2"
      />

      {/* Top-left specular 3D highlight */}
      <ellipse
        cx="24.5"
        cy="21.5"
        rx="7"
        ry="3.2"
        transform="rotate(-24 24.5 21.5)"
        fill="rgba(255,255,255,0.52)"
      />

      {/* Sleek recessed visor screen */}
      <rect
        x="17.5"
        y="26.5"
        width="29"
        height="15.5"
        rx="7.75"
        fill={`url(#${uid}-visor)`}
        stroke="var(--rb-visor-ring)"
        strokeWidth="1.2"
      />

      {/* Blinking glowing eyes */}
      <g className="animate-robot-blink">
        <rect x="23" y="31.2" width="5.4" height="5.6" rx="2.7" fill={`url(#${uid}-glow)`} />
        <rect x="35.6" y="31.2" width="5.4" height="5.6" rx="2.7" fill={`url(#${uid}-glow)`} />
        {/* Crisp eye catchlights */}
        <circle cx="24.9" cy="32.7" r="1" fill="#ffffff" fillOpacity="0.85" />
        <circle cx="37.5" cy="32.7" r="1" fill="#ffffff" fillOpacity="0.85" />
      </g>

      {/* Tiny friendly smile arc */}
      <path
        d="M29.4 39.1 Q32 40.8 34.6 39.1"
        fill="none"
        stroke="var(--rb-eye-a)"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />

      {/* Visor gloss sheen */}
      <path
        d="M22.5 28.4 H33"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

const ROBOT_THEME_VARS =
  "[--rb-shell-hi:#f8fafc] [--rb-shell-mid:#e2e8f0] [--rb-shell-lo:#94a3b8] [--rb-trim:#4338ca] [--rb-rim:rgba(67,56,202,0.28)] [--rb-visor-ring:rgba(14,165,233,0.55)] [--rb-eye-a:#0d9488] [--rb-eye-b:#4f46e5] [--rb-shadow:rgba(15,23,42,0.28)] dark:[--rb-shell-hi:#f1f5f9] dark:[--rb-shell-mid:#cbd5e1] dark:[--rb-shell-lo:#475569] dark:[--rb-trim:#4f46e5] dark:[--rb-rim:rgba(34,211,238,0.45)] dark:[--rb-visor-ring:rgba(34,211,238,0.65)] dark:[--rb-eye-a:#22d3ee] dark:[--rb-eye-b:#6366f1] dark:[--rb-shadow:rgba(34,211,238,0.42)]";

export function FloatingChatButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hi! I'm your InteractUp AI assistant. Ask me about competitions, paid live projects, campus chapters, or Speaker Booth pitch tips.",
    },
  ]);

  const historyRef = useRef<ChatHistoryMessage[]>([]);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const sendTextRef = useRef<(text: string) => void>(() => {});

  const {
    sttSupported,
    ttsSupported,
    isListening,
    liveTranscript,
    voiceError,
    setVoiceError,
    speak,
    stopSpeaking,
    toggleListening,
  } = useVoiceAssistant({
    onFinalTranscript: (transcript) => {
      if (transcript.trim()) {
        sendTextRef.current(transcript.trim());
      }
    },
  });

  useEffect(() => {
    if (isListening && liveTranscript) {
      setInput(liveTranscript);
    }
  }, [isListening, liveTranscript]);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages, open, busy]);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || busy) return;

      setInput("");
      setVoiceError(null);
      setBusy(true);

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        content: text,
      };
      setMessages((prev) => [...prev, userMsg]);

      try {
        const { data } = await sendAssistantChat({
          message: text,
          history: historyRef.current.slice(-6),
        });

        historyRef.current = [
          ...historyRef.current.slice(-6),
          { role: "user", content: text },
          { role: "assistant", content: data.reply },
        ];

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: data.reply,
            provider: data.provider,
            navigateTo: data.navigate_to,
          },
        ]);

        if (autoSpeak && ttsSupported) {
          speak(data.reply);
        }
      } finally {
        setBusy(false);
      }
    },
    [autoSpeak, busy, setVoiceError, speak, ttsSupported]
  );

  useEffect(() => {
    sendTextRef.current = (t: string) => {
      void sendMessage(t);
    };
  }, [sendMessage]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleClose = () => {
    stopSpeaking();
    setOpen(false);
  };

  return (
    <div className={`fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3 ${ROBOT_THEME_VARS}`}>
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="InteractUp AI Assistant"
            initial={{ opacity: 0, y: 14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="glass-card flex w-[calc(100vw-3rem)] max-w-[356px] flex-col overflow-hidden rounded-2xl border border-indigo-200/80 shadow-[0_22px_55px_-18px_rgba(15,23,42,0.28)] dark:border-cyan-400/25 dark:shadow-[0_24px_65px_-20px_rgba(2,6,23,0.92)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200/80 bg-white/75 px-3.5 py-2.5 dark:border-white/10 dark:bg-slate-950/75">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-indigo-300/60 bg-indigo-50 dark:border-cyan-400/35 dark:bg-slate-900">
                  <RobotOrbSvg compact />
                </div>
                <div className="leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      InteractUp AI
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Ask anything about the arena
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {ttsSupported && (
                  <button
                    type="button"
                    onClick={() => {
                      if (autoSpeak) stopSpeaking();
                      setAutoSpeak((v) => !v);
                    }}
                    className={`rounded-lg p-1.5 transition cursor-pointer ${
                      autoSpeak
                        ? "bg-indigo-100 text-indigo-700 dark:bg-cyan-500/20 dark:text-cyan-300"
                        : "text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-white/10"
                    }`}
                    aria-label={autoSpeak ? "Mute voice replies" : "Read replies aloud"}
                    title={autoSpeak ? "Voice replies on" : "Voice replies off"}
                  >
                    {autoSpeak ? (
                      <Volume2 className="h-3.5 w-3.5" />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-white/10 cursor-pointer"
                  aria-label="Close AI assistant"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Conversation area */}
            <div className="max-h-64 space-y-2.5 overflow-y-auto px-3.5 py-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "rounded-br-sm bg-gradient-to-r from-indigo-600 to-teal-600 text-white dark:from-indigo-500 dark:to-cyan-500 dark:text-slate-950 font-medium"
                        : "rounded-bl-sm border border-slate-200/90 bg-white text-slate-800 dark:border-cyan-400/20 dark:bg-cyan-500/10 dark:text-cyan-50"
                    }`}
                  >
                    {msg.content}
                  </div>
                  {msg.navigateTo && msg.navigateTo !== "/" && (
                    <button
                      type="button"
                      onClick={() => {
                        router.push(msg.navigateTo!);
                        setOpen(false);
                      }}
                      className="mt-1 px-1 text-[11px] font-semibold text-indigo-600 hover:underline dark:text-cyan-300 cursor-pointer"
                    >
                      Open {msg.navigateTo} →
                    </button>
                  )}
                </div>
              ))}

              {busy && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-slate-200/90 bg-white px-3 py-2 text-xs text-slate-600 dark:border-cyan-400/20 dark:bg-cyan-500/10 dark:text-cyan-200">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600 dark:text-cyan-300" />
                    Thinking…
                  </div>
                </div>
              )}
              <div ref={listEndRef} />
            </div>

            {/* Quick prompt chips */}
            <div className="flex flex-wrap gap-1.5 border-t border-slate-200/70 px-3.5 py-2 dark:border-white/8">
              {QUICK_PROMPTS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={busy}
                  onClick={() => void sendMessage(chip)}
                  className="rounded-full border border-indigo-200/90 bg-indigo-50/80 px-2.5 py-1 text-[10.5px] font-semibold text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-100 disabled:opacity-50 dark:border-cyan-400/25 dark:bg-cyan-400/10 dark:text-cyan-200 dark:hover:border-cyan-300/55 dark:hover:bg-cyan-400/20 cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>

            {voiceError && (
              <p className="px-3.5 pb-1 text-[10.5px] text-rose-600 dark:text-rose-300">
                {voiceError}
              </p>
            )}

            {/* Input bar */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-1.5 border-t border-slate-200/80 bg-white/80 p-2.5 dark:border-white/10 dark:bg-slate-950/70"
            >
              {sttSupported && (
                <button
                  type="button"
                  onClick={toggleListening}
                  disabled={busy}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer ${
                    isListening
                      ? "animate-pulse border-rose-400 bg-rose-500 text-white"
                      : "border-slate-300 bg-slate-100 text-slate-700 hover:border-indigo-400 hover:text-indigo-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-cyan-400 dark:hover:text-cyan-300"
                  }`}
                  aria-label={isListening ? "Stop voice input" : "Start voice input"}
                  title={isListening ? "Listening… click to stop" : "Speak your question"}
                >
                  {isListening ? (
                    <MicOff className="h-3.5 w-3.5" />
                  ) : (
                    <Mic className="h-3.5 w-3.5" />
                  )}
                </button>
              )}

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isListening ? "Listening…" : "Ask InteractUp AI…"}
                className="h-8 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 outline-none transition focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
              />

              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-teal-500 text-white shadow-sm transition hover:brightness-110 disabled:opacity-45 dark:from-indigo-500 dark:to-cyan-400 dark:text-slate-950 cursor-pointer"
                aria-label="Send message"
              >
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Sleek 64px 3D Circular Robot Orb Button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.07, rotate: open ? 0 : -4 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => (open ? handleClose() : setOpen(true))}
        aria-label={open ? "Close AI assistant" : "Open InteractUp AI assistant"}
        title="Ask InteractUp AI"
        className="group relative flex h-16 w-16 items-center justify-center rounded-full border border-indigo-300/75 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.98),rgba(238,242,255,0.94)_58%,rgba(204,251,241,0.9)_100%)] shadow-[0_14px_34px_-10px_rgba(67,56,202,0.42),0_0_0_1px_rgba(255,255,255,0.7)_inset] backdrop-blur-xl transition-shadow hover:shadow-[0_18px_40px_-10px_rgba(13,148,136,0.52),0_0_22px_rgba(79,70,229,0.28)] dark:border-cyan-400/55 dark:bg-[radial-gradient(circle_at_30%_25%,rgba(30,41,82,0.95),rgba(10,15,34,0.96)_62%,rgba(6,22,42,0.98)_100%)] dark:shadow-[0_14px_38px_-10px_rgba(34,211,238,0.5),0_0_22px_rgba(99,102,241,0.34),0_1px_0_rgba(255,255,255,0.18)_inset] dark:hover:shadow-[0_16px_44px_-8px_rgba(34,211,238,0.68),0_0_28px_rgba(99,102,241,0.5)] cursor-pointer"
      >
        {/* Subtle rotating orbital ring bezel */}
        <span
          className="pointer-events-none absolute -inset-1 rounded-full border border-dashed border-indigo-400/45 animate-robot-orbit dark:border-cyan-300/45"
          aria-hidden="true"
        />
        {/* Live green/cyan status dot */}
        <span
          className="pointer-events-none absolute top-1 right-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] dark:border-slate-950 dark:bg-cyan-300 dark:shadow-[0_0_10px_rgba(34,211,238,0.95)]"
          aria-hidden="true"
        />

        {open ? (
          <X className="h-6 w-6 text-indigo-700 transition-transform group-hover:rotate-90 dark:text-cyan-200" />
        ) : (
          <RobotOrbSvg />
        )}
      </motion.button>
    </div>
  );
}
