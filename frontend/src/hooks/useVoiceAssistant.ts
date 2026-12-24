"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionResultItem {
  transcript: string;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: {
    isFinal: boolean;
    [index: number]: SpeechRecognitionResultItem;
  };
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  }
}

export interface UseVoiceAssistantOptions {
  onFinalTranscript?: (text: string) => void;
  onSpeakStart?: () => void;
  onSpeakEnd?: () => void;
  speechLevelRef?: React.MutableRefObject<number>;
}

export function useVoiceAssistant(options: UseVoiceAssistantOptions = {}) {
  const { onFinalTranscript, onSpeakStart, onSpeakEnd, speechLevelRef } = options;

  const [sttSupported, setSttSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speakPulseTimerRef = useRef<number | null>(null);
  const callbacksRef = useRef({ onFinalTranscript, onSpeakStart, onSpeakEnd });

  useEffect(() => {
    callbacksRef.current = { onFinalTranscript, onSpeakStart, onSpeakEnd };
  }, [onFinalTranscript, onSpeakStart, onSpeakEnd]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setSttSupported(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
    setTtsSupported("speechSynthesis" in window);

    return () => {
      recognitionRef.current?.abort();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (speakPulseTimerRef.current !== null) {
        window.clearInterval(speakPulseTimerRef.current);
      }
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (speakPulseTimerRef.current !== null) {
      window.clearInterval(speakPulseTimerRef.current);
      speakPulseTimerRef.current = null;
    }
    if (speechLevelRef) speechLevelRef.current = 0;
    setIsSpeaking(false);
  }, [speechLevelRef]);

  const speak = useCallback(
    (text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }

      stopSpeaking();

      try {
        const utterance = new SpeechSynthesisUtterance(cleaned);
        utterance.rate = 1.03;
        utterance.pitch = 1.0;
        utterance.lang = "en-IN";

        const voices = window.speechSynthesis.getVoices();
        const preferred =
          voices.find((v) => /en-IN/i.test(v.lang)) ||
          voices.find((v) => /en-(US|GB)/i.test(v.lang) && /natural|google|david|rishi|mark/i.test(v.name)) ||
          voices.find((v) => /^en/i.test(v.lang));
        if (preferred) utterance.voice = preferred;

        utterance.onstart = () => {
          setIsSpeaking(true);
          callbacksRef.current.onSpeakStart?.();
          if (speechLevelRef) {
            speakPulseTimerRef.current = window.setInterval(() => {
              speechLevelRef.current = 0.45 + Math.random() * 0.45;
            }, 95);
          }
        };

        const handleDone = () => {
          if (speakPulseTimerRef.current !== null) {
            window.clearInterval(speakPulseTimerRef.current);
            speakPulseTimerRef.current = null;
          }
          if (speechLevelRef) speechLevelRef.current = 0;
          setIsSpeaking(false);
          callbacksRef.current.onSpeakEnd?.();
        };

        utterance.onend = handleDone;
        utterance.onerror = handleDone;

        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
        callbacksRef.current.onSpeakEnd?.();
      }
    },
    [speechLevelRef, stopSpeaking]
  );

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore already-stopped errors
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    setVoiceError(null);
    if (typeof window === "undefined") return;
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceError("Voice input isn't supported in this browser. Type your message instead!");
      return;
    }

    stopSpeaking();

    try {
      const recognition = new Ctor();
      recognition.lang = "en-IN";
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      let latestFinal = "";
      let latestInterim = "";

      recognition.onstart = () => {
        setIsListening(true);
        setLiveTranscript("");
      };

      recognition.onresult = (event) => {
        let interim = "";
        let finalText = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const chunk = result[0]?.transcript ?? "";
          if (result.isFinal) {
            finalText += chunk;
          } else {
            interim += chunk;
          }
        }
        if (finalText) {
          latestFinal = `${latestFinal} ${finalText}`.trim();
        }
        latestInterim = interim.trim();
        setLiveTranscript(`${latestFinal} ${latestInterim}`.trim());
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setVoiceError("Microphone permission denied. Enable mic access or type below.");
        } else if (event.error === "no-speech") {
          setVoiceError("No speech detected — tap the mic and try again.");
        } else if (event.error !== "aborted") {
          setVoiceError(`Voice input error (${event.error}). Try typing below.`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        const submitted = (latestFinal || latestInterim).trim();
        if (submitted) {
          setLiveTranscript(submitted);
          callbacksRef.current.onFinalTranscript?.(submitted);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceError("Could not start microphone. You can type your message instead.");
    }
  }, [stopSpeaking]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  return {
    sttSupported,
    ttsSupported,
    isListening,
    isSpeaking,
    liveTranscript,
    setLiveTranscript,
    voiceError,
    setVoiceError,
    speak,
    stopSpeaking,
    startListening,
    stopListening,
    toggleListening,
  };
}
