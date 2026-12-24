"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useMascot } from "@/components/MascotContext";
import { useAuth } from "@/context/AuthContext";
import { emitAppNotification } from "@/context/NotificationContext";
import {
  applyForProject,
  fetchProjects,
  type ProjectApplicationResponse,
  type ProjectItem,
} from "@/lib/api";
import { LIVE_PROJECT_TRACKS } from "@/lib/ecosystemData";

export default function ProjectsPage() {
  const { setAction } = useMascot();
  const { user, requireAuth } = useAuth();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiLive, setApiLive] = useState<boolean | null>(null);

  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [college, setCollege] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState("2nd Year");
  const [experience, setExperience] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ProjectApplicationResponse | null>(null);

  const refreshProjects = useCallback(async () => {
    const res = await fetchProjects();
    setProjects(res.data.projects);
    setApiLive(res.live);
    setLoading(false);
  }, []);

  useEffect(() => {
    setAction("thinking");
    void refreshProjects();
  }, [setAction, refreshProjects]);

  const openModal = (p: ProjectItem) => {
    if (!requireAuth(`apply for ${p.title}`)) return;
    setSelectedProject(p);
    setName(user?.full_name ?? "");
    setEmail(user?.email ?? "");
    setCollege("");
    setYearOfStudy("2nd Year");
    setExperience("");
    setPortfolioUrl("");
    setError(null);
    setConfirmation(null);
  };

  const closeModal = () => {
    setSelectedProject(null);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    setSubmitting(true);
    setError(null);

    try {
      const resp = await applyForProject({
        project_id: selectedProject.id,
        name: name.trim(),
        email: email.trim(),
        college: college.trim(),
        year_of_study: yearOfStudy.trim() || undefined,
        experience: experience.trim() || undefined,
        portfolio_url: portfolioUrl.trim() || undefined,
      });
      setConfirmation(resp);
      setProjects((prev) =>
        prev.map((p) =>
          p.id === selectedProject.id
            ? { ...p, applicant_count: resp.applicant_count }
            : p
        )
      );
      setAction("celebrate");
      emitAppNotification({
        title: `Applied to ${selectedProject.title}`,
        message: `Application ${resp.application.application_id} submitted successfully.`,
        type: "project",
        href: "/profile?tab=activity",
      });
      void refreshProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit application.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="pointer-events-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-700 dark:text-cyan-300">
              <Briefcase className="h-3.5 w-3.5" />
              Live Industry Sprints · Paid Projects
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
              Live Paid Projects
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Apply to real corporate audits, campus activations, and market research sprints.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/launchpad"
              className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-500/10 px-4 py-2 text-xs font-bold text-indigo-700 dark:text-cyan-200"
            >
              Startup Launchpad &amp; Mind Nutrients →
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
            Loading live projects…
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {projects.map((p) => (
              <article
                key={p.id}
                className="glass-card card-glow-sky flex flex-col justify-between rounded-3xl p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-cyan-300">
                        {p.partner}
                      </p>
                      <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                        {p.title}
                      </h2>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        p.status.toLowerCase().includes("fast")
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {p.summary}
                  </p>

                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {p.tags.map((tag) => (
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
                      <Clock className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-300" />
                      {p.duration}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-cyan-500 dark:text-cyan-300" />
                      <strong className="text-slate-900 dark:text-white">
                        {p.applicant_count}
                      </strong>{" "}
                      applicants
                    </span>
                    <span className="col-span-2 inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-sky-500 dark:text-sky-300" />
                      {p.location}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-200/70 pt-4 dark:border-white/10">
                  <div>
                    <p className="text-sm font-extrabold text-indigo-600 dark:text-cyan-300">
                      {p.stipend}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {p.stipend_type}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openModal(p)}
                    className="shrink-0 rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-cyan-400 px-5 py-2 text-xs font-bold text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.3)] transition hover:brightness-110 cursor-pointer"
                  >
                    Apply Now
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Pan-India Live Project Tracks */}
        <section className="mt-10">
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Past &amp; Active Live Project Tracks
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Multidisciplinary student cohorts executing structured on-ground assignments across 45+ Indian cities.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {LIVE_PROJECT_TRACKS.map((tr) => (
              <div key={tr.title} className="glass-card card-glow-sky rounded-2xl p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 dark:text-cyan-300">
                  {tr.status}
                </span>
                <h3 className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                  {tr.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {tr.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Application Modal */}
      <AnimatePresence>
        {selectedProject && (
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
                aria-label="Close application modal"
              >
                <X className="h-4 w-4" />
              </button>

              {confirmation ? (
                <div className="py-4 text-center">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
                    Application Submitted!
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                    {confirmation.message}
                  </p>
                  <div className="mt-4 rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-3.5 text-left text-xs text-slate-700 dark:text-cyan-100">
                    <p>
                      <strong>Application ID:</strong>{" "}
                      {confirmation.application.application_id}
                    </p>
                    <p className="mt-1">
                      <strong>Applicants now:</strong> {confirmation.applicant_count}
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
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-600 dark:text-cyan-300">
                    Project Application
                  </p>
                  <h3 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                    {selectedProject.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {selectedProject.stipend} · {selectedProject.duration}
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
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                          College
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={college}
                          onChange={(e) => setCollege(e.target.value)}
                          placeholder="SRCC, DTU…"
                          className="w-full rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                          Year of Study
                        </label>
                        <select
                          value={yearOfStudy}
                          onChange={(e) => setYearOfStudy(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 bg-white/90 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-slate-900 dark:text-white dark:focus:border-cyan-400"
                        >
                          <option value="1st Year">1st Year</option>
                          <option value="2nd Year">2nd Year</option>
                          <option value="3rd Year">3rd Year</option>
                          <option value="4th Year">4th Year</option>
                          <option value="Postgraduate">Postgraduate</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Relevant Experience (optional)
                      </label>
                      <textarea
                        rows={2}
                        value={experience}
                        onChange={(e) => setExperience(e.target.value)}
                        placeholder="Campus clubs, audits, sales, or research work…"
                        className="w-full resize-none rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Portfolio / LinkedIn URL (optional)
                      </label>
                      <input
                        type="url"
                        value={portfolioUrl}
                        onChange={(e) => setPortfolioUrl(e.target.value)}
                        placeholder="https://linkedin.com/in/..."
                        className="w-full rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-cyan-400 py-2.5 text-sm font-bold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.3)] transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      {submitting ? "Submitting…" : "Submit Application"}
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
