"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTypewriter } from "./useTypewriter";
import * as sound from "./sound";

const LINES: { cmd: string; tag: string; kind: "ok" | "none" }[] = [
  { cmd: "> INITIATING SECURE UPLINK...", tag: "[ OK ]", kind: "ok" },
  { cmd: "> CONNECTING TO EARTH...", tag: "[ OK ]", kind: "ok" },
  { cmd: "> SCANNING FOR EXTRATERRESTRIAL SIGNALS...", tag: "[ NONE FOUND ]", kind: "none" },
  { cmd: "> SEARCHING FOR NEARBY HUMANS...", tag: "[ 1 FOUND ]", kind: "ok" },
  { cmd: "> ESTABLISHING CONTACT...", tag: "[ OK ]", kind: "ok" },
  { cmd: "> DECRYPTING TRANSMISSION...", tag: "[ OK ]", kind: "ok" },
];

const CHAR_MS = 20;
const LINE_PAUSE = 240;

/**
 * Scene 1 — terminal boot. Types each line, pops the status tag, then a
 * glitch burst hands off to the night-sky reveal.
 */
export default function TerminalBoot({ onDone }: { onDone: () => void }) {
  const [lineIdx, setLineIdx] = useState(0);
  const [tagShown, setTagShown] = useState(false);
  const [glitching, setGlitching] = useState(false);
  const finishedRef = useRef(false);
  const glitchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // never let the glitch handoff fire after unmount (e.g. Skip Intro won)
  useEffect(() => {
    return () => {
      if (glitchTimer.current) clearTimeout(glitchTimer.current);
    };
  }, []);

  const line = LINES[Math.min(lineIdx, LINES.length - 1)];
  const { shown, done, finish } = useTypewriter(line.cmd, CHAR_MS, !glitching && lineIdx < LINES.length);

  // typing ticks
  useEffect(() => {
    if (!done && lineIdx < LINES.length && !glitching) sound.typeTick();
  }, [shown, done, lineIdx, glitching]);

  const advance = useCallback(() => {
    if (lineIdx + 1 >= LINES.length) {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setGlitching(true);
      sound.glitchNoise();
      glitchTimer.current = setTimeout(onDone, 430);
    } else {
      setLineIdx((i) => i + 1);
    }
  }, [lineIdx, onDone]);

  // status tag after the line completes
  useEffect(() => {
    if (!done || glitching || lineIdx >= LINES.length) return;
    setTagShown(true);
    if (line.kind === "ok") sound.blip(740, 0.05, 0.04);
    const t = setTimeout(() => {
      setTagShown(false);
      advance();
    }, LINE_PAUSE);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, lineIdx, glitching]);

  // pointerdown anywhere (except interactive controls) = fast-forward
  useEffect(() => {
    const skip = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && t.closest("button, a")) return;
      if (!glitching) {
        finish();
        setLineIdx(LINES.length - 1);
      }
    };
    window.addEventListener("pointerdown", skip);
    return () => window.removeEventListener("pointerdown", skip);
  }, [glitching, finish]);

  return (
    <div className="screen">
      <div className={`term ${glitching ? "glitching" : ""}`} aria-live="polite">
        {LINES.slice(0, Math.min(lineIdx + 1, LINES.length)).map((l, i) => (
          <div className="term-line" key={l.cmd}>
            <span className="term-cmd">{i < lineIdx || glitching ? l.cmd : shown}</span>
            {(i < lineIdx && !glitching) || (i === lineIdx && tagShown && !glitching) ? (
              <span className={`term-tag ${l.kind}`}>{l.tag}</span>
            ) : null}
          </div>
        ))}
        {!glitching && lineIdx < LINES.length && (
          <div>
            <span className="cursor" />
          </div>
        )}
      </div>
    </div>
  );
}
