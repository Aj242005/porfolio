"use client";

import { useEffect, useRef, useState } from "react";
import { Smartphone, X, Crosshair } from "lucide-react";
import { attitude, blendTilt, tiltAxes, type Axes, type Attitude } from "./attitude";

type Status = "off" | "permission" | "calibrating" | "ready" | "unavailable" | "denied";
type OrientationAPI = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<PermissionState>;
};
type Props = { axes: Axes; open: boolean; show: (v: boolean) => void };

const angle = () => window.screen.orientation?.angle ?? window.orientation ?? 0;

export default function Tilt({ axes, open, show }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const indicator = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("off");
  const [listening, setListening] = useState(false);
  const [reset, setReset] = useState(0);
  const pending = useRef(0);
  const active = status === "ready",
    waiting = status === "permission" || status === "calibrating";

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  useEffect(
    () => () => {
      pending.current++;
    },
    [],
  );
  async function enable() {
    const id = ++pending.current;
    if (!window.isSecureContext || typeof DeviceOrientationEvent === "undefined") {
      setStatus("unavailable");
      return;
    }
    setStatus("permission");
    try {
      // On browsers requiring permission, this must run inside the tap handler.
      const api = DeviceOrientationEvent as OrientationAPI;
      const result = api.requestPermission ? await api.requestPermission() : "granted";
      if (id !== pending.current) return;
      if (result !== "granted") {
        setStatus("denied");
        return;
      }
      setStatus("calibrating");
      setListening(true);
    } catch {
      if (id === pending.current) setStatus("denied");
    }
  }
  function disable() {
    pending.current++;
    axes.turn = axes.climb = 0;
    setListening(false);
    setStatus("off");
  }
  function close() {
    if (waiting) disable();
    show(false);
  }
  useEffect(() => {
    if (!listening) return;
    let orientation = angle(),
      zero: Attitude | undefined,
      sample: Attitude | undefined;
    let last = 0,
      settle = 0,
      timeout = 0,
      stale = 0;
    function paint() {
      if (indicator.current)
        indicator.current.style.transform =
          "translate(" + axes.turn * 30 + "px," + -axes.climb * 30 + "px)";
    }
    function neutral() {
      axes.turn = axes.climb = 0;
      paint();
    }
    function clear() {
      window.clearTimeout(settle);
      window.clearTimeout(timeout);
      window.clearTimeout(stale);
      sample = zero = undefined;
      neutral();
    }
    function calibrate() {
      clear();
      orientation = angle();
      if (document.hidden) return;
      setStatus("calibrating");
      timeout = window.setTimeout(() => {
        setStatus("unavailable");
        setListening(false);
      }, 4500);
    }
    function read(event: DeviceOrientationEvent) {
      if (document.hidden) return;
      const { beta, gamma } = event;
      if (beta === null || gamma === null || !Number.isFinite(beta) || !Number.isFinite(gamma)) return;
      if (orientation !== angle()) calibrate();
      const first = !sample;
      sample = attitude(beta, gamma, orientation);
      if (!zero) {
        if (first)
          settle = window.setTimeout(() => {
            if (!sample) return;
            zero = sample;
            last = performance.now();
            window.clearTimeout(timeout);
            setStatus("ready");
          }, 480);
        return;
      }
      const now = performance.now();
      blendTilt(axes, tiltAxes(zero, sample), Math.min(0.15, (now - last) * 0.001));
      last = now;
      paint();
      // Never latch a steering command if the OS suspends sensor delivery.
      window.clearTimeout(stale);
      stale = window.setTimeout(neutral, 1100);
    }
    calibrate();
    window.addEventListener("deviceorientation", read);
    window.addEventListener("orientationchange", calibrate);
    window.screen.orientation?.addEventListener("change", calibrate);
    document.addEventListener("visibilitychange", calibrate);
    return () => {
      clear();
      window.removeEventListener("deviceorientation", read);
      window.removeEventListener("orientationchange", calibrate);
      window.screen.orientation?.removeEventListener("change", calibrate);
      document.removeEventListener("visibilitychange", calibrate);
    };
  }, [listening, reset, axes]);

  const message = {
    off: "Hold your phone comfortably in portrait or landscape. This position will be your centre.",
    permission: "Allow motion access in your browser to continue.",
    calibrating: "Hold still for a moment while the controls centre.",
    ready: "Try tilting now. The dot shows how your plane will move.",
    unavailable:
      "No motion data received. Try again on a phone with motion sensors, or use the arrows and drag to fly.",
    denied: "Motion access is off. You can allow it in your browser settings or keep using touch controls.",
  }[status];
  return (
    <>
      <button
        className="tilt-switch"
        aria-pressed={active}
        aria-haspopup="dialog"
        onClick={() => show(true)}
      >
        <Smartphone /> {active ? "Tilt on" : waiting ? "Setting…" : "Tilt"}
      </button>
      <dialog
        className="tilt-panel"
        ref={dialog}
        aria-labelledby="tilt-title"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <article>
          <button className="close-page" aria-label="Close tilt settings" onClick={close}>
            <X />
          </button>
          <h2 id="tilt-title">
            Tilt to fly<span>.</span>
          </h2>
          <p>Lower the left or right edge to turn. Raise the top edge to climb and lower it to descend.</p>
          <div className="tilt-view" aria-hidden>
            <div ref={indicator} />
          </div>
          <p role="status">{message}</p>
          {active ? (
            <>
              <div className="actions">
                <button className="red" onClick={close}>
                  Done
                </button>
                <button onClick={() => setReset((r) => r + 1)}>
                  <Crosshair /> Recenter
                </button>
              </div>
              <button
                className="tilt-off"
                onClick={() => {
                  disable();
                  show(false);
                }}
              >
                Turn tilt off
              </button>
            </>
          ) : (
            <div className="actions">
              <button className="red" disabled={waiting} onClick={enable}>
                {status === "denied" || status === "unavailable" ? "Try again" : "Enable tilt"}
              </button>
              <button onClick={close}>Use touch</button>
            </div>
          )}
        </article>
      </dialog>
    </>
  );
}
