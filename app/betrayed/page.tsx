"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMission } from "@/components/store";

/**
 * /betrayed — the outcome page for Scene 5a. Static, no 3D, never a dead
 * end: Try Again returns to the choice screen and 8s of inactivity does the
 * same automatically.
 */
export default function BetrayedPage() {
  const router = useRouter();
  const [secs, setSecs] = useState(8);
  const lastActivity = useRef(Date.now());

  const goBack = useCallback(() => {
    // soft navigation shares the store singleton — reset the phase here so a
    // returning visitor lands on the choice screen, not a replayed meteor
    useMission.getState().setPhase("choice");
    try {
      sessionStorage.setItem("mj:return", "choice"); // hard-load case
    } catch {
      /* private mode */
    }
    router.push("/mission");
  }, [router]);

  useEffect(() => {
    const bump = () => {
      lastActivity.current = Date.now();
      setSecs(8);
    };
    window.addEventListener("pointerdown", bump);
    window.addEventListener("keydown", bump);
    window.addEventListener("pointermove", bump);
    return () => {
      window.removeEventListener("pointerdown", bump);
      window.removeEventListener("keydown", bump);
      window.removeEventListener("pointermove", bump);
    };
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      if (Date.now() - lastActivity.current >= 8000) goBack();
      else setSecs((s) => Math.max(0, Math.ceil((8000 - (Date.now() - lastActivity.current)) / 1000)));
    }, 500);
    return () => clearInterval(t);
  }, [goBack]);

  return (
    <main className="screen betrayed-screen">
      <div className="betrayed-inner">
        <p style={{ fontSize: 11, letterSpacing: "0.3em", color: "var(--ink-faint)", marginBottom: 26 }}>
          ▄▄ INCOMING TRANSMISSION LOST ▄▄
        </p>
        <h1 className="betrayed-title">YOU BETRAYED HUMANITY</h1>
        <p className="betrayed-sub">
          THE METEOR DID NOT MISS.
          <br />
          THE ROVER&apos;S BEACON WENT DARK AT 02:37 UTC.
          <br />
          SOMEWHERE, AKSHIT STOPS TYPING.
        </p>
        <p className="betrayed-stat">HUMANITY&apos;S REMAINING HOPE: 0%</p>

        <div className="betrayed-actions">
          <button className="btn-primary" onClick={goBack}>
            [ TRY AGAIN ]
          </button>
        </div>
        <p className="redirect-note">RETURNING TO CHOICE IN {secs}s…</p>

        <p className="betrayed-links">
          <Link href="/resume">resume</Link> · <Link href="/contact">contact</Link>
        </p>
      </div>
    </main>
  );
}
