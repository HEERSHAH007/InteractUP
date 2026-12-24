"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Loader2,
  MapPin,
  Trophy,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useMascot } from "@/components/MascotContext";
import { useAuth } from "@/context/AuthContext";
import { emitAppNotification } from "@/context/NotificationContext";
import {
  fetchEvents,
  registerForEvent,
  type EventItem,
  type RegistrationResponse,
} from "@/lib/api";

export default function CompetePage() {
  const { setAction } = useMascot();
  const { user, requireAuth } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiLive, setApiLive] = useState<boolean | null>(null);

  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [college, setCollege] = useState("");
  const [track, setTrack] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<RegistrationResponse | null>(null);

  const refreshEvents = useCallback(async () => {
    const res = await fetchEvents();
    setEvents(res.data.events);
    setApiLive(res.live);
    setLoading(false);
  }, []);

  useEffect(() => {
    setAction("celebrate");
    void refreshEvents();
  }, [setAction, refreshEvents]);

  const openModal = (ev: EventItem) => {
    if (!requireAuth(`register for ${ev.title}`)) return;
    setSelectedEvent(ev);
    setName(user?.full_name ?? "");
    setEmail(user?.email ?? "");
    setCollege("");
    setTrack(ev.tracks[0] ?? "General");
    setError(null);
    setConfirmation(null);
  };

  const closeModal = () => {
    setSelectedEvent(null);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    setSubmitting(true);
    setError(null);

    try {
      const resp = await registerForEvent({
        event_id: selectedEvent.id,
        name: name.trim(),
        email: email.trim(),
        college: college.trim(),
        track: track.trim(),
      });
      setConfirmation(resp);
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === selectedEvent.id
            ? { ...ev, participant_count: resp.participant_count }
            : ev
        )
      );
      setAction("celebrate");
      emitAppNotification({
        title: `Registered for ${selectedEvent.title}`,
        message: `Track: ${track.trim()} · Confirmation ${resp.registration.registration_id}`,
        type: "competition",
        href: "/profile?tab=activity",
      });
      void refreshEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete registration.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="pointer-events-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-cyan-300">
              <Trophy className="h-3.5 w-3.5" />
              National Leagues · Live Registrations
              {apiLive !== null && (
                <span
                  className={`ml-1 rounded-full px-2 py-0.5 text-[10px] ${
                    apiLive
                      ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  {apiLive ? "Live" : "Demo"}
                </span>
              )}
            </div>
            <h1 className="mt-2.5 text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
              National Competitions
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Register directly into hackathons, debates, case leagues, and press rooms with live participant counts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/arena"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-500/20 to-cyan-400/20 border border-cyan-400/40 px-4 py-2 text-xs font-bold text-indigo-700 dark:text-cyan-200"
            >
              Streak Arena &amp; Verify Certs →
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white/75 px-4 py-2 text-xs font-semibold text-slate-800 backdrop-blur-md transition hover:border-cyan-400/50 dark:border-white/15 dark:bg-white/[0.04] dark:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Arena
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="mt-10 flex items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading competitions…
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {events.map((ev) => (
              <article
                key={ev.id}
                className="glass-card card-glow-amber flex flex-col justify-between rounded-3xl p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-indigo-500 dark:text-cyan-300">
                        {ev.category}
                      </p>
                      <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                        {ev.title}
                      </h2>
                    </div>
                    <span className="shrink-0 rounded-full bg-gradient-to-r from-indigo-500/20 to-cyan-400/20 px-3 py-1 text-sm font-extrabold text-indigo-700 dark:text-cyan-200">
                      {ev.prize_pool}
                    </span>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {ev.summary}
                  </p>

                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {ev.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-slate-200 bg-white/60 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-cyan-500 dark:text-cyan-300" />
                      <strong className="text-slate-900 dark:text-white">
                        {ev.participant_count}
                      </strong>{" "}
                      joined · {ev.team_size}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-300" />
                      Deadline {ev.deadline}
                    </span>
                    <span className="col-span-2 inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-sky-500 dark:text-sky-300" />
                      {ev.mode}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-200/70 pt-4 dark:border-white/10">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {ev.tracks.length} tracks available
                  </span>
                  <button
                    type="button"
                    onClick={() => openModal(ev)}
                    className="rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-cyan-400 px-5 py-2 text-xs font-bold text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.3)] transition hover:brightness-110 cursor-pointer"
                  >
                    Register Now
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Registration Modal */}
      <AnimatePresence>
        {selectedEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-md"
            onClick={closeModal}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card relative w-full max-w-md rounded-3xl p-6 sm:p-7"
            >
              <button
                type="button"
                onClick={closeModal}
                className="absolute right-4 top-4 rounded-full p-1.5 text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-white/10 cursor-pointer"
                aria-label="Close registration modal"
              >
                <X className="h-4 w-4" />
              </button>

              {confirmation ? (
                <div className="py-4 text-center">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
                    Registration Confirmed!
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                    {confirmation.message}
                  </p>
                  <div className="mt-4 rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-3.5 text-left text-xs text-slate-700 dark:text-cyan-100">
                    <p>
                      <strong>ID:</strong> {confirmation.registration.registration_id}
                    </p>
                    <p className="mt-1">
                      <strong>Track:</strong> {confirmation.registration.track}
                    </p>
                    <p className="mt-1">
                      <strong>Live participant count:</strong>{" "}
                      {confirmation.participant_count}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="mt-5 w-full rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 py-2.5 text-sm font-bold text-slate-950 cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-500 dark:text-cyan-300">
                    Event Registration
                  </p>
                  <h3 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                    {selectedEvent.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {selectedEvent.prize_pool} prize pool · {selectedEvent.team_size}
                  </p>

                  {error && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-200">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Aarav Sharma"
                        className="w-full rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@college.edu.in"
                        className="w-full rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        College / Institution
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={college}
                        onChange={(e) => setCollege(e.target.value)}
                        placeholder="DTU, SRCC, IIT Bombay…"
                        className="w-full rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Competition Track
                      </label>
                      <select
                        required
                        value={track}
                        onChange={(e) => setTrack(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-slate-900 dark:text-white dark:focus:border-cyan-400"
                      >
                        {selectedEvent.tracks.map((tr) => (
                          <option key={tr} value={tr}>
                            {tr}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-cyan-400 py-2.5 text-sm font-bold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.3)] transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      {submitting ? "Submitting…" : "Confirm Registration"}
                    </button>
                  </form>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
