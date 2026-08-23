import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Akshit Jain — Contact",
  description: "Reach Akshit Jain — AI/ML engineer. Email, phone, GitHub, LinkedIn, HuggingFace.",
};

const CHANNELS = [
  { label: "EMAIL — FASTEST", value: "akshitjain6661@gmail.com", href: "mailto:akshitjain6661@gmail.com" },
  { label: "PHONE", value: "+91-9958410531", href: "tel:+919958410531" },
  { label: "GITHUB", value: "github.com/Aj242005", href: "https://github.com/Aj242005" },
  { label: "LINKEDIN", value: "linkedin.com/in/akshitjain24", href: "https://linkedin.com/in/akshitjain24" },
  { label: "HUGGINGFACE", value: "hf.co/Akshit-jain", href: "https://huggingface.co/Akshit-jain" },
  { label: "LEETCODE", value: "akshitjain6661", href: "https://leetcode.com/akshitjain6661" },
];

export default function ContactPage() {
  return (
    <main className="page-static">
      <div className="static-topline">
        <span>LUNAR RELAY // OPEN CHANNEL</span>
        <span>
          <Link href="/">← mission</Link> · <Link href="/resume">resume</Link>
        </span>
      </div>

      <header>
        <h1 className="resume-name">CONTACT AKSHIT</h1>
        <p className="resume-role">SIGNAL RESPONSE TIME: EARTH HOURS</p>
      </header>

      <ul className="contact-list">
        {CHANNELS.map((c) => (
          <li key={c.label}>
            <span className="cl-label">{c.label}</span>
            <a href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
              {c.value}
            </a>
          </li>
        ))}
      </ul>

      <Link href="/resume" className="curious-link">
        ← full resume
      </Link>
    </main>
  );
}
