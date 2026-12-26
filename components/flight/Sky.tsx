"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  CirclePause,
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  Check,
  CircleArrowUp,
  House,
  Map as MapIcon,
  Moon,
  Navigation,
  Pause,
  Play,
  PlaneLanding,
  PlaneTakeoff,
  RotateCw,
  Send,
  Sun,
  X,
  Zap,
} from "lucide-react";
import type { Controls, fly } from "./airspace";
import { fields, homeId, Pilot, type FlightState } from "./navigation";
import type { Mark } from "./journal";
import Tilt from "./Tilt";
import Landmark from "./Landmark";
import { mapPct as pct, sights, wonders, visitDistance } from "./atlas";
import { note } from "./audio";

interface Props {
  aurora: boolean;
  onGate: () => void;
  collected: number[];
  onDiscover: (index: number) => void;
  mark: Mark;
  reduced: boolean;
  paused: boolean;
  landing: boolean;
  visited: number[];
  onOpen: (id: number) => void;
  onReady: () => void;
  onEnd: () => void;
  onReturn: () => void;
  onExit: () => void;
}
const sections = ["Airports", "8 wonders", "City sights"] as const;

export default function Sky(props: Props) {
  const [state, setState] = useState<FlightState>(() => new Pilot(() => {}).read());
  const [mode, setMode] = useState<"loading" | "folding" | "live" | "flat">("loading");
  const [stopped, setStopped] = useState(false),
    [night, setNight] = useState(props.aurora);
  const [tiltSettings, setTiltSettings] = useState(false);
  const [map, setMap] = useState(false);
  const [section, setSection] = useState<(typeof sections)[number]>("Airports");
  const [nearby, setNearby] = useState(true);
  function openAtlas(tab: (typeof sections)[number]) {
    setSection(tab);
    setMap(true);
  }
  const [hint, setHint] = useState("");
  const [assist, setAssist] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null),
    hud = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof fly> | null>(null);
  const current = useRef(props);
  current.current = props;
  const controls = useRef<Controls>({
    aurora: props.aurora,
    pause: false,
    evening: false,
    reduced: false,
    returning: false,
    tilt: { turn: 0, climb: 0 },
    turn: 0,
    climb: 0,
    boost: false,
    brake: false,
    gaze: 0,
    roll: false,
    loop: false,
  });
  const drag = useRef({ x: 0, y: 0, look: false });
  const pilot = controls.current;
  pilot.aurora = props.aurora;
  useEffect(() => {
    if (props.aurora) setNight(true);
  }, [props.aurora]);
  pilot.evening = night;
  pilot.reduced = props.reduced;
  pilot.pause = props.paused || stopped || map || tiltSettings;
  pilot.returning = props.landing;
  const parked = state.phase === "parked",
    guided = state.target >= 0;
  const isLive = mode === "live" && !props.landing;
  const flat = mode === "flat";
  const mapDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (props.paused || stopped || map || tiltSettings) api.current?.release();
  }, [props.paused, stopped, map, tiltSettings]);
  useEffect(() => {
    if (map) mapDialog.current?.showModal();
    else mapDialog.current?.close();
  }, [map]);
  useEffect(() => {
    if (mapDialog.current) mapDialog.current.scrollTop = 0;
  }, [section, map]);

  useEffect(() => {
    let disposed = false;
    let clearHint: ReturnType<typeof setTimeout> | undefined;
    function fail() {
      if (disposed) return;
      api.current?.dispose();
      api.current = null;
      setMode("flat");
      current.current.onReady();
    }
    async function create() {
      if (!canvas.current?.getContext("webgl2", { alpha: true, antialias: true })) return fail();
      const world = await import("./airspace");
      if (disposed) return;
      api.current = world.fly(canvas.current!, props.mark, hud.current!, controls.current, {
        publish: (s) =>
          setState((prev) =>
            Object.keys(s).every((k) => prev[k as keyof FlightState] === s[k as keyof FlightState])
              ? prev
              : s,
          ),
        collected: current.current.collected,
        discover: (id) => current.current.onDiscover(id),
        gate: () => current.current.onGate(),
        land: (id) => current.current.onOpen(id),
        hint(text) {
          setHint(text);
          clearTimeout(clearHint);
          clearHint = setTimeout(() => setHint(""), 2100);
        },
        ready: () => setMode("live"),
        end: () => current.current.onEnd(),
        failure: fail,
      });
      current.current.onReady();
      setMode("folding");
    }
    void create().catch(fail);
    function key(e: KeyboardEvent) {
      if (current.current.paused || hud.current?.querySelector("dialog[open]") || !api.current || e.repeat)
        return;
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        !hud.current?.classList.contains("live") ||
        current.current.landing
      )
        return;
      if (e.key === "Escape" || e.key.toLowerCase() === "p") setStopped((x) => !x);
      if (e.key.toLowerCase() === "m") openAtlas("Airports");
    }
    window.addEventListener("keydown", key);
    return () => {
      disposed = true;
      clearTimeout(clearHint);
      api.current?.dispose();
      api.current = null;
      window.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    if (flat && props.landing) current.current.onEnd();
  }, [flat, props.landing]);

  function visit(id: number) {
    setHint("");
    setMap(false);
    setStopped(false);
    note();
    requestAnimationFrame(() => canvas.current?.focus({ preventScroll: true }));
    if (state.phase === "landing") return;
    if (flat || (parked && id === state.parked)) {
      if (id === homeId) props.onEnd();
      else props.onOpen(id);
    } else {
      const p = api.current?.player;
      if (!p) return;
      if (assist) p.guide(id);
      else p.navigate(id);
    }
  }
  function start() {
    setHint("");
    setStopped(false);
    api.current?.player.takeoff();
    note();
    canvas.current?.focus({ preventScroll: true });
  }
  function steer(axis: "turn" | "climb", value: number) {
    return {
      onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        pilot[axis] = value;
      },
      onLostPointerCapture: () => (pilot[axis] = 0),
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") pilot[axis] = value;
      },
      onKeyUp: () => (pilot[axis] = 0),
      onBlur: () => (pilot[axis] = 0),
    };
  }
  const destination = fields[state.target];
  const sight = state.sight >= 0 ? sights[state.sight] : undefined;
  const waypoint = sight ?? fields[state.waypoint];
  function explore(index: number) {
    if (state.phase === "landing") return;
    setHint("");
    setMap(false);
    setStopped(false);
    api.current?.explore(index, nearby);
    requestAnimationFrame(() => canvas.current?.focus({ preventScroll: true }));
  }
  const local = sights[state.nearby];
  const closest = fields[state.close];
  return (
    <div
      ref={hud}
      className={"sky " + mode}
      onClick={(e) => {
        if (
          e.detail &&
          (e.target as Element).closest(".sky-toolbar button, .stick button, .bearing button")
        ) {
          canvas.current?.focus({ preventScroll: true });
        }
      }}
    >
      <div className="wood" />
      <canvas
        ref={canvas}
        tabIndex={isLive ? 0 : -1}
        aria-label="Fly the world circuit. Steer with A and D, climb with W, descend with S. M opens the airport map."
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (!e.isPrimary || !isLive || stopped) return;
          drag.current = { x: e.clientX, y: e.clientY, look: parked || e.button === 2 };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          if (drag.current.look) {
            pilot.gaze = Math.max(-Math.PI, Math.min(Math.PI, (drag.current.x - e.clientX) * 0.012));
            return;
          }
          const bound = (n: number) => Math.max(-1, Math.min(1, n / 64));
          pilot.turn = bound(e.clientX - drag.current.x);
          pilot.climb = bound(drag.current.y - e.clientY);
        }}
        onLostPointerCapture={() => {
          pilot.turn = pilot.climb = pilot.gaze = 0;
        }}
      />
      {fields.map((f) => (
        <button
          data-airport
          hidden
          key={f.id}
          className="landing-tag"
          onClick={() => visit(f.id)}
          aria-label={(assist ? "Guide me to " : "Set course for ") + f.title}
        >
          {f.title} <small />
        </button>
      ))}
      <button aria-label="Back to desk" title="Back to desk" className="cream exit" onClick={props.onExit}>
        <House />
        <span>Desk</span>
      </button>
      {(mode === "loading" || mode === "folding") && (
        <div role="status" className="loading cream">
          {mode === "loading" ? "Preparing the runway…" : "Folding your plane…"}
        </div>
      )}
      {flat && (
        <section className="fallback">
          <h2>Flight notebook</h2>
          <p>3D flight needs WebGL 2. Explore the projects here.</p>
          {fields.slice(0, homeId).map((f) => (
            <button key={f.id} onClick={() => visit(f.id)}>
              {f.title}
              <ArrowRight />
            </button>
          ))}
          <button className="red" onClick={props.onEnd}>
            Make a postcard
          </button>
        </section>
      )}
      {isLive && (
        <>
          <div className="radar-stack">
            <button
              className="radar"
              onClick={() => openAtlas("Airports")}
              aria-label="Open flight atlas"
              title="Flight atlas (M)"
            >
              <span className="radar-face">
                {wonders.map((s, i) => (
                  <b
                    key={s.id}
                    className={
                      (props.collected.includes(i) ? "seen " : "") + (i === state.sight ? "planned" : "")
                    }
                    style={{ left: pct(s.x), top: pct(s.z) }}
                  />
                ))}
                {sight && state.sight >= wonders.length && (
                  <b className="planned" style={{ left: pct(sight.x), top: pct(sight.z) }} />
                )}
                {fields.map((f) => (
                  <i
                    key={f.id}
                    className={
                      (props.visited.includes(f.id) ? "seen " : "") +
                      (state.target === f.id || state.waypoint === f.id ? "planned" : "")
                    }
                    style={{ left: pct(f.x), top: pct(f.z) }}
                  >
                    {f.id === homeId ? "H" : f.id + 1}
                  </i>
                ))}
                <Navigation data-aircraft />
              </span>
              <span>
                <MapIcon /> Atlas
              </span>
            </button>
            <Tilt axes={pilot.tilt} open={tiltSettings} show={setTiltSettings} />
          </div>
          {!parked && (
            <div className="instruments">
              <span>{state.alt} m</span> <span>{state.speed} m/s</span>
            </div>
          )}
          <div className="sky-toolbar cream">
            <button
              aria-label={stopped ? "Resume flight" : "Pause flight"}
              title="Pause (P)"
              onClick={() => setStopped(!stopped)}
            >
              {stopped ? <Play /> : <Pause />}
            </button>
            <button
              title={night ? "Switch to daylight" : props.aurora ? "Show the aurora" : "Switch to evening"}
              aria-label="Evening light"
              aria-pressed={night}
              onClick={() => setNight(!night)}
            >
              {night ? <Sun /> : <Moon />}
            </button>
            {!props.reduced && state.phase === "cruise" && !stopped && !guided && (
              <>
                <button aria-label="Barrel roll" title="Roll (R)" onClick={() => (pilot.roll = true)}>
                  <RotateCw />
                </button>
                <button aria-label="Loop" title="Loop (L)" onClick={() => (pilot.loop = true)}>
                  <CircleArrowUp />
                </button>
              </>
            )}
          </div>
          {!parked && !stopped && (
            <div className="stick">
              <button aria-label="Turn left" {...steer("turn", -1)}>
                <ArrowLeft />
              </button>
              <button aria-label="Climb" {...steer("climb", 1)}>
                <ArrowUp />
              </button>
              <button aria-label="Descend" {...steer("climb", -1)}>
                <ArrowDown />
              </button>
              <button aria-label="Turn right" {...steer("turn", 1)}>
                <ArrowRight />
              </button>
              <button
                aria-label="Air brake"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  pilot.brake = true;
                }}
                onLostPointerCapture={() => {
                  pilot.brake = false;
                }}
              >
                <CirclePause />
              </button>
              <button
                aria-label="Boost"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  pilot.boost = true;
                }}
                onLostPointerCapture={() => (pilot.boost = false)}
              >
                <Zap />
              </button>
            </div>
          )}
          <div className="flight-note">
            {stopped ? (
              <>
                <span>Flight paused</span>
                <button className="red" onClick={() => setStopped(false)}>
                  <Play />
                  Resume
                </button>
              </>
            ) : parked ? (
              <>
                <span>
                  {waypoint
                    ? "Heading to " + waypoint.title
                    : state.parked === homeId
                      ? "Home runway"
                      : fields[state.parked].title + " · Landed"}
                </span>
                <button className="red" onClick={start}>
                  <PlaneTakeoff />
                  Take off
                </button>
                <button className="cream" onClick={() => openAtlas("8 wonders")}>
                  <MapIcon />8 wonders
                </button>
              </>
            ) : state.phase === "landing" ? (
              <span>Touchdown · {fields[state.parked].title}</span>
            ) : guided ? (
              <>
                <span>
                  Guided flight · {destination.title} · {state.distance} m
                </span>
                <button
                  className="cream"
                  onClick={() => {
                    api.current?.player.cancel();
                    canvas.current?.focus();
                  }}
                >
                  Fly manually
                </button>
              </>
            ) : hint ? (
              <span role="status">{hint}</span>
            ) : waypoint && waypoint !== closest ? (
              <span className="bearing">
                <ArrowUp style={{ transform: "rotate(" + state.bearing + "deg)" }} />
                <span>
                  {waypoint.title} · {state.distance} m{sight && <small>{sight.tip}</small>}
                </span>
                <button aria-label="Clear destination" onClick={() => api.current?.player.cancel()}>
                  <X />
                </button>
              </span>
            ) : state.turning ? (
              <span>Turning back toward the airfields</span>
            ) : closest && state.phase === "cruise" ? (
              <span>
                {closest.title} · {state.over === closest.id ? "Over runway" : "Line up"}
                <br />
                <span className="keyboard-hint">Hold S to descend · Space to brake</span>
                <span className="touch-hint">Hold ↓ to descend · ⏸ to brake</span>
              </span>
            ) : (
              <span className="guidance">
                {state.phase === "takeoff" ? (
                  "Taking off…"
                ) : local ? (
                  <>
                    {local.title} · {local.place}
                  </>
                ) : (
                  <>
                    <span className="keyboard-hint">WASD to fly · Q / E to look · Shift to boost</span>
                    <span className="touch-hint">Tilt, drag or use arrows · Hold ⚡ to boost</span>
                  </>
                )}
              </span>
            )}
          </div>
          <button
            aria-label="Fly home"
            title="Fly home and make a postcard"
            className="cream return"
            onClick={props.onReturn}
          >
            <Send />
            <span>Fly home</span>
          </button>
        </>
      )}
      <dialog
        ref={mapDialog}
        className="route-book"
        aria-labelledby="flight-atlas"
        onCancel={(e) => {
          e.preventDefault();
          setMap(false);
        }}
        onClick={(e) => {
          if (e.target === mapDialog.current) setMap(false);
        }}
      >
        <article>
          <button className="close-page" aria-label="Close map" onClick={() => setMap(false)}>
            <X />
          </button>
          <header className="atlas-title">
            <h2 id="flight-atlas">
              Flight atlas<span>.</span>
            </h2>
            <span aria-live="polite">{props.collected.length} / 8 wonders</span>
          </header>
          <nav className="atlas-tabs" aria-label="Destinations">
            {sections.map((name) => (
              <button key={name} aria-pressed={section === name} onClick={() => setSection(name)}>
                {name}
              </button>
            ))}
          </nav>
          {section === "Airports" ? (
            <>
              <div className="autopilot" role="group" aria-label="Navigation mode">
                <button aria-pressed={!assist} onClick={() => setAssist(false)}>
                  Fly myself
                </button>
                <button aria-pressed={assist} onClick={() => setAssist(true)}>
                  Guided landing
                </button>
              </div>
              <p>
                {assist
                  ? "Choose an airfield for autopilot. Steer, climb or brake to take over."
                  : "Choose a runway to point the compass toward it. You fly and land."}
              </p>
              <div className="runways">
                {fields.map((f) => (
                  <button key={f.id} onClick={() => visit(f.id)}>
                    <b>{f.id === homeId ? "H" : "0" + (f.id + 1)}</b>
                    {f.title}
                    {props.visited.includes(f.id) ? <Check /> : <PlaneLanding />}
                  </button>
                ))}
              </div>
              <p className="flying-tips">
                Land manually by descending until the plane touches any part of the runway. Drag vertically
                for altitude and sideways to turn.{" "}
                <span className="touch-hint">Hold ↓ to descend, ⏸ to brake or ⚡ to boost.</span>
                <span className="keyboard-hint">
                  Use WASD or arrows to fly. Hold Space to brake or Shift to boost. Look around with Q and E
                  or drag with the right mouse button. Scroll to zoom.
                </span>
              </p>
            </>
          ) : (
            <>
              <div className="autopilot" role="group" aria-label="How to explore">
                <button aria-pressed={nearby} onClick={() => setNearby(true)}>
                  Start nearby
                </button>
                <button aria-pressed={!nearby} onClick={() => setNearby(false)}>
                  Compass only
                </button>
              </div>
              <p>
                {nearby
                  ? "Pick a landmark to start on its approach."
                  : "Choose a sight to pin it on your compass. Keep flying from here."}{" "}
                {section === "8 wonders" &&
                  (props.collected.length === 8
                    ? "You found all eight!"
                    : "Fly within " + visitDistance + " m to collect each wonder.")}
              </p>
              <div className="sight-list">
                {sights.map((s, i) => {
                  if ((section === "8 wonders") !== i < wonders.length) return null;
                  const found = props.collected.includes(i);
                  return (
                    <button
                      key={s.id}
                      data-sight={s.id}
                      className={found ? "found" : ""}
                      onClick={() => explore(i)}
                      title={s.tip}
                    >
                      <Landmark id={s.id} />
                      <span>
                        {s.title}
                        <small>
                          {i < wonders.length ? "0" + (i + 1) + " · " : ""}
                          {s.place}
                        </small>
                      </span>
                      {found ? <Check aria-label="Found" /> : <ArrowRight />}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </article>
      </dialog>
    </div>
  );
}
