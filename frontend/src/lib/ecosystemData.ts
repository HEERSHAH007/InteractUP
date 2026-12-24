export interface PathwayItem {
  id: "students" | "professionals" | "startups";
  title: string;
  tagline: string;
  summary: string;
  highlights: string[];
  ctaLabel: string;
  ctaHref: string;
  accent: string;
}

export interface InitiativeItem {
  id: string;
  title: string;
  category: "Speaking" | "Career & Audits" | "Startups & Strategy" | "Community & Global";
  audience: ("students" | "professionals" | "startups")[];
  badge: string;
  description: string;
  image: string;
  href: string;
}

export interface GalleryItem {
  id: string;
  category: "Leader Talks" | "Debates & Battles" | "Workshops & Meetups";
  title: string;
  description: string;
  image: string;
  aspect: string;
}

export interface AnnouncementItem {
  id: string;
  tag: string;
  date: string;
  title: string;
  summary: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export const BRANDING_ASSETS = {
  logo: "/images/branding/logo.png",
  badge: "/images/branding/badge.png",
  signature: "/images/branding/sig_aditya.svg",
  holograms: [
    {
      title: "Authentic Friendships",
      subtitle: "Curated wellness circles where strangers become real friends",
      image: "/images/branding/hologram_friends.png",
    },
    {
      title: "Impromptu Speaking",
      subtitle: "Daily fluency battles & 30-Second Speaker Booth diagnostics",
      image: "/images/branding/hologram_speaking.png",
    },
    {
      title: "Stage Presence",
      subtitle: "Mock press rooms, theatre craft & national speaking arenas",
      image: "/images/branding/hologram_stage.png",
    },
    {
      title: "Pan-India Networking",
      subtitle: "6,000+ builders & professionals across 45+ campus hubs",
      image: "/images/branding/hologram_networking.png",
    },
  ],
} as const;

export const IMPACT_HIGHLIGHTS = [
  { value: "6,000+", label: "Community Members Pan-India" },
  { value: "45+", label: "Premier Campus Chapters" },
  { value: "120+", label: "Speaking & Debate Showcases" },
  { value: "400+", label: "Business Casing Outlines" },
  { value: "300+", label: "Students Coached on Stage Fear" },
] as const;

export const CORE_PATHWAYS: PathwayItem[] = [
  {
    id: "students",
    title: "Students",
    tagline: "Leadership, Careers & Real Execution",
    summary:
      "Built across Engineering, Medical, Law, Management, Commerce, Arts & Sciences to conquer stage fear and build real portfolios.",
    highlights: [
      "Leadership & future-ready skills",
      "CV building & interview crack prep",
      "Live projects, internships & freelancing",
      "Volunteering & latest AI resource materials",
    ],
    ctaLabel: "Explore Student Tracks",
    ctaHref: "/compete",
    accent: "from-indigo-500 to-cyan-400",
  },
  {
    id: "professionals",
    title: "Working Professionals",
    tagline: "Domain Circles, Wealth & Meetups",
    summary:
      "Cross-industry networking meetups where working professionals share referrals, transitions, and practical frameworks.",
    highlights: [
      "Online & offline professional meetups",
      "Domain circles: Engg, Medical, Law, Finance & Tech",
      "Saving & Investment Community",
      "Additional project & freelancing opportunities",
    ],
    ctaLabel: "Join Connect Circles",
    ctaHref: "/campuses",
    accent: "from-sky-500 to-indigo-400",
  },
  {
    id: "startups",
    title: "Startups & Builders",
    tagline: "Funding, Summits & Global Testing Ground",
    summary:
      "A founder ecosystem connecting early-stage startups with venture pathways, pitch arenas, and live MVP feedback.",
    highlights: [
      "Funding opportunities & venture pitch arenas",
      "Startup summits & ecosystem exposure",
      "Business meetups & co-founder matchmaking",
      "Global testing ground for new ideas",
    ],
    ctaLabel: "Open Launchpad",
    ctaHref: "/launchpad",
    accent: "from-cyan-400 to-emerald-400",
  },
];

export const INITIATIVES: InitiativeItem[] = [
  {
    id: "core-student",
    title: "Core Student Community",
    category: "Community & Global",
    audience: ["students"],
    badge: "Pan-India",
    description:
      "Mock interviews, national speaking competitions, and peer learning across every academic stream to build real-world confidence.",
    image: "/images/initiatives/core-community.jpg",
    href: "/compete",
  },
  {
    id: "professionals",
    title: "InteractUp Professionals",
    category: "Career & Audits",
    audience: ["professionals"],
    badge: "Networking",
    description:
      "Cross-industry networking meetups where working professionals and leaders share job opportunities, referrals, transitions, and insights.",
    image: "/images/initiatives/professionals.jpg",
    href: "/campuses",
  },
  {
    id: "fluency-sessions",
    title: "Fluency & Weekend Sessions",
    category: "Speaking",
    audience: ["students", "professionals"],
    badge: "100% Free",
    description:
      "Weekly certified fluency batches, impromptu debates, and interpersonal skill circles designed to eliminate stage fear.",
    image: "/images/initiatives/fluency.jpg",
    href: "/speak",
  },
  {
    id: "mind-nutrients",
    title: "Mind Nutrients",
    category: "Startups & Strategy",
    audience: ["students", "professionals", "startups"],
    badge: "Invite-Only",
    description:
      "Invite-only peer sessions teaching hard skills including financial valuations, latest AI updates, AI tools, and practical business strategy.",
    image: "/images/initiatives/mind-nutrients.jpg",
    href: "/launchpad",
  },
  {
    id: "live-projects",
    title: "Live Projects",
    category: "Career & Audits",
    audience: ["students", "professionals"],
    badge: "Paid Sprints",
    description:
      "Multi-city industry assignments including stock audits, mystery & fixed asset audits, market research, and direct corporate collaborations.",
    image: "/images/initiatives/live-projects.jpg",
    href: "/projects",
  },
  {
    id: "inspiretalk",
    title: "InspireTalk (Leadership)",
    category: "Speaking",
    audience: ["students", "professionals", "startups"],
    badge: "Leadership",
    description:
      "Exclusive speaker sessions where industry leaders, VPs, and founders share candid execution playbooks and career lessons.",
    image: "/images/initiatives/inspire-talk.jpg",
    href: "/ecosystem#gallery",
  },
  {
    id: "theatre-group",
    title: "Theatre Group",
    category: "Speaking",
    audience: ["students"],
    badge: "Stagecraft",
    description:
      "Expressive stage acting, storytelling, and scriptwriting collectives that build vocal projection and natural stage presence.",
    image: "/images/initiatives/theatre-group.jpg",
    href: "/speak",
  },
  {
    id: "linkedin-branding",
    title: "LinkedIn Personal Branding",
    category: "Career & Audits",
    audience: ["students", "professionals", "startups"],
    badge: "Portfolio",
    description:
      "Structured profile optimization, organic LinkedIn reach growth, CV reviews, and collaborative professional visibility.",
    image: "/images/initiatives/linkedin-branding.jpg",
    href: "/ecosystem#linkedin-builder",
  },
  {
    id: "blueprint-syndicate",
    title: "Blueprint Syndicate",
    category: "Startups & Strategy",
    audience: ["students", "startups"],
    badge: "Innovation",
    description:
      "Collaborative innovation syndicate where builders design business models, prototype concepts, and test new ideas live.",
    image: "/images/initiatives/blueprint-syndicate.jpg",
    href: "/launchpad",
  },
  {
    id: "startup-group",
    title: "Start-Up Group",
    category: "Startups & Strategy",
    audience: ["startups", "professionals"],
    badge: "Founders",
    description:
      "Founder ecosystem connecting early-stage startups with funding expos, venture capital pathways, pitch arenas, and business exposure.",
    image: "/images/initiatives/startup-group.jpg",
    href: "/launchpad",
  },
  {
    id: "connect-circle",
    title: "Connect Circle",
    category: "Community & Global",
    audience: ["students", "professionals"],
    badge: "Wellness",
    description:
      "Warm, supportive peer circles where strangers become real friends—helping members beat stress, isolation, and loneliness.",
    image: "/images/initiatives/connect-circle.jpg",
    href: "/campuses",
  },
  {
    id: "interactup-social",
    title: "InteractUp Social",
    category: "Community & Global",
    audience: ["students", "professionals"],
    badge: "Impact",
    description:
      "Grassroots social welfare drives across schools and local communities delivering education support and civic impact.",
    image: "/images/initiatives/interactup-social.jpg",
    href: "/committee",
  },
  {
    id: "international",
    title: "InteractUp International",
    category: "Community & Global",
    audience: ["students", "professionals", "startups"],
    badge: "Global",
    description:
      "Monthly international youth conferences uniting delegates across countries for global dialogue, summits, and cross-border exchanges.",
    image: "/images/initiatives/interactup-international.jpg",
    href: "/immersion",
  },
];

// All 15 authentic photos extracted from https://interactup.in/gallery
export const EXPERIENCE_GALLERY: GalleryItem[] = [
  {
    id: "inspire-agam",
    category: "Leader Talks",
    title: "Inspire Talk: Agam Agarwal",
    description:
      "Tech Lead Agam Agarwal shares keys to scaling operations and cracking software mastermind frameworks.",
    image: "/images/gallery/inspire_agam.png",
    aspect: "541/676",
  },
  {
    id: "inspire-rajeev",
    category: "Leader Talks",
    title: "Inspire Talk: Rajeev Tiwari",
    description:
      "VP-level strategic insights on leading teams, driving execution, and launching soft-skill growth hubs.",
    image: "/images/gallery/inspire_rajeev.png",
    aspect: "533/679",
  },
  {
    id: "cfa-talk",
    category: "Leader Talks",
    title: "Leader Talk: CA & CFA Elite",
    description:
      "An open masterclass exploring operational rigor and structured corporate problem-solving, welcoming learners across every stream.",
    image: "/images/gallery/cfa_talk.png",
    aspect: "575/723",
  },
  {
    id: "volvo-talk",
    category: "Leader Talks",
    title: "Leader Talk: HR Lead, Volvo India",
    description:
      "Deep dive into recruitment psychology, resume casing reviews, and building corporate communication value.",
    image: "/images/gallery/volvo_talk.png",
    aspect: "508/721",
  },
  {
    id: "paytm-talk",
    category: "Leader Talks",
    title: "Leader Talk: VP, Paytm",
    description:
      "Tech operations, scaling customer products, and starting up as early-stage Gen-Z builders.",
    image: "/images/gallery/paytm_talk.png",
    aspect: "509/718",
  },
  {
    id: "darpan-talk",
    category: "Leader Talks",
    title: "Leader Talk: Darpan Vashishtha",
    description:
      "Corporate career blueprints, imposter syndrome elimination, and structured personal branding strategies.",
    image: "/images/gallery/darpan_talk.png",
    aspect: "521/724",
  },
  {
    id: "bain-talk",
    category: "Leader Talks",
    title: "Leader Talk: VP, Bain & Company",
    description:
      "Case interview frameworks, casing essentials, and operations mastery from a top-tier consulting leader.",
    image: "/images/gallery/bain_talk.png",
    aspect: "473/575",
  },
  {
    id: "speaking-battle-intense",
    category: "Debates & Battles",
    title: "Intense Speaking Battle",
    description:
      "A high-energy impromptu debating tournament designed to help students eliminate speaking anxiety.",
    image: "/images/gallery/speaking_battle_intense.png",
    aspect: "477/703",
  },
  {
    id: "speaking-battle",
    category: "Debates & Battles",
    title: "Weekly Speaking Battle",
    description:
      "Weekend active showcases where builders practice impromptu debates under Mrs. Shweta Shukla's coaching.",
    image: "/images/gallery/speaking_battle.png",
    aspect: "861/480",
  },
  {
    id: "orators-arena",
    category: "Debates & Battles",
    title: "The Orator's Arena Tournament",
    description:
      "Public speaking battles structured with dynamic topics and peer-evaluated scoring feedback.",
    image: "/images/gallery/orators_arena.png",
    aspect: "573/717",
  },
  {
    id: "turncoat",
    category: "Debates & Battles",
    title: "Turncoat Debate Challenge",
    description:
      "Impromptu turncoat round practice to boost mental agility and conquer stage fear in 3 days.",
    image: "/images/gallery/turncoat.png",
    aspect: "568/717",
  },
  {
    id: "hustle-market",
    category: "Workshops & Meetups",
    title: "Hustle & Market Masterclass",
    description:
      "Interactive marketing strategies, brand cases, and collaborative startup ideation check sheets.",
    image: "/images/gallery/hustle_market.png",
    aspect: "717/724",
  },
  {
    id: "cv-review",
    category: "Workshops & Meetups",
    title: "CV Review & Mock Interviews",
    description:
      "One-on-one resume feedback directories and casing nutrients to unlock top-tier jobs.",
    image: "/images/gallery/cv_review.png",
    aspect: "538/534",
  },
  {
    id: "meetup-bangalore",
    category: "Workshops & Meetups",
    title: "Professional Meetup Bangalore",
    description:
      "Offline city networking mixer bringing students and professionals from every academic and career stream together in Bangalore.",
    image: "/images/gallery/meetup_bangalore.png",
    aspect: "478/717",
  },
  {
    id: "startup-scaleup",
    category: "Workshops & Meetups",
    title: "Startup to Scaleup: Satya Mehta",
    description:
      "Founding operations checklists, minimum viable products, and pitch frameworks for early-stage builders.",
    image: "/images/gallery/startup_scaleup.png",
    aspect: "497/721",
  },
];

export const ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: "shukla-fluency",
    tag: "Active Slots",
    date: "May 2026",
    title: "Mrs. Shukla's Fluency Chapters: Mon/Wed Slots Open",
    summary:
      "Mrs. Shweta Shukla has opened 2 remaining slot allocations for the intensive impromptu speaking and operations coaching batches. Batch sizes are strictly capped at 4 people to maximize diagnostics.",
    ctaLabel: "Practice in Booth",
    ctaHref: "/speak",
  },
  {
    id: "bangalore-meetup",
    tag: "Community Update",
    date: "May 2026",
    title: "Connect Circle: City Chapter Bangalore Meetup",
    summary:
      "Announcing the offline Bangalore Chapter mixer for students and professionals across all streams next weekend. Exchange zero-ego referrals, share CV diagnostics, and build real human support chapters.",
    ctaLabel: "Explore Campuses",
    ctaHref: "/campuses",
  },
  {
    id: "5000-milestone",
    tag: "Global Achievement",
    date: "May 2026",
    title: "InteractUp Crosses 5,000 Confident Builders",
    summary:
      "We are thrilled to celebrate reaching 5,000 active members in our virtual community! Together, we have solved over 400 business casing outlines and helped 300+ students conquer stage anxiety.",
    ctaLabel: "Verify Achievements",
    ctaHref: "/arena",
  },
];

export const LIVE_PROJECT_TRACKS = [
  {
    title: "Mystery Audit",
    status: "Past Live Project",
    desc: "Pan-India store, branch & customer experience audits.",
  },
  {
    title: "Fixed Asset Audit",
    status: "Past Live Project",
    desc: "Physical asset verification, tagging & location reconciliation.",
  },
  {
    title: "Stock Audit",
    status: "Past Live Project",
    desc: "Warehouse & retail physical inventory verification.",
  },
  {
    title: "Pan-India Market & Youth Research",
    status: "Pan-India Track",
    desc: "Primary field surveys, retail checks & youth consumer insights.",
  },
  {
    title: "Campus Activation & Youth Awareness",
    status: "Pan-India Track",
    desc: "45+ campus outreach, product launches & brand awareness drives.",
  },
  {
    title: "Corporate Collaborations & Competitions",
    status: "Pan-India Track",
    desc: "Custom corporate collaborations, case leagues & managed competitions.",
  },
] as const;

export const PARTNER_COLLEGE_BENEFITS = [
  {
    tag: "Skill & Leadership",
    title: "Campus Competitions",
    desc: "Structured campus competitions built to cultivate soft skills, leadership, and future-leader readiness across every academic discipline.",
  },
  {
    tag: "Campus R&D",
    title: "Research & Development (R&D) Integration",
    desc: "InteractUp continuously researches new skill workflows; campus management can collaborate in R&D and deploy proven techniques.",
  },
  {
    tag: "Campus Impact",
    title: "Campus Live Projects",
    desc: "Industry live projects brought directly to campus, tailored to campus requirements for measurable impact and elevated visibility.",
  },
  {
    tag: "Career Pathways",
    title: "Campus Internships",
    desc: "Curated internship pathways aligned to campus schedules across Engineering, Medical, Law, Management, Commerce, and Arts.",
  },
  {
    tag: "Global Delegates",
    title: "International Delegation Exposure",
    desc: "InteractUp International hosts monthly meets with global delegates; selected students receive exclusive delegation opportunities.",
  },
  {
    tag: "Flagship Immersions",
    title: "Campus Immersion Programs",
    desc: "Structured immersion programs, including flagship cohorts like the New Delhi Edition, hosted for partner campuses.",
  },
  {
    tag: "Disclosed to Partner Colleges",
    title: "Many Other Evolving Benefits",
    desc: "Additional benefits disclosed directly to official partner colleges as new national initiatives, summits, and opportunities roll out.",
  },
] as const;

export const CENTRALIZED_PORTAL_FORMS = [
  {
    title: "InteractUp WhatsApp Official",
    desc: "Main entry point to communicate, interact and join weekend debates.",
    inquiryType: "volunteering" as const,
  },
  {
    title: "Connect Circle Registration",
    desc: "Join curated emotional wellness circles of 10-12 peers.",
    inquiryType: "volunteering" as const,
  },
  {
    title: "Certified Fluency Coaching",
    desc: "Secure your place in Shweta Shukla's weekly 4-person coaching.",
    inquiryType: "volunteering" as const,
  },
  {
    title: "LinkedIn Personal Branding",
    desc: "Paid lifetime access to accelerate reach and network selflessly.",
    inquiryType: "corporate" as const,
  },
  {
    title: "Mind Nutrients Peer Network",
    desc: "Apply to the invite-only weekly hard-skills micro-sharing network.",
    inquiryType: "volunteering" as const,
  },
  {
    title: "Blueprint Syndicate Partners",
    desc: "Apply to co-create business ideas and co-lead startup projects.",
    inquiryType: "corporate" as const,
  },
  {
    title: "Weirdo Theatre Collective",
    desc: "Volunteer for writing, script-reading and live acting meetups.",
    inquiryType: "volunteering" as const,
  },
  {
    title: "Professionals Network (City Meetups)",
    desc: "Submit details to join local working-professional city networking meetups.",
    inquiryType: "corporate" as const,
  },
  {
    title: "Professionals Network (Corporate & Referrals)",
    desc: "Unlock cross-industry corporate chapters and referrals across every domain.",
    inquiryType: "corporate" as const,
  },
] as const;

export const OFFICIAL_FAQS: FaqItem[] = [
  {
    q: "How can I practice public speaking online for free on InteractUp?",
    a: "You can use the free 30-Second Speaker Booth for instant impromptu speaking diagnostics and join weekly Fluency Batches, Turncoat debates, extempore sessions, and InteractUp International meets at zero cost.",
  },
  {
    q: "Can students and working professionals anywhere in the world join?",
    a: "Yes. Alongside 45+ campus chapters across India, InteractUp International hosts online monthly global meets and open speaking cohorts so participants worldwide can speak, network, and collaborate.",
  },
  {
    q: "How does InteractUp help overcome stage fear and speaking anxiety?",
    a: "InteractUp combines supportive peer-led Connect Circles, structured progressive speaking rounds (JAM, Debate, Mock Press, Storytelling), and immediate speech pacing feedback to build confident vocal delivery step by step.",
  },
  {
    q: "How can universities or companies partner with InteractUp?",
    a: "Universities can launch an official InteractUp College Chapter for speaking, competitions, internships, and international exposure, while companies can collaborate on national competitions, brand outreach, market research, and Pan-India live audits.",
  },
];

export const SPEAKER_TOPICS = [
  "Is AI making college degrees obsolete—or 10x more valuable?",
  "Pitch a side hustle you could launch on your campus with ₹5,000.",
  "Should attendance policies be abolished in modern universities?",
  "Convince a skeptic why public speaking beats coding alone.",
  "What's one habit Gen-Z leaders should drop before their first job?",
  "Design a 24-hour digital detox festival for your campus.",
  "Turncoat: Remote work helps freshers more than office work—argue both sides.",
  "Explain a complex concept from your field in 30 seconds to a 10-year-old.",
];

export const IMMERSION_STAGES = [
  {
    step: "01",
    title: "Applied Simulation",
    desc: "Students navigate ambiguous briefs, live markets, and constrained resources.",
  },
  {
    step: "02",
    title: "Facilitated Debrief",
    desc: "External trainers dissect decision-making, biases, and team dynamics after each round.",
  },
  {
    step: "03",
    title: "360° Observation",
    desc: "Continuous tracking of leadership, composure, and analytical clarity beyond grades.",
  },
  {
    step: "04",
    title: "Faculty Insights",
    desc: "Partner institutions receive a qualitative cohort summary of strengths and growth areas.",
  },
];

export const IMMERSION_FORMATS = [
  {
    title: "Personality & Leadership Workshops",
    desc: "Expert-led sessions with external trainers focused on self-awareness, soft skills, and executive presence.",
  },
  {
    title: "AdMack",
    desc: "Transform an unexpected product brief into a persuasive, high-impact advertising campaign.",
  },
  {
    title: "Business Pitch",
    desc: "Convert a raw concept into a structured, defensible business pitch under tight time constraints.",
  },
  {
    title: "The Spotlight Arena",
    desc: "Spontaneous public speaking on stage alongside unconventional team execution challenges.",
  },
  {
    title: "Real Delhi Market Challenge",
    desc: "Teams receive seed capital to multiply in a live market—applying unit economics, customer discovery, and negotiation.",
  },
  {
    title: "InteractUp Credits",
    desc: "Fictional currency earned across rounds driving resource allocation, behavioural tracking, and final honours.",
  },
  {
    title: "Live Music, Jam & Grand Finale",
    desc: "Invited artist performance, open-stage showcase, and awards recognizing standout cohort performers.",
  },
  {
    title: "Delhi Sightseeing & Global Pathways",
    desc: "Curated heritage & governance landmarks plus eligibility for the International Youth Summit (Dec Edition).",
  },
];

export const IMMERSION_MIND_GAMES = [
  { num: "01", title: "The Sealed Brief", focus: "Information-Based Strategy" },
  { num: "02", title: "Blind Commander", focus: "Communication & Coordination" },
  { num: "03", title: "Survival Simulation", focus: "Resource Management" },
  { num: "04", title: "Build Under Pressure", focus: "Creative & Technical Execution" },
  { num: "05", title: "The Great Negotiation", focus: "Strategic Decision-Making" },
  { num: "06", title: "The Final Code", focus: "Observation & Logic" },
  { num: "07", title: "The Market Pulse", focus: "Quantitative & Pricing" },
  { num: "08", title: "Digital & Tech Sprint", focus: "Applied Technical Thinking" },
  { num: "09", title: "Crisis Room Simulation", focus: "Crisis Leadership" },
  { num: "10", title: "Boardroom Ethics Dilemma", focus: "Ethical Judgement" },
] as const;

export const IMMERSION_LANDMARKS = [
  { tag: "National Landmark", title: "India Gate", desc: "Iconic civic monument along Kartavya Path offering historical context and evening reflection." },
  { tag: "UNESCO Heritage", title: "Qutub Minar", desc: "12th-century sandstone tower showcasing Delhi's architectural evolution." },
  { tag: "UNESCO Heritage", title: "Humayun's Tomb", desc: "Celebrated Mughal garden-tomb architecture providing design and historical perspective." },
  { tag: "Architectural Icon", title: "Lotus Temple", desc: "Expressionist white marble landmark surrounded by reflecting pools and landscaped grounds." },
  { tag: "UNESCO Heritage", title: "Red Fort (Lal Qila)", desc: "Historic Mughal citadel and national symbol of India's heritage." },
  { tag: "Commercial Hub", title: "Connaught Place", desc: "Premier business, retail, and architectural centre in the heart of New Delhi." },
  { tag: "Street Market", title: "Janpath Market", desc: "Vibrant street-market environment ideal for real-world negotiation and observation." },
  { tag: "Intellectual Hub", title: "Pradhanmantri Sangrahalaya", desc: "Interactive national museum chronicling modern Indian governance and leadership." },
  { tag: "Cultural Archive", title: "National Museum", desc: "Curated galleries spanning five millennia of art, history, and civilisational heritage." },
  { tag: "Craft & Enterprise", title: "Dilli Haat", desc: "Open-air craft bazaar showcasing regional artisans, micro-enterprise, and culinary diversity." },
  { tag: "Heritage Park", title: "Lodhi Garden", desc: "15th-century architectural park suited to outdoor reflection and group engagement." },
  { tag: "Historical Circuit", title: "Purana Qila & Rajghat", desc: "Additional heritage and memorial destinations tailored to your department's focus." },
] as const;

export const IMMERSION_INCLUSIONS = [
  "Student accommodation arrangements",
  "Meals throughout the programme",
  "Structured immersion & market challenges",
  "Expert-led workshops & facilitators",
  "Behavioural tracking & InteractUp Credits",
  "Curated mind games & technical sprints",
  "Guided Delhi sightseeing itinerary",
  "On-ground coordination & all materials",
] as const;

export const IMMERSION_OUTCOMES = [
  "Stronger confidence & public communication",
  "Practical teamwork & leadership",
  "Sharper analytical decision-making",
  "Adaptability in unfamiliar environments",
  "Entrepreneurial & quantitative thinking",
  "Clear awareness of personal strengths",
  "Cross-campus & metropolitan exposure",
  "Access to future summits & arenas",
] as const;

export const CAREER_VAULT_BENEFITS = [
  {
    key: "offer_letter" as const,
    title: "Official Executive Offer Letter",
    desc: "Authenticated appointment letter on formal InteractUp stationery certifying your tenure, executive role, and credentials.",
  },
  {
    key: "tenure_certificate" as const,
    title: "Certificate of Tenure Completion",
    desc: "Formal institutional accreditation awarded upon completing your executive tenure with a verifiable code.",
  },
  {
    key: "lor" as const,
    title: "Letter of Recommendation (LOR)",
    desc: "Bespoke executive reference letter signed by Founders & Board based strictly on performance and appreciation standing.",
  },
  {
    key: "alum_guild" as const,
    title: "InteractUp Executive Alum Guild",
    desc: "Lifetime VIP access to the closed executive alumni directory, senior mentors, VC syndicates, and global mixers.",
  },
  {
    key: "board_share" as const,
    title: "Board Share & 20-Year Profit Endowment",
    desc: "Annual post-tenure distributions calculated from net appreciation points, leadership tenure, and zero-infraction standing.",
  },
  {
    key: "community_fund" as const,
    title: "Community Fund",
    desc: "Annual pooled fund distributed at tenure end to committee members in the exact ratio of their contribution.",
  },
];

export const ACCOUNTABILITY_RULES = [
  {
    title: "Independent Tracking",
    detail:
      "Demerit points are tracked independently and never directly subtracted 1:1 from appreciation points. High-impact commitments carry up to 5x proportionality.",
  },
  {
    title: "Progressive Multiplier Tiers",
    detail:
      "Up to 10 negative pts: 2× multiplier. Crossing 10 pts escalates to 3×. Crossing 15 pts accelerates to 4×+ compounding impact.",
  },
  {
    title: "32-Point Disciplinary Review",
    detail:
      "Accumulating 32 or more cumulative demerits triggers an immediate Administrative Conduct Review and potential termination.",
  },
  {
    title: "Mandatory Daily Tracker Rule",
    detail:
      "Brief your lead daily—even on zero-output days. Notify 2–3 days in advance for leave; unannounced blank days register an automated negative mark.",
  },
  {
    title: "Grievance Redressal & Appeal",
    detail:
      "Believe a demerit was logged in error? Appeal directly to Admin, your President, or Secretary for objective audit and full restoration.",
  },
];
