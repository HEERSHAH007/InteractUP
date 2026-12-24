const DEFAULT_API_URL =
  process.env.NODE_ENV === "production"
    ? "https://interactup-production.up.railway.app"
    : "http://127.0.0.1:8000";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || DEFAULT_API_URL;

export const AUTH_TOKEN_KEY = "interactup_auth_token";
export const AUTH_USER_KEY = "interactup_auth_user";

export function getStoredAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function authHeaders(extra?: HeadersInit): HeadersInit {
  const token = getStoredAuthToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(extra ?? {}),
  };
}

export interface AuthUser {
  id: string;
  full_name: string;
  email: string;
  role: "member" | "committee" | "admin" | string;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

export interface HealthResponse {
  status: "ok";
}

export interface EventItem {
  id: string;
  title: string;
  category: string;
  prize_pool: string;
  prize_pool_inr: number;
  tags: string[];
  deadline: string;
  participant_count: number;
  team_size: string;
  mode: string;
  tracks: string[];
  summary: string;
}

export interface EventsResponse {
  events: EventItem[];
  total: number;
}

export interface RegistrationPayload {
  event_id: string;
  name: string;
  email: string;
  college: string;
  track: string;
}

export interface RegistrationResponse {
  status: "confirmed";
  message: string;
  registration: {
    registration_id: string;
    event_id: string;
    event_title: string;
    name: string;
    email: string;
    college: string;
    track: string;
    created_at: string;
  };
  participant_count: number;
}

export interface ProjectItem {
  id: string;
  title: string;
  partner: string;
  stipend: string;
  stipend_type: string;
  tags: string[];
  status: string;
  applicant_count: number;
  duration: string;
  location: string;
  summary: string;
}

export interface ProjectsResponse {
  projects: ProjectItem[];
  total: number;
}

export interface ProjectApplicationPayload {
  project_id: string;
  name: string;
  email: string;
  college: string;
  year_of_study?: string;
  experience?: string;
  portfolio_url?: string;
}

export interface ProjectApplicationResponse {
  status: "submitted";
  message: string;
  application: {
    application_id: string;
    project_id: string;
    project_title: string;
    name: string;
    email: string;
    college: string;
    year_of_study: string;
    experience: string;
    portfolio_url: string;
    created_at: string;
  };
  applicant_count: number;
}

export interface CampusItem {
  id: string;
  name: string;
  region: string;
  chapter_count: number;
  coordinates: {
    lat: number;
    lng: number;
  };
  featured_institutions: string[];
  active_drives: number;
  hub_lead_status: string;
}

export interface CampusesResponse {
  campuses: CampusItem[];
  total: number;
}

export interface CampusInquiryPayload {
  campus_id?: string | null;
  city?: string;
  institution: string;
  name: string;
  email: string;
  phone?: string;
  message?: string;
}

export interface CampusInquiryResponse {
  status: "received";
  message: string;
  inquiry: {
    inquiry_id: string;
    campus_id: string | null;
    campus_name: string | null;
    city: string;
    institution: string;
    name: string;
    email: string;
    phone: string;
    message: string;
    created_at: string;
  };
}

export interface SpeakerAnalyzePayload {
  transcript: string;
  duration_seconds: number;
}

export interface SpeakerAnalyzeResponse {
  fluency_score: number;
  wpm: number;
  word_count: number;
  filler_words: {
    count: number;
    detected: string[];
    breakdown: Record<string, number>;
  };
  confidence_level: "High" | "Strong" | "Building";
  feedback: string[];
}

// ---------------------------------------------------------------------------
// Safe mock fallbacks if FastAPI backend is temporarily unreachable
// ---------------------------------------------------------------------------

export const FALLBACK_EVENTS: EventItem[] = [
  {
    id: "nexus-national-hackathon",
    title: "Nexus National Hackathon",
    category: "Tech & Product",
    prize_pool: "₹5,00,000",
    prize_pool_inr: 500000,
    tags: ["AI/ML", "Full-Stack", "3D Web", "FinTech"],
    deadline: "2027-01-20",
    participant_count: 428,
    team_size: "2-4 members",
    mode: "Hybrid Finals · New Delhi",
    tracks: [
      "Applied AI Agents",
      "Interactive 3D Commerce",
      "EdTech & Campus OS",
      "Climate & Civic Tech",
    ],
    summary:
      "36-hour flagship national build sprint pairing student engineering teams with industry mentors to ship production-ready prototypes.",
  },
  {
    id: "impromptu-debates-league",
    title: "Impromptu Debates League",
    category: "Public Speaking",
    prize_pool: "₹1,50,000",
    prize_pool_inr: 150000,
    tags: ["Parliamentary", "On-the-Spot", "Policy", "Rhetoric"],
    deadline: "2027-01-14",
    participant_count: 264,
    team_size: "Solo / Duo",
    mode: "Live Rounds · Pan-India",
    tracks: ["Tech & Governance", "Markets & Macroeconomics", "Culture & Media"],
    summary:
      "Rapid-fire extemporaneous debate circuit testing clarity of thought, rebuttal agility, and stage command under tight clocks.",
  },
  {
    id: "national-case-league",
    title: "National Case League",
    category: "Strategy & Consulting",
    prize_pool: "₹3,00,000",
    prize_pool_inr: 300000,
    tags: ["Strategy", "GTM", "Unit Economics", "Boardroom"],
    deadline: "2027-01-18",
    participant_count: 352,
    team_size: "2-3 members",
    mode: "Virtual + Grand Jury",
    tracks: ["Consumer Brand Turnaround", "SaaS Pricing & Expansion", "EV Supply Chain"],
    summary:
      "Solve real corporate briefs judged by consulting partners and founders, culminating in a live 12-minute executive pitch.",
  },
  {
    id: "mock-press-championship",
    title: "Mock Press Championship",
    category: "Media & Communication",
    prize_pool: "₹1,25,000",
    prize_pool_inr: 125000,
    tags: ["Crisis PR", "Journalism", "Q&A", "Executive Poise"],
    deadline: "2027-01-25",
    participant_count: 197,
    team_size: "Solo",
    mode: "Live Press Room",
    tracks: ["Startup Crisis Response", "Public Policy Briefing", "Product Launch Keynote"],
    summary:
      "Step into a simulated national press briefing where sharp questioning tests composure, framing, and evidence-backed communication.",
  },
];

export const FALLBACK_PROJECTS: ProjectItem[] = [
  {
    id: "retail-brand-mystery-audit",
    title: "Retail Brand Mystery Audit",
    partner: "Leading Apparel & Lifestyle Network",
    stipend: "₹12,000 – ₹18,000",
    stipend_type: "Per Assignment Cycle",
    tags: ["Field Ops", "CX Audit", "Retail", "Reporting"],
    status: "Open",
    applicant_count: 143,
    duration: "3 weeks",
    location: "Metro & Tier-1 Cities",
    summary:
      "Evaluate store experience, staff responsiveness, visual merchandising, and checkout friction across flagship retail outlets.",
  },
  {
    id: "campus-ambassador-activation",
    title: "Campus Ambassador Activation",
    partner: "Consumer Tech & FinTech Brands",
    stipend: "₹10,000 + Performance Bonus",
    stipend_type: "Monthly Stipend",
    tags: ["Growth", "Community", "Events", "Marketing"],
    status: "Open",
    applicant_count: 318,
    duration: "6 weeks",
    location: "Pan-India Campuses",
    summary:
      "Lead high-energy product launches, demo booths, and student referral sprints on your campus with measurable acquisition KPIs.",
  },
  {
    id: "corporate-fixed-asset-audit",
    title: "Corporate Fixed Asset Audit",
    partner: "Enterprise Operations & Advisory Group",
    stipend: "₹15,000 – ₹22,000",
    stipend_type: "Project Stipend",
    tags: ["Audit", "Finance", "Verification", "Excel"],
    status: "Filling Fast",
    applicant_count: 89,
    duration: "4 weeks",
    location: "Delhi NCR, Mumbai, Bengaluru, Pune",
    summary:
      "Conduct structured physical verification, tagging reconciliation, and discrepancy reporting for enterprise fixed asset registers.",
  },
  {
    id: "consumer-behavior-market-research",
    title: "Consumer Behavior Market Research",
    partner: "D2C & FMCG Insights Practice",
    stipend: "₹14,000 – ₹20,000",
    stipend_type: "Project Stipend",
    tags: ["Research", "Surveys", "Analytics", "Insights"],
    status: "Open",
    applicant_count: 176,
    duration: "4 weeks",
    location: "Hybrid · Pan-India",
    summary:
      "Design student-segment surveys, run qualitative intercept interviews, and synthesize pricing and purchase-intent insights.",
  },
];

export const FALLBACK_CAMPUSES: CampusItem[] = [
  {
    id: "delhi-ncr",
    name: "Delhi NCR",
    region: "North",
    chapter_count: 34,
    coordinates: { lat: 28.6139, lng: 77.209 },
    featured_institutions: ["SRCC", "DTU", "NSUT", "Ashoka University"],
    active_drives: 12,
    hub_lead_status: "Active HQ",
  },
  {
    id: "mumbai",
    name: "Mumbai",
    region: "West",
    chapter_count: 28,
    coordinates: { lat: 19.076, lng: 72.8777 },
    featured_institutions: ["IIT Bombay", "NMIMS", "St. Xavier's", "VJTI"],
    active_drives: 9,
    hub_lead_status: "Active Hub",
  },
  {
    id: "bengaluru",
    name: "Bengaluru",
    region: "South",
    chapter_count: 31,
    coordinates: { lat: 12.9716, lng: 77.5946 },
    featured_institutions: ["RVCE", "PES University", "BMSCE", "Christ University"],
    active_drives: 14,
    hub_lead_status: "Active Hub",
  },
  {
    id: "pune",
    name: "Pune",
    region: "West",
    chapter_count: 21,
    coordinates: { lat: 18.5204, lng: 73.8567 },
    featured_institutions: ["COEP", "Symbiosis (SIBM)", "PICT", "MIT-WPU"],
    active_drives: 7,
    hub_lead_status: "Active Hub",
  },
  {
    id: "anand-vadodara",
    name: "Anand / Vadodara",
    region: "West",
    chapter_count: 16,
    coordinates: { lat: 22.3072, lng: 73.1812 },
    featured_institutions: ["MSU Baroda", "BVM Engineering", "IRMA", "Parul University"],
    active_drives: 6,
    hub_lead_status: "Growing Hub",
  },
];

// ---------------------------------------------------------------------------
// Internal fetch helper
// ---------------------------------------------------------------------------

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: authHeaders(init?.headers),
    cache: "no-store",
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (typeof errBody?.detail === "string") {
        detail = errBody.detail;
      }
    } catch {
      // ignore json parse error
    }
    const err = new Error(detail) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  return (await res.json()) as T;
}

export function authSignUp(payload: {
  full_name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return requestJson<AuthResponse>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function authSignIn(payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return requestJson<AuthResponse>("/api/auth/signin", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function authMe(tokenOverride?: string): Promise<AuthUser> {
  return requestJson<AuthUser>("/api/auth/me", {
    headers: tokenOverride ? { Authorization: `Bearer ${tokenOverride}` } : undefined,
  });
}

// ---------------------------------------------------------------------------
// Profile & Account Hub API helpers (Neon PostgreSQL, JWT-protected)
// ---------------------------------------------------------------------------

export interface FullProfile extends AuthUser {
  bio: string;
  college: string;
  campus_chapter: string;
  skills: string[];
  github_url: string;
  linkedin_url: string;
  theme_preference: "dark" | "light";
  notifications_email: boolean;
  notifications_activity: boolean;
}

export interface ProfileUpdatePayload {
  full_name?: string;
  bio?: string;
  college?: string;
  campus_chapter?: string;
  skills?: string[];
  github_url?: string;
  linkedin_url?: string;
  theme_preference?: "dark" | "light";
  notifications_email?: boolean;
  notifications_activity?: boolean;
}

export interface ProfileActivityResponse {
  summary: {
    competitions_joined: number;
    projects_applied: number;
    speaking_sessions: number;
    cofounder_listings: number;
    submissions_total: number;
  };
  registrations: {
    id: string;
    event_id: string;
    event_title: string;
    college: string;
    track: string;
    status: string;
    created_at: string;
  }[];
  project_applications: {
    id: string;
    project_id: string;
    project_title: string;
    college: string;
    year_of_study: string;
    status: string;
    created_at: string;
  }[];
  cofounder_listings: {
    id: string;
    idea_title: string;
    idea_summary: string;
    skills_have: string;
    skills_needed: string;
    stage: string;
    status: string;
    created_at: string;
  }[];
  mind_nutrients_applications: {
    id: string;
    college: string;
    domain: string;
    teach_topic: string;
    status: string;
    created_at: string;
  }[];
  immersion_proposals: {
    id: string;
    institution: string;
    days: number;
    students: number;
    tier: string;
    estimated_total_inr: number;
    status: string;
    created_at: string;
  }[];
  speaker_booth_sessions: {
    id: string;
    transcript_preview: string;
    duration_seconds: number;
    word_count: number;
    wpm: number;
    filler_count: number;
    fluency_score: number;
    confidence_level: string;
    feedback: string[];
    created_at: string;
  }[];
}

export function fetchMyProfile(): Promise<FullProfile> {
  return requestJson<FullProfile>("/api/profile/me");
}

export function updateMyProfile(payload: ProfileUpdatePayload): Promise<FullProfile> {
  return requestJson<FullProfile>("/api/profile/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function fetchMyActivity(): Promise<ProfileActivityResponse> {
  return requestJson<ProfileActivityResponse>("/api/profile/activity");
}

export function changeMyPassword(payload: {
  current_password: string;
  new_password: string;
}): Promise<{ status: string; message: string }> {
  return requestJson<{ status: string; message: string }>("/api/profile/change-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteMyAccount(password: string): Promise<{ status: string; message: string }> {
  return requestJson<{ status: string; message: string }>("/api/profile/me", {
    method: "DELETE",
    body: JSON.stringify({ password }),
  });
}

// ---------------------------------------------------------------------------
// Public typed API helpers
// ---------------------------------------------------------------------------

export async function checkHealth(): Promise<{ data: HealthResponse; live: boolean }> {
  try {
    const data = await requestJson<HealthResponse>("/api/health");
    return { data, live: true };
  } catch {
    return { data: { status: "ok" }, live: false };
  }
}

export async function fetchEvents(): Promise<{ data: EventsResponse; live: boolean }> {
  try {
    const data = await requestJson<EventsResponse>("/api/events");
    return { data, live: true };
  } catch {
    return {
      data: { events: FALLBACK_EVENTS, total: FALLBACK_EVENTS.length },
      live: false,
    };
  }
}

export async function registerForEvent(
  payload: RegistrationPayload
): Promise<RegistrationResponse> {
  try {
    return await requestJson<RegistrationResponse>("/api/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (err instanceof TypeError) {
      const event = FALLBACK_EVENTS.find((e) => e.id === payload.event_id) ?? FALLBACK_EVENTS[0];
      return {
        status: "confirmed",
        message: `Preview confirmation saved for ${event.title}.`,
        registration: {
          registration_id: `DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          event_id: event.id,
          event_title: event.title,
          name: payload.name,
          email: payload.email,
          college: payload.college,
          track: payload.track,
          created_at: new Date().toISOString(),
        },
        participant_count: event.participant_count + 1,
      };
    }
    throw err;
  }
}

export async function fetchProjects(): Promise<{ data: ProjectsResponse; live: boolean }> {
  try {
    const data = await requestJson<ProjectsResponse>("/api/projects");
    return { data, live: true };
  } catch {
    return {
      data: { projects: FALLBACK_PROJECTS, total: FALLBACK_PROJECTS.length },
      live: false,
    };
  }
}

export async function applyForProject(
  payload: ProjectApplicationPayload
): Promise<ProjectApplicationResponse> {
  try {
    return await requestJson<ProjectApplicationResponse>("/api/projects/apply", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (err instanceof TypeError) {
      const project =
        FALLBACK_PROJECTS.find((p) => p.id === payload.project_id) ?? FALLBACK_PROJECTS[0];
      return {
        status: "submitted",
        message: `Preview application recorded for ${project.title}.`,
        application: {
          application_id: `DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          project_id: project.id,
          project_title: project.title,
          name: payload.name,
          email: payload.email,
          college: payload.college,
          year_of_study: payload.year_of_study ?? "",
          experience: payload.experience ?? "",
          portfolio_url: payload.portfolio_url ?? "",
          created_at: new Date().toISOString(),
        },
        applicant_count: project.applicant_count + 1,
      };
    }
    throw err;
  }
}

export async function fetchCampuses(): Promise<{ data: CampusesResponse; live: boolean }> {
  try {
    const data = await requestJson<CampusesResponse>("/api/campuses");
    return { data, live: true };
  } catch {
    return {
      data: { campuses: FALLBACK_CAMPUSES, total: FALLBACK_CAMPUSES.length },
      live: false,
    };
  }
}

export async function submitCampusInquiry(
  payload: CampusInquiryPayload
): Promise<CampusInquiryResponse> {
  try {
    return await requestJson<CampusInquiryResponse>("/api/campuses/inquiry", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (err instanceof TypeError) {
      return {
        status: "received",
        message: `Preview inquiry logged for ${payload.institution}.`,
        inquiry: {
          inquiry_id: `DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          campus_id: payload.campus_id ?? null,
          campus_name: payload.city ?? null,
          city: payload.city ?? "",
          institution: payload.institution,
          name: payload.name,
          email: payload.email,
          phone: payload.phone ?? "",
          message: payload.message ?? "",
          created_at: new Date().toISOString(),
        },
      };
    }
    throw err;
  }
}

function localAnalyzeFallback(payload: SpeakerAnalyzePayload): SpeakerAnalyzeResponse {
  const words = payload.transcript.toLowerCase().match(/\b[a-z]+(?:'[a-z]+)?\b/g) ?? [];
  const fillers = new Set(["um", "uh", "like", "basically", "actually", "so", "literally"]);
  const breakdown: Record<string, number> = {};
  let count = 0;
  for (const w of words) {
    if (fillers.has(w)) {
      breakdown[w] = (breakdown[w] ?? 0) + 1;
      count += 1;
    }
  }
  const detected = Object.keys(breakdown).sort((a, b) => breakdown[b] - breakdown[a]);
  const wordCount = Math.max(words.length, 1);
  const wpm = Math.round((wordCount / Math.max(payload.duration_seconds, 1)) * 600) / 10;
  const pacePenalty = wpm < 120 ? Math.min(35, (120 - wpm) * 0.5) : wpm > 160 ? Math.min(35, (wpm - 160) * 0.5) : 0;
  const fillerPct = (count / wordCount) * 100;
  const fillerPenalty = Math.min(45, fillerPct * 3 + count * 1.2);
  const fluency_score = Math.max(0, Math.min(100, Math.round(100 - pacePenalty - fillerPenalty)));
  const confidence_level: "High" | "Strong" | "Building" =
    fluency_score >= 80 ? "High" : fluency_score >= 60 ? "Strong" : "Building";
  return {
    fluency_score,
    wpm,
    word_count: words.length,
    filler_words: { count, detected, breakdown },
    confidence_level,
    feedback: [
      wpm >= 120 && wpm <= 160
        ? `Strong pacing at ${Math.round(wpm)} WPM — right in the ideal 120–160 WPM window.`
        : `Your pace is ${Math.round(wpm)} WPM. Aim for 120–160 WPM for crisp executive clarity.`,
      count === 0
        ? "Zero filler words detected. Keep using clean pauses for impact."
        : `Trim ${count} filler word(s) (${detected.slice(0, 3).join(", ")}) with brief silent pauses.`,
    ],
  };
}

export async function analyzeSpeakerBooth(
  payload: SpeakerAnalyzePayload
): Promise<{ data: SpeakerAnalyzeResponse; live: boolean }> {
  try {
    const data = await requestJson<SpeakerAnalyzeResponse>("/api/speaker-booth/analyze", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return { data, live: true };
  } catch (err) {
    if (err instanceof Error && (err as Error & { status?: number }).status === 401) {
      throw err;
    }
    return { data: localAnalyzeFallback(payload), live: false };
  }
}

export interface ChatHistoryMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AssistantChatPayload {
  message: string;
  history?: ChatHistoryMessage[];
}

export interface AssistantChatResponse {
  reply: string;
  provider: "gemini" | "openai" | "fallback";
  suggested_action: "speaking" | "celebrate" | "thinking" | "pointing" | "intro_wave";
  navigate_to: "/" | "/speak" | "/compete" | "/projects" | "/campuses" | null;
}

export async function sendAssistantChat(
  payload: AssistantChatPayload
): Promise<{ data: AssistantChatResponse; live: boolean }> {
  try {
    const data = await requestJson<AssistantChatResponse>("/api/assistant/chat", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return { data, live: true };
  } catch {
    return {
      data: {
        reply:
          "Hey! I'm temporarily unable to reach the server right now. Please try asking about competitions, paid projects, campuses, or the Speaker Booth again shortly.",
        provider: "fallback",
        suggested_action: "speaking",
        navigate_to: null,
      },
      live: false,
    };
  }
}

// ---------------------------------------------------------------------------
// Global Command-Palette Search & Daily Streak Helpers
// ---------------------------------------------------------------------------

export interface SearchResultItem {
  id: string;
  title: string;
  description: string;
  meta: string;
  href: string;
  badge: string;
}

export interface GlobalSearchResponse {
  query: string;
  total: number;
  competitions: SearchResultItem[];
  projects: SearchResultItem[];
  campuses: SearchResultItem[];
  quick_links: SearchResultItem[];
}

export async function globalSearch(q: string): Promise<GlobalSearchResponse> {
  const encoded = encodeURIComponent(q.trim());
  return requestJson<GlobalSearchResponse>(`/api/search?q=${encoded}`);
}

export interface StreakWeekDay {
  date: string;
  label: string;
  day_num: number;
  active: boolean;
  is_today: boolean;
}

export interface StreakResponse {
  is_guest: boolean;
  current_streak: number;
  longest_streak: number;
  last_active_date: string;
  week_days: StreakWeekDay[];
  message: string;
}

export async function fetchMyStreak(): Promise<StreakResponse> {
  return requestJson<StreakResponse>("/api/streak/me");
}
