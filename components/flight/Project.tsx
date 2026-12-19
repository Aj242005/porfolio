"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Play, RotateCcw, Send } from "lucide-react";
import { STATIONS } from "../stations";
import { type Mark, titles } from "./journal";
import { note } from "./audio";

interface Props {
  index: number;
  mark: Mark;
  onIndex: () => void;
  onFly: () => void;
  onFinish: () => void;
}
export default function Project({ index, mark, onIndex, onFly, onFinish }: Props) {
  const item = STATIONS[index];
  return (
    <div className={"case " + (index === 0 ? "space" : "")}>
      <section className="case-note">
        <button onClick={onIndex}>
          <ArrowLeft />
          All projects
        </button>
        <h2 tabIndex={-1}>
          {item.title}
          <span>.</span>
        </h2>
        <h3>{titles[index]}</h3>
        <p>{item.description}</p>
        <small>{item.stack}</small>
        <div className="actions">
          {item.demo && (
            <a className="red" href={item.demo} target="_blank" rel="noreferrer">
              <Play />
              Watch demo
            </a>
          )}
          <a href={item.link} target="_blank" rel="noreferrer">
            {item.id === "electrax" ? "Résumé" : "GitHub"}
            <ArrowUpRight />
          </a>
        </div>
      </section>
      <section className="activity">
        {index === 0 ? <Dock mark={mark} /> : <Experiment index={index} />}
        <div className="actions case-nav">
          <button onClick={onFinish}>Fly home</button>
          <button className="cream" onClick={onFly}>
            <Send />
            Keep flying
          </button>
        </div>
      </section>
    </div>
  );
}

function Dock({ mark }: { mark: Mark }) {
  const [offset, setOffset] = useState(-54);
  const [distance, setDistance] = useState(0);
  const [auto, setAuto] = useState(false);
  const [status, setStatus] = useState("Align the plane with the port.");
  const [flat, setFlat] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const thrust = useRef(false);
  const pose = useRef({ offset, distance });
  pose.current = { offset, distance };
  const done = distance >= 1;
  useEffect(() => {
    let stop = false,
      dispose: (() => void) | undefined;
    import("./world")
      .then(({ stage, satellite, plane }) => {
        if (stop) return;
        if (!canvas.current!.getContext("webgl2", { alpha: true, antialias: true })) {
          setFlat(true);
          return;
        }
        const view = stage(canvas.current!);
        dispose = view.dispose;
        const target = satellite(),
          craft = plane(mark).group;
        const socket = target.children.find((o) => o.position.x === -0.8);
        view.scene.add(target, craft);
        let t = 0;
        const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
        view.run((dt, w, h) => {
          const current = pose.current;
          if (!reduce) t += dt;
          target.rotation.set(0.15, 0.39, -0.04 + 0.035 * Math.sin(t));
          const size = Math.min(0.213 * w, h * 0.43);
          target.scale.setScalar(size);
          target.position.set(w * 0.737, h * 0.5, 0);
          const planeSize = Math.min(w * 0.114, h * 0.24);
          const contact = target.position.x - size * 0.66 - planeSize * 0.94;
          craft.position.set(
            0.15 * w + (contact - 0.15 * w) * current.distance,
            h * (0.5 + current.offset * 0.0035),
            0,
          );
          craft.scale.setScalar(planeSize);
          craft.rotation.set(0.2, -0.76, -Math.PI / 2 + 0.025 * Math.sin(t * 2));
          if (socket) socket.scale.y = 1 + 0.12 * Math.sin(t * 4);
          return true;
        });
      })
      .catch(() => {
        if (!stop) setFlat(true);
      });
    return () => {
      stop = true;
      dispose?.();
    };
  }, [mark]);

  useEffect(() => {
    let pos = 0,
      speed = 0;
    const tick = setInterval(() => {
      if (pos >= 1) return;
      if (auto) {
        if (Math.abs(offset) > 1) {
          setOffset((v) => Math.round(v * 0.75));
          setStatus("The planner lines up the approach.");
          return;
        }
        setOffset(0);
        thrust.current = pos < 0.725;
        setStatus(thrust.current ? "Approaching the port…" : "Braking for capture…");
      }
      if (Math.abs(offset) > 8) return;
      speed = thrust.current ? Math.min(0.017, speed + 0.00052) : speed * 0.951;
      if (speed < 0.0002 && !thrust.current) return;
      pos += speed;
      if (pos >= 1) {
        if (speed > 0.006) {
          pos = 0;
          speed = 0;
          thrust.current = false;
          setStatus("Too fast. Release in the gold zone to brake.");
        } else {
          pos = 1;
          thrust.current = false;
          note(880);
          setStatus("Docked! Your satellite stamp is ready.");
        }
      } else if (!auto && !thrust.current && speed < 0.00022)
        setStatus("A little closer. Tap to nudge forward.");
      setDistance(pos);
    }, 30);
    const release = () => {
      if (!auto) thrust.current = false;
    };
    window.addEventListener("blur", release);
    return () => {
      clearInterval(tick);
      window.removeEventListener("blur", release);
    };
  }, [auto, offset]);
  const aligned = Math.abs(offset) <= 8;
  function push() {
    if (done || auto || !aligned) return;
    setStatus("Release in the gold zone to brake.");
    thrust.current = true;
  }
  return (
    <div className="dock">
      <div className="orbit">
        <canvas ref={canvas} aria-label="A simplified docking game" />
        {flat && (
          <>
            <Send style={{ left: 9 + distance * 37 + "%", top: 44 - offset * 0.35 + "%" }} />
            <div className="port">Port</div>
          </>
        )}
      </div>
      <p aria-live="polite">{status}</p>
      <label>
        Alignment
        <input
          type="range"
          min="-90"
          max="90"
          step="1"
          disabled={auto || distance > 0}
          value={offset}
          onChange={(e) => {
            const n = +e.target.value;
            setOffset(n);
            setStatus(
              Math.abs(n) <= 8
                ? "Aligned. Hold to approach, release to brake."
                : "Align the plane with the port.",
            );
          }}
        />
        <span>{aligned ? "✓" : offset + "°"}</span>
      </label>
      <div className="brake">
        <i style={{ width: distance * 100 + "%" }} />
      </div>
      <div className="actions">
        {!done && !auto && (
          <button
            className="red thrust"
            disabled={!aligned}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              push();
            }}
            onPointerUp={() => (thrust.current = false)}
            onPointerCancel={() => (thrust.current = false)}
            onKeyDown={(e) => {
              if (e.key === " " || e.key === "Enter") push();
            }}
            onKeyUp={() => (thrust.current = false)}
            onBlur={() => (thrust.current = false)}
            onContextMenu={(e) => e.preventDefault()}
          >
            Hold to approach
          </button>
        )}
        {!done && !auto && distance === 0 && <button onClick={() => setAuto(true)}>Show me</button>}
        {(done || auto || distance > 0) && (
          <button
            onClick={() => {
              thrust.current = false;
              setDistance(0);
              setAuto(false);
              setOffset(-54);
              setStatus("Align the plane with the port.");
            }}
          >
            <RotateCcw /> Reset
          </button>
        )}
      </div>
      <small>Practice flight · simplified controls</small>
    </div>
  );
}

const labs = [
  [],
  [
    "Ask the library",
    "Which books are on loan?",
    "SELECT title FROM books WHERE on_loan = true",
    "Dune • The Little Prince",
  ],
  [
    "A conversation in context",
    "I’m nervous about my first talk.",
    "What’s weighing on you?",
    "You mentioned your first talk. What part of speaking worries you most?",
  ],
  ["Playlist transfer", "YouTube Music", "Matching tracks…", "Spotify"],
  ["Paper desktop", "Notes", "Flight log", "Sketchbook"],
  ["Pick a charging site", "Market", "Station", "Residential block"],
  ["Inside the compiler", "int miles = 7;", "int | miles | = | 7 | ;", "int miles = 7;"],
];

function Experiment({ index }: { index: number }) {
  const [step, setStep] = useState(0);
  const [order, setOrder] = useState([1, 2, 3]);
  const [positions, setPositions] = useState([
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
  ]);
  const [moving, setMoving] = useState(false);
  const drag = useRef({ x: 0, y: 0 });
  const lab = labs[index];
  useEffect(() => {
    if (!moving) return;
    if (step === 4) {
      setMoving(false);
      return;
    }
    const timer = setTimeout(
      () => {
        note(392 + step * 76);
        setStep(step + 1);
      },
      step === 2 ? 1700 : 540,
    );
    return () => clearTimeout(timer);
  }, [moving, step]);
  function next(value: number) {
    setStep(value);
    note(493);
  }
  return (
    <div className="lab">
      <small>Interactive example</small>
      <h3>{lab[0]}</h3>
      {index === 1 && (
        <>
          <button onClick={() => next(1)}>
            {lab[1]} <ArrowRight />
          </button>
          {step > 0 && (
            <>
              <code>{lab[2]}</code>
              <p>{lab[3]}</p>
              <button onClick={() => next(0)}>Reset</button>
            </>
          )}
        </>
      )}
      {index === 2 && (
        <>
          <p>{lab[1]}</p>
          <p>“{lab[step + 2]}”</p>
          <button className="cream" aria-pressed={!!step} onClick={() => next(1 - step)}>
            {step ? "Forget earlier message" : "Include earlier message"}
          </button>
        </>
      )}
      {index === 3 && (
        <>
          <p>
            {lab[1]} → {lab[3]}
          </p>
          <div className="tracks">
            {["Morning", "Flight", "Drift", "Home"].map((t, i) => (
              <span key={t}>
                {t}
                {i < step && <Check />}
              </span>
            ))}
          </div>
          <button
            className="cream"
            disabled={moving}
            onClick={() => {
              setMoving(true);
              setStep(0);
            }}
          >
            {moving
              ? step === 2
                ? "API limit · waiting…"
                : lab[2]
              : step === 4
                ? "Replay"
                : "Transfer tracks"}
          </button>
        </>
      )}
      {index === 4 && (
        <>
          <p>Drag a window or select it to bring it forward.</p>
          <div className="windows">
            {[1, 2, 3].map((id) => (
              <button
                key={id}
                style={{
                  zIndex: order.indexOf(id),
                  top: (id - 1) * 38 + 5,
                  left: (id - 1) * 18 + "%",
                  translate: positions[id][0] + "px " + positions[id][1] + "px",
                }}
                onPointerDown={(e) => {
                  drag.current = { x: e.clientX - positions[id][0], y: e.clientY - positions[id][1] };
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setOrder([...order.filter((v) => v !== id), id]);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setOrder([...order.filter((v) => v !== id), id]);
                }}
                onPointerMove={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    const next = [...positions];
                    next[id] = [
                      Math.min(44, Math.max(-38, e.clientX - drag.current.x)),
                      Math.max(-12, Math.min(28, e.clientY - drag.current.y)),
                    ];
                    setPositions(next);
                  }
                }}
              >
                {lab[id]}
              </button>
            ))}
          </div>
        </>
      )}
      {index === 5 && (
        <>
          <div className="sites">
            {lab.slice(1).map((site, i) => (
              <button key={i} aria-pressed={step === i + 1} onClick={() => next(i + 1)}>
                {site}
              </button>
            ))}
          </div>
          <p>
            {
              [
                "Choose a site to compare demand and parking.",
                "High demand, but little space to park.",
                "Frequent commuters and long stays make this a good fit.",
                "Space is available, but fewer drivers pass through.",
              ][step]
            }
          </p>
        </>
      )}
      {index === 6 && (
        <>
          <code>{lab[step + 1]}</code>
          <p>
            {
              [
                "Sample declaration",
                "The lexer separates the tokens.",
                "This declaration is already valid C++.",
              ][step]
            }
          </p>
          <button className="cream" onClick={() => next((step + 1) % 3)}>
            {["Tokenize", "See C++ output", "Start over"][step]}
          </button>
        </>
      )}
    </div>
  );
}
