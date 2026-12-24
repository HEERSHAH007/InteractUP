"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Handshake,
  Layers,
  Loader2,
  Megaphone,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMascot } from "@/components/MascotContext";
import { useAuth } from "@/context/AuthContext";
import { emitAppNotification } from "@/context/NotificationContext";
import { submitCollaboration } from "@/lib/ecosystemApi";
import {
  ANNOUNCEMENTS,
  BRANDING_ASSETS,
  CENTRALIZED_PORTAL_FORMS,
  CORE_PATHWAYS,
  EXPERIENCE_GALLERY,
  IMPACT_HIGHLIGHTS,
  INITIATIVES,
  OFFICIAL_FAQS,
  PARTNER_COLLEGE_BENEFITS,
  type GalleryItem,
} from "@/lib/ecosystemData";

const CATEGORY_FILTERS = [
  "All",
  "Speaking",
  "Career & Audits",
  "Startups & Strategy",
  "Community & Global",
] as const;

const GALLERY_FILTERS = [
  "All",
  "Leader Talks",
  "Debates & Battles",
  "Workshops & Meetups",
] as const;

export default function EcosystemPage() {
  const { setAction } = useMascot();
  const { user, requireAuth } = useAuth();
  const [activeCat, setActiveCat] = useState<(typeof CATEGORY_FILTERS)[number]>("All");
  const [galleryCat, setGalleryCat] = useState<(typeof GALLERY_FILTERS)[number]>("All");
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // 3-question quiz state
  const [profile, setProfile] = useState<"students" | "professionals" | "startups">("students");
  const [priority, setPriority] = useState<"speaking" | "projects" | "startups">("speaking");
  const [commitment, setCommitment] = useState<"light" | "steady" | "intense">("steady");

  // Viral LinkedIn Portfolio Builder
  const [liName, setLiName] = useState("");
  const [liStreak, setLiStreak] = useState("7");
  const [liWin, setLiWin] = useState("completed a live Turncoat Debate & Mystery Audit cohort");
  const [copied, setCopied] = useState(false);

  // Collaboration modal
  const [collabOpen, setCollabOpen] = useState(false);
  const [collabType, setCollabType] = useState<
    "college_chapter" | "corporate" | "university" | "volunteering"
  >("college_chapter");
  const [collabOrg, setCollabOrg] = useState("");
  const [collabName, setCollabName] = useState("");
  const [collabEmail, setCollabEmail] = useState("");
  const [collabPhone, setCollabPhone] = useState("");
  const [collabMsg, setCollabMsg] = useState("");
  const [collabBusy, setCollabBusy] = useState(false);
  const [collabErr, setCollabErr] = useState<string | null>(null);
  const [collabDone, setCollabDone] = useState<string | null>(null);

  useEffect(() => {
    setAction("pointing");
  }, [setAction]);

  useEffect(() => {
    if (user?.full_name) setLiName((prev) => prev || user.full_name);
  }, [user]);

  const filteredInitiatives = useMemo(
    () =>
      activeCat === "All"
        ? INITIATIVES
        : INITIATIVES.filter((item) => item.category === activeCat),
    [activeCat]
  );

  const filteredGallery = useMemo(
    () =>
      galleryCat === "All"
        ? EXPERIENCE_GALLERY
        : EXPERIENCE_GALLERY.filter((item) => item.category === galleryCat),
    [galleryCat]
  );

  const matchedInitiatives = useMemo(() => {
    const scored = INITIATIVES.map((item) => {
      let score = 0;
      if (item.audience.includes(profile)) score += 2;
      if (priority === "speaking" && item.category === "Speaking") score += 3;
      if (priority === "projects" && item.category === "Career & Audits") score += 3;
      if (priority === "startups" && item.category === "Startups & Strategy") score += 3;
      if (commitment === "intense" && (item.id === "live-projects" || item.id === "mind-nutrients")) score += 2;
      if (commitment === "light" && item.id === "fluency-sessions") score += 2;
      return { item, score };
    });
    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((s) => s.item);
  }, [profile, priority, commitment]);

  const linkedInPost = useMemo(() => {
    const author = liName.trim() || "A student builder";
    return `🚀 Milestone unlocked on InteractUp!

Over the past ${liStreak || "7"} sessions, I pushed past stage hesitation and ${liWin.trim()}.

What made the difference?
• Practicing live inside the 30-Second Speaker Booth & Turncoat debates
• Getting honest pace, filler-word, and composure feedback
• Learning alongside 6,000+ ambitious peers across 45+ campuses

You don't have to be great to start — but you have to start to be great.

— ${author}
#InteractUp #PublicSpeaking #Leadership #StudentBuilders #PersonalBranding`;
  }, [liName, liStreak, liWin]);

  const handleCopyPost = async () => {
    try {
      await navigator.clipboard.writeText(linkedInPost);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const openCollab = (type: typeof collabType) => {
    if (!requireAuth("submit a collaboration or chapter inquiry")) return;
    setCollabType(type);
    setCollabName(user?.full_name ?? "");
    setCollabEmail(user?.email ?? "");
    setCollabOrg("");
    setCollabPhone("");
    setCollabMsg("");
    setCollabErr(null);
    setCollabDone(null);
    setCollabOpen(true);
  };

  const submitCollab = async (e: FormEvent) => {
    e.preventDefault();
    setCollabBusy(true);
    setCollabErr(null);
    try {
      const res = await submitCollaboration({
        inquiry_type: collabType,
        organization: collabOrg.trim(),
        name: collabName.trim(),
        email: collabEmail.trim(),
        phone: collabPhone.trim() || undefined,
        message: collabMsg.trim() || undefined,
      });
      setCollabDone(res.inquiry.inquiry_id);
      setAction("celebrate");
      emitAppNotification({
        title: "Collaboration inquiry sent",
        message: `Saved for ${collabOrg.trim()} (${res.inquiry.inquiry_id}).`,
        type: "campus",
        href: "/ecosystem",
      });
    } catch (err) {
      setCollabErr(err instanceof Error ? err.message : "Could not submit inquiry.");
    } finally {
      setCollabBusy(false);
    }
  };

  return (
    <div className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="pointer-events-auto space-y-12">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-cyan-300">
              <Layers className="h-3.5 w-3.5" />
              Everything Under One Roof · 13 Initiatives
            </div>
            <h1 className="mt-2.5 text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
              The Complete <span className="text-neon-gradient">InteractUp Ecosystem</span>
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Three dedicated pathways and 13 student, professional, and founder initiatives built to conquer stage fear and accelerate real execution.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white/75 px-4 py-2 text-xs font-semibold text-slate-800 backdrop-blur-md dark:border-white/15 dark:bg-white/[0.04] dark:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Arena
          </Link>
        </header>

        {/* 3 Core Pathways */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {CORE_PATHWAYS.map((p) => (
            <article key={p.id} className="glass-card card-glow-indigo flex flex-col justify-between rounded-3xl p-6">
              <div>
                <div className={`inline-flex rounded-full bg-gradient-to-r ${p.accent} px-3 py-1 text-[11px] font-extrabold text-slate-950`}>
                  {p.title}
                </div>
                <h2 className="mt-3 text-lg font-extrabold text-slate-900 dark:text-white">
                  {p.tagline}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {p.summary}
                </p>
                <ul className="mt-4 space-y-2 text-xs text-slate-700 dark:text-slate-200">
                  {p.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-500 dark:text-cyan-300" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={p.ctaHref}
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:underline dark:text-cyan-300"
              >
                {p.ctaLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </article>
          ))}
        </section>

        {/* 13 Initiatives */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              All 13 InteractUp Initiatives
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_FILTERS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCat(cat)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    activeCat === cat
                      ? "bg-gradient-to-r from-indigo-500 to-cyan-400 text-slate-950"
                      : "border border-slate-300/80 bg-white/70 text-slate-700 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-300"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredInitiatives.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="glass-card card-glow-cyan group flex flex-col overflow-hidden rounded-2xl hover:-translate-y-0.5"
              >
                <div className="relative aspect-[560/316] w-full overflow-hidden bg-slate-900">
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <span className="absolute right-2.5 top-2.5 rounded-full bg-slate-950/80 px-2.5 py-0.5 text-[10px] font-bold text-cyan-200 backdrop-blur-md">
                    {item.badge}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 dark:text-cyan-300">
                      {item.category}
                    </span>
                    <h3 className="mt-1 text-base font-extrabold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-cyan-300">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.description}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-cyan-300">
                    Explore <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Find Your Perfect Circle Quiz + LinkedIn Portfolio Builder */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="glass-card card-glow-violet rounded-3xl p-6">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-400/15 px-3 py-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Find Your Perfect Circle
            </div>
            <h2 className="mt-2.5 text-xl font-extrabold text-slate-900 dark:text-white">
              3-Question Upskilling Diagnostic
            </h2>

            <div className="mt-4 space-y-4 text-xs">
              <div>
                <p className="mb-1.5 font-bold text-slate-800 dark:text-slate-200">
                  1. What is your current profile?
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    ["students", "Student"],
                    ["professionals", "Working Professional"],
                    ["startups", "Founder / Builder"],
                  ].map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setProfile(val as typeof profile)}
                      className={`rounded-full px-3 py-1.5 font-semibold cursor-pointer ${
                        profile === val
                          ? "bg-indigo-500 text-white"
                          : "border border-slate-300 dark:border-white/15 dark:text-slate-300"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 font-bold text-slate-800 dark:text-slate-200">
                  2. Highest upskilling priority?
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    ["speaking", "Public Speaking & Fluency"],
                    ["projects", "Paid Projects & Career"],
                    ["startups", "Startups & Hard Skills"],
                  ].map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setPriority(val as typeof priority)}
                      className={`rounded-full px-3 py-1.5 font-semibold cursor-pointer ${
                        priority === val
                          ? "bg-cyan-400 text-slate-950"
                          : "border border-slate-300 dark:border-white/15 dark:text-slate-300"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 font-bold text-slate-800 dark:text-slate-200">
                  3. Weekly commitment capability?
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    ["light", "1–2 hrs / week"],
                    ["steady", "3–5 hrs / week"],
                    ["intense", "6+ hrs / week"],
                  ].map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCommitment(val as typeof commitment)}
                      className={`rounded-full px-3 py-1.5 font-semibold cursor-pointer ${
                        commitment === val
                          ? "bg-gradient-to-r from-indigo-500 to-cyan-400 text-slate-950"
                          : "border border-slate-300 dark:border-white/15 dark:text-slate-300"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-300">
                Your Curated Initiatives Match
              </p>
              <div className="mt-2 space-y-2">
                {matchedInitiatives.map((m) => (
                  <Link
                    key={m.id}
                    href={m.href}
                    className="flex items-center justify-between rounded-xl bg-white/70 px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-white dark:bg-slate-950/60 dark:text-white dark:hover:bg-slate-900"
                  >
                    <span>{m.title}</span>
                    <span className="text-indigo-500 dark:text-cyan-300">{m.badge} →</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Viral LinkedIn Portfolio Builder */}
          <div id="linkedin-builder" className="glass-card card-glow-sky rounded-3xl p-6">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-cyan-300">
              <Wand2 className="h-3.5 w-3.5" />
              Viral LinkedIn Portfolio Builder
            </div>
            <h2 className="mt-2.5 text-xl font-extrabold text-slate-900 dark:text-white">
              Turn Streaks Into Copy-Ready Posts
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={liName}
                onChange={(e) => setLiName(e.target.value)}
                placeholder="Your name"
                className="sm:col-span-2 rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 outline-none focus:border-cyan-400 dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
              <input
                type="number"
                min={1}
                value={liStreak}
                onChange={(e) => setLiStreak(e.target.value)}
                placeholder="Streak"
                className="rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 outline-none focus:border-cyan-400 dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
              <input
                type="text"
                value={liWin}
                onChange={(e) => setLiWin(e.target.value)}
                placeholder="Describe your latest win…"
                className="sm:col-span-3 rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 outline-none focus:border-cyan-400 dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
            </div>

            <pre className="mt-4 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-slate-200/80 bg-white/60 p-4 font-sans text-xs leading-relaxed text-slate-800 dark:border-white/10 dark:bg-slate-950/60 dark:text-slate-200">
              {linkedInPost}
            </pre>

            <button
              type="button"
              onClick={handleCopyPost}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied!" : "Copy LinkedIn Post"}
            </button>
          </div>
        </section>

        {/* Live Experience Gallery (15 Authentic Photos + Filter + Lightbox) */}
        <section id="gallery">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                The Live Experience Gallery
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Authentic highlights from InteractUp leader talks, debates, workshops, and offline city chapters.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {GALLERY_FILTERS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setGalleryCat(cat)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    galleryCat === cat
                      ? "bg-gradient-to-r from-indigo-500 to-cyan-400 text-slate-950"
                      : "border border-slate-300/80 bg-white/70 text-slate-700 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-300"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGallery.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setLightboxItem(g)}
                className="glass-card card-glow-violet group flex flex-col overflow-hidden rounded-2xl text-left hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900">
                  <img
                    src={g.image}
                    alt={g.title}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-105"
                  />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-slate-950/80 px-2.5 py-0.5 text-[10px] font-bold text-cyan-200 backdrop-blur-md">
                    {g.category}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="text-sm font-extrabold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-cyan-300">
                    {g.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {g.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* National Impact & Brand Showcase */}
        <section id="impact">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-500 dark:text-cyan-300">
                Impact &amp; Brand Footprint
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                National Impact &amp; Achievements Showcase
              </h2>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {IMPACT_HIGHLIGHTS.map((stat) => (
              <div key={stat.label} className="glass-card card-glow-cyan rounded-2xl p-4 text-center">
                <p className="text-2xl font-extrabold text-neon-gradient">{stat.value}</p>
                <p className="mt-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {BRANDING_ASSETS.holograms.map((h) => (
              <div key={h.title} className="glass-card card-glow-emerald overflow-hidden rounded-2xl">
                <div className="aspect-square w-full overflow-hidden bg-slate-950">
                  <img
                    src={h.image}
                    alt={h.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-3.5">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {h.title}
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {h.subtitle}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Partner College Benefits (7 Benefits) */}
        <section>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Partner College Benefits
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            What official InteractUp chapters unlock for students across every academic discipline.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {PARTNER_COLLEGE_BENEFITS.map((b) => (
              <div key={b.title} className="glass-card card-glow-indigo rounded-2xl p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 dark:text-cyan-300">
                  {b.tag}
                </span>
                <h3 className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                  {b.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {b.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Announcements & Newsletters */}
        <section>
          <div className="flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-cyan-500 dark:text-cyan-300" />
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Announcements &amp; Newsletters
            </h2>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {ANNOUNCEMENTS.map((a) => (
              <article key={a.id} className="glass-card card-glow-amber flex flex-col justify-between rounded-2xl p-5">
                <div>
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                    <span className="text-indigo-500 dark:text-cyan-300">{a.tag}</span>
                    <span className="text-slate-500 dark:text-slate-400">{a.date}</span>
                  </div>
                  <h3 className="mt-2 text-base font-extrabold text-slate-900 dark:text-white">
                    {a.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {a.summary}
                  </p>
                </div>
                <Link
                  href={a.ctaHref}
                  className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline dark:text-cyan-300"
                >
                  {a.ctaLabel} →
                </Link>
              </article>
            ))}
          </div>
        </section>

        {/* Centralized Application Portal & Collaboration */}
        <section className="glass-card card-glow-indigo rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-500 dark:text-cyan-300">
                Centralized Application Portal
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                Partner, Volunteer or Launch a Chapter
              </h2>
              <p className="mt-1 max-w-xl text-xs text-slate-600 dark:text-slate-300">
                All student registrations are 100% free. Submit an inquiry to connect with our team.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openCollab("college_chapter")}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
              >
                <Handshake className="h-3.5 w-3.5" />
                Launch College Chapter
              </button>
              <button
                type="button"
                onClick={() => openCollab("corporate")}
                className="rounded-full border border-indigo-400/40 px-4 py-2 text-xs font-bold text-indigo-700 dark:border-cyan-400/40 dark:text-cyan-200 cursor-pointer"
              >
                Corporate / University Partner
              </button>
              <button
                type="button"
                onClick={() => openCollab("volunteering")}
                className="rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-white/15 dark:text-slate-200 cursor-pointer"
              >
                Volunteer With Us
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CENTRALIZED_PORTAL_FORMS.map((form) => (
              <div
                key={form.title}
                className="card-glow card-glow-cyan flex flex-col justify-between rounded-2xl border bg-white/55 p-4 dark:bg-white/[0.03]"
              >
                <div>
                  <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {form.title}
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {form.desc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    openCollab(form.inquiryType);
                    setCollabMsg(`Application for: ${form.title}`);
                  }}
                  className="mt-3 self-start text-[11px] font-bold text-indigo-600 hover:underline dark:text-cyan-300 cursor-pointer"
                >
                  Apply / Open Form →
                </button>
              </div>
            ))}
          </div>
        </section>

      {/* Gallery Lightbox */}
      <AnimatePresence>
        {lightboxItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md"
            onClick={() => setLightboxItem(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-4 sm:p-5"
            >
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="absolute right-4 top-4 z-10 rounded-full bg-slate-950/80 p-2 text-white hover:bg-slate-900 cursor-pointer"
                aria-label="Close gallery preview"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={lightboxItem.image}
                alt={lightboxItem.title}
                className="max-h-[65vh] w-full rounded-2xl bg-slate-950 object-contain"
              />
              <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-indigo-500 dark:text-cyan-300">
                {lightboxItem.category}
              </p>
              <h3 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                {lightboxItem.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {lightboxItem.description}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

        {/* Official FAQ Accordion */}
        <section className="pb-6">
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h2>
          <div className="mt-4 space-y-2.5">
            {OFFICIAL_FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="glass-card card-glow-violet rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-slate-900 dark:text-white cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-cyan-500 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="px-5 pb-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Collaboration Modal */}
      <AnimatePresence>
        {collabOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-md"
            onClick={() => setCollabOpen(false)}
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
                onClick={() => setCollabOpen(false)}
                className="absolute right-4 top-4 rounded-full p-1.5 text-slate-500 hover:bg-white/10 cursor-pointer"
                aria-label="Close collaboration modal"
              >
                <X className="h-4 w-4" />
              </button>

              {collabDone ? (
                <div className="py-5 text-center">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
                    Inquiry Logged!
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    Reference ID: <strong>{collabDone}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => setCollabOpen(false)}
                    className="mt-5 w-full rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 py-2.5 text-sm font-bold text-slate-950 cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <>
                  <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                    Collaborate With InteractUp
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Connect with our National Core Committee (6,000+ members across 45+ campuses).
                  </p>
                  {collabErr && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{collabErr}</span>
                    </div>
                  )}
                  <form onSubmit={submitCollab} className="mt-4 space-y-3">
                    <select
                      value={collabType}
                      onChange={(e) => setCollabType(e.target.value as typeof collabType)}
                      className="w-full rounded-xl border border-slate-300 bg-white/90 px-3 py-2 text-sm text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-white"
                    >
                      <option value="college_chapter">Launch College Chapter</option>
                      <option value="corporate">Corporate Partnership / Audit</option>
                      <option value="university">University Partnership</option>
                      <option value="volunteering">Volunteering / Core Committee</option>
                    </select>
                    <input
                      type="text"
                      required
                      value={collabOrg}
                      onChange={(e) => setCollabOrg(e.target.value)}
                      placeholder="College or Organization"
                      className="w-full rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-sm text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                    />
                    <input
                      type="text"
                      required
                      value={collabName}
                      onChange={(e) => setCollabName(e.target.value)}
                      placeholder="Your Name"
                      className="w-full rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-sm text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                    />
                    <input
                      type="email"
                      required
                      value={collabEmail}
                      onChange={(e) => setCollabEmail(e.target.value)}
                      placeholder="Email Address"
                      className="w-full rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-sm text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                    />
                    <input
                      type="tel"
                      value={collabPhone}
                      onChange={(e) => setCollabPhone(e.target.value)}
                      placeholder="Phone (optional)"
                      className="w-full rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-sm text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                    />
                    <textarea
                      rows={2}
                      value={collabMsg}
                      onChange={(e) => setCollabMsg(e.target.value)}
                      placeholder="Brief goal or message…"
                      className="w-full resize-none rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-sm text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={collabBusy}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 py-2.5 text-sm font-bold text-slate-950 cursor-pointer"
                    >
                      {collabBusy && <Loader2 className="h-4 w-4 animate-spin" />}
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
