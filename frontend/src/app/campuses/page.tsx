"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Globe2,
  Loader2,
  Plus,
  Zap,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useMascot } from "@/components/MascotContext";
import { useAuth } from "@/context/AuthContext";
import { emitAppNotification } from "@/context/NotificationContext";
import {
  fetchCampuses,
  submitCampusInquiry,
  type CampusInquiryResponse,
  type CampusItem,
} from "@/lib/api";

export default function CampusesPage() {
  const { setAction } = useMascot();
  const { user, requireAuth } = useAuth();
  const [campuses, setCampuses] = useState<CampusItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiLive, setApiLive] = useState<boolean | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCampus, setSelectedCampus] = useState<CampusItem | null>(null);
  const [city, setCity] = useState("");
  const [institution, setInstitution] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<CampusInquiryResponse | null>(null);

  const refreshCampuses = useCallback(async () => {
    const res = await fetchCampuses();
    setCampuses(res.data.campuses);
    setApiLive(res.live);
    setLoading(false);
  }, []);

  useEffect(() => {
    setAction("pointing");
    void refreshCampuses();
  }, [setAction, refreshCampuses]);

  const openModal = (campus: CampusItem | null) => {
    if (!requireAuth(campus ? `inquire about ${campus.name} hub` : "launch a college chapter")) return;
    setSelectedCampus(campus);
    setCity(campus?.name ?? "");
    setInstitution("");
    setName(user?.full_name ?? "");
    setEmail(user?.email ?? "");
    setPhone("");
    setMessage("");
    setError(null);
    setConfirmation(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const resp = await submitCampusInquiry({
        campus_id: selectedCampus?.id ?? null,
        city: city.trim() || undefined,
        institution: institution.trim(),
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        message: message.trim() || undefined,
      });
      setConfirmation(resp);
      setAction("celebrate");
      emitAppNotification({
        title: "Campus inquiry received",
        message: `Logged for ${institution.trim()} (${resp.inquiry.inquiry_id}).`,
        type: "campus",
        href: "/campuses",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit chapter inquiry.");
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
              <Globe2 className="h-3.5 w-3.5" />
              Pan-India Hubs · 3D Globe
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
              Campus Network
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Connect with an active regional hub or submit an inquiry to launch an InteractUp chapter at your college.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openModal(null)}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.3)] transition hover:brightness-110 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Launch a Chapter
            </button>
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
            Loading campus hubs…
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {campuses.map((c) => (
              <article
                key={c.id}
                className="glass-card card-glow-violet flex flex-col justify-between rounded-3xl p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-indigo-500 dark:text-cyan-300">
                        {c.region} Region
                      </p>
                      <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                        {c.name}
                      </h2>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      {c.hub_lead_status}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl border border-slate-200/80 bg-white/55 p-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                      <p className="text-slate-500 dark:text-slate-400">Chapters</p>
                      <p className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
                        {c.chapter_count}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200/80 bg-white/55 p-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                      <p className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                        <Zap className="h-3 w-3 text-cyan-500 dark:text-cyan-300" />
                        Active Drives
                      </p>
                      <p className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
                        {c.active_drives}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <Building2 className="h-3.5 w-3.5" />
                      Featured Campuses
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {c.featured_institutions.map((inst) => (
                        <span
                          key={inst}
                          className="rounded-full border border-slate-200 bg-white/60 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300"
                        >
                          {inst}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-200/70 pt-4 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => openModal(c)}
                    className="w-full rounded-full border border-indigo-400/40 bg-indigo-500/10 py-2 text-xs font-bold text-indigo-700 transition hover:bg-gradient-to-r hover:from-indigo-500 hover:to-cyan-400 hover:text-slate-950 dark:border-cyan-400/35 dark:bg-cyan-400/10 dark:text-cyan-200 dark:hover:text-slate-950 cursor-pointer"
                  >
                    Send Hub Inquiry
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Campus Inquiry Modal */}
      <AnimatePresence>
        {modalOpen && (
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
              className="glass-card relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl p-6 sm:p-7"
            >
              <button
                type="button"
                onClick={closeModal}
                className="absolute right-4 top-4 rounded-full p-1.5 text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-white/10 cursor-pointer"
                aria-label="Close inquiry modal"
              >
                <X className="h-4 w-4" />
              </button>

              {confirmation ? (
                <div className="py-4 text-center">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
                    Inquiry Received!
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                    {confirmation.message}
                  </p>
                  <div className="mt-4 rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-3.5 text-left text-xs text-slate-700 dark:text-cyan-100">
                    <p>
                      <strong>Inquiry ID:</strong> {confirmation.inquiry.inquiry_id}
                    </p>
                    <p className="mt-1">
                      <strong>Institution:</strong> {confirmation.inquiry.institution}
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
                    {selectedCampus ? `${selectedCampus.name} Hub` : "New Chapter Inquiry"}
                  </p>
                  <h3 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                    {selectedCampus
                      ? `Connect with ${selectedCampus.name}`
                      : "Launch a Campus Chapter"}
                  </h3>

                  {error && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-200">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                          placeholder="Riya Verma"
                          className="w-full rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                          City / Hub
                        </label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="Hyderabad, Jaipur…"
                          className="w-full rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Institution / College
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                        placeholder="IIT Bombay, DTU, Symbiosis…"
                        className="w-full rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                          Email Address
                        </label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="lead@college.edu.in"
                          className="w-full rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                          Phone (optional)
                        </label>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98..."
                          className="w-full rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Message (optional)
                      </label>
                      <textarea
                        rows={2}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Tell us about your student community or upcoming event…"
                        className="w-full resize-none rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-cyan-400 py-2.5 text-sm font-bold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.3)] transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      {submitting ? "Sending…" : "Submit Chapter Inquiry"}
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
