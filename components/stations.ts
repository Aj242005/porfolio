/**
 * The six docking stations — one per real project, straight from the resume.
 * Positions spread across the surface; total optimal traversal ≈ 75–90s.
 */

export interface StationDef {
  id: string;
  label: string;
  tagline: string;
  description: string;
  stack: string;
  link: string;
  linkLabel: string;
  x: number;
  z: number;
}

export const SPAWN = { x: 0, z: 8 };
export const BASE = { x: -84, z: -148 };

export const STATIONS: StationDef[] = [
  {
    id: "qurate",
    label: "QURATE",
    tagline: "TALK TO YOUR DATABASE",
    description:
      "Natural-language + voice interface for database querying — no SQL required. Hardened backend with JWT auth and Redis session/rate-limit management.",
    stack: "FastAPI · LangChain · LangGraph · Redis · MongoDB · PostgreSQL",
    link: "https://github.com/Aj242005",
    linkLabel: "VIEW ON GITHUB →",
    x: 48,
    z: -34,
  },
  {
    id: "therapist",
    label: "YOUR-VERY-OWN-THERAPIST",
    tagline: "GEMMA 2, FINE-TUNED TO LISTEN",
    description:
      "Fine-tuned Gemma 2 2B on curated therapeutic dialogue. Context retention, sentiment steering, and crisis protocols built in.",
    stack: "Python · Gemma 2 · Fine-tuning · NLP",
    link: "https://github.com/Aj242005",
    linkLabel: "VIEW ON GITHUB →",
    x: 104,
    z: 56,
  },
  {
    id: "kadabra",
    label: "KADABRA",
    tagline: "YOUTUBE MUSIC → SPOTIFY",
    description:
      "Playlist migration service with a Redis-based rate limiter for third-party API quotas and seamless cross-platform track sync.",
    stack: "TypeScript · Node.js · Redis · REST",
    link: "https://github.com/Aj242005",
    linkLabel: "VIEW ON GITHUB →",
    x: 142,
    z: -86,
  },
  {
    id: "browseros",
    label: "BROWSER-OS",
    tagline: "AN OS IN A TAB",
    description:
      "Web-based operating system simulation: custom window manager with drag-and-drop multitasking and concurrent process state handling.",
    stack: "React.js · TypeScript · Vite",
    link: "https://github.com/Aj242005",
    linkLabel: "VIEW ON GITHUB →",
    x: -92,
    z: -54,
  },
  {
    id: "electrax",
    label: "ELECTRAX",
    tagline: "PREDICTING EV CHARGING DEMAND",
    description:
      "Analytics system identifying optimal EV charging-station locations from population density, hotspots, household and parking data.",
    stack: "Python · Data Analytics",
    link: "https://github.com/Aj242005",
    linkLabel: "VIEW ON GITHUB →",
    x: -132,
    z: 72,
  },
  {
    id: "bread",
    label: "BREAD (COMPILER)",
    tagline: "A LANGUAGE THAT BAKES C++",
    description:
      "Statically typed language with a custom lexer/tokenizer that cross-compiles to optimized C++ binaries. Shell-based build pipeline in progress.",
    stack: "C++ · Shell Scripting · Compiler Design",
    link: "https://github.com/Aj242005",
    linkLabel: "VIEW ON GITHUB →",
    x: 24,
    z: 144,
  },
];
