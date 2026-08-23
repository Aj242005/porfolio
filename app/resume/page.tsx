import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Akshit Jain — Resume",
  description:
    "Software Engineer / AI-ML Engineer. Agentic LLM workflows, fine-tuned language models, full-stack systems. B.Tech CS (AI/ML), CGPA 9.4.",
};

const CONTACTS = [
  { label: "EMAIL", value: "akshitjain6661@gmail.com", href: "mailto:akshitjain6661@gmail.com" },
  { label: "PHONE", value: "+91-9958410531", href: "tel:+919958410531" },
  { label: "GITHUB", value: "github.com/Aj242005", href: "https://github.com/Aj242005" },
  { label: "LINKEDIN", value: "linkedin.com/in/akshitjain24", href: "https://linkedin.com/in/akshitjain24" },
  { label: "HUGGINGFACE", value: "hf.co/Akshit-jain", href: "https://huggingface.co/Akshit-jain" },
  { label: "LEETCODE", value: "akshitjain6661", href: "https://leetcode.com/akshitjain6661" },
];

export default function ResumePage() {
  return (
    <main className="page-static">
      <div className="static-topline">
        <span>LUNAR RELAY // PLAIN-TEXT CHANNEL</span>
        <span>
          <Link href="/">← mission</Link> · <Link href="/contact">contact</Link>
        </span>
      </div>

      <header>
        <h1 className="resume-name">AKSHIT JAIN</h1>
        <p className="resume-role">SOFTWARE ENGINEER / AI–ML ENGINEER</p>
        <div className="resume-contact">
          <a href="mailto:akshitjain6661@gmail.com">akshitjain6661@gmail.com</a>
          <a href="tel:+919958410531">+91-9958410531</a>
          <a href="https://github.com/Aj242005" target="_blank" rel="noopener noreferrer">
            github.com/Aj242005
          </a>
          <a href="https://linkedin.com/in/akshitjain24" target="_blank" rel="noopener noreferrer">
            linkedin.com/in/akshitjain24
          </a>
          <span style={{ color: "var(--ink-faint)" }}>New Delhi, India</span>
        </div>

        <div className="actions-row">
          <a className="btn-primary" href="/resume/Akshit_jain.pdf" download>
            DOWNLOAD RESUME ↓
          </a>
        </div>
      </header>

      <section className="resume-section">
        <h2>SUMMARY</h2>
        <p style={{ fontSize: 14, lineHeight: 1.7, color: "#cfeeda" }}>
          Dynamic, results-driven Software Engineer and AI enthusiast with a relentless passion for
          pushing the boundaries of what is possible. Diverse full-stack toolkit with cutting-edge
          expertise in agentic LLM workflows — turning complex, real-world problems into elegant,
          scalable solutions.
        </p>
      </section>

      <section className="resume-section skills-grid">
        <h2>SKILLS</h2>
        <p>
          <b>Languages:</b> C, C++, Python, Java, JavaScript, TypeScript, Solidity, SCILAB, SQL
        </p>
        <p>
          <b>Technologies:</b> Data Structures &amp; Algorithms, OOP, Machine Learning, Deep Learning,
          Agentic AI, Web3, LLMs, CAD, Compiler Design, System Design, Redis, REST APIs,
          Decentralized Storage
        </p>
        <p>
          <b>Frameworks &amp; Libraries:</b> TensorFlow, PyTorch, Keras, LangChain, LangGraph,
          MongoDB, React.js, Node.js, PostgreSQL, Express.js, Flask, FastAPI, Pydantic, Tailwind CSS
        </p>
        <p>
          <b>Certifications:</b> HackerRank Python (Basic), HackerRank Problem Solving (Basic &amp;
          Intermediate) · 3★ Python
        </p>
      </section>

      <section className="resume-section">
        <h2>TECHNICAL EXPERIENCE</h2>

        <div className="resume-item">
          <div className="resume-item-head">
            <h3>AI Intern — Lokachakra</h3>
            <span className="ri-when">AUG 2025 — OCT 2025 · REMOTE</span>
          </div>
          <ul>
            <li>
              Designed a multi-agent matchmaking workflow using LLM-based semantic analysis and
              deterministic ranking logic — 15.5% improvement in match precision and 6.5× throughput
              over centralized architectures.
            </li>
            <li>
              Created a decentralized small language model for the Indian legal domain (49.3M
              parameters) with Web3 verification infrastructure (Arweave/Solana).
            </li>
          </ul>
        </div>

        <div className="resume-item">
          <div className="resume-item-head">
            <h3>Engineering Trainee — Institute of System Studies &amp; Analysis, DRDO</h3>
            <span className="ri-when">JUN 2025 — AUG 2025 · NEW DELHI</span>
          </div>
          <ul>
            <li>
              Built a multi-modal logistics utility (rail, road, air, sea) using Graph Neural Networks
              to optimize route safety against dynamic environmental risks.
            </li>
            <li>
              Integrated live OpenWeatherMap APIs to autonomously reroute paths — hazard exposure down
              12%, overall route safety up 15%.
            </li>
            <li>
              Formulated a simulation framework with PyTorch Geometric and NetworkX demonstrating
              superior route reliability over distance-only planners.
            </li>
          </ul>
        </div>

        <div className="resume-item">
          <div className="resume-item-head">
            <h3>Engineering Trainee — Solid States Physics Laboratory, DRDO</h3>
            <span className="ri-when">FEB 2025 — APR 2025 · NEW DELHI</span>
          </div>
          <ul>
            <li>
              Fine-tuned open-source LLMs to streamline research data flow across laboratory
              departments — document retrieval time down 20%, cross-departmental query accuracy up 23%.
            </li>
            <li>
              Programmed automated web-scraping pipelines tracking the latest surface-web solid-state
              physics research.
            </li>
          </ul>
        </div>
      </section>

      <section className="resume-section">
        <h2>PUBLICATION</h2>
        <div className="resume-item">
          <div className="resume-item-head">
            <h3>Lokachakra&apos;s Decentralized AI-Driven Matchmaking: A Microservices Architecture for Distributed Stakeholder Engagement</h3>
            <span className="ri-when">IEEE · NIT DELHI · DEC 2025</span>
          </div>
          <ul>
            <li>
              Authors: Nataraj Donthula, Shweta Surbhi, Akshit Jain, Sameer, Akshita ·{" "}
              <a
                href="https://ieeexplore.ieee.org/document/11383730"
                target="_blank"
                rel="noopener noreferrer"
              >
                ieeexplore.ieee.org/document/11383730
              </a>
            </li>
          </ul>
        </div>
      </section>

      <section className="resume-section">
        <h2>PROJECTS</h2>

        <div className="resume-item">
          <div className="resume-item-head">
            <h3>Qurate</h3>
            <span className="ri-when">PYTHON · FASTAPI · NLP · REDIS · JWT · MONGODB · POSTGRESQL · LANGCHAIN · LANGGRAPH</span>
          </div>
          <ul>
            <li>
              Platform providing an intuitive natural-language and voice-only interface for database
              querying — eliminating the need for complex SQL.
            </li>
            <li>
              Robust backend with JWT authentication and Redis-optimized token management, session
              handling, and rate limiting.
            </li>
          </ul>
        </div>

        <div className="resume-item">
          <div className="resume-item-head">
            <h3>Bread (Compiler) — in progress</h3>
            <span className="ri-when">C++ · SHELL SCRIPTING · COMPILER DESIGN</span>
          </div>
          <ul>
            <li>
              Statically typed programming language with a custom lexer/tokenizer that cross-compiles
              source into optimized C++ binaries.
            </li>
            <li>Shell-based build system automating the compilation pipeline and dependency linking.</li>
          </ul>
        </div>

        <div className="resume-item">
          <div className="resume-item-head">
            <h3>YOUR-VERY-OWN-THERAPIST</h3>
            <span className="ri-when">PYTHON · GEMMA 2 · NLP · FINE-TUNING</span>
          </div>
          <ul>
            <li>
              Fine-tuned Gemma 2 2B on curated therapeutic dialogue for a highly contextual virtual
              therapist — empathy, active listening, ethical communication, crisis protocols.
            </li>
          </ul>
        </div>

        <div className="resume-item">
          <div className="resume-item-head">
            <h3>Kadabra</h3>
            <span className="ri-when">TYPESCRIPT · NODE.JS · REDIS · REST APIS</span>
          </div>
          <ul>
            <li>
              Playlist migration service converting YouTube Music libraries to Spotify, with a
              Redis-based rate limiter managing third-party API quotas.
            </li>
          </ul>
        </div>

        <div className="resume-item">
          <div className="resume-item-head">
            <h3>Browser-OS</h3>
            <span className="ri-when">REACT.JS · TYPESCRIPT · VITE</span>
          </div>
          <ul>
            <li>
              Web-based OS simulation featuring a custom window manager for drag-and-drop multitasking
              and concurrent process state handling without performance drop.
            </li>
          </ul>
        </div>

        <div className="resume-item">
          <div className="resume-item-head">
            <h3>ElectraX: #EV4Life</h3>
            <span className="ri-when">DATA ANALYTICS · PYTHON</span>
          </div>
          <ul>
            <li>
              Predictive analytics identifying optimal EV charging-station locations from population
              density, hotspots, household distribution, and parking availability.
            </li>
          </ul>
        </div>
      </section>

      <section className="resume-section">
        <h2>EDUCATION</h2>
        <div className="resume-item">
          <div className="resume-item-head">
            <h3>Maharaja Agrasen Institute of Technology — B.Tech, Computer Science (AI &amp; ML)</h3>
            <span className="ri-when">SEPT 2023 — AUG 2027 · NEW DELHI</span>
          </div>
          <ul>
            <li>CGPA: 9.4 · SGPA (5th sem): 9.62</li>
          </ul>
        </div>
        <div className="resume-item">
          <div className="resume-item-head">
            <h3>St. Lawrence Public Senior Secondary School</h3>
            <span className="ri-when">2009 — 2023 · NEW DELHI</span>
          </div>
          <ul>
            <li>93.2% (12th, non-medical) · 94.4% (10th)</li>
          </ul>
        </div>
      </section>

      <section className="resume-section">
        <h2>ACHIEVEMENTS</h2>
        <div className="resume-item">
          <ul>
            <li>Selected for Amazon ML Summer School 2026</li>
            <li>4th position, NSUT Product Prodigy 2025</li>
            <li>University rank 3 in first year of B.Tech</li>
            <li>450+ algorithmic problems across LeetCode, HackerRank, GFG, CodeChef</li>
            <li>Half marathon (~15 km)</li>
          </ul>
        </div>
      </section>

      <Link href="/" className="curious-link">
        curious? see the actual mission →
      </Link>
    </main>
  );
}
