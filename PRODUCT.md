# PRODUCT.md — Akshit Jain, Mission Portfolio

> Written from the owner's explicit build brief (Aug 2026). Assumptions are
> labeled inline; everything else is quoted intent from the brief.

## Product

A narrative, game-like portfolio site for **Akshit Jain** — AI/ML engineer,
builder of agentic systems (multi-agent LLM workflows, SLMs for the Indian
legal domain, GNN logistics at DRDO, fine-tuned LLMs). The visitor is cast as
the recipient of an urgent transmission from "Akshit" and is tasked with
getting a rover to safety on the Moon. Docking stations along the journey are
project showcases; the journey ends at a permanent base with an Indian flag,
resume download, and contact details.

**Audience & scene:** recruiters, engineers, and collaborators evaluating
Akshit — often on a phone, sometimes just grabbing the resume and leaving. The
site must serve both the visitor who plays the whole 2-minute mission and the
one who wants the PDF in 5 seconds.

## Success looks like

- A recruiter remembers "the portfolio where I saved humanity's rover" and
  also got the resume easily.
- The resume/contact path is never more than one click away, from any frame.
- The meteor/betrayal branch is a fully shippable, testable slice on its own.
- Runs acceptably on a mid-range phone on throttled 4G.

## Hard rules (from the brief, non-negotiable)

1. Persistent low-opacity "Skip Intro" from the first terminal frame until the
   moon scene loads. Skipping jumps straight to the moon surface.
2. Persistent Resume/Contact corner overlay from the moon scene onward.
3. `/resume` and `/contact` exist as plain server-rendered HTML routes,
   independent of WebGL (ATS bots, screen readers, low-end devices).
   `<noscript>` links there too.
4. `prefers-reduced-motion` skips the cinematic entirely → static `/resume`.
5. The betrayal branch is never a dead end: Try Again button + ~8s inactivity
   auto-redirect back to the choice.
6. Loading screen shows real progress (`useProgress`), states what's loading.
7. Mobile default is tilt-to-steer with automatic tap-navigate fallback;
   WASD on desktop is an optional bonus, never the only option.

## Content truth

- Contact: akshitjain6661@gmail.com · +91-9958410531 ·
  github.com/Aj242005 · linkedin.com/in/akshitjain24 · HuggingFace: Akshit-jain
- Resume PDF ships at `/resume/Akshit_jain.pdf`.
- Six docking stations = six real projects: Qurate, Bread (compiler),
  YOUR-VERY-OWN-THERAPIST, Kadabra, Browser-OS, ElectraX.
- Education: B.Tech CSE (AI/ML), Maharaja Agrasen Institute of Technology,
  2023–2027, CGPA 9.4.

## Assumptions (labeled)

- Moon model is used as sky backdrop; drivable terrain is a moon-textured
  displaced plane (confirmed with owner).
- Scene 3 portrait is a procedural pixel-art astronaut bust authored in code
  until the owner supplies a photo (confirmed with owner).
- Hosting: Vercel / Node (standard Next.js, not static export) (confirmed).
- Audio is optional, muted by default, synthesized via WebAudio (no Howler).

## Out of scope

- Real physics, multiplayer, accounts, analytics beyond none.
