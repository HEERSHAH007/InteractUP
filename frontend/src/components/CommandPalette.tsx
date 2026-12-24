"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Briefcase,
  Compass,
  CornerDownLeft,
  Globe2,
  Loader2,
  Search,
  Trophy,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  FALLBACK_CAMPUSES,
  FALLBACK_EVENTS,
  FALLBACK_PROJECTS,
  globalSearch,
  type GlobalSearchResponse,
  type SearchResultItem,
} from "@/lib/api";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface FlatItem extends SearchResultItem {
  section: "Competitions" | "Projects" | "Campus Chapters" | "Quick Links";
}

const LOCAL_QUICK_LINKS: SearchResultItem[] = [
  {
    id: "route-speak",
    title: "Speaker Booth",
    description: "Record a 30-second pitch and get instant pacing & fluency feedback.",
    meta: "/speak",
    href: "/speak",
    badge: "Practice",
  },
  {
    id: "route-arena",
    title: "Streak Arena",
    description: "Claim frontier blocks, challenge peers to 1v1 duels, and track streaks.",
    meta: "/arena",
    href: "/arena",
    badge: "Arena",
  },
  {
    id: "route-launchpad",
    title: "Startup Launchpad",
    description: "Find co-founders, test MVPs, and apply to Mind Nutrients cohorts.",
    meta: "/launchpad",
    href: "/launchpad",
    badge: "Build",
  },
  {
    id: "route-ecosystem",
    title: "InteractUp Ecosystem",
    description: "Explore all 13 initiatives, Circle quiz, gallery, and announcements.",
    meta: "/ecosystem",
    href: "/ecosystem",
    badge: "Hub",
  },
  {
    id: "route-immersion",
    title: "University Immersion — New Delhi",
    description: "Experiential leadership cohorts with interactive budget estimator.",
    meta: "/immersion",
    href: "/immersion",
    badge: "Program",
  },
  {
    id: "route-committee",
    title: "Committee & Member Portal",
    description: "National Core Committee directory, appreciation leaderboard & Career Vault.",
    meta: "/committee",
    href: "/committee",
    badge: "Portal",
  },
  {
    id: "route-profile",
    title: "Account Hub",
    description: "Manage your profile, activity history, speaking logs, and preferences.",
    meta: "/profile",
    href: "/profile",
    badge: "Account",
  },
];

function localFallbackSearch(query: string): GlobalSearchResponse {
  const needle = query.trim().toLowerCase();
  const match = (...fields: (string | undefined)[]) =>
    !needle || fields.join(" ").toLowerCase().includes(needle);

  const competitions = FALLBACK_EVENTS.filter((e) =>
    match(e.title, e.category, e.summary, e.tags.join(" "))
  )
    .slice(0, 5)
    .map((e) => ({
      id: e.id,
      title: e.title,
      description: e.summary,
      meta: `${e.prize_pool} · ${e.mode}`,
      href: "/compete",
      badge: e.category,
    }));

  const projects = FALLBACK_PROJECTS.filter((p) =>
    match(p.title, p.partner, p.summary, p.tags.join(" "))
  )
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      title: p.title,
      description: p.summary,
      meta: `${p.stipend} · ${p.duration}`,
      href: "/projects",
      badge: p.status,
    }));

  const campuses = FALLBACK_CAMPUSES.filter((c) =>
    match(c.name, c.region, c.featured_institutions.join(" "))
  )
    .slice(0, 5)
    .map((c) => ({
      id: c.id,
      title: c.name,
      description: `${c.chapter_count} active chapters · ${c.featured_institutions.slice(0, 3).join(", ")}`,
      meta: c.region,
      href: "/campuses",
      badge: c.hub_lead_status,
    }));

  const quick_links = LOCAL_QUICK_LINKS.filter((r) =>
    match(r.title, r.description, r.href, r.badge)
  );

  return {
    query: query.trim(),
    total: competitions.length + projects.length + campuses.length + quick_links.length,
    competitions,
    projects,
    campuses,
    quick_links,
  };
}

function SectionIcon({ section }: { section: FlatItem["section"] }) {
  switch (section) {
    case "Competitions":
      return <Trophy className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />;
    case "Projects":
      return <Briefcase className="h-3.5 w-3.5 text-sky-600 dark:text-[#00F2FE]" />;
    case "Campus Chapters":
      return <Globe2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" />;
    default:
      return <Compass className="h-3.5 w-3.5 text-teal-600 dark:text-cyan-300" />;
  }
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GlobalSearchResponse>(() => localFallbackSearch(""));
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Focus input cleanly whenever modal opens
  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(id);
  }, [open]);

  // Real-time debounced search fetching from /api/search?q=... with graceful local fallback
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const data = await globalSearch(query);
        if (!cancelled) {
          setResults(data);
          setActiveIndex(0);
        }
      } catch {
        if (!cancelled) {
          setResults(localFallbackSearch(query));
          setActiveIndex(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 140);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, open]);

  const sections = useMemo(() => {
    const groups: { label: FlatItem["section"]; items: SearchResultItem[] }[] = [
      { label: "Competitions", items: results.competitions },
      { label: "Projects", items: results.projects },
      { label: "Campus Chapters", items: results.campuses },
      { label: "Quick Links", items: results.quick_links },
    ];
    return groups.filter((g) => g.items.length > 0);
  }, [results]);

  const flatItems = useMemo<FlatItem[]>(() => {
    const list: FlatItem[] = [];
    for (const group of sections) {
      for (const item of group.items) {
        list.push({ ...item, section: group.label });
      }
    }
    return list;
  }, [sections]);

  const navigateToItem = useCallback(
    (item: SearchResultItem) => {
      onClose();
      setQuery("");
      router.push(item.href);
    },
    [onClose, router]
  );

  // Scroll highlighted keyboard item into view
  useEffect(() => {
    const el = itemRefs.current[activeIndex];
    if (el) {
      el.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex]);

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (flatItems.length === 0) return;
      setActiveIndex((idx) => (idx + 1) % flatItems.length);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (flatItems.length === 0) return;
      setActiveIndex((idx) => (idx - 1 + flatItems.length) % flatItems.length);
      return;
    }
    if (e.key === "Enter" && flatItems[activeIndex]) {
      e.preventDefault();
      navigateToItem(flatItems[activeIndex]);
    }
  };

  let runningIndex = -1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-[90] flex items-start justify-center bg-slate-950/55 px-4 pt-[10vh] backdrop-blur-md dark:bg-[#02040a]/75"
          role="dialog"
          aria-modal="true"
          aria-label="Quick search command palette"
        >
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-3xl border border-indigo-300/60 bg-white/95 shadow-[0_28px_80px_-20px_rgba(15,23,42,0.35),0_0_0_1px_rgba(255,255,255,0.6)_inset] backdrop-blur-2xl dark:border-[#00F2FE]/35 dark:bg-[#070b18]/92 dark:shadow-[0_32px_90px_-18px_rgba(0,0,0,0.92),0_0_40px_-12px_rgba(0,242,254,0.28)]"
          >
            {/* Search input header */}
            <div className="flex items-center gap-3 border-b border-slate-200/80 px-4 py-3.5 sm:px-5 dark:border-white/10">
              <Search className="h-5 w-5 shrink-0 text-indigo-600 dark:text-[#00F2FE]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search competitions, projects, campuses, or pages..."
                className="flex-1 bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none sm:text-[15px] dark:text-white dark:placeholder:text-slate-400"
              />
              {loading && (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-500 dark:text-[#00F2FE]" />
              )}
              {query && !loading && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
                  aria-label="Clear search query"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="hidden shrink-0 rounded-lg border border-slate-300/80 bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-600 hover:text-slate-900 sm:inline-flex dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:text-white cursor-pointer"
              >
                ESC
              </button>
            </div>

            {/* Results list */}
            <div className="max-h-[60vh] overflow-y-auto p-2 sm:p-3">
              {flatItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
                  <Search className="mb-2.5 h-8 w-8 text-slate-300 dark:text-slate-600" />
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    No matches for &ldquo;{query}&rdquo;
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Try searching for &ldquo;hackathon&rdquo;, &ldquo;audit&rdquo;, &ldquo;Mumbai&rdquo;, or &ldquo;Speaker Booth&rdquo;.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {sections.map((section) => (
                    <div key={section.label}>
                      <div className="mb-1.5 flex items-center gap-1.5 px-2.5">
                        <SectionIcon section={section.label} />
                        <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                          {section.label}
                        </span>
                      </div>
                      <div className="space-y-0.5">
                        {section.items.map((item) => {
                          runningIndex += 1;
                          const idx = runningIndex;
                          const active = idx === activeIndex;
                          return (
                            <button
                              key={`${section.label}-${item.id}`}
                              ref={(el) => {
                                itemRefs.current[idx] = el;
                              }}
                              type="button"
                              onMouseEnter={() => setActiveIndex(idx)}
                              onClick={() => navigateToItem(item)}
                              className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-left transition cursor-pointer ${
                                active
                                  ? "bg-indigo-500/12 text-slate-950 ring-1 ring-indigo-400/40 dark:bg-[#00F2FE]/12 dark:text-white dark:ring-[#00F2FE]/40"
                                  : "text-slate-700 hover:bg-slate-100/80 dark:text-slate-200 dark:hover:bg-white/[0.04]"
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                                    {item.title}
                                  </span>
                                  {item.badge && (
                                    <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-[#00F2FE]/12 dark:text-[#00F2FE]">
                                      {item.badge}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                                  {item.description}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                {item.meta && (
                                  <span className="hidden max-w-[140px] truncate text-[11px] font-medium text-slate-500 sm:inline dark:text-slate-400">
                                    {item.meta}
                                  </span>
                                )}
                                <ArrowRight
                                  className={`h-3.5 w-3.5 transition ${
                                    active
                                      ? "translate-x-0.5 text-indigo-600 dark:text-[#00F2FE]"
                                      : "text-slate-400 dark:text-slate-500"
                                  }`}
                                />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer keyboard hint bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-400">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold dark:border-white/15 dark:bg-white/5">
                    ↑↓
                  </kbd>
                  Navigate
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="inline-flex items-center rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold dark:border-white/15 dark:bg-white/5">
                    <CornerDownLeft className="h-2.5 w-2.5" />
                  </kbd>
                  Open
                </span>
              </div>
              <span className="font-medium">
                {flatItems.length} result{flatItems.length === 1 ? "" : "s"}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
