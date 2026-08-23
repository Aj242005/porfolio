"use client";

import { useState } from "react";
import { useMission } from "../store";

/**
 * Mobile tilt-steering prompt + indicator. Tap-navigation is already the
 * default, so ignoring this prompt is always safe; granting it switches the
 * rover to auto-drive + gamma steering.
 */
export function TiltControls({
  supported,
  permissionGranted,
  permissionDenied,
  requestPermission,
  gamma,
}: {
  supported: boolean;
  permissionGranted: boolean;
  permissionDenied: boolean;
  requestPermission: () => Promise<boolean>;
  gamma: number;
}) {
  const [dismissed, setDismissed] = useState(false);
  const setControlMode = useMission((s) => s.setControlMode);
  const mode = useMission((s) => s.controlMode);

  // only offer on touch devices at all
  if (typeof window !== "undefined" && !("ontouchstart" in window)) return null;
  if (!supported || permissionGranted || permissionDenied || dismissed) return null;

  async function enable() {
    const ok = await requestPermission();
    if (ok) setControlMode("tilt");
    else setControlMode("tap");
  }

  return (
    <>
      <div className="tilt-prompt">
        <button onClick={enable}>ENABLE TILT STEERING</button>
        <button className="tilt-skip" onClick={() => setDismissed(true)}>
          USE TAP NAVIGATION INSTEAD
        </button>
      </div>
      {mode === "tilt" && (
        <div className="tilt-indicator" aria-hidden>
          <i style={{ left: `${50 + (gamma / 45) * 50}%` }} />
        </div>
      )}
    </>
  );
}
