import { API_BASE_URL, authHeaders } from "./api";

async function ecoFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: authHeaders(init?.headers),
    cache: "no-store",
  });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (typeof body?.detail === "string") detail = body.detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return (await res.json()) as T;
}

// ---- Certificates ----
export interface CertificateRecord {
  certificate_id: string;
  holder_name: string;
  achievement: string;
  program: string;
  streak_level: number;
  issued_date: string;
  institution: string;
  verification_status: string;
}

export function verifyCertificateById(certId: string) {
  return ecoFetch<{ verified: boolean; certificate: CertificateRecord }>(
    `/api/certificates/${encodeURIComponent(certId.trim())}`
  );
}

// ---- Streak Arena ----
export interface ArenaBlock {
  id: string;
  name: string;
  zone: string;
  owner: string;
  streak: number;
  row: number;
  col: number;
  event_origin: string;
  minted_at: string;
  status: string;
}

export interface ArenaData {
  blocks: ArenaBlock[];
  leaderboard: { player: string; blocks: number; streak: number }[];
  recent_captures: {
    id: string;
    block_id: string;
    block_name: string;
    player: string;
    action: string;
    timestamp: string;
  }[];
  challenges: {
    challenge_id: string;
    block_id: string;
    block_name: string;
    defender: string;
    challenger_name: string;
    format: string;
    status: string;
    created_at: string;
  }[];
}

export function fetchArena() {
  return ecoFetch<ArenaData>("/api/arena");
}

export function sendArenaChallenge(payload: {
  challenger_name: string;
  challenger_email: string;
  block_id: string;
  format: string;
  note?: string;
}) {
  return ecoFetch<{ status: string; message: string; challenge: { challenge_id: string } }>(
    "/api/arena/challenges",
    { method: "POST", body: JSON.stringify(payload) }
  );
}

// ---- Launchpad & Mind Nutrients ----
export interface CoFounderMatch {
  match_id: string;
  name: string;
  email: string;
  idea_title: string;
  idea_summary: string;
  skills_have: string;
  skills_needed: string;
  stage: string;
  created_at: string;
}

export function fetchCoFounderMatches() {
  return ecoFetch<{ matches: CoFounderMatch[]; total: number }>("/api/cofounder-matches");
}

export function submitCoFounderMatch(payload: {
  name: string;
  email: string;
  idea_title: string;
  idea_summary: string;
  skills_have: string;
  skills_needed: string;
  stage: string;
}) {
  return ecoFetch<{ status: string; message: string; match: CoFounderMatch }>(
    "/api/cofounder-matches",
    { method: "POST", body: JSON.stringify(payload) }
  );
}

export function applyMindNutrients(payload: {
  name: string;
  email: string;
  college: string;
  domain: string;
  teach_topic: string;
  why_join?: string;
}) {
  return ecoFetch<{
    status: string;
    message: string;
    application: { application_id: string };
  }>("/api/mind-nutrients/apply", { method: "POST", body: JSON.stringify(payload) });
}

// ---- University Immersion ----
export function submitImmersionProposal(payload: {
  institution: string;
  contact_name: string;
  email: string;
  phone?: string;
  days: number;
  students: number;
  tier: "standard" | "deluxe" | "executive";
  notes?: string;
}) {
  return ecoFetch<{
    status: string;
    message: string;
    proposal: { proposal_id: string; estimated_total_inr: number };
  }>("/api/immersion/proposal", { method: "POST", body: JSON.stringify(payload) });
}

// ---- Committee, Portal & Admin ----
export interface CommitteeMember {
  id: string;
  name: string;
  role: string;
  tenure: string;
  campus: string;
  department: string;
  appreciation_points: number;
  demerit_points: number;
  warnings: number;
  bio: string;
  photo_url?: string;
  linkedin_url: string;
}

export interface AppreciationTask {
  id: string;
  title: string;
  category: string;
  points: number;
  description: string;
  status: string;
  claimed_by: string[];
}

export interface AppreciationLog {
  id: string;
  member_id: string;
  member_name: string;
  type: "appreciation" | "demerit" | "warning";
  points: number;
  reason: string;
  created_at: string;
  revoked: boolean;
}

export interface VaultThresholds {
  offer_letter: number;
  tenure_certificate: number;
  lor: number;
  alum_guild: number;
  board_share: number;
  community_fund: number;
}

export interface CommitteePayload {
  members: CommitteeMember[];
  tenures: string[];
  tasks: AppreciationTask[];
  logs: AppreciationLog[];
  vault_thresholds: VaultThresholds;
}

export function fetchCommittee() {
  return ecoFetch<CommitteePayload>("/api/committee");
}

export function addCommitteeMember(payload: {
  name: string;
  role: string;
  tenure: string;
  campus: string;
  department: string;
  bio?: string;
  photo_url?: string;
}) {
  return ecoFetch<{ status: string; member: CommitteeMember }>("/api/committee/members", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function issueCommitteePoints(payload: {
  member_id: string;
  type: "appreciation" | "demerit" | "warning";
  points: number;
  reason: string;
}) {
  return ecoFetch<{ status: string; log: AppreciationLog; member: CommitteeMember }>(
    "/api/committee/points",
    { method: "POST", body: JSON.stringify(payload) }
  );
}

export function revokeCommitteeLog(logId: string) {
  return ecoFetch<{ status: string; log: AppreciationLog }>(
    `/api/committee/logs/${encodeURIComponent(logId)}/revoke`,
    { method: "POST" }
  );
}

export function createCommitteeTask(payload: {
  title: string;
  category: string;
  points: number;
  description: string;
}) {
  return ecoFetch<{ status: string; task: AppreciationTask }>("/api/committee/tasks", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function claimCommitteeTask(taskId: string, memberName: string) {
  return ecoFetch<{ status: string; task: AppreciationTask }>(
    `/api/committee/tasks/${encodeURIComponent(taskId)}/claim`,
    { method: "POST", body: JSON.stringify({ member_name: memberName }) }
  );
}

export function submitPeerReview(payload: {
  reviewer_name: string;
  teammate_name: string;
  rating: number;
  feedback: string;
}) {
  return ecoFetch<{ status: string; message: string; review: { id: string } }>(
    "/api/committee/reviews",
    { method: "POST", body: JSON.stringify(payload) }
  );
}

export function fetchPeerReviews() {
  return ecoFetch<{
    reviews: {
      id: string;
      reviewer_name: string;
      teammate_name: string;
      rating: number;
      feedback: string;
      created_at: string;
    }[];
    total: number;
  }>("/api/committee/reviews");
}

export function requestOfferLetter(payload: {
  member_name: string;
  email: string;
  tenure: string;
}) {
  return ecoFetch<{
    status: string;
    message: string;
    request: { request_id: string };
  }>("/api/committee/offer-letters", { method: "POST", body: JSON.stringify(payload) });
}

export function fetchOfferLetters() {
  return ecoFetch<{
    requests: {
      request_id: string;
      member_name: string;
      email: string;
      tenure: string;
      status: string;
      created_at: string;
    }[];
    total: number;
  }>("/api/committee/offer-letters");
}

export function updateVaultThresholds(payload: VaultThresholds) {
  return ecoFetch<{ status: string; vault_thresholds: VaultThresholds }>(
    "/api/committee/vault-thresholds",
    { method: "PATCH", body: JSON.stringify(payload) }
  );
}

export function createCompetition(payload: {
  title: string;
  category: string;
  prize_pool: string;
  deadline: string;
  mode: string;
  team_size: string;
  summary: string;
}) {
  return ecoFetch<{ status: string; event: { id: string; title: string } }>("/api/events", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function submitCollaboration(payload: {
  inquiry_type: "volunteering" | "college_chapter" | "corporate" | "university";
  organization: string;
  name: string;
  email: string;
  phone?: string;
  message?: string;
}) {
  return ecoFetch<{
    status: string;
    message: string;
    inquiry: { inquiry_id: string };
  }>("/api/collaborations", { method: "POST", body: JSON.stringify(payload) });
}
