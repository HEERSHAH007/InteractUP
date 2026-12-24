"use client";

import {
  Activity,
  AlertCircle,
  ArrowRight,
  Bell,
  Briefcase,
  CheckCircle2,
  Code2,
  ExternalLink,
  Gauge,
  Globe,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Mic,
  Moon,
  Plus,
  Rocket,
  Save,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
  User,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "@/context/AuthContext";
import { emitAppNotification } from "@/context/NotificationContext";
import {
  changeMyPassword,
  deleteMyAccount,
  fetchMyActivity,
  fetchMyProfile,
  updateMyProfile,
  type FullProfile,
  type ProfileActivityResponse,
} from "@/lib/api";

type ProfileTab = "overview" | "activity" | "speaking" | "security" | "settings";
type ActivityFilter = "all" | "competitions" | "projects" | "cofounder" | "submissions";

const VALID_TABS: ProfileTab[] = ["overview", "activity", "speaking", "security", "settings"];

function formatDate(iso: string): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function safeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

const TAB_ITEMS: { id: ProfileTab; label: string; icon: typeof User }[] = [
  { id: "overview", label: "Overview", icon: User },
  { id: "activity", label: "My Activity", icon: Activity },
  { id: "speaking", label: "Speaker Booth History", icon: Mic },
  { id: "security", label: "Security & Password", icon: Lock },
  { id: "settings", label: "Settings & Preferences", icon: Settings },
];

function ProfileHubContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading, signOut, updateUserLocal } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();

  const rawTab = searchParams.get("tab") as ProfileTab | null;
  const activeTab: ProfileTab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : "overview";

  const [profile, setProfile] = useState<FullProfile | null>(null);
  const [activity, setActivity] = useState<ProfileActivityResponse | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Overview edit form
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [college, setCollege] = useState("");
  const [campusChapter, setCampusChapter] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillDraft, setSkillDraft] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  // Activity filter
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("all");

  // Security form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);

  // Danger zone delete account
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  // Settings / Preferences
  const [themePref, setThemePref] = useState<"dark" | "light">("dark");
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifActivity, setNotifActivity] = useState(true);
  const [prefBusy, setPrefBusy] = useState(false);
  const [prefMsg, setPrefMsg] = useState<string | null>(null);
  const [prefErr, setPrefErr] = useState<string | null>(null);

  const hydrateForm = useCallback((p: FullProfile) => {
    setProfile(p);
    setFullName(p.full_name);
    setBio(p.bio);
    setCollege(p.college);
    setCampusChapter(p.campus_chapter);
    setSkills(p.skills);
    setGithubUrl(p.github_url);
    setLinkedinUrl(p.linkedin_url);
    setThemePref(p.theme_preference === "light" ? "light" : "dark");
    setNotifEmail(p.notifications_email);
    setNotifActivity(p.notifications_activity);
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/signin?next=/profile");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;
    setDataLoading(true);
    setLoadError(null);
    Promise.all([fetchMyProfile(), fetchMyActivity()])
      .then(([p, a]) => {
        if (!active) return;
        hydrateForm(p);
        setActivity(a);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : "Could not load account data.");
      })
      .finally(() => {
        if (active) setDataLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, user, hydrateForm]);

  const setTab = (tab: ProfileTab) => {
    router.replace(`/profile?tab=${tab}`, { scroll: false });
  };

  const addSkillTag = () => {
    const cleaned = skillDraft.trim();
    if (!cleaned) return;
    if (!skills.some((s) => s.toLowerCase() === cleaned.toLowerCase()) && skills.length < 20) {
      setSkills((prev) => [...prev, cleaned]);
    }
    setSkillDraft("");
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    setProfileErr(null);

    const finalSkills = skillDraft.trim()
      ? Array.from(new Set([...skills, skillDraft.trim()]))
      : skills;

    try {
      const updated = await updateMyProfile({
        full_name: fullName.trim(),
        bio: bio.trim(),
        college: college.trim(),
        campus_chapter: campusChapter.trim(),
        skills: finalSkills,
        github_url: githubUrl.trim(),
        linkedin_url: linkedinUrl.trim(),
      });
      hydrateForm(updated);
      setSkillDraft("");
      updateUserLocal({ full_name: updated.full_name });
      setProfileMsg("Your profile changes have been saved.");
      emitAppNotification({
        title: "Profile updated",
        message: "Your profile changes have been saved.",
        type: "profile",
        href: "/profile?tab=overview",
      });
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    setPwErr(null);
    if (newPassword.length < 6) {
      setPwErr("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwErr("New passwords do not match.");
      return;
    }
    setPwBusy(true);
    try {
      await changeMyPassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwMsg("Password updated successfully.");
      emitAppNotification({
        title: "Password changed",
        message: "Your account password has been updated securely.",
        type: "security",
        href: "/profile?tab=security",
      });
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : "Could not change password.");
    } finally {
      setPwBusy(false);
    }
  };

  const handleDeleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    setDeleteBusy(true);
    setDeleteErr(null);
    try {
      await deleteMyAccount(deletePassword);
      signOut();
      router.replace("/");
    } catch (err) {
      setDeleteErr(err instanceof Error ? err.message : "Could not delete account.");
      setDeleteBusy(false);
    }
  };

  const handleSavePreferences = async (nextTheme?: "dark" | "light") => {
    const selectedTheme = nextTheme ?? themePref;
    setThemePref(selectedTheme);
    setTheme(selectedTheme);
    setPrefBusy(true);
    setPrefMsg(null);
    setPrefErr(null);
    try {
      const updated = await updateMyProfile({
        theme_preference: selectedTheme,
        notifications_email: notifEmail,
        notifications_activity: notifActivity,
      });
      hydrateForm(updated);
      setPrefMsg("Preferences saved and synced with your account.");
      emitAppNotification({
        title: "Preferences saved",
        message: `Theme set to ${selectedTheme === "dark" ? "Midnight Neon Dark" : "Adaptive Light"}.`,
        type: "profile",
        href: "/profile?tab=settings",
      });
    } catch (err) {
      setPrefErr(err instanceof Error ? err.message : "Could not save preferences.");
    } finally {
      setPrefBusy(false);
    }
  };

  const mergedActivity = useMemo(() => {
    if (!activity) return [];
    const items: {
      key: string;
      kind: Exclude<ActivityFilter, "all">;
      title: string;
      subtitle: string;
      meta: string;
      status: string;
      date: string;
      href: string;
    }[] = [];

    for (const r of activity.registrations) {
      items.push({
        key: `reg-${r.id}`,
        kind: "competitions",
        title: r.event_title,
        subtitle: `Track: ${r.track} · ${r.college}`,
        meta: r.id,
        status: r.status,
        date: r.created_at,
        href: "/compete",
      });
    }
    for (const p of activity.project_applications) {
      items.push({
        key: `proj-${p.id}`,
        kind: "projects",
        title: p.project_title,
        subtitle: `${p.college}${p.year_of_study ? ` · ${p.year_of_study}` : ""}`,
        meta: p.id,
        status: p.status,
        date: p.created_at,
        href: "/projects",
      });
    }
    for (const c of activity.cofounder_listings) {
      items.push({
        key: `cf-${c.id}`,
        kind: "cofounder",
        title: c.idea_title,
        subtitle: `Stage: ${c.stage} · Needs: ${c.skills_needed}`,
        meta: c.id,
        status: c.status,
        date: c.created_at,
        href: "/launchpad",
      });
    }
    for (const m of activity.mind_nutrients_applications) {
      items.push({
        key: `mn-${m.id}`,
        kind: "submissions",
        title: `Mind Nutrients: ${m.teach_topic}`,
        subtitle: `${m.domain} · ${m.college}`,
        meta: m.id,
        status: m.status,
        date: m.created_at,
        href: "/launchpad",
      });
    }
    for (const i of activity.immersion_proposals) {
      items.push({
        key: `imm-${i.id}`,
        kind: "submissions",
        title: `University Immersion: ${i.institution}`,
        subtitle: `${i.days} days · ${i.students} students · Est. ₹${i.estimated_total_inr.toLocaleString("en-IN")}`,
        meta: i.id,
        status: i.status,
        date: i.created_at,
        href: "/immersion",
      });
    }

    return items
      .filter((item) => activityFilter === "all" || item.kind === activityFilter)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [activity, activityFilter]);

  if (authLoading || (!user && typeof window !== "undefined")) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-6xl items-center justify-center px-4">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600 dark:text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600 dark:text-cyan-300" />
          Loading account…
        </div>
      </div>
    );
  }

  const initials = (profile?.full_name || user?.full_name || "U")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");

  const currentTheme = resolvedTheme === "light" ? "light" : "dark";

  return (
    <div className="mx-auto min-h-[calc(100dvh-4rem)] max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header banner */}
      <div className="glass-card mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-sky-500 to-cyan-400 text-xl font-extrabold text-slate-950 shadow-[0_10px_30px_-10px_rgba(34,211,238,0.45)]">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {profile?.full_name || user?.full_name}
              </h1>
              <span className="rounded-full bg-indigo-500/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:bg-cyan-400/15 dark:text-cyan-300">
                {profile?.role || user?.role}
              </span>
            </div>
            <p className="mt-0.5 truncate text-sm text-slate-600 dark:text-slate-400">
              {profile?.email || user?.email}
            </p>
            {(profile?.college || profile?.campus_chapter) && (
              <p className="mt-1 text-xs font-medium text-indigo-700 dark:text-cyan-300">
                {[profile?.college, profile?.campus_chapter].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            signOut();
            router.replace("/");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-rose-400/60 hover:bg-rose-500/10 hover:text-rose-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:text-rose-300 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>

      {loadError && (
        <div className="mb-6 flex items-start gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Main layout: Sidebar tabs + Content panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="glass-card h-fit rounded-3xl p-3">
          <nav className="flex flex-row gap-1.5 overflow-x-auto lg:flex-col lg:overflow-visible" aria-label="Account Hub sections">
            {TAB_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-[0_8px_20px_-8px_rgba(79,70,229,0.5)] dark:from-indigo-500 dark:to-cyan-400 dark:text-slate-950"
                      : "text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-white/10"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <section className="min-w-0 space-y-6">
          {dataLoading ? (
            <div className="glass-card flex h-72 items-center justify-center rounded-3xl">
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <Loader2 className="h-5 w-5 animate-spin text-indigo-600 dark:text-cyan-300" />
                Loading your profile…
              </div>
            </div>
          ) : (
            <>
              {/* -------------------- OVERVIEW TAB -------------------- */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  {/* Summary Stat Cards */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {[
                      {
                        label: "Competitions Joined",
                        value: activity?.summary.competitions_joined ?? 0,
                        icon: Trophy,
                        href: "/profile?tab=activity",
                        accent: "text-indigo-600 dark:text-cyan-300",
                      },
                      {
                        label: "Projects Applied",
                        value: activity?.summary.projects_applied ?? 0,
                        icon: Briefcase,
                        href: "/profile?tab=activity",
                        accent: "text-sky-600 dark:text-indigo-300",
                      },
                      {
                        label: "Speaking Sessions",
                        value: activity?.summary.speaking_sessions ?? 0,
                        icon: Mic,
                        href: "/profile?tab=speaking",
                        accent: "text-teal-600 dark:text-emerald-300",
                      },
                    ].map((stat) => {
                      const SIcon = stat.icon;
                      return (
                        <Link
                          key={stat.label}
                          href={stat.href}
                          className="glass-card card-glow-indigo group rounded-2xl p-4"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                              {stat.label}
                            </span>
                            <SIcon className={`h-4 w-4 ${stat.accent}`} />
                          </div>
                          <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                            {stat.value}
                          </p>
                        </Link>
                      );
                    })}
                  </div>

                  {/* Edit Profile Form */}
                  <form onSubmit={handleSaveProfile} className="glass-card rounded-3xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-4 dark:border-white/10">
                      <div>
                        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                          Profile Details
                        </h2>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Keep your profile details up to date.
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        <Sparkles className="h-3 w-3" />
                        Synced
                      </span>
                    </div>

                    {profileMsg && (
                      <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        {profileMsg}
                      </div>
                    )}
                    {profileErr && (
                      <div className="flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-200">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        {profileErr}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Email (read-only)
                        </label>
                        <input
                          type="email"
                          disabled
                          value={profile?.email || ""}
                          className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100/80 px-3.5 py-2.5 text-sm text-slate-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          College / Institution
                        </label>
                        <input
                          type="text"
                          value={college}
                          onChange={(e) => setCollege(e.target.value)}
                          placeholder="e.g., DTU, SRCC, IIT Bombay"
                          className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Campus Chapter
                        </label>
                        <input
                          type="text"
                          value={campusChapter}
                          onChange={(e) => setCampusChapter(e.target.value)}
                          placeholder="e.g., Delhi NCR Hub"
                          className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Short Bio
                      </label>
                      <textarea
                        rows={3}
                        maxLength={600}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="Share what you're building, debating, or learning..."
                        className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                      />
                    </div>

                    {/* Skills tags */}
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Skills &amp; Interests
                      </label>
                      <div className="mb-2 flex flex-wrap gap-2">
                        {skills.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1.5 rounded-full border border-indigo-300/70 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-cyan-400/30 dark:bg-cyan-400/10 dark:text-cyan-200"
                          >
                            {tag}
                            <button
                              type="button"
                              onClick={() => setSkills((prev) => prev.filter((s) => s !== tag))}
                              className="rounded-full p-0.5 hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer"
                              aria-label={`Remove ${tag}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                        {skills.length === 0 && (
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            No skills added yet.
                          </span>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={skillDraft}
                          onChange={(e) => setSkillDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addSkillTag();
                            }
                          }}
                          placeholder="Add a skill (e.g., Public Speaking, Leadership) and press Enter"
                          className="flex-1 rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                        />
                        <button
                          type="button"
                          onClick={addSkillTag}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:border-indigo-400 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-cyan-400 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add
                        </button>
                      </div>
                    </div>

                    {/* Social links */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                          <Code2 className="h-3.5 w-3.5" />
                          GitHub URL
                        </label>
                        <input
                          type="text"
                          value={githubUrl}
                          onChange={(e) => setGithubUrl(e.target.value)}
                          placeholder="https://github.com/username"
                          className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                          <Globe className="h-3.5 w-3.5" />
                          LinkedIn URL
                        </label>
                        <input
                          type="text"
                          value={linkedinUrl}
                          onChange={(e) => setLinkedinUrl(e.target.value)}
                          placeholder="https://linkedin.com/in/username"
                          className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                        />
                      </div>
                    </div>

                    {(githubUrl.trim() || linkedinUrl.trim()) && (
                      <div className="flex flex-wrap gap-3 text-xs font-semibold">
                        {githubUrl.trim() && (
                          <a
                            href={safeExternalUrl(githubUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-indigo-600 hover:underline dark:text-cyan-300"
                          >
                            GitHub Profile <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {linkedinUrl.trim() && (
                          <a
                            href={safeExternalUrl(linkedinUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-indigo-600 hover:underline dark:text-cyan-300"
                          >
                            LinkedIn Profile <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    )}

                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.28)] transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
                      >
                        {savingProfile ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        Save Changes
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* -------------------- MY ACTIVITY TAB -------------------- */}
              {activeTab === "activity" && (
                <div className="glass-card rounded-3xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                        My Activity
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Your enrollments, live project applications, co-founder listings, and submissions.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {[
                      ["all", "All"],
                      ["competitions", "Competitions"],
                      ["projects", "Projects"],
                      ["cofounder", "Co-Founder"],
                      ["submissions", "Submissions"],
                    ].map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActivityFilter(id as ActivityFilter)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          activityFilter === id
                            ? "bg-indigo-600 text-white dark:bg-cyan-400 dark:text-slate-950"
                            : "border border-slate-300 bg-white/70 text-slate-700 hover:border-indigo-400 dark:border-white/15 dark:bg-white/5 dark:text-slate-300"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {mergedActivity.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center dark:border-white/15 dark:bg-white/[0.02]">
                      <Rocket className="mx-auto mb-2.5 h-8 w-8 text-indigo-500 dark:text-cyan-300" />
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        No activity here yet
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        Explore competitions, paid live projects, or startup briefs to start building your timeline.
                      </p>
                      <div className="mt-4 flex flex-wrap justify-center gap-2">
                        <Link
                          href="/compete"
                          className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white dark:bg-cyan-400 dark:text-slate-950"
                        >
                          Browse Competitions <ArrowRight className="h-3 w-3" />
                        </Link>
                        <Link
                          href="/projects"
                          className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-800 dark:border-white/15 dark:text-slate-200"
                        >
                          Live Projects
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {mergedActivity.map((item) => (
                        <div
                          key={item.key}
                          className="card-glow card-glow-cyan flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white/80 p-4 dark:bg-white/[0.03]"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-indigo-500/12 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-700 dark:bg-cyan-400/12 dark:text-cyan-300">
                                {item.kind}
                              </span>
                              <span className="text-xs text-slate-500 dark:text-slate-400">
                                {item.meta} · {formatDate(item.date)}
                              </span>
                            </div>
                            <h3 className="mt-1 truncate text-sm font-bold text-slate-900 dark:text-white">
                              {item.title}
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                              {item.subtitle}
                            </p>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <span className="rounded-full bg-emerald-500/12 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                              {item.status}
                            </span>
                            <Link
                              href={item.href}
                              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-cyan-300"
                            >
                              Open →
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* -------------------- SPEAKER BOOTH HISTORY TAB -------------------- */}
              {activeTab === "speaking" && (
                <div className="glass-card rounded-3xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                        Speaker Booth History
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Your past pitch diagnostics saved from the 30-Second Speaker Booth.
                      </p>
                    </div>
                    <Link
                      href="/speak"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 px-3.5 py-2 text-xs font-bold text-slate-950"
                    >
                      <Mic className="h-3.5 w-3.5" />
                      New Pitch Session
                    </Link>
                  </div>

                  {!activity?.speaker_booth_sessions.length ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center dark:border-white/15 dark:bg-white/[0.02]">
                      <Gauge className="mx-auto mb-2.5 h-8 w-8 text-indigo-500 dark:text-cyan-300" />
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        No speaking sessions saved yet
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        Head to the Speaker Booth, record or paste a pitch, and run Analyze to save your scorecard here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {activity.speaker_booth_sessions.map((s) => (
                        <div
                          key={s.id}
                          className="card-glow card-glow-emerald rounded-2xl border bg-white/80 p-4 space-y-3 dark:bg-white/[0.03]"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                              {formatDate(s.created_at)} · {s.word_count} words · {Math.round(s.duration_seconds)}s
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="rounded-full bg-indigo-500/12 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-200">
                                {Math.round(s.wpm)} WPM
                              </span>
                              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-cyan-300">
                                Fluency {s.fluency_score}/100 · {s.confidence_level}
                              </span>
                            </div>
                          </div>
                          <p className="rounded-xl bg-slate-100/80 px-3 py-2 text-xs italic leading-relaxed text-slate-700 dark:bg-slate-950/60 dark:text-slate-300">
                            &ldquo;{s.transcript_preview}&rdquo;
                          </p>
                          {s.feedback.length > 0 && (
                            <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                              {s.feedback.slice(0, 3).map((tip, idx) => (
                                <li key={idx} className="flex items-start gap-1.5">
                                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-cyan-300" />
                                  <span>{tip}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* -------------------- SECURITY & PASSWORD TAB -------------------- */}
              {activeTab === "security" && (
                <div className="space-y-6">
                  <form onSubmit={handlePasswordSubmit} className="glass-card rounded-3xl p-6 space-y-4">
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      Change Password
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Update the password protecting your InteractUp account.
                    </p>

                    {pwMsg && (
                      <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        {pwMsg}
                      </div>
                    )}
                    {pwErr && (
                      <div className="flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-200">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        {pwErr}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Current Password
                        </label>
                        <input
                          type="password"
                          required
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          New Password
                        </label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-cyan-400"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={pwBusy}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-60 cursor-pointer"
                    >
                      {pwBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                      Update Password
                    </button>
                  </form>

                  {/* Active Session Info */}
                  <div className="glass-card rounded-3xl p-6 space-y-3">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Active Session
                    </h3>
                    <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                      <div className="rounded-xl bg-slate-100/80 p-3 dark:bg-white/[0.04]">
                        <p className="text-slate-500 dark:text-slate-400">Signed in as</p>
                        <p className="mt-0.5 truncate font-bold text-slate-900 dark:text-white">
                          {profile?.email}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-100/80 p-3 dark:bg-white/[0.04]">
                        <p className="text-slate-500 dark:text-slate-400">Account Role</p>
                        <p className="mt-0.5 font-bold uppercase text-indigo-700 dark:text-cyan-300">
                          {profile?.role}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-100/80 p-3 dark:bg-white/[0.04]">
                        <p className="text-slate-500 dark:text-slate-400">Member Since</p>
                        <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
                          {formatDate(profile?.created_at || "")}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Danger Zone */}
                  <div className="card-glow card-glow-rose rounded-3xl border bg-rose-500/[0.06] p-6 space-y-3">
                    <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300">
                      <ShieldAlert className="h-5 w-5" />
                      <h3 className="text-base font-extrabold">Danger Zone</h3>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      Permanently delete your InteractUp account and all saved activity. This cannot be undone.
                    </p>
                    {!deleteOpen ? (
                      <button
                        type="button"
                        onClick={() => setDeleteOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-500/12 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-500/20 dark:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete Account
                      </button>
                    ) : (
                      <form onSubmit={handleDeleteAccount} className="space-y-3 pt-1">
                        {deleteErr && (
                          <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                            {deleteErr}
                          </p>
                        )}
                        <input
                          type="password"
                          required
                          value={deletePassword}
                          onChange={(e) => setDeletePassword(e.target.value)}
                          placeholder="Confirm your current password to delete"
                          className="w-full max-w-sm rounded-xl border border-rose-400/50 bg-white/90 px-3.5 py-2 text-sm text-slate-900 outline-none dark:bg-slate-950/60 dark:text-white"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="submit"
                            disabled={deleteBusy}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-60 cursor-pointer"
                          >
                            {deleteBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            Permanently Delete My Account
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteOpen(false);
                              setDeletePassword("");
                              setDeleteErr(null);
                            }}
                            className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-white/15 dark:text-slate-300 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )}

              {/* -------------------- SETTINGS & PREFERENCES TAB -------------------- */}
              {activeTab === "settings" && (
                <div className="glass-card rounded-3xl p-6 space-y-6">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      Settings &amp; Preferences
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Sync your visual theme and notification settings with your account.
                    </p>
                  </div>

                  {prefMsg && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      {prefMsg}
                    </div>
                  )}
                  {prefErr && (
                    <div className="flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-200">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {prefErr}
                    </div>
                  )}

                  {/* Theme picker */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Appearance Theme
                    </h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {[
                        {
                          id: "dark" as const,
                          label: "Midnight Neon (Dark)",
                          desc: "Obsidian backdrop with indigo and cyan neon glow.",
                          icon: Moon,
                        },
                        {
                          id: "light" as const,
                          label: "Adaptive Light",
                          desc: "Crisp cool-slate canvas with high-contrast cards.",
                          icon: Sun,
                        },
                      ].map((opt) => {
                        const TIcon = opt.icon;
                        const selected = (themePref || currentTheme) === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => void handleSavePreferences(opt.id)}
                            className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition cursor-pointer ${
                              selected
                                ? "border-indigo-500 bg-indigo-500/10 dark:border-cyan-400 dark:bg-cyan-400/12"
                                : "border-slate-300 bg-white/70 hover:border-indigo-400/60 dark:border-white/15 dark:bg-white/[0.03]"
                            }`}
                          >
                            <TIcon
                              className={`mt-0.5 h-5 w-5 shrink-0 ${
                                selected
                                  ? "text-indigo-600 dark:text-cyan-300"
                                  : "text-slate-500 dark:text-slate-400"
                              }`}
                            />
                            <div>
                              <p className="text-sm font-bold text-slate-900 dark:text-white">
                                {opt.label}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                                {opt.desc}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Notification toggles */}
                  <div className="space-y-3 border-t border-slate-200/80 pt-5 dark:border-white/10">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Notifications
                    </h3>
                    {[
                      {
                        label: "Email Updates",
                        desc: "Announcements on hackathons, debates, and new cohorts.",
                        icon: Mail,
                        checked: notifEmail,
                        toggle: () => setNotifEmail((v) => !v),
                      },
                      {
                        label: "Activity & Deadline Alerts",
                        desc: "Reminders for upcoming registrations and live project timelines.",
                        icon: Bell,
                        checked: notifActivity,
                        toggle: () => setNotifActivity((v) => !v),
                      },
                    ].map((row) => {
                      const NIcon = row.icon;
                      return (
                        <div
                          key={row.label}
                          className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white/80 p-4 dark:border-white/10 dark:bg-white/[0.03]"
                        >
                          <div className="flex items-start gap-3">
                            <NIcon className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-cyan-300" />
                            <div>
                              <p className="text-sm font-bold text-slate-900 dark:text-white">
                                {row.label}
                              </p>
                              <p className="text-xs text-slate-600 dark:text-slate-400">
                                {row.desc}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={row.checked}
                            onClick={row.toggle}
                            className={`relative h-6 w-11 shrink-0 rounded-full transition cursor-pointer ${
                              row.checked
                                ? "bg-indigo-600 dark:bg-cyan-400"
                                : "bg-slate-300 dark:bg-white/20"
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                                row.checked ? "left-5" : "left-0.5"
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}

                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        disabled={prefBusy}
                        onClick={() => void handleSavePreferences()}
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-60 cursor-pointer"
                      >
                        {prefBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        Save Preferences
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-6xl items-center justify-center px-4">
          <div className="glass-card h-72 w-full animate-pulse rounded-3xl" />
        </div>
      }
    >
      <ProfileHubContent />
    </Suspense>
  );
}
