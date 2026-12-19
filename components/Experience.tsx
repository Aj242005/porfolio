"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useMission } from "./store";
import TerminalBoot from "./TerminalBoot";
import StarfieldCanvas from "./StarfieldCanvas";
import Transmission from "./Transmission";
import ChoiceScreen from "./ChoiceScreen";
import * as sound from "./sound";

/**
 * Scene 5a — lazy: gsap + r3f + meteor.glb only stream if the visitor picks
 * the betrayal. Scene 6 — preloaded in the background from boot onward.
 * LoadingGate — lazy too: drei/three stay out of the first-paint bundle.
 */
const MeteorCinematic = dynamic(() => import("./MeteorCinematic"), { ssr: false });
const LoadingGate = dynamic(() => import("./LoadingGate"), { ssr: false });
const MoonExperience = dynamic(() => import("./MoonExperience"), {
  ssr: false,
  loading: () => <LoadingStatic />,
});

function LoadingStatic() {
  return (
    <div className="screen" role="status">
      <div className="load-wrap">
        <div className="load-title">ESTABLISHING SURFACE LINK…</div>
        <div className="load-bar">
          <div className="load-bar-fill" style={{ transform: "scaleX(0.06)" }} />
        </div>
        <div className="load-item">{"> WAKING THE RELAY"}</div>
      </div>
    </div>
  );
}

export default function Experience() {
  const phase = useMission((s) => s.phase);
  const setPhase = useMission((s) => s.setPhase);
  const audioOn = useMission((s) => s.audioOn);
  const [warping, setWarping] = useState(false);
  const flashRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // deferred sessionStorage check — runs after hydration to avoid SSR mismatch
    useMission.getState().hydratePhase();
  }, []);

  // guardrail: audio toggle + ambient hum once the sky is up
  useEffect(() => {
    if (audioOn) sound.setMuted(false);
    return () => { if (audioOn) { sound.setMuted(true); sound.stopHum(); } };
  }, [audioOn]);

  useEffect(() => {
    const skyUp = phase === "sky" || phase === "transmission" || phase === "choice" || phase === "moon";
    if (audioOn && skyUp) sound.startHum();
    else sound.stopHum();
  }, [audioOn, phase]);

  // preload the moon bundle during the terminal sequence (spec §5)
  useEffect(() => {
    if (phase !== "boot") return;
    const kick = setTimeout(() => {
      import("./moon/Minimap");
      import("./moon/Rover");
      useGLTFPreloadRover();
    }, 1200);
    return () => clearTimeout(kick);
  }, [phase]);

  function flash(opacity: number, ms: number) {
    const el = flashRef.current;
    if (!el) return;
    el.style.transition = `opacity ${ms}ms ease`;
    el.style.opacity = String(opacity);
  }

  const showSkip = phase !== "toMoon" && phase !== "moon";
  const showStarfield =
    phase === "sky" || phase === "transmission" || phase === "choice" || phase === "toMoon";

  return (
    <>
      <a className="exit-mission" href="/">← Back to the desk</a>
      {/* Scene 2-4 backdrop */}
      {showStarfield && (
        <div className={`warp-layer ${warping ? "warp" : ""}`}>
          <StarfieldCanvas />
        </div>
      )}

      {/* Scene 1 */}
      {phase === "boot" && (
        <TerminalBoot
          onDone={() => {
            flash(1, 90);
            setPhase("sky");
            setTimeout(() => flash(0, 700), 140);
          }}
        />
      )}

      {/* Scene 2 */}
      {phase === "sky" && <SkyReveal onDone={() => setPhase("transmission")} />}

      {/* Scene 3 */}
      {phase === "transmission" && <Transmission onDone={() => setPhase("choice")} />}

      {/* Scene 4 + branches */}
      {phase === "choice" && (
        <div className="screen" style={{ background: "transparent", justifyContent: "center", zIndex: 2 }}>
          <ChoiceScreen
            onAccept={() => {
              // Scene 5b — push through the stars, no hard cut
              setWarping(true);
              sound.confirmChime();
              setTimeout(() => flash(1, 350), 800);
              setTimeout(() => {
                setPhase("toMoon");
                setTimeout(() => flash(0, 900), 500);
              }, 1050);
            }}
            onBetray={() => setPhase("meteor")}
          />
        </div>
      )}

      {phase === "meteor" && <MeteorCinematic />}

      {/* Scenes 6-7 */}
      {(phase === "toMoon" || phase === "moon") && (
        <Suspense fallback={<LoadingGate />}>
          <MoonExperience onReady={() => setPhase("moon")} />
        </Suspense>
      )}

      {/* persistent guardrails */}
      {showSkip && (
        <button
          className="skip-intro"
          onClick={() => {
            sound.confirmChime();
            flash(1, 300);
            setPhase("toMoon");
            setTimeout(() => flash(0, 800), 350);
          }}
        >
          SKIP INTRO →
        </button>
      )}

      <button
        className="hud-chip hud-sound"
        onClick={() => useMission.getState().toggleAudio()}
        aria-pressed={audioOn}
      >
        SND {audioOn ? "ON" : "OFF"}
      </button>

      <div ref={flashRef} className="white-flash" style={{ opacity: 0 }} />
      <div className="crt-overlay" aria-hidden />
      <div className="crt-vignette" aria-hidden />
    </>
  );
}

function SkyReveal({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 1900);
    return () => clearTimeout(t);
  }, [onDone]);
  return null;
}

async function useGLTFPreloadRover() {
  try {
    const { useGLTF } = await import("@react-three/drei");
    useGLTF.preload("/models/moon.glb", "/draco/gltf/");
    useGLTF.preload("/models/rover.glb", "/draco/gltf/");
  } catch {
    /* chunk contention — moon scene loads on demand anyway */
  }
}
