"use client";

import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  Calendar,
  Compass,
  Flame,
  Globe2,
  MapPin,
  Mic,
  Rocket,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import HeroIntro from "@/components/HeroIntro";
import { useMascot } from "@/components/MascotContext";
import { ParticleText, type ParticleTextLine } from "@/components/ParticleText";
import { LinkButton } from "@/components/ui/Button";
import { fetchEvents, type EventItem } from "@/lib/api";

const HERO_HEADLINE_LINES: ParticleTextLine[] = [
  { text: "YOU DON'T HAVE TO" },
  { text: "BE GREAT TO START," },
  { text: "BUT YOU HAVE TO" },
  { text: "START TO BE GREAT.", gradient: true },
];
import { IMPACT_HIGHLIGHTS, INITIATIVES } from "@/lib/ecosystemData";

const InteractUpWorld = dynamic(() => import("@/components/three/InteractUpWorld"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 z-0 bg-transparent" aria-hidden="true" />,
});

function MicroSparkline({
  color,
  points,
  id,
}: {
  color: string;
  points: string;
  id: string;
}) {
  return (
    <svg
      viewBox="0 0 84 24"
      fill="none"
      className="mt-1.5 h-6 w-full max-w-[84px] overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={color} stopOpacity="0.4" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${points} L84 24 L0 24 Z`} fill={`url(#${id})`} />
      <path d={points} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const ECOSYSTEM_GRID = [
  {
    href: "/speak",
    title: "Speaker Booth",
    tag: "Practice",
    desc: "Record a spontaneous 30-second pitch and get instant pacing, filler word, and confidence feedback.",
    icon: Mic,
    accent: "from-indigo-500/20 to-sky-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-400/25",
    glow: "card-glow-indigo",
  },
  {
    href: "/compete",
    title: "National Leagues",
    tag: "Compete",
    desc: "Join flagship hackathons, parliamentary debates, case leagues, and mock press championships.",
    icon: Trophy,
    accent: "from-amber-500/20 to-orange-500/10 text-amber-600 dark:text-amber-300 border-amber-400/25",
    glow: "card-glow-amber",
  },
  {
    href: "/arena",
    title: "Streak Arena",
    tag: "Frontier",
    desc: "Claim frontier blocks, challenge peers to 1v1 duels, climb the leaderboard, and keep your streak alive.",
    icon: Swords,
    accent: "from-cyan-500/20 to-indigo-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-400/25",
    glow: "card-glow-cyan",
  },
  {
    href: "/projects",
    title: "Industry Sprints",
    tag: "Earn",
    desc: "Execute real mystery audits, fixed asset checks, market research, and campus brand activations.",
    icon: Briefcase,
    accent: "from-sky-500/20 to-teal-500/10 text-sky-700 dark:text-sky-300 border-sky-400/25",
    glow: "card-glow-sky",
  },
  {
    href: "/launchpad",
    title: "Startup Launchpad",
    tag: "Build",
    desc: "Match with co-founders, test early MVPs, pitch ventures, and join weekly Mind Nutrients cohorts.",
    icon: Rocket,
    accent: "from-emerald-500/20 to-cyan-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-400/25",
    glow: "card-glow-emerald",
  },
  {
    href: "/campuses",
    title: "Campus Chapters",
    tag: "Network",
    desc: "Connect with active hubs across India or launch an official InteractUp chapter at your college.",
    icon: Globe2,
    accent: "from-violet-500/20 to-indigo-500/10 text-violet-700 dark:text-violet-300 border-violet-400/25",
    glow: "card-glow-violet",
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Practice in the Booth",
    desc: "Step up to a spontaneous topic, deliver a 30-second pitch, and build vocal clarity with instant pacing insights.",
    icon: Mic,
    href: "/speak",
    cta: "Try Speaker Booth",
    glow: "card-glow-indigo",
  },
  {
    step: "02",
    title: "Compete & Climb",
    desc: "Enter national hackathons, debates, and case leagues. Earn streaks and challenge builders inside the Arena.",
    icon: Flame,
    href: "/compete",
    cta: "Browse Competitions",
    glow: "card-glow-amber",
  },
  {
    step: "03",
    title: "Build & Get Discovered",
    desc: "Ship paid industry sprints, meet co-founders, lead a campus chapter, and turn your wins into real credentials.",
    icon: Award,
    href: "/projects",
    cta: "Explore Live Projects",
    glow: "card-glow-cyan",
  },
];

const INITIATIVE_GLOWS = [
  "card-glow-indigo",
  "card-glow-cyan",
  "card-glow-emerald",
  "card-glow-violet",
] as const;

const STAT_GLOWS = [
  "card-glow-cyan",
  "card-glow-indigo",
  "card-glow-emerald",
  "card-glow-violet",
] as const;

const FEATURED_INITIATIVES = INITIATIVES.slice(0, 4);

const fadeUp = {
  initial: { opacity: 0, y: 22 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.45 },
};

export default function HomePage() {
  const { setAction, setShowBubble } = useMascot();
  const [totalParticipants, setTotalParticipants] = useState<number>(1241);
  const [featuredEvents, setFeaturedEvents] = useState<EventItem[]>([]);

  const handleIntroWaveStart = useCallback(() => {
    setShowBubble(false);
    setAction("intro_wave");
  }, [setAction, setShowBubble]);

  const handleIntroComplete = useCallback(() => {
    setShowBubble(false);
    setAction("idle");
  }, [setAction, setShowBubble]);

  useEffect(() => {
    let active = true;
    fetchEvents().then((eventsRes) => {
      if (!active) return;
      setFeaturedEvents(eventsRes.data.events.slice(0, 4));
      const sum = eventsRes.data.events.reduce(
        (acc, e) => acc + e.participant_count,
        0
      );
      setTotalParticipants(sum);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="w-full overflow-x-clip">
      {/* ================================================================= */}
      {/* HERO SECTION — 3D boy mascot, orbital rings & backdrop live ONLY  */}
      {/* inside this section (absolute inset-0) so they scroll away cleanly */}
      {/* ================================================================= */}
      <section className="relative min-h-[calc(100dvh-3.5rem)] w-full overflow-hidden">
        <InteractUpWorld />

        <HeroIntro
          onWaveStart={handleIntroWaveStart}
          onComplete={handleIntroComplete}
        >
          <div className="pointer-events-none relative z-10 flex min-h-[calc(100dvh-3.5rem)] flex-col justify-center">
            <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-start px-4 pb-8 pt-6 sm:px-8 sm:pt-10 lg:justify-center lg:pb-10 lg:pl-14 lg:pr-8 lg:pt-8">
              <div className="pointer-events-auto w-full max-w-[35rem]">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.05 }}
                className="w-full"
              >
                <ParticleText
                  lines={HERO_HEADLINE_LINES}
                  ariaLabel="You don't have to be great to start, but you have to start to be great."
                  className="text-[clamp(1.75rem,5.2vw,3.15rem)] font-extrabold uppercase leading-[1.06] tracking-tight"
                />
              </motion.div>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.12 }}
                className="mt-4 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-300"
              >
                A 100% free global public speaking &amp; leadership community built for
                students across Engineering, Medical, Law, Management, Arts &amp;
                Sciences to conquer stage fear, debate live, execute paid industry
                projects, and connect nationwide.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="mt-7 grid max-w-md grid-cols-3 gap-2.5 sm:mt-8 sm:gap-4"
              >
                <div>
                  <p className="text-lg font-extrabold text-slate-900 sm:text-2xl dark:text-white">
                    {totalParticipants.toLocaleString("en-IN")}+
                  </p>
                  <p className="text-[10px] leading-tight text-slate-500 sm:text-[11px] dark:text-slate-400">
                    Active Competitors
                  </p>
                  <MicroSparkline
                    id="sparkCompetitors"
                    color="#818cf8"
                    points="M0 20 L14 17 L28 19 L42 12 L56 14 L70 7 L84 4"
                  />
                </div>

                <div>
                  <p className="text-lg font-extrabold text-slate-900 sm:text-2xl dark:text-white">
                    ₹10.75L+
                  </p>
                  <p className="text-[10px] leading-tight text-slate-500 sm:text-[11px] dark:text-slate-400">
                    Prize Pools
                  </p>
                  <MicroSparkline
                    id="sparkPrizes"
                    color="#22d3ee"
                    points="M0 21 L14 18 L28 15 L42 16 L56 10 L70 8 L84 3"
                  />
                </div>

                <div>
                  <p className="text-lg font-extrabold text-slate-900 sm:text-2xl dark:text-white">
                    130+
                  </p>
                  <p className="text-[10px] leading-tight text-slate-500 sm:text-[11px] dark:text-slate-400">
                    Campus Chapters
                  </p>
                  <MicroSparkline
                    id="sparkChapters"
                    color="#6366f1"
                    points="M0 19 L14 19 L28 15 L42 13 L56 11 L70 6 L84 4"
                  />
                </div>
              </motion.div>
            </div>

            {/* Dedicated open stage spacer on mobile/tablet so the 3D mascot stands clearly below text */}
            <div className="h-64 shrink-0 sm:h-72 lg:hidden" aria-hidden="true" />
          </div>
        </div>
        </HeroIntro>
      </section>

      {/* ================================================================= */}
      {/* BELOW THE FOLD — Continuous seamless midnight-backdrop flow        */}
      {/* ================================================================= */}
      <div className="relative z-10">
        <div className="mx-auto max-w-7xl space-y-20 px-4 py-16 sm:px-8 sm:py-20 lg:pl-14 lg:pr-8 lg:space-y-24">
          {/* 1. Core Ecosystem Grid */}
          <motion.section {...fadeUp} aria-labelledby="ecosystem-heading">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/35 bg-indigo-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-indigo-700 dark:border-cyan-400/30 dark:bg-cyan-400/10 dark:text-cyan-300">
                  <Sparkles className="h-3 w-3" />
                  Core Ecosystem
                </span>
                <h2
                  id="ecosystem-heading"
                  className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white"
                >
                  Everything you need to{" "}
                  <span className="text-neon-gradient">speak, compete &amp; build.</span>
                </h2>
                <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-300">
                  Six interactive arenas designed to turn curious students into confident speakers, founders, and campus leaders.
                </p>
              </div>
              <Link
                href="/ecosystem"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white/80 px-4 py-2 text-xs font-bold text-slate-800 transition hover:border-indigo-400 hover:text-indigo-700 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-100 dark:hover:border-cyan-400/60 dark:hover:text-cyan-300"
              >
                Explore All 13 Initiatives
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ECOSYSTEM_GRID.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`glass-card ${item.glow} group flex h-full flex-col justify-between rounded-3xl p-6 hover:-translate-y-1`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border bg-gradient-to-br ${item.accent}`}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="rounded-full border border-slate-200/90 bg-slate-100/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300">
                          {item.tag}
                        </span>
                      </div>
                      <h3 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {item.desc}
                      </p>
                    </div>
                    <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 transition group-hover:translate-x-0.5 dark:text-cyan-300">
                      Open arena
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </motion.section>

          {/* 2. How It Works — 3-Step Flow */}
          <motion.section {...fadeUp} aria-labelledby="how-heading">
            <div className="mb-8 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/35 bg-indigo-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-indigo-700 dark:border-cyan-400/30 dark:bg-cyan-400/10 dark:text-cyan-300">
                <Compass className="h-3 w-3" />
                How It Works
              </span>
              <h2
                id="how-heading"
                className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white"
              >
                From first pitch to national stage
              </h2>
            </div>

            <div className="relative grid grid-cols-1 gap-5 md:grid-cols-3">
              {/* Connecting line on desktop */}
              <div
                className="pointer-events-none absolute left-12 right-12 top-12 hidden h-px bg-gradient-to-r from-indigo-400/50 via-cyan-400/60 to-indigo-400/50 md:block"
                aria-hidden="true"
              />
              {HOW_IT_WORKS_STEPS.map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.step}
                    className={`glass-card ${s.glow} relative flex flex-col justify-between rounded-3xl p-6`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-[0_10px_24px_-8px_rgba(34,211,238,0.45)] dark:from-indigo-500 dark:to-cyan-400 dark:text-slate-950">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="font-mono text-2xl font-extrabold text-indigo-500/35 dark:text-cyan-300/35">
                          {s.step}
                        </span>
                      </div>
                      <h3 className="mt-5 text-lg font-extrabold text-slate-900 dark:text-white">
                        {s.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {s.desc}
                      </p>
                    </div>
                    <Link
                      href={s.href}
                      className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline dark:text-cyan-300"
                    >
                      {s.cta}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          </motion.section>

          {/* 3. Live Competitions & Featured Initiatives Preview */}
          <motion.section {...fadeUp} aria-labelledby="live-heading" className="space-y-12">
            <div>
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-300">
                    <Trophy className="h-3 w-3" />
                    Live Competitions
                  </span>
                  <h2
                    id="live-heading"
                    className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white"
                  >
                    Jump into active leagues
                  </h2>
                </div>
                <Link
                  href="/compete"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:underline dark:text-cyan-300"
                >
                  View all competitions
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {featuredEvents.map((ev) => (
                  <Link
                    key={ev.id}
                    href="/compete"
                    className="glass-card card-glow-amber group flex flex-col justify-between rounded-3xl p-5 hover:-translate-y-0.5 sm:p-6"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-300">
                          {ev.category}
                        </span>
                        <span className="rounded-full bg-indigo-500/12 px-3 py-1 text-xs font-extrabold text-indigo-700 dark:bg-cyan-400/15 dark:text-cyan-200">
                          {ev.prize_pool}
                        </span>
                      </div>
                      <h3 className="mt-2 text-lg font-extrabold text-slate-900 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-cyan-200">
                        {ev.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                        {ev.summary}
                      </p>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-200/80 pt-3 text-[11px] font-medium text-slate-500 dark:border-white/10 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-indigo-500 dark:text-cyan-300" />
                        {ev.participant_count} joined
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-indigo-500 dark:text-cyan-300" />
                        Deadline {ev.deadline}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-indigo-500 dark:text-cyan-300" />
                        {ev.mode}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Featured Initiatives Snapshot */}
            <div>
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h3 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    Featured Community Initiatives
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    Weekly peer circles, fluency batches, and real-world tracks running right now.
                  </p>
                </div>
                <Link
                  href="/ecosystem"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:underline dark:text-cyan-300"
                >
                  Browse full ecosystem
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {FEATURED_INITIATIVES.map((init, idx) => (
                  <Link
                    key={init.id}
                    href={init.href}
                    className={`glass-card ${INITIATIVE_GLOWS[idx % INITIATIVE_GLOWS.length]} group overflow-hidden rounded-3xl hover:-translate-y-1`}
                  >
                    <div className="relative h-36 w-full overflow-hidden bg-slate-200 dark:bg-slate-900">
                      <img
                        src={init.image}
                        alt={init.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[10px] font-bold text-cyan-200 backdrop-blur-md">
                        {init.badge}
                      </span>
                    </div>
                    <div className="p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-300">
                        {init.category}
                      </p>
                      <h4 className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                        {init.title}
                      </h4>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {init.description}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </motion.section>

          {/* 4. Community & Campus Chapters Callout */}
          <motion.section {...fadeUp} aria-labelledby="community-heading">
            <div className="glass-card card-glow-indigo overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-500/[0.08] via-white/90 to-cyan-500/[0.08] p-7 sm:p-10 dark:from-indigo-500/15 dark:via-[#0a1026]/95 dark:to-cyan-500/12">
              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/12 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-indigo-700 dark:bg-cyan-400/15 dark:text-cyan-300">
                    <Building2 className="h-3.5 w-3.5" />
                    Pan-India Network
                  </span>
                  <h2
                    id="community-heading"
                    className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white"
                  >
                    6,000+ builders across 130+ campus chapters
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                    From Delhi NCR and Mumbai to Bengaluru, Pune, and Anand / Vadodara — connect with peers across every academic stream or start an official InteractUp chapter on your campus.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href="/campuses"
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-5 py-2.5 text-sm font-bold text-white shadow-[0_10px_28px_-10px_rgba(34,211,238,0.45)] transition hover:brightness-110 dark:from-indigo-500 dark:to-cyan-400 dark:text-slate-950"
                    >
                      Explore Campus Chapters
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/immersion"
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white/80 px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-indigo-400 dark:border-white/15 dark:bg-white/[0.05] dark:text-white dark:hover:border-cyan-400/50"
                    >
                      University Immersion Program
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:col-span-5">
                  {IMPACT_HIGHLIGHTS.slice(0, 4).map((stat, idx) => (
                    <div
                      key={stat.label}
                      className={`card-glow ${STAT_GLOWS[idx % STAT_GLOWS.length]} rounded-2xl border bg-white/80 p-4 dark:bg-white/[0.04]`}
                    >
                      <p className="text-2xl font-extrabold text-neon-gradient sm:text-3xl">
                        {stat.value}
                      </p>
                      <p className="mt-1 text-xs font-medium leading-snug text-slate-600 dark:text-slate-300">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.section>

          {/* 5. Bottom CTA Banner */}
          <motion.section {...fadeUp} aria-labelledby="cta-heading">
            <div className="card-glow card-glow-cyan relative overflow-hidden rounded-3xl border bg-gradient-to-r from-indigo-600 via-sky-600 to-cyan-500 p-8 text-center text-white sm:p-12 dark:from-indigo-600/90 dark:via-indigo-500/85 dark:to-cyan-500/85">
              <div
                className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/15 blur-3xl"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-cyan-200/20 blur-3xl"
                aria-hidden="true"
              />
              <div className="relative z-10 mx-auto max-w-2xl">
                <h2
                  id="cta-heading"
                  className="text-3xl font-extrabold tracking-tight sm:text-4xl"
                >
                  Ready to find your voice?
                </h2>
                <p className="mt-3 text-sm text-indigo-50 sm:text-base">
                  Create your free account in seconds and start practicing pitches, joining live leagues, and building alongside thousands of peers.
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  <LinkButton
                    href="/signup"
                    triggerShield={false}
                    variant="primary"
                    navigateDelayMs={260}
                    className="inline-flex items-center rounded-xl bg-white px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg hover:scale-[1.02] hover:bg-slate-50"
                  >
                    Sign Up
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </LinkButton>
                  <LinkButton
                    href="/compete"
                    triggerShield={false}
                    variant="secondary"
                    navigateDelayMs={260}
                    className="inline-flex items-center rounded-xl border border-white/40 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur-md hover:bg-white/20"
                  >
                    Explore Competitions
                  </LinkButton>
                </div>
              </div>
            </div>
          </motion.section>
        </div>
      </div>
    </div>
  );
}
