/**
 * Shared project catalogue and coordinates for the lunar mission.
 * Positions spread across the surface; total optimal traversal ≈ 75–90s.
 */

export interface StationDef {
  id: string;
  label: string;
  title: string;
  demo?: string;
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
    id: "llm-dock",
    title: "LLM Dock",
    label: "LLM DOCK",
    tagline: "Satellite docking simulator",
    description:
      "I built Docking Lab end to end. A language model plans each maneuver with advice from a reinforcement learning policy. Local controls check alignment and speed before the spacecraft can dock within 2 cm of the target.",
    stack: "Python · FastAPI · LangChain · PPO · Three.js",
    link: "https://github.com/Aj242005/llm-dock",
    linkLabel: "View on GitHub →",
    demo: "https://www.loom.com/share/fc396b5ea4f344659464c48dba367314",
    x: 0,
    z: -72,
  },
  {
    id: "qurate",
    title: "Qurate",
    label: "QURATE",
    tagline: "TALK TO YOUR DATABASE",
    description:
      "Natural-language + voice interface for database querying — no SQL required. Hardened backend with JWT auth and Redis session/rate-limit management.",
    stack: "FastAPI · LangChain · LangGraph · Redis · MongoDB · PostgreSQL",
    link: "https://github.com/Aj242005/Qurate",
    linkLabel: "View on GitHub →",
    x: 48,
    z: -34,
  },
  {
    id: "therapist",
    title: "The Therapist",
    label: "YOUR-VERY-OWN-THERAPIST",
    tagline: "GEMMA 2, FINE-TUNED TO LISTEN",
    description:
      "Fine-tuned Gemma 2 2B on curated therapeutic dialogue. Context retention, sentiment steering, and crisis protocols built in.",
    stack: "Python · Gemma 2 · Fine-tuning · NLP",
    link: "https://github.com/Aj242005/The-Therapist",
    linkLabel: "View on GitHub →",
    x: 104,
    z: 56,
  },
  {
    id: "kadabra",
    title: "Kadabra",
    label: "KADABRA",
    tagline: "YOUTUBE MUSIC → SPOTIFY",
    description:
      "Playlist migration service with a Redis-based rate limiter for third-party API quotas and seamless cross-platform track sync.",
    stack: "TypeScript · Node.js · Redis · REST",
    link: "https://github.com/Aj242005/Kadabra",
    linkLabel: "View on GitHub →",
    x: 142,
    z: -86,
  },
  {
    id: "browseros",
    title: "Browser OS",
    label: "BROWSER-OS",
    tagline: "AN OS IN A TAB",
    description:
      "Web-based operating system simulation: custom window manager with drag-and-drop multitasking and concurrent process state handling.",
    stack: "React.js · TypeScript · Vite",
    link: "https://github.com/Aj242005/Browser-os",
    linkLabel: "View on GitHub →",
    x: -92,
    z: -54,
  },
  {
    id: "electrax",
    title: "ElectraX",
    label: "ELECTRAX",
    tagline: "PREDICTING EV CHARGING DEMAND",
    description:
      "Analytics system identifying optimal EV charging-station locations from population density, hotspots, household and parking data.",
    stack: "Python · Data Analytics",
    link: "/resume#electrax",
    linkLabel: "Read on résumé →",
    x: -132,
    z: 72,
  },
  {
    id: "bread",
    title: "Bread",
    label: "BREAD (COMPILER)",
    tagline: "A LANGUAGE THAT BAKES C++",
    description:
      "Statically typed language with a custom lexer/tokenizer that cross-compiles to optimized C++ binaries. Shell-based build pipeline in progress.",
    stack: "C++ · Shell Scripting · Compiler Design",
    link: "https://github.com/Aj242005/bread",
    linkLabel: "View on GitHub →",
    x: 24,
    z: 144,
  },
];
