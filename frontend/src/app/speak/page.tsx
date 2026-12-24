"use client";

import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Gauge,
  Loader2,
  Mic,
  RotateCcw,
  Sparkles,
  Square,
  Wand2,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useMascot } from "@/components/MascotContext";
import { useAuth } from "@/context/AuthContext";
import { emitAppNotification } from "@/context/NotificationContext";
import { analyzeSpeakerBooth, type SpeakerAnalyzeResponse } from "@/lib/api";
import { SPEAKER_TOPICS } from "@/lib/ecosystemData";

const MAX_RECORDING_SECONDS = 30;

const SAMPLE_PITCH =
  "Hi everyone, I'm excited to present our campus sustainability initiative. Basically, we audited three hostels and, like, found that smart occupancy sensors could cut late-night lighting waste by thirty-five percent. So our team built a low-cost prototype, tested it with sixty students, and proved it pays for itself within one semester. Thank you!";

interface BoothRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: {
    resultIndex: number;
    results: {
      length: number;
      [index: number]: {
        isFinal: boolean;
        [index: number]: { transcript: string };
      };
    };
  }) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type BoothRecognitionCtor = new () => BoothRecognitionLike;

export default function SpeakPage() {
  const { setAction, speechLevelRef } = useMascot();
  const { requireAuth } = useAuth();

  const [sttSupported, setSttSupported] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const [micError, setMicError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<SpeakerAnalyzeResponse | null>(null);
  const [apiLive, setApiLive] = useState<boolean | null>(null);
  const [topicIdx, setTopicIdx] = useState(0);

  const recognitionRef = useRef<BoothRecognitionLike | null>(null);
  const timerRef = useRef<number | null>(null);
  const pulseRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);
  const isRecordingRef = useRef(false);
  const finalizedRef = useRef("");
  const elapsedRef = useRef(0);

  useEffect(() => {
    setAction("speaking");
    if (typeof window !== "undefined") {
      const win = window as unknown as {
        SpeechRecognition?: BoothRecognitionCtor;
        webkitSpeechRecognition?: BoothRecognitionCtor;
      };
      setSttSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    }
    return () => {
      isRecordingRef.current = false;
      recognitionRef.current?.abort();
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      if (pulseRef.current !== null) window.clearInterval(pulseRef.current);
      speechLevelRef.current = 0;
    };
  }, [setAction, speechLevelRef]);

  const stopTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (pulseRef.current !== null) {
      window.clearInterval(pulseRef.current);
      pulseRef.current = null;
    }
    speechLevelRef.current = 0;
  }, [speechLevelRef]);

  const runAnalysis = useCallback(
    async (textToAnalyze: string, durationSec: number) => {
      const cleaned = textToAnalyze.trim();
      if (!cleaned) {
        setMicError("No transcript captured yet. Record a short pitch or type/load a sample pitch.");
        return;
      }
      if (!requireAuth("analyze and score your pitch")) return;
      setMicError(null);
      setIsAnalyzing(true);
      setAction("thinking");
      const safeDuration = Math.max(1, Math.min(3600, Math.round(durationSec * 10) / 10));
      try {
        const { data, live } = await analyzeSpeakerBooth({
          transcript: cleaned,
          duration_seconds: safeDuration,
        });
        setResult(data);
        setApiLive(live);
        setAction(data.fluency_score >= 80 ? "celebrate" : "speaking");
        emitAppNotification({
          title: `Pitch scored: ${data.fluency_score}/100`,
          message: `${Math.round(data.wpm)} WPM · ${data.confidence_level} confidence${live ? " · Saved to history" : ""}`,
          type: "speaking",
          href: "/profile?tab=speaking",
        });
      } catch (err) {
        setMicError(err instanceof Error ? err.message : "Could not analyze speech.");
      } finally {
        setIsAnalyzing(false);
      }
    },
    [requireAuth, setAction]
  );

  const stopRecording = useCallback(
    (autoAnalyze = false) => {
      isRecordingRef.current = false;
      setIsRecording(false);
      stopTimers();
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      const combined = `${finalizedRef.current} ${interimText}`.trim();
      if (combined) {
        setTranscript(combined);
        setInterimText("");
      }
      const dur = Math.max(1, elapsedRef.current || 1);
      if (autoAnalyze && (combined || transcript.trim())) {
        void runAnalysis(combined || transcript, dur);
      }
    },
    [interimText, runAnalysis, stopTimers, transcript]
  );

  const startRecording = useCallback(() => {
    setMicError(null);
    setResult(null);
    setApiLive(null);

    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: BoothRecognitionCtor;
      webkitSpeechRecognition?: BoothRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setSttSupported(false);
      setMicError(
        "Live microphone transcription isn't supported in this browser. Type your pitch or click Load Sample Pitch below."
      );
      return;
    }

    finalizedRef.current = "";
    setTranscript("");
    setInterimText("");
    setElapsed(0);
    elapsedRef.current = 0;
    startedAtRef.current = Date.now();
    isRecordingRef.current = true;
    setIsRecording(true);
    setAction("speaking");

    const launchRecognition = () => {
      const rec = new Ctor();
      rec.lang = "en-IN";
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const r = event.results[i];
          const chunk = r[0]?.transcript ?? "";
          if (r.isFinal) {
            finalizedRef.current = `${finalizedRef.current} ${chunk}`.trim();
          } else {
            interim += chunk;
          }
        }
        setTranscript(finalizedRef.current);
        setInterimText(interim.trim());
        speechLevelRef.current = 0.55 + Math.random() * 0.4;
      };

      rec.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setMicError("Microphone permission denied. Allow mic access or paste your transcript below.");
          stopRecording(false);
        } else if (event.error !== "no-speech" && event.error !== "aborted") {
          setMicError(`Microphone notice: ${event.error}. You can still edit the transcript and analyze.`);
        }
      };

      rec.onend = () => {
        if (isRecordingRef.current && elapsedRef.current < MAX_RECORDING_SECONDS) {
          try {
            launchRecognition();
          } catch {
            stopRecording(false);
          }
        }
      };

      recognitionRef.current = rec;
      rec.start();
    };

    try {
      launchRecognition();
    } catch {
      setMicError("Could not start microphone. Type your pitch or load a sample pitch below.");
      stopRecording(false);
      return;
    }

    pulseRef.current = window.setInterval(() => {
      speechLevelRef.current = 0.35 + Math.random() * 0.45;
    }, 120);

    timerRef.current = window.setInterval(() => {
      const secs = (Date.now() - startedAtRef.current) / 1000;
      const clamped = Math.min(MAX_RECORDING_SECONDS, secs);
      elapsedRef.current = clamped;
      setElapsed(clamped);
      if (secs >= MAX_RECORDING_SECONDS) {
        stopRecording(true);
      }
    }, 100);
  }, [setAction, speechLevelRef, stopRecording]);

  const handleReset = () => {
    stopRecording(false);
    finalizedRef.current = "";
    setTranscript("");
    setInterimText("");
    setElapsed(0);
    elapsedRef.current = 0;
    setResult(null);
    setApiLive(null);
    setMicError(null);
    setAction("speaking");
  };

  const handleLoadSample = () => {
    stopRecording(false);
    finalizedRef.current = SAMPLE_PITCH;
    setTranscript(SAMPLE_PITCH);
    setInterimText("");
    setElapsed(24);
    elapsedRef.current = 24;
    setResult(null);
    setMicError(null);
  };

  const handleManualAnalyze = () => {
    const combined = `${transcript} ${interimText}`.trim();
    const fallbackDuration =
      elapsed >= 1
        ? elapsed
        : Math.max(5, Math.round((combined.split(/\s+/).filter(Boolean).length / 135) * 60));
    void runAnalysis(combined, fallbackDuration);
  };

  const progressPct = Math.min(100, (elapsed / MAX_RECORDING_SECONDS) * 100);
  const displayTranscript = `${transcript}${interimText ? (transcript ? " " : "") + interimText : ""}`;
  const scoreColor =
    !result
      ? "text-cyan-700 dark:text-cyan-400"
      : result.fluency_score >= 80
        ? "text-emerald-600 dark:text-emerald-400"
        : result.fluency_score >= 60
          ? "text-cyan-700 dark:text-cyan-400"
          : "text-amber-600 dark:text-amber-400";

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl flex-col justify-center px-4 py-8 sm:px-6 lg:px-8">
      <div className="pointer-events-auto grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Recorder & Transcript */}
        <section className="glass-card card-glow-indigo rounded-3xl p-6 sm:p-7 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-cyan-400/15 px-3 py-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
              <Mic className="h-3.5 w-3.5" />
              AI Speaker Booth · 30s Pitch Coach
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/80 px-3 py-1 text-xs font-semibold text-slate-700 transition hover:border-cyan-400/50 dark:border-white/15 dark:text-slate-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Arena
            </Link>
          </div>

          <h1 className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            Record Your 30-Second Pitch
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
            Speak naturally — we measure your pacing (ideal 120–160 WPM), catch filler words, and score executive clarity.
          </p>

          {/* Spontaneous Topic Generator */}
          <div className="card-glow card-glow-indigo mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-indigo-500/10 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-300">
                Spontaneous Challenge Topic
              </p>
              <p className="mt-0.5 text-xs font-semibold text-slate-900 dark:text-white">
                {SPEAKER_TOPICS[topicIdx]}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTopicIdx((i) => (i + 1) % SPEAKER_TOPICS.length)}
              className="shrink-0 rounded-full border border-indigo-400/40 bg-white/75 px-3 py-1.5 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-500/15 dark:border-cyan-400/35 dark:bg-white/[0.06] dark:text-cyan-200 cursor-pointer"
            >
              New Topic
            </button>
          </div>

          {/* Timer + Progress */}
          <div className="card-glow card-glow-cyan mt-5 rounded-2xl border bg-white/60 p-4 dark:bg-white/[0.03]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => (isRecording ? stopRecording(true) : startRecording())}
                  className={`flex h-12 w-12 items-center justify-center rounded-full font-bold transition cursor-pointer ${
                    isRecording
                      ? "animate-pulse bg-rose-500 text-white shadow-[0_0_24px_rgba(244,63,94,0.55)]"
                      : "bg-gradient-to-r from-indigo-500 to-cyan-400 text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.4)] hover:brightness-110"
                  }`}
                  aria-label={isRecording ? "Stop recording and analyze" : "Start 30 second recording"}
                >
                  {isRecording ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-5 w-5" />}
                </button>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {isRecording ? "Listening live…" : elapsed > 0 ? "Session captured" : "Ready to record"}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {sttSupported
                      ? "Live microphone ready"
                      : "Type or load sample pitch (STT unavailable)"}
                  </p>
                </div>
              </div>
              <div className="text-right font-mono">
                <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {String(Math.floor(elapsed)).padStart(2, "0")}s
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400"> / {MAX_RECORDING_SECONDS}s</span>
              </div>
            </div>

            <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-100 ${
                  isRecording
                    ? "bg-gradient-to-r from-rose-500 via-indigo-400 to-cyan-400"
                    : "bg-gradient-to-r from-indigo-500 to-cyan-400"
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Transcript Preview */}
          <div className="mt-4">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="speaker-transcript"
                className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
              >
                Transcript Preview (editable)
              </label>
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 transition hover:bg-indigo-500/20 dark:bg-cyan-400/10 dark:text-cyan-300 cursor-pointer"
              >
                <Wand2 className="h-3 w-3" />
                Load Sample Pitch
              </button>
            </div>
            <textarea
              id="speaker-transcript"
              rows={5}
              value={displayTranscript}
              onChange={(e) => {
                finalizedRef.current = e.target.value;
                setTranscript(e.target.value);
                setInterimText("");
              }}
              placeholder="Hit the mic to record up to 30 seconds, or paste/type your pitch here to test the fluency analyzer…"
              className="w-full resize-none rounded-2xl border border-slate-300 bg-white/80 p-3.5 text-sm leading-relaxed text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/[0.04] dark:text-white dark:focus:border-cyan-400"
            />
          </div>

          {micError && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{micError}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isAnalyzing || !displayTranscript.trim()}
              onClick={handleManualAnalyze}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.35)] transition hover:brightness-110 disabled:opacity-45 cursor-pointer"
            >
              {isAnalyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {isAnalyzing ? "Analyzing…" : "Analyze Fluency"}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 dark:border-white/15 dark:text-slate-200 dark:hover:border-white/30 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </section>

        {/* Right: Results Panel */}
        <section className="glass-card card-glow-cyan flex flex-col justify-between rounded-3xl p-6 sm:p-7 lg:col-span-5">
          {result ? (
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-500 dark:text-cyan-300">
                  <Award className="h-3.5 w-3.5" />
                  Fluency Report
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                    apiLive
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {apiLive ? "Live" : "Offline Mode"}
                </span>
              </div>

              {/* Hero Score */}
              <div className="card-glow card-glow-cyan mt-4 flex items-end justify-between rounded-2xl border bg-white/60 p-4 dark:bg-white/[0.03]">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Fluency Score
                  </p>
                  <p className={`mt-0.5 text-5xl font-extrabold leading-none ${scoreColor}`}>
                    {result.fluency_score}
                    <span className="text-lg text-slate-500 dark:text-slate-400">/100</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Confidence
                  </p>
                  <span className="mt-1 inline-flex rounded-full bg-indigo-500/15 px-3 py-1 text-sm font-bold text-indigo-600 dark:bg-cyan-400/15 dark:text-cyan-300">
                    {result.confidence_level}
                  </span>
                </div>
              </div>

              {/* Key Metrics */}
              <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <div className="card-glow card-glow-indigo rounded-2xl border bg-white/50 p-3 dark:bg-white/[0.03]">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Pace</p>
                  <p className="mt-0.5 text-xl font-extrabold text-slate-900 dark:text-white">
                    {Math.round(result.wpm)}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">WPM (ideal 120–160)</p>
                </div>
                <div className="card-glow card-glow-emerald rounded-2xl border bg-white/50 p-3 dark:bg-white/[0.03]">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Words</p>
                  <p className="mt-0.5 text-xl font-extrabold text-slate-900 dark:text-white">
                    {result.word_count}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">Spoken total</p>
                </div>
                <div className="card-glow card-glow-amber rounded-2xl border bg-white/50 p-3 dark:bg-white/[0.03]">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Fillers</p>
                  <p className="mt-0.5 text-xl font-extrabold text-slate-900 dark:text-white">
                    {result.filler_words.count}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">um / like / so…</p>
                </div>
              </div>

              {/* Filler Breakdown */}
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Filler Word Breakdown
                </p>
                {result.filler_words.detected.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {result.filler_words.detected.map((word) => (
                      <span
                        key={word}
                        className="rounded-full border border-rose-400/30 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:text-rose-200"
                      >
                        &ldquo;{word}&rdquo; × {result.filler_words.breakdown[word]}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-300">
                    Clean delivery — zero filler words detected!
                  </p>
                )}
              </div>

              {/* Feedback Tips */}
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Coaching Tips
                </p>
                <ul className="mt-2 space-y-2">
                  {result.feedback.map((tip, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 rounded-xl border border-slate-200/70 bg-white/50 px-3 py-2 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-200"
                    >
                      <Gauge className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-500 dark:text-cyan-300" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-500 dark:bg-cyan-400/15 dark:text-cyan-300">
                <Gauge className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                Instant Coaching Metrics
              </h2>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Record a 30-second answer (or click{" "}
                <span className="font-semibold text-indigo-600 dark:text-cyan-300">
                  Load Sample Pitch
                </span>
                ) and hit Analyze Fluency to see your WPM, filler word breakdown, fluency score, and actionable tips.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
