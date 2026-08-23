"use client";

import { useProgress } from "@react-three/drei";

/**
 * Real downlink progress from the three.js loading manager — lives in its
 * own chunk so drei/three never touch the first-paint bundle.
 */
export default function LoadingGate() {
  const { active, progress, item, errors } = useProgress();
  const label = item ? item.split("/").slice(-2).join("/").replace(/\.[^.]+$/, "") : "lunar assets";

  return (
    <div className="screen" role="status" aria-label="Loading lunar assets">
      <div className="load-wrap">
        <div className="load-title">ESTABLISHING SURFACE LINK…</div>
        <div className="load-bar">
          <div className="load-bar-fill" style={{ transform: `scaleX(${progress / 100})` }} />
        </div>
        <div className="load-item">
          {active ? `> DOWNLINKING ${label}` : "> ROUTING THROUGH RELAY 7"}        </div>
        {errors.length > 0 && !active && (
          <>
            <div className="load-item" style={{ color: "var(--red)" }}>
              {"> SIGNAL LOST — DOWNLINK FAILED"}
            </div>
            <button className="hud-chip" style={{ marginTop: 14 }} onClick={() => location.reload()}>
              [ RETRY UPLINK ]
            </button>
          </>
        )}
        <div className="load-pct phosphor">{Math.floor(progress)}%</div>
      </div>
    </div>
  );
}
