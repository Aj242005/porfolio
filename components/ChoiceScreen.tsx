"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import * as sound from "./sound";

/**
 * Scene 4 — the choice. Two in-universe mission buttons and one deliberately
 * low-key escape hatch for resume-first visitors.
 */
export default function ChoiceScreen({
  onAccept,
  onBetray,
}: {
  onAccept: () => void;
  onBetray: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "1") accept();
      if (e.key === "2") betray();
      if (e.key === "3") router.push("/resume");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function accept() {
    sound.confirmChime();
    onAccept();
  }
  function betray() {
    sound.denyBuzz();
    onBetray();
  }

  return (
    <div className="choice">
      <p className="choice-heading">// TRANSMISSION ENDS — YOUR CALL, HUMAN</p>

      <button className="choice-btn" onClick={accept}>
        [ GET THE ROVER TO SAFETY ]<span className="key-hint">1</span>
      </button>

      <button className="choice-btn danger" onClick={betray}>
        [ WATCH THE LAST HOPE FADE AWAY ]<span className="key-hint">2</span>
      </button>

      <button className="choice-btn boring" onClick={() => router.push("/resume")}>
        get my resume → boringggg<span className="key-hint">3</span>
      </button>
    </div>
  );
}
