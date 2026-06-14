// ============================================================
//  SINGLE SOURCE OF TRUTH  —  Fazal Rizwan Memon
//  Edit this file to update the whole site (game + plain resume).
// ============================================================

export const portfolio = {
  player: {
    name: "FAZAL MEMON", // short — used on the title screen
    fullName: "Fazal Rizwan Memon", // used on the plain resume + meta
    role: "Software Engineer · Backend & Full-Stack",
    tagline: "I turn coffee and pixels into scalable products.",
    location: "Ahmedabad, India",
    avatarPalette: "hero",
  },

  // ---- WORLD 1-1 : ABOUT (NPC dialog) ----
  about: {
    title: "ABOUT",
    npc: "GUIDE",
    lines: [
      "Hi! I'm Fazal — an SDE Intern interested in scalable backends, distributed systems, and building products people actually love.",
      "I work on slick interfaces and fast systems — think sub-millisecond Redis leaderboards and plug-and-play microservices.",
      "By night I'm a competitive programmer: Codeforces Specialist (1488) and CodeChef 3★, with 600+ problems solved.",
      "Scroll on — hit the ? blocks, grab the skill-coins, and reach the flag to get in touch!",
    ],
    funFacts: [
      "Solved 600+ DSA problems — bugs fear me.",
      "Global Rank 169 in CodeChef Starters 198 (29,398 players).",
      "Built a worldwide Redis leaderboard that replies in <1ms.",
    ],
  },

  // ---- WORLD 1-2 : EXPERIENCE (checkpoint flags) ----
  experience: {
    title: "EXPERIENCE",
    jobs: [
      {
        tag: "EI",
        role: "SDE-1 Intern",
        company: "EI (Educational Initiatives)",
        period: "Jan 2026 — Present",
        points: [
          "Engineered a worldwide real-time leaderboard on Redis Sorted Sets (ZADD / ZINCRBY / ZREVRANGE) — <1ms p99 reads & writes at 50K+ ops/sec across 1M+ ranked users, replacing a ~120ms SQL query (≈100× faster).",
          "Owned a Teacher platform end-to-end, solo — API design, PostgreSQL schema, and the React UI from Figma — shipping 30+ REST endpoints and cutting core teacher workflows ~40%.",
          "Built a generalized, plug-and-play Rewards microservice now powering 4+ products — idempotent reward issuance handling 100K+ requests/day at 99.9% uptime and p95 < 50ms, cutting new-product integration from weeks to a day.",
        ],
        stack: ["Redis", "Node.js", "TypeScript", "PostgreSQL", "React", "Docker"],
      },
      {
        tag: "ISRO",
        role: "Summer Intern",
        company: "ISRO — Space Applications Centre",
        period: "May 2025 — July 2025",
        points: [
          "Designed a few-shot object detection model (deep learning, Python) using a two-stage fine-tuning strategy — general representations, then domain specialization.",
          "Automated dataset preprocessing pipelines, boosting model performance by 8%.",
          "Achieved a 15% improvement in detection accuracy in low-data scenarios.",
        ],
        stack: ["Python", "PyTorch", "Deep Learning", "OpenCV"],
      },
    ],
  },

  // ---- WORLD 1-3 : PROJECTS (? blocks -> modal) ----
  projects: {
    title: "PROJECTS",
    items: [
      {
        name: "RIDESHARE",
        blurb: "Full-stack carpooling platform with fast geospatial ride search.",
        details: [
          "MongoDB 2dsphere geospatial indexing → 70% faster ride search.",
          "OpenStreetMap + Nominatim for live routes & address autocomplete in <1s.",
          "RESTful APIs (Node / Express) with a responsive Tailwind UI.",
        ],
        stack: ["React", "Node.js", "MongoDB", "Express", "Tailwind"],
        live: "https://rideshare-frontend-kixr.onrender.com/",
        repo: "https://github.com/FazalDevs/RideShare",
        accent: "#ff4757",
      },
      {
        name: "MINDEASE",
        blurb: "Mental-health companion with mood analytics and an AI therapy chatbot.",
        details: [
          "Mood-tracking dashboard (Recharts) + secure JWT-authenticated journaling.",
          "AI therapy chatbot integrated via the Hugging Face API.",
          "RESTful APIs, documented and tested with Postman collections.",
        ],
        stack: ["React", "Node.js", "MongoDB", "Hugging Face"],
        live: "https://frontend-35ey.onrender.com/",
        repo: "https://github.com/FazalDevs/MindEase",
        accent: "#5c94fc",
      },
    ],
  },

  // ---- WORLD 1-4 : SKILLS (collect coins) ----
  skills: {
    title: "SKILLS",
    groups: [
      { label: "Languages", items: ["C++", "TypeScript", "JavaScript", "Python", "SQL"] },
      { label: "Frontend", items: ["React", "Tailwind", "Recharts", "HTML/CSS"] },
      { label: "Backend", items: ["Node.js", "Express", "REST APIs", "Microservices"] },
      { label: "Databases", items: ["Redis", "PostgreSQL", "MongoDB", "MySQL"] },
      { label: "Cloud & Tools", items: ["AWS", "Docker", "Git", "Postman"] },
      { label: "Foundations", items: ["DSA", "DBMS", "OOP", "OS", "Networks"] },
    ],
  },

  // ---- WORLD 1-5 : COMPETITIVE CODING (arcade high-score board) ----
  competitive: {
    title: "COMPETITIVE",
    headline: "ARCADE HIGH SCORES",
    stats: [
      { label: "CODEFORCES", value: "Specialist · max 1488" },
      { label: "CODECHEF", value: "3★ · max 1655" },
      { label: "PROBLEMS SOLVED", value: "600+" },
      { label: "BEST RANK", value: "#169 of 29,398 — CC Starters 198" },
    ],
    links: [
      { label: "CODEFORCES ▶", url: "https://codeforces.com/profile/hawk786" },
      { label: "CODECHEF ▶", url: "https://www.codechef.com/users/hawk786" },
    ],
  },

  // ---- WORLD 1-6 : CONTACT (flagpole finale) ----
  contact: {
    title: "CONTACT",
    headline: "THANKS FOR PLAYING!",
    sub: "Looking for a backend / full-stack engineer who ships? Let's talk.",
    email: "mohdfazalrm786@gmail.com",
    resumeUrl: "#", // drop your resume PDF link here later
    socials: [
      { label: "GitHub", url: "https://github.com/FazalDevs" },
      { label: "LinkedIn", url: "https://linkedin.com/in/fazal-memon" },
      { label: "Codeforces", url: "https://codeforces.com/profile/hawk786" },
      { label: "CodeChef", url: "https://www.codechef.com/users/hawk786" },
    ],
  },
};

// Ordered sections that map to "worlds" the player walks through.
export const SECTIONS = [
  "about",
  "experience",
  "projects",
  "skills",
  "competitive",
  "contact",
];
