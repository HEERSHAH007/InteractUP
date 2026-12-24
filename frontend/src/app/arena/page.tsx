"use client";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Flame,
  Loader2,
  ShieldCheck,
  Swords,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useMascot } from "@/components/MascotContext";
import { useAuth } from "@/context/AuthContext";
import { emitAppNotification } from "@/context/NotificationContext";
import {
  fetchArena,
  sendArenaChallenge,
  verifyCertificateById,
  type ArenaBlock,
  type ArenaData,
  type CertificateRecord,
} from "@/lib/ecosystemApi";

export default function ArenaPage() {
  const { setAction } = useMascot();
  const { user, requireAuth } = useAuth();
  const [arena, setArena] = useState<ArenaData | null>(null);
  const [selectedBlock, setSelectedBlock] = useState<ArenaBlock | null>(null);

  // Streak Simulator
  const [simStreak, setSimStreak] = useState(4);
  const [simPaused, setSimPaused] = useState(false);

  // 1v1 Block Challenge form
  const [chName, setChName] = useState("");
  const [chEmail, setChEmail] = useState("");
  const [chFormat, setChFormat] = useState("Turncoat Debate (3 min)");
  const [chNote, setChNote] = useState("");
  const [chBusy, setChBusy] = useState(false);
  const [chDone, setChDone] = useState<string | null>(null);
  const [chErr, setChErr] = useState<string | null>(null);

  // Certificate verification
  const [certInput, setCertInput] = useState("IU-CERT-2026-001");
  const [certLoading, setCertLoading] = useState(false);
  const [certErr, setCertErr] = useState<string | null>(null);
  const [verifiedCert, setVerifiedCert] = useState<CertificateRecord | null>(null);

  const loadArena = useCallback(async () => {
    try {
      const data = await fetchArena();
      setArena(data);
      setSelectedBlock((prev) => prev ?? data.blocks[0] ?? null);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    setAction("celebrate");
    void loadArena();
  }, [setAction, loadArena]);

  useEffect(() => {
    if (user) {
      setChName((prev) => prev || user.full_name);
      setChEmail((prev) => prev || user.email);
    }
  }, [user]);

  const handleChallenge = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedBlock) return;
    if (!requireAuth(`challenge ${selectedBlock.name}`)) return;
    setChBusy(true);
    setChErr(null);
    setChDone(null);
    try {
      const res = await sendArenaChallenge({
        challenger_name: chName.trim(),
        challenger_email: chEmail.trim(),
        block_id: selectedBlock.id,
        format: chFormat,
        note: chNote.trim() || undefined,
      });
      setChDone(res.challenge.challenge_id);
      setChNote("");
      emitAppNotification({
        title: `1v1 challenge sent`,
        message: `Challenged ${selectedBlock.name} (${chFormat}).`,
        type: "competition",
        href: "/arena",
      });
      void loadArena();
    } catch (err) {
      setChErr(err instanceof Error ? err.message : "Could not send challenge.");
    } finally {
      setChBusy(false);
    }
  };

  const handleVerifyCert = async (e: FormEvent) => {
    e.preventDefault();
    if (!certInput.trim()) return;
    setCertLoading(true);
    setCertErr(null);
    setVerifiedCert(null);
    try {
      const res = await verifyCertificateById(certInput);
      setVerifiedCert(res.certificate);
      setAction("celebrate");
    } catch (err) {
      setCertErr(err instanceof Error ? err.message : "Certificate not found.");
    } finally {
      setCertLoading(false);
    }
  };

  return (
    <div className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="pointer-events-auto space-y-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-cyan-300">
              <Swords className="h-3.5 w-3.5" />
              Streak Arena &amp; Certificate Verification
            </div>
            <h1 className="mt-2.5 text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
              Conquest Frontier &amp; <span className="text-neon-gradient">Verified Streaks</span>
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Central event wins mint permanent blocks on the landmass. Losing pauses your streak—your earned rank never resets.
            </p>
          </div>
          <Link
            href="/compete"
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white/75 px-4 py-2 text-xs font-semibold text-slate-800 dark:border-white/15 dark:bg-white/[0.04] dark:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Competitions
          </Link>
        </header>

        {/* Frontier Map + Block Details & 1v1 Challenge */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="glass-card card-glow-cyan rounded-3xl p-6 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Streak Arena Frontier Map
              </h2>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Select a block to inspect or challenge
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(arena?.blocks ?? []).map((b) => {
                const isSelected = selectedBlock?.id === b.id;
                const open = b.owner === "Unclaimed";
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setSelectedBlock(b);
                      setChDone(null);
                      setChErr(null);
                    }}
                    className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                      isSelected
                        ? "border-cyan-400 bg-cyan-400/20 shadow-[0_0_20px_rgba(34,211,238,0.25)]"
                        : open
                          ? "border-dashed border-slate-300 bg-white/40 hover:border-indigo-400 dark:border-white/20 dark:bg-white/[0.02]"
                          : "border-indigo-400/30 bg-indigo-500/10 hover:border-cyan-400/60"
                    }`}
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-300">
                      {b.id}
                    </p>
                    <p className="mt-1 truncate text-xs font-extrabold text-slate-900 dark:text-white">
                      {b.name}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-slate-600 dark:text-slate-300">
                      {b.owner}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[10px]">
                      <span className="inline-flex items-center gap-0.5 font-bold text-amber-600 dark:text-amber-300">
                        <Flame className="h-3 w-3" /> {b.streak}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">{b.status}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Recent Captures */}
            <div className="mt-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Recent Block Minting &amp; Captures
              </h3>
              <div className="mt-2 space-y-2">
                {(arena?.recent_captures ?? []).map((cap) => (
                  <div
                    key={cap.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-white/50 px-3 py-2 text-xs dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <span>
                      <strong className="text-slate-900 dark:text-white">{cap.player}</strong>{" "}
                      — {cap.action}
                    </span>
                    <span className="font-mono text-[10px] text-cyan-600 dark:text-cyan-300">
                      {cap.block_id}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Block Details + 1v1 Challenge */}
          <div className="glass-card card-glow-indigo rounded-3xl p-6 lg:col-span-5">
            {selectedBlock ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-cyan-400/15 dark:text-cyan-300">
                    Block Details · {selectedBlock.id}
                  </span>
                  <span className="text-xs font-bold text-amber-600 dark:text-amber-300">
                    🔥 Streak {selectedBlock.streak}
                  </span>
                </div>
                <h2 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                  {selectedBlock.name}
                </h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Zone: <strong>{selectedBlock.zone}</strong> · Origin:{" "}
                  <strong>{selectedBlock.event_origin}</strong>
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Current Holder: <strong className="text-slate-900 dark:text-white">{selectedBlock.owner}</strong> ({selectedBlock.status})
                </p>

                <hr className="my-4 border-slate-200/70 dark:border-white/10" />

                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Send 1v1 Block Challenge
                </h3>
                {chDone && (
                  <div className="mt-2 flex items-center gap-2 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Challenge logged! ID: <strong>{chDone}</strong>
                  </div>
                )}
                {chErr && (
                  <div className="mt-2 flex items-center gap-2 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {chErr}
                  </div>
                )}
                <form onSubmit={handleChallenge} className="mt-3 space-y-2.5">
                  <input
                    type="text"
                    required
                    value={chName}
                    onChange={(e) => setChName(e.target.value)}
                    placeholder="Your Player Name"
                    className="w-full rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                  />
                  <input
                    type="email"
                    required
                    value={chEmail}
                    onChange={(e) => setChEmail(e.target.value)}
                    placeholder="Registered Email"
                    className="w-full rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                  />
                  <select
                    value={chFormat}
                    onChange={(e) => setChFormat(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white/90 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="Turncoat Debate (3 min)">Turncoat Debate (3 min)</option>
                    <option value="Impromptu JAM Clash">Impromptu JAM Clash</option>
                    <option value="Mock Press Face-Off">Mock Press Face-Off</option>
                    <option value="Rapid Pitch Battle">Rapid Pitch Battle</option>
                  </select>
                  <input
                    type="text"
                    value={chNote}
                    onChange={(e) => setChNote(e.target.value)}
                    placeholder="Preferred slot / note (optional)"
                    className="w-full rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={chBusy}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 py-2.5 text-xs font-bold text-slate-950 cursor-pointer"
                  >
                    {chBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Send Challenge Request
                  </button>
                </form>
              </>
            ) : (
              <p className="text-xs text-slate-500">Loading Frontier Map…</p>
            )}
          </div>
        </section>

        {/* Leaderboard + Streak Simulator */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="glass-card card-glow-cyan rounded-3xl p-6 lg:col-span-6">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-cyan-500 dark:text-cyan-300" />
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Conquest Leaderboard
              </h2>
            </div>
            <div className="mt-4 space-y-2">
              {(arena?.leaderboard ?? []).map((row, i) => (
                <div
                  key={row.player}
                  className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-white/50 px-3.5 py-2.5 text-xs dark:border-white/10 dark:bg-white/[0.03]"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500/20 font-bold text-indigo-700 dark:text-cyan-300">
                      {i + 1}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {row.player}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-600 dark:text-slate-300">
                      {row.blocks} blocks
                    </span>
                    <span className="font-bold text-amber-600 dark:text-amber-300">
                      🔥 {row.streak}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Streak Simulator */}
          <div className="glass-card card-glow-amber rounded-3xl p-6 lg:col-span-6">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Streak Simulator
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              <strong>Pauses on Loss:</strong> Losing does NOT reset your rank. Your next win picks up right where your streak paused.
            </p>
            <div className="card-glow card-glow-amber mt-4 flex items-center justify-between rounded-2xl border bg-white/60 p-4 dark:bg-white/[0.03]">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-500">
                  Current Level
                </p>
                <p className="mt-0.5 text-4xl font-extrabold text-slate-900 dark:text-white">
                  {simStreak}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  simPaused
                    ? "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                    : "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                }`}
              >
                {simPaused ? "Paused (Rank Saved)" : "Active Climb"}
              </span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setSimPaused(false);
                  setSimStreak((s) => s + 1);
                }}
                className="rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
              >
                Simulate Win (+1)
              </button>
              <button
                type="button"
                onClick={() => setSimPaused(true)}
                className="rounded-full border border-amber-400/40 bg-amber-500/10 px-4 py-2 text-xs font-bold text-amber-700 dark:text-amber-300 cursor-pointer"
              >
                Simulate Loss (Pause)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimStreak(4);
                  setSimPaused(false);
                }}
                className="rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-white/15 dark:text-slate-300 cursor-pointer"
              >
                Reset Demo
              </button>
            </div>
          </div>
        </section>

        {/* Certificate Streak System & Verify by ID */}
        <section className="glass-card card-glow-emerald grid grid-cols-1 gap-6 rounded-3xl p-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Certificate Streak System
            </div>
            <h2 className="mt-2.5 text-xl font-extrabold text-slate-900 dark:text-white">
              Verify Certificate by ID
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Try sample IDs: <code className="text-cyan-500">IU-CERT-2026-001</code>,{" "}
              <code className="text-cyan-500">IU-CERT-2026-002</code>, or{" "}
              <code className="text-cyan-500">IU-CERT-2026-003</code>.
            </p>
            <form onSubmit={handleVerifyCert} className="mt-4 flex gap-2">
              <input
                type="text"
                required
                value={certInput}
                onChange={(e) => setCertInput(e.target.value)}
                placeholder="IU-CERT-2026-001"
                className="flex-1 rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-xs text-slate-900 outline-none focus:border-cyan-400 dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
              <button
                type="submit"
                disabled={certLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
              >
                {certLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Verify
              </button>
            </form>
            {certErr && (
              <div className="mt-3 flex items-start gap-2 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{certErr}</span>
              </div>
            )}
          </div>

          <div className="lg:col-span-7">
            {verifiedCert ? (
              <div className="card-glow card-glow-cyan rounded-3xl border bg-gradient-to-br from-indigo-950/90 via-slate-950 to-cyan-950/60 p-6 text-white">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Verified Achievement Certificate
                  </span>
                  <img
                    src="/images/branding/badge.png"
                    alt="InteractUp Verified Badge"
                    loading="lazy"
                    className="h-12 w-12 rounded-full border border-cyan-400/40 object-contain"
                  />
                </div>
                <p className="mt-5 text-[11px] uppercase tracking-[0.18em] text-cyan-300">
                  Awarded To
                </p>
                <h3 className="mt-1 text-2xl font-extrabold">{verifiedCert.holder_name}</h3>
                <p className="mt-1 text-sm font-semibold text-slate-200">
                  {verifiedCert.achievement}
                </p>
                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-xs text-slate-300 sm:grid-cols-4">
                  <div>
                    <p className="text-[10px] text-slate-400">Cert ID</p>
                    <p className="font-mono font-bold text-white">{verifiedCert.certificate_id}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Program</p>
                    <p className="font-semibold text-white">{verifiedCert.program}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Streak Level</p>
                    <p className="font-bold text-amber-300">Level {verifiedCert.streak_level}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Issued</p>
                    <p className="font-semibold text-white">{verifiedCert.issued_date}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-end gap-2 border-t border-white/10 pt-3">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">
                    Authorized Signatory
                  </span>
                  <img
                    src="/images/branding/sig_aditya.svg"
                    alt="Authorized signatory"
                    loading="lazy"
                    className="h-7 w-auto opacity-90"
                  />
                </div>
              </div>
            ) : (
              <div className="flex h-full items-center justify-center rounded-3xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-white/15 dark:text-slate-400">
                Enter a Certificate ID on the left to display its verified LinkedIn-ready credential card.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
