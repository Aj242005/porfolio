"use client";

import { useEffect, useState } from "react";
import { useTypewriter } from "./useTypewriter";
import PortraitPixel from "./PortraitPixel";
import * as sound from "./sound";

const PARAGRAPHS = [
  "HELLO HUMAN.\nAKSHIT, THIS SIDE.\nHOW ARE YOU DOING?",
  "YOU HAVE BEEN ASSIGNED A TASK: GET THE ROVER\nTO THE SAFEST LOCATION. FASTER THAN THEY EXPECT.",
  "YOU ARE THE LAST HOPE OF HUMANITY.",
];

/**
 * Scene 3 — the transmission. Paragraphs type sequentially (never in
 * parallel); the portrait materializes after the first line lands.
 */
export default function Transmission({ onDone }: { onDone: () => void }) {
  const [paraIdx, setParaIdx] = useState(0);
  const [portraitOn, setPortraitOn] = useState(false);
  const [allDone, setAllDone] = useState(false);

  const text = PARAGRAPHS[Math.min(paraIdx, PARAGRAPHS.length - 1)];
  const { shown, done, finish } = useTypewriter(text, 26, true);

  useEffect(() => {
    const t = setTimeout(() => setPortraitOn(true), 1350);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!done) {
      sound.typeTick();
      return;
    }
    if (paraIdx + 1 < PARAGRAPHS.length) {
      const t = setTimeout(() => setParaIdx((i) => i + 1), 620);
      return () => clearTimeout(t);
    }
    setAllDone(true);
    sound.confirmChime();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, done, paraIdx]);

  function fastForward() {
    if (!allDone) finish();
  }

  return (
    <div className="screen" onClick={fastForward}>
      <div className="transmission" aria-label="Incoming transmission from Akshit Jain">
        <div className="tx-copy phosphor" aria-live="polite">
          <div className="tx-channel">INCOMING // LUNAR RELAY 24-A</div>
          {PARAGRAPHS.slice(0, paraIdx).map((p) => (
            <p key={p.slice(0, 18)} style={{ marginBottom: "1.4em", whiteSpace: "pre-wrap" }}>
              {p}
            </p>
          ))}
          {paraIdx < PARAGRAPHS.length && (
            <p style={{ whiteSpace: "pre-wrap", minHeight: "3em" }}>
              {shown}
              {!allDone && <span className="cursor" />}
            </p>
          )}
        </div>
        <PortraitPixel active={portraitOn} />
        {allDone && (
          <button
            className="choice-btn tx-continue"
            style={{ width: "auto" }}
            onClick={(e) => {
              e.stopPropagation();
              sound.confirmChime();
              onDone();
            }}
          >
            [ ACKNOWLEDGE TRANSMISSION ]<span className="key-hint">↵</span>
          </button>
        )}
      </div>
    </div>
  );
}
