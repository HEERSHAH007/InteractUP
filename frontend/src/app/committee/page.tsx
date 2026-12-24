"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  ExternalLink,
  Handshake,
  Loader2,
  Lock,
  ShieldAlert,
  Star,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useMascot } from "@/components/MascotContext";
import { useAuth } from "@/context/AuthContext";
import { emitAppNotification } from "@/context/NotificationContext";
import {
  claimCommitteeTask,
  fetchCommittee,
  requestOfferLetter,
  submitCollaboration,
  submitPeerReview,
  type CommitteePayload,
} from "@/lib/ecosystemApi";
import { ACCOUNTABILITY_RULES, CAREER_VAULT_BENEFITS } from "@/lib/ecosystemData";

export default function CommitteePage() {
  const { setAction } = useMascot();
  const { user, requireAuth } = useAuth();
  const [data, setData] = useState<CommitteePayload | null>(null);
  const [tenureFilter, setTenureFilter] = useState<string>("All");
  const [memberName, setMemberName] = useState("Guest Member");

  // Offer letter form
  const [olEmail, setOlEmail] = useState("");
  const [olTenure, setOlTenure] = useState("2025–2026");
  const [olBusy, setOlBusy] = useState(false);
  const [olDone, setOlDone] = useState<string | null>(null);

  // Peer rating form
  const [peerTarget, setPeerTarget] = useState("");
  const [peerRating, setPeerRating] = useState(5);
  const [peerFeedback, setPeerFeedback] = useState("");
  const [peerDone, setPeerDone] = useState<string | null>(null);
  const [peerErr, setPeerErr] = useState<string | null>(null);

  // Volunteering modal
  const [volOpen, setVolOpen] = useState(false);
  const [volOrg, setVolOrg] = useState("");
  const [volEmail, setVolEmail] = useState("");
  const [volMsg, setVolMsg] = useState("");
  const [volDone, setVolDone] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetchCommittee();
      setData(res);
      if (res.members[0] && !peerTarget) setPeerTarget(res.members[0].name);
    } catch {
      // ignore
    }
  }, [peerTarget]);

  useEffect(() => {
    setAction("pointing");
    void loadData();
  }, [setAction, loadData]);

  useEffect(() => {
    if (user) {
      setMemberName(user.full_name);
      setOlEmail((prev) => prev || user.email);
      setVolEmail((prev) => prev || user.email);
    }
  }, [user]);

  const members = (data?.members ?? []).filter(
    (m) => tenureFilter === "All" || m.tenure === tenureFilter
  );

  const handleClaimTask = async (taskId: string) => {
    if (!requireAuth("claim an appreciation task")) return;
    await claimCommitteeTask(taskId, user?.full_name || memberName || "Member");
    emitAppNotification({
      title: "Task claimed",
      message: `Claimed task ${taskId} on the Core Committee board.`,
      type: "committee",
      href: "/committee",
    });
    void loadData();
  };

  const handleOfferLetter = async (e: FormEvent) => {
    e.preventDefault();
    if (!requireAuth("request an Executive Offer Letter")) return;
    setOlBusy(true);
    setOlDone(null);
    try {
      const res = await requestOfferLetter({
        member_name: user?.full_name || memberName || "Member",
        email: olEmail.trim(),
        tenure: olTenure,
      });
      setOlDone(res.request.request_id);
      setAction("celebrate");
      emitAppNotification({
        title: "Offer letter requested",
        message: `Request ${res.request.request_id} sent to Executive Console.`,
        type: "committee",
        href: "/committee",
      });
    } finally {
      setOlBusy(false);
    }
  };

  const handlePeerReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!requireAuth("submit a confidential peer review")) return;
    setPeerErr(null);
    setPeerDone(null);
    try {
      const res = await submitPeerReview({
        reviewer_name: user?.full_name || memberName || "Member",
        teammate_name: peerTarget,
        rating: peerRating,
        feedback: peerFeedback.trim(),
      });
      setPeerDone(res.review.id);
      setPeerFeedback("");
      emitAppNotification({
        title: "Peer review submitted",
        message: `Confidential feedback recorded for ${peerTarget}.`,
        type: "committee",
        href: "/committee",
      });
    } catch (err) {
      setPeerErr(err instanceof Error ? err.message : "Could not submit review.");
    }
  };

  const handleVolunteer = async (e: FormEvent) => {
    e.preventDefault();
    if (!requireAuth("submit a volunteering inquiry")) return;
    const res = await submitCollaboration({
      inquiry_type: "volunteering",
      organization: volOrg.trim() || "Individual Volunteer",
      name: user?.full_name || memberName || "Student Volunteer",
      email: volEmail.trim(),
      message: volMsg.trim() || undefined,
    });
    setVolDone(res.inquiry.inquiry_id);
    emitAppNotification({
      title: "Volunteering inquiry sent",
      message: `Logged request ${res.inquiry.inquiry_id}.`,
      type: "committee",
      href: "/committee",
    });
  };

  return (
    <div className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="pointer-events-auto space-y-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-cyan-300">
              <Users className="h-3.5 w-3.5" />
              National Core Committee · Career Vault &amp; Governance
            </div>
            <h1 className="mt-2.5 text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
              Leadership Directory &amp;{" "}
              <span className="text-neon-gradient">Member Portal</span>
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Track appreciation points, independent demerit accountability, claimable tasks, Career Vault privileges, and confidential peer reviews.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setVolDone(null);
                setVolOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
            >
              <Handshake className="h-3.5 w-3.5" />
              Volunteer Inquiry
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white/75 px-4 py-2 text-xs font-semibold text-slate-800 dark:border-white/15 dark:bg-white/[0.04] dark:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Arena
            </Link>
          </div>
        </header>

        {/* Directory */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              National Core Committee Roster
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {["All", ...(data?.tenures ?? [])].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTenureFilter(t)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    tenureFilter === t
                      ? "bg-gradient-to-r from-indigo-500 to-cyan-400 text-slate-950"
                      : "border border-slate-300 dark:border-white/15 dark:text-slate-300"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {members.map((m) => (
              <article key={m.id} className="glass-card card-glow-indigo flex flex-col justify-between rounded-2xl p-5">
                <div>
                  <div className="flex items-start gap-3">
                    {m.photo_url ? (
                      <img
                        src={m.photo_url}
                        alt={`${m.name} — ${m.role}`}
                        loading="lazy"
                        className="h-14 w-14 shrink-0 rounded-2xl border border-cyan-400/35 bg-slate-900 object-cover object-top"
                      />
                    ) : (
                      <div
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-indigo-400/35 bg-gradient-to-br from-indigo-500/25 to-cyan-400/20 text-base font-extrabold text-indigo-700 dark:text-cyan-200"
                        title="No portrait available in source archive"
                      >
                        {m.name
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((p) => p[0])
                          .join("")
                          .toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 dark:text-cyan-300">
                        {m.tenure}
                      </p>
                      <h3 className="mt-0.5 truncate text-base font-extrabold text-slate-900 dark:text-white">
                        {m.name}
                      </h3>
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {m.role}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {m.bio}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5 text-[11px] dark:border-white/10">
                  <span className="font-bold text-emerald-600 dark:text-emerald-300">
                    +{m.appreciation_points} pts
                  </span>
                  <span className="text-rose-500 dark:text-rose-300">
                    -{m.demerit_points} dem.
                  </span>
                  {m.warnings > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                      <AlertTriangle className="h-3 w-3" /> {m.warnings}
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Career Vault & Offer Letter Request */}
        <section className="glass-card card-glow-amber rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-cyan-500 dark:text-cyan-300" />
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Career Vault &amp; Tenure Endowments
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <img
                src="/images/branding/badge.png"
                alt="InteractUp Official Verified Badge"
                loading="lazy"
                className="h-10 w-10 rounded-full border border-cyan-400/35 object-contain"
              />
              <img
                src="/images/branding/sig_aditya.svg"
                alt="Authorized signature"
                loading="lazy"
                className="h-7 w-auto opacity-85 invert dark:invert-0"
              />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {CAREER_VAULT_BENEFITS.map((b) => (
              <div
                key={b.key}
                className="card-glow card-glow-amber rounded-2xl border bg-white/55 p-4 dark:bg-white/[0.03]"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {b.title}
                  </h3>
                  <span className="shrink-0 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-cyan-300">
                    {data?.vault_thresholds[b.key] ?? 0}+ pts
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {b.desc}
                </p>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleOfferLetter}
            className="mt-5 flex flex-wrap items-center gap-2.5 rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-4"
          >
            <div className="min-w-[200px] flex-1">
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                Request Official Executive Offer Letter
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Reviewed by the National Core Committee.
              </p>
            </div>
            <input
              type="text"
              required
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder="Your Name"
              className="w-full rounded-xl border border-slate-300 bg-white/85 px-3 py-2 text-xs text-slate-900 sm:w-auto dark:border-white/15 dark:bg-slate-900 dark:text-white"
            />
            <input
              type="email"
              required
              value={olEmail}
              onChange={(e) => setOlEmail(e.target.value)}
              placeholder="Official Email"
              className="w-full rounded-xl border border-slate-300 bg-white/85 px-3 py-2 text-xs text-slate-900 sm:w-auto dark:border-white/15 dark:bg-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={olTenure}
              onChange={(e) => setOlTenure(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white/85 px-3 py-2 text-xs text-slate-900 sm:w-28 dark:border-white/15 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={olBusy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
            >
              {olBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Submit Request
            </button>
            {olDone && (
              <span className="w-full text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                Request saved ({olDone})
              </span>
            )}
          </form>
        </section>

        {/* Tasks + Peer Rating + Logs */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="glass-card card-glow-emerald rounded-3xl p-6 lg:col-span-6">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Available Appreciation Tasks
            </h2>
            <div className="mt-3 space-y-2.5">
              {(data?.tasks ?? []).map((t) => {
                const claimed = t.claimed_by.includes(memberName);
                return (
                  <div
                    key={t.id}
                    className={`rounded-2xl border p-4 ${
                      claimed
                        ? "border-emerald-400/40 bg-emerald-500/10"
                        : "border-slate-200/80 bg-white/55 dark:border-white/10 dark:bg-white/[0.03]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {t.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                          {t.description}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        +{t.points} pts
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 dark:text-slate-400">
                        Claimed: {t.claimed_by.length ? t.claimed_by.join(", ") : "None yet"}
                      </span>
                      <button
                        type="button"
                        disabled={claimed}
                        onClick={() => handleClaimTask(t.id)}
                        className="rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 px-3 py-1 text-[11px] font-bold text-slate-950 disabled:opacity-50 cursor-pointer"
                      >
                        {claimed ? "Claimed ✓" : "Claim Task"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="glass-card card-glow-amber rounded-3xl p-6 lg:col-span-6">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Confidential Peer Rating
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Kept strictly confidential for review by leadership.
            </p>
            {peerDone && (
              <div className="mt-3 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-200">
                Review submitted ({peerDone}).
              </div>
            )}
            {peerErr && (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="h-3.5 w-3.5" /> {peerErr}
              </div>
            )}
            <form onSubmit={handlePeerReview} className="mt-3 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  value={peerTarget}
                  onChange={(e) => setPeerTarget(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white/90 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-white"
                >
                  {(data?.members ?? []).map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
                <select
                  value={peerRating}
                  onChange={(e) => setPeerRating(Number(e.target.value))}
                  className="rounded-xl border border-slate-300 bg-white/90 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-white"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} / 5 Stars
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={3}
                required
                minLength={5}
                value={peerFeedback}
                onChange={(e) => setPeerFeedback(e.target.value)}
                placeholder="Share constructive feedback on ownership, communication, or collaboration…"
                className="w-full resize-none rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 py-2.5 text-xs font-bold text-slate-950 cursor-pointer"
              >
                Submit Confidential Review
              </button>
            </form>
          </div>
        </section>

        {/* Logs & Accountability Policy */}
        <section className="grid grid-cols-1 gap-6 pb-6 lg:grid-cols-12">
          <div className="glass-card card-glow-violet rounded-3xl p-6 lg:col-span-5">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Recognition &amp; Warnings Log
            </h2>
            <div className="mt-3 max-h-80 space-y-2 overflow-y-auto">
              {(data?.logs ?? []).map((log) => (
                <div
                  key={log.id}
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    log.revoked
                      ? "border-slate-300/40 opacity-50 line-through"
                      : log.type === "appreciation"
                        ? "border-emerald-400/30 bg-emerald-500/10"
                        : log.type === "warning"
                          ? "border-amber-400/35 bg-amber-500/10"
                          : "border-rose-400/35 bg-rose-500/10"
                  }`}
                >
                  <div className="flex justify-between font-bold">
                    <span className="text-slate-900 dark:text-white">{log.member_name}</span>
                    <span>
                      {log.type === "appreciation"
                        ? `+${log.points}`
                        : log.type === "demerit"
                          ? `-${log.points} dem.`
                          : "Warning"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                    {log.reason}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card card-glow-sky rounded-3xl p-6 lg:col-span-7">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Accountability Standing &amp; Proportionality Policy
              </h2>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ACCOUNTABILITY_RULES.map((rule) => (
                <div
                  key={rule.title}
                  className="card-glow card-glow-sky rounded-2xl border bg-white/55 p-3.5 dark:bg-white/[0.03]"
                >
                  <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {rule.title}
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {rule.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Volunteering Modal */}
      <AnimatePresence>
        {volOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-md"
            onClick={() => setVolOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card relative w-full max-w-md rounded-3xl p-6"
            >
              <button
                type="button"
                onClick={() => setVolOpen(false)}
                className="absolute right-4 top-4 rounded-full p-1.5 text-slate-500 hover:bg-white/10 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
              {volDone ? (
                <div className="py-4 text-center">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="mt-2 text-lg font-extrabold text-slate-900 dark:text-white">
                    Inquiry Saved ({volDone})
                  </h3>
                  <a
                    href="https://wa.me/918383848516?text=Hi%20InteractUp!%20I%20want%20to%20volunteer%20with%20the%20National%20Core%20Committee."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-300"
                  >
                    Continue on WhatsApp (+91 83838 48516) <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ) : (
                <>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Confirm Volunteering Inquiry
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Submit here and optionally continue on WhatsApp (+91 83838 48516) to join the National Core Committee.
                  </p>
                  <form onSubmit={handleVolunteer} className="mt-4 space-y-3">
                    <input
                      type="text"
                      required
                      value={memberName}
                      onChange={(e) => setMemberName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                    />
                    <input
                      type="email"
                      required
                      value={volEmail}
                      onChange={(e) => setVolEmail(e.target.value)}
                      placeholder="Email"
                      className="w-full rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                    />
                    <input
                      type="text"
                      value={volOrg}
                      onChange={(e) => setVolOrg(e.target.value)}
                      placeholder="College / Organization"
                      className="w-full rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                    />
                    <textarea
                      rows={2}
                      value={volMsg}
                      onChange={(e) => setVolMsg(e.target.value)}
                      placeholder="Which department excites you?"
                      className="w-full resize-none rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 py-2.5 text-xs font-bold text-slate-950 cursor-pointer"
                    >
                      Submit Inquiry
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
