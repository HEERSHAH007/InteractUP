"use client";

import {
  AlertCircle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Compass,
  ExternalLink,
  Loader2,
  MapPin,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useMascot } from "@/components/MascotContext";
import { useAuth } from "@/context/AuthContext";
import { emitAppNotification } from "@/context/NotificationContext";
import { submitImmersionProposal } from "@/lib/ecosystemApi";
import {
  IMMERSION_FORMATS,
  IMMERSION_INCLUSIONS,
  IMMERSION_LANDMARKS,
  IMMERSION_MIND_GAMES,
  IMMERSION_OUTCOMES,
  IMMERSION_STAGES,
} from "@/lib/ecosystemData";

const TIER_RATES = {
  standard: { label: "Standard (₹3,000/day)", rate: 3000 },
  deluxe: { label: "Deluxe Hotel (₹4,200/day)", rate: 4200 },
  executive: { label: "Executive + Industry Visits (₹5,600/day)", rate: 5600 },
} as const;

export default function ImmersionPage() {
  const { setAction } = useMascot();
  const { user, requireAuth } = useAuth();

  // Budget estimator
  const [days, setDays] = useState(3);
  const [students, setStudents] = useState(40);
  const [tier, setTier] = useState<keyof typeof TIER_RATES>("standard");

  // Proposal form
  const [institution, setInstitution] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [proposalId, setProposalId] = useState<string | null>(null);

  useEffect(() => {
    setAction("pointing");
  }, [setAction]);

  useEffect(() => {
    if (user) {
      setContactName((prev) => prev || user.full_name);
      setEmail((prev) => prev || user.email);
    }
  }, [user]);

  const rate = TIER_RATES[tier].rate;
  const perStudent = rate * days;
  const estimatedTotal = perStudent * Math.max(20, students);

  const handleProposal = async (e: FormEvent) => {
    e.preventDefault();
    if (!requireAuth("request a University Immersion proposal")) return;
    setBusy(true);
    setErr(null);
    setProposalId(null);
    try {
      const res = await submitImmersionProposal({
        institution: institution.trim(),
        contact_name: contactName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        days,
        students: Math.max(20, students),
        tier,
        notes: notes.trim() || undefined,
      });
      setProposalId(res.proposal.proposal_id);
      setAction("celebrate");
      emitAppNotification({
        title: "Immersion proposal requested",
        message: `Saved for ${institution.trim()} (${res.proposal.proposal_id}).`,
        type: "immersion",
        href: "/profile?tab=activity",
      });
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Could not submit proposal request.");
    } finally {
      setBusy(false);
    }
  };

  const whatsappText = encodeURIComponent(
    `Hi InteractUp! Requesting a University Immersion Proposal (New Delhi Edition) for ${institution || "our institution"}: ${students} students, ${days} days, est. ₹${estimatedTotal.toLocaleString("en-IN")}.`
  );

  return (
    <div className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="pointer-events-auto space-y-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-cyan-300">
              <MapPin className="h-3.5 w-3.5" />
              University Immersion Program · New Delhi Edition
            </div>
            <h1 className="mt-2.5 text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
              Where Academic Theory Meets{" "}
              <span className="text-neon-gradient">Real-World Execution.</span>
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Customizable 2–7 day cohorts (20+ students) in New Delhi—combining live market challenges, strategic mind games, and structured behavioural observation starting from ₹3,000 / student / day.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white/75 px-4 py-2 text-xs font-semibold text-slate-800 dark:border-white/15 dark:bg-white/[0.04] dark:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Arena
          </Link>
        </header>

        {/* Quick Specs */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Duration", "2–7 Days (Flexible)"],
            ["Cohort Size", "20+ Students"],
            ["Location", "New Delhi"],
            ["Starting From", "₹3,000 / student / day"],
          ].map(([k, v]) => (
            <div key={k} className="glass-card card-glow-cyan rounded-2xl p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 dark:text-cyan-300">
                {k}
              </p>
              <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">{v}</p>
            </div>
          ))}
        </section>

        {/* 4-Stage Experiential Learning Cycle */}
        <section>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            4-Stage Experiential Learning Cycle
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {IMMERSION_STAGES.map((st) => (
              <div key={st.step} className="glass-card card-glow-indigo rounded-2xl p-5">
                <span className="font-mono text-xs font-extrabold text-cyan-500 dark:text-cyan-300">
                  STAGE {st.step}
                </span>
                <h3 className="mt-2 text-base font-extrabold text-slate-900 dark:text-white">
                  {st.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {st.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Core Formats */}
        <section>
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-cyan-500 dark:text-cyan-300" />
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              High-Accountability Stages &amp; Mind Games
            </h2>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {IMMERSION_FORMATS.map((f) => (
              <div key={f.title} className="glass-card card-glow-violet rounded-2xl p-5">
                <Sparkles className="h-4 w-4 text-indigo-500 dark:text-cyan-300" />
                <h3 className="mt-2 text-sm font-extrabold text-slate-900 dark:text-white">
                  {f.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 10 Curated Mind Games & Applied Arenas */}
        <section>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Curated Mind Games &amp; Applied Arenas (10)
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {IMMERSION_MIND_GAMES.map((g) => (
              <div key={g.num} className="glass-card card-glow-amber rounded-2xl p-4">
                <span className="font-mono text-[10px] font-bold text-cyan-500 dark:text-cyan-300">
                  {g.num}
                </span>
                <h3 className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                  {g.title}
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                  {g.focus}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 12 Delhi Sightseeing & Iconic Landmarks */}
        <section>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Delhi Sightseeing &amp; Iconic Landmarks (12)
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Tailored to your cohort&apos;s academic focus and total immersion days.{" "}
            <span className="italic text-slate-500 dark:text-slate-400">
              (No standalone landmark photographs were included in the source research archive.)
            </span>
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {IMMERSION_LANDMARKS.map((lm) => (
              <div key={lm.title} className="glass-card card-glow-emerald rounded-2xl p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 dark:text-cyan-300">
                  {lm.tag}
                </span>
                <h3 className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                  {lm.title}
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {lm.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* All-Inclusive Coverage & Learning Outcomes */}
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="glass-card rounded-3xl p-6">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              All-Inclusive Programme Coverage
            </h2>
            <ul className="mt-3 space-y-2 text-xs text-slate-700 dark:text-slate-200">
              {IMMERSION_INCLUSIONS.map((inc) => (
                <li key={inc} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-500 dark:text-cyan-300" />
                  <span>{inc}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="glass-card rounded-3xl p-6">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Institutional &amp; Student Learning Outcomes
            </h2>
            <ul className="mt-3 space-y-2 text-xs text-slate-700 dark:text-slate-200">
              {IMMERSION_OUTCOMES.map((out, i) => (
                <li key={out} className="flex items-start gap-2">
                  <span className="font-mono text-[10px] font-bold text-indigo-500 dark:text-cyan-300">
                    {String(i + 1).padStart(2, "0")}.
                  </span>
                  <span>{out}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Cohort Budget Estimator + Request Proposal */}
        <section className="grid grid-cols-1 gap-6 pb-6 lg:grid-cols-12">
          <div className="glass-card card-glow-cyan rounded-3xl p-6 lg:col-span-6">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-400/15 px-3 py-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
              <Calculator className="h-3.5 w-3.5" />
              Cohort Budget Estimator
            </div>
            <h2 className="mt-2.5 text-xl font-extrabold text-slate-900 dark:text-white">
              Estimate Your Immersion Quote
            </h2>

            <div className="mt-5 space-y-4">
              <div>
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-700 dark:text-slate-200">Programme Duration</span>
                  <span className="text-cyan-600 dark:text-cyan-300">{days} Days</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={7}
                  value={days}
                  onChange={(e) => setDays(Number(e.target.value))}
                  className="mt-2 w-full accent-cyan-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-700 dark:text-slate-200">Cohort Size (20+ students)</span>
                  <span className="text-cyan-600 dark:text-cyan-300">{students} Students</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={200}
                  step={5}
                  value={students}
                  onChange={(e) => setStudents(Number(e.target.value))}
                  className="mt-2 w-full accent-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Accommodation &amp; Exposure Tier
                </label>
                <select
                  value={tier}
                  onChange={(e) => setTier(e.target.value as keyof typeof TIER_RATES)}
                  className="w-full rounded-xl border border-slate-300 bg-white/90 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-white"
                >
                  {Object.entries(TIER_RATES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-2xl border border-cyan-400/30 bg-cyan-500/10 p-4">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Estimated Total
                    </p>
                    <p className="mt-0.5 text-3xl font-extrabold text-slate-900 dark:text-white">
                      ₹{estimatedTotal.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <p className="text-right text-xs text-indigo-700 dark:text-cyan-200">
                    ₹{perStudent.toLocaleString("en-IN")} / student
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Request University Proposal */}
          <div className="glass-card card-glow-indigo rounded-3xl p-6 lg:col-span-6">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Request University Proposal
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Submit your customized estimate with optional WhatsApp handoff.
            </p>
            {proposalId && (
              <div className="mt-3 space-y-2 rounded-xl bg-emerald-500/15 p-3 text-xs text-emerald-700 dark:text-emerald-200">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    Proposal saved! ID: <strong>{proposalId}</strong>
                  </span>
                </div>
                <a
                  href={`https://wa.me/918383848516?text=${whatsappText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold underline"
                >
                  Open WhatsApp handoff <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
            {err && (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {err}
              </div>
            )}
            <form onSubmit={handleProposal} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="University / College Name"
                className="w-full rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Faculty / Coordinator Name"
                  className="rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Official Email"
                  className="rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                />
              </div>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone / WhatsApp (optional)"
                className="w-full rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Department focus, preferred dates, or industry visit goals…"
                className="w-full resize-none rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 py-2.5 text-xs font-bold text-slate-950 cursor-pointer"
                >
                  {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Request Proposal
                </button>
                <a
                  href={`https://wa.me/918383848516?text=${whatsappText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                >
                  WhatsApp <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
