"use client";

import {
  AlertCircle,
  ArrowLeft,
  BrainCircuit,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Rocket,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useMascot } from "@/components/MascotContext";
import { useAuth } from "@/context/AuthContext";
import { emitAppNotification } from "@/context/NotificationContext";
import {
  applyMindNutrients,
  fetchCoFounderMatches,
  submitCoFounderMatch,
  type CoFounderMatch,
} from "@/lib/ecosystemApi";

export default function LaunchpadPage() {
  const { setAction } = useMascot();
  const { user, requireAuth } = useAuth();
  const [matches, setMatches] = useState<CoFounderMatch[]>([]);
  const [loading, setLoading] = useState(true);

  // Co-founder form
  const [cfName, setCfName] = useState("");
  const [cfEmail, setCfEmail] = useState("");
  const [ideaTitle, setIdeaTitle] = useState("");
  const [ideaSummary, setIdeaSummary] = useState("");
  const [skillsHave, setSkillsHave] = useState("");
  const [skillsNeeded, setSkillsNeeded] = useState("");
  const [stage, setStage] = useState("MVP Testing");
  const [cfBusy, setCfBusy] = useState(false);
  const [cfDone, setCfDone] = useState<string | null>(null);
  const [cfErr, setCfErr] = useState<string | null>(null);

  // Mind Nutrients form
  const [mnName, setMnName] = useState("");
  const [mnEmail, setMnEmail] = useState("");
  const [mnCollege, setMnCollege] = useState("");
  const [mnDomain, setMnDomain] = useState("AI Workflows & Tools");
  const [teachTopic, setTeachTopic] = useState("");
  const [whyJoin, setWhyJoin] = useState("");
  const [mnBusy, setMnBusy] = useState(false);
  const [mnDone, setMnDone] = useState<string | null>(null);
  const [mnErr, setMnErr] = useState<string | null>(null);

  const loadMatches = useCallback(async () => {
    try {
      const res = await fetchCoFounderMatches();
      setMatches(res.matches);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setAction("thinking");
    void loadMatches();
  }, [setAction, loadMatches]);

  useEffect(() => {
    if (user) {
      setCfName((prev) => prev || user.full_name);
      setCfEmail((prev) => prev || user.email);
      setMnName((prev) => prev || user.full_name);
      setMnEmail((prev) => prev || user.email);
    }
  }, [user]);

  const handleCoFounderSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!requireAuth("publish a Co-Founder Matching brief")) return;
    setCfBusy(true);
    setCfErr(null);
    setCfDone(null);
    try {
      const res = await submitCoFounderMatch({
        name: cfName.trim(),
        email: cfEmail.trim(),
        idea_title: ideaTitle.trim(),
        idea_summary: ideaSummary.trim(),
        skills_have: skillsHave.trim(),
        skills_needed: skillsNeeded.trim(),
        stage,
      });
      setCfDone(res.match.match_id);
      setIdeaTitle("");
      setIdeaSummary("");
      setSkillsHave("");
      setSkillsNeeded("");
      setAction("celebrate");
      emitAppNotification({
        title: "Co-Founder brief published",
        message: `"${ideaTitle.trim()}" is now live on the matching board.`,
        type: "launchpad",
        href: "/profile?tab=activity",
      });
      void loadMatches();
    } catch (err) {
      setCfErr(err instanceof Error ? err.message : "Could not submit startup brief.");
    } finally {
      setCfBusy(false);
    }
  };

  const handleMnSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!requireAuth("apply to the Mind Nutrients circle")) return;
    setMnBusy(true);
    setMnErr(null);
    setMnDone(null);
    try {
      const res = await applyMindNutrients({
        name: mnName.trim(),
        email: mnEmail.trim(),
        college: mnCollege.trim(),
        domain: mnDomain,
        teach_topic: teachTopic.trim(),
        why_join: whyJoin.trim() || undefined,
      });
      setMnDone(res.application.application_id);
      setTeachTopic("");
      setWhyJoin("");
      setAction("celebrate");
      emitAppNotification({
        title: "Mind Nutrients application sent",
        message: `Application ${res.application.application_id} queued for shortlist review.`,
        type: "launchpad",
        href: "/profile?tab=activity",
      });
    } catch (err) {
      setMnErr(err instanceof Error ? err.message : "Could not submit application.");
    } finally {
      setMnBusy(false);
    }
  };

  return (
    <div className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="pointer-events-auto space-y-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-cyan-400/15 px-3 py-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
              <Rocket className="h-3.5 w-3.5" />
              Startup Launchpad &amp; Mind Nutrients
            </div>
            <h1 className="mt-2.5 text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
              Build Ventures &amp; <span className="text-neon-gradient">Peer-Teach Hard Skills</span>
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Zero transactional card-swapping — real weekly check-ins, MVP testing, co-founder matchmaking, and invite-only 10-minute peer teaching cohorts.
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

        {/* Pillars */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              icon: Lightbulb,
              title: "MVP Testing",
              desc: "Launch a functional mockup to the InteractUp community for candid first-user diagnostics.",
            },
            {
              icon: Users,
              title: "Co-Founder Matchmaking",
              desc: "Connect with peers across engineering, medicine, law, design, and business complementing your strengths.",
            },
            {
              icon: Rocket,
              title: "Venture Pitching",
              desc: "Share outlines and pitch decks inside safe weekend showcases and founder check-in sessions.",
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="glass-card card-glow-emerald rounded-2xl p-5">
              <Icon className="h-5 w-5 text-cyan-500 dark:text-cyan-300" />
              <h2 className="mt-2.5 text-base font-extrabold text-slate-900 dark:text-white">
                {title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {desc}
              </p>
            </div>
          ))}
        </section>

        {/* Co-Founder Matching Portal */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="glass-card card-glow-emerald rounded-3xl p-6 lg:col-span-5">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Co-Founder Matching Portal
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Submit your startup idea and skills needed to appear on the live builder board.
            </p>
            {cfDone && (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Published! Match ID: <strong>{cfDone}</strong>
              </div>
            )}
            {cfErr && (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {cfErr}
              </div>
            )}
            <form onSubmit={handleCoFounderSubmit} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={cfName}
                  onChange={(e) => setCfName(e.target.value)}
                  placeholder="Your Name"
                  className="rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                />
                <input
                  type="email"
                  required
                  value={cfEmail}
                  onChange={(e) => setCfEmail(e.target.value)}
                  placeholder="Email"
                  className="rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                />
              </div>
              <input
                type="text"
                required
                value={ideaTitle}
                onChange={(e) => setIdeaTitle(e.target.value)}
                placeholder="Startup Idea Title"
                className="w-full rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
              <textarea
                rows={3}
                required
                minLength={10}
                value={ideaSummary}
                onChange={(e) => setIdeaSummary(e.target.value)}
                placeholder="Short outline of the problem & solution…"
                className="w-full resize-none rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={skillsHave}
                  onChange={(e) => setSkillsHave(e.target.value)}
                  placeholder="Skills you bring"
                  className="rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                />
                <input
                  type="text"
                  required
                  value={skillsNeeded}
                  onChange={(e) => setSkillsNeeded(e.target.value)}
                  placeholder="Skills you need"
                  className="rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                />
              </div>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white/90 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-white"
              >
                <option value="Idea Validation">Idea Validation</option>
                <option value="MVP Testing">MVP Testing</option>
                <option value="Early Traction">Early Traction</option>
                <option value="Pitch Ready">Pitch Ready</option>
              </select>
              <button
                type="submit"
                disabled={cfBusy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 py-2.5 text-xs font-bold text-slate-950 cursor-pointer"
              >
                {cfBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Post Startup Brief
              </button>
            </form>
          </div>

          <div className="glass-card card-glow-sky rounded-3xl p-6 lg:col-span-7">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Active Startup Briefs ({matches.length})
            </h2>
            {loading ? (
              <p className="mt-4 text-xs text-slate-500">Loading matching board…</p>
            ) : (
              <div className="mt-4 space-y-3">
                {matches.map((m) => (
                  <article
                    key={m.match_id}
                    className="card-glow card-glow-sky rounded-2xl border bg-white/55 p-4 dark:bg-white/[0.03]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {m.idea_title}
                      </h3>
                      <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-cyan-400/15 dark:text-cyan-200">
                        {m.stage}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {m.idea_summary}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-600 dark:text-slate-400">
                      <span>
                        <strong className="text-slate-900 dark:text-white">By:</strong> {m.name}
                      </span>
                      <span>
                        <strong className="text-slate-900 dark:text-white">Has:</strong> {m.skills_have}
                      </span>
                      <span className="text-cyan-700 dark:text-cyan-300">
                        <strong>Needs:</strong> {m.skills_needed}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Mind Nutrients */}
        <section className="glass-card card-glow-violet grid grid-cols-1 gap-6 rounded-3xl p-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-cyan-300">
              <BrainCircuit className="h-3.5 w-3.5" />
              Mind Nutrients · Invite-Only Circle
            </div>
            <h2 className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
              How Mind Nutrients Operates
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Every week, groups of <strong>6–7 student builders</strong> pick complex modern topics (AI workflows, policy &amp; law, healthcare/tech systems, strategy, valuation) to study independently and then <strong>teach in 10 minutes</strong>.
            </p>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              To preserve high-quality sharing, batches are strictly invite-only. Apply below to secure your weekend active showcase invitation badge.
            </p>
          </div>

          <div className="lg:col-span-6">
            {mnDone && (
              <div className="mb-3 flex items-center gap-2 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Application received! ID: <strong>{mnDone}</strong>
              </div>
            )}
            {mnErr && (
              <div className="mb-3 flex items-center gap-2 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {mnErr}
              </div>
            )}
            <form onSubmit={handleMnSubmit} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={mnName}
                  onChange={(e) => setMnName(e.target.value)}
                  placeholder="Full Name"
                  className="rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                />
                <input
                  type="email"
                  required
                  value={mnEmail}
                  onChange={(e) => setMnEmail(e.target.value)}
                  placeholder="Email Address"
                  className="rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={mnCollege}
                  onChange={(e) => setMnCollege(e.target.value)}
                  placeholder="College / Organization"
                  className="rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                />
                <select
                  value={mnDomain}
                  onChange={(e) => setMnDomain(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white/90 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-white"
                >
                  <option value="AI Workflows & Tools">AI Workflows &amp; Tools</option>
                  <option value="Financial Valuation">Financial Valuation</option>
                  <option value="Business Strategy">Business Strategy</option>
                  <option value="Policy, Law & Governance">Policy, Law &amp; Governance</option>
                  <option value="Healthcare & Tech Systems">Healthcare &amp; Tech Systems</option>
                </select>
              </div>
              <input
                type="text"
                required
                minLength={4}
                value={teachTopic}
                onChange={(e) => setTeachTopic(e.target.value)}
                placeholder="10-minute topic you want to teach first…"
                className="w-full rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
              <textarea
                rows={2}
                value={whyJoin}
                onChange={(e) => setWhyJoin(e.target.value)}
                placeholder="Why this circle? (optional)"
                className="w-full resize-none rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
              <button
                type="submit"
                disabled={mnBusy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 py-2.5 text-xs font-bold text-slate-950 cursor-pointer"
              >
                {mnBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Apply to Invite-Only Circle
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
