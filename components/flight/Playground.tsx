"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { experiments, kMeans, points, samples, train, xor, type Experiment } from "./experiments";

export function Playground({ initial }: { initial: Experiment }) {
  const [active, setActive] = useState(initial);
  return (
    <section className="lab-page">
      <div className="lab-title">Machine learning playground</div>
      <div className="lab-switch" role="group" aria-label="Experiment">
        {(Object.keys(experiments) as Experiment[]).map((id) => (
          <button key={id} aria-pressed={active === id} onClick={() => setActive(id)}>
            {experiments[id].name}
          </button>
        ))}
      </div>
      <h2 tabIndex={-1}>
        {experiments[active].title}
        <span>.</span>
      </h2>
      {active === "network" ? <Network /> : active === "clusters" ? <Clusters /> : <Training />}
    </section>
  );
}

function Network() {
  const [a, setA] = useState(true),
    [b, setB] = useState(true);
  const { top, bottom, output } = xor(a, b);
  const nodes: [number, number, boolean, string][] = [
    [58, 59, a, "A"],
    [58, 169, b, "B"],
    [216, 59, top, "OR"],
    [216, 169, bottom, "NAND"],
    [382, 114, output, "AND"],
  ];
  return (
    <>
      <p>
        Flip the inputs to light the last neuron. OR checks if either input is on. NAND checks if at least
        one is off. AND needs both checks to pass.
      </p>
      <svg
        className="lab-plot"
        viewBox="0 0 440 228"
        role="img"
        aria-label={`Input A ${+a}, B ${+b}. OR ${+top}, NAND ${+bottom}, output ${+output}.`}
      >
        {[
          [0, 2],
          [0, 3],
          [1, 2],
          [1, 3],
          [2, 4],
          [3, 4],
        ].map(([i, j]) => (
          <line
            key={i + "-" + j}
            x1={nodes[i][0]}
            y1={nodes[i][1]}
            x2={nodes[j][0]}
            y2={nodes[j][1]}
            stroke={nodes[i][2] ? "#7bf5d6" : "#718599"}
            strokeDasharray={nodes[i][2] ? undefined : "4 7"}
            strokeWidth={nodes[i][2] ? 3 : 2}
          />
        ))}
        {nodes.map(([x, y, on, label]) => (
          <g transform={`translate(${x},${y})`} key={label}>
            <circle
              r={31}
              fill={on ? "#ffcd69" : "#263f58"}
              stroke={on ? "#ffedc3" : "#9cb9cc"}
              strokeWidth="2"
            />
            <text y="-3" fill={on ? "#142841" : "#cde9f3"}>
              {label}
            </text>
            <text y="18" fill={on ? "#142841" : "white"}>
              {+on}
            </text>
          </g>
        ))}
      </svg>
      <div className="lab-controls">
        <button aria-pressed={a} onClick={() => setA(!a)}>
          A {a ? "on" : "off"}
        </button>
        <button aria-pressed={b} onClick={() => setB(!b)}>
          B {b ? "on" : "off"}
        </button>
        <output>{output ? "Output on" : "Output off"}</output>
      </div>
      <p className="lab-result">
        {output ? "Exactly one input is on. That’s XOR." : "Both inputs match, so XOR is off."}
      </p>
    </>
  );
}

const colors = ["#56dfc7", "#ff956c", "#ffda65", "#adbaff", "#f9a9d0"];
function Clusters() {
  const [k, setK] = useState(2);
  const { centers, labels } = kMeans(k);
  return (
    <>
      <p>
        Change the number of groups. Each dot joins its closest centre, then the centres move to the average
        of their dots. The process repeats until they settle.
      </p>
      <svg
        className="lab-plot"
        viewBox="0 0 440 228"
        role="img"
        aria-label={`24 points split into ${k} clusters`}
      >
        {points.map(([x, y], i) => {
          const j = labels[i];
          return (
            <g key={i}>
              <line
                x1={x}
                y1={y}
                x2={centers[j][0]}
                y2={centers[j][1]}
                stroke={colors[j]}
                strokeWidth={1.5}
                opacity={0.64}
              />
              <circle cx={x} cy={y} r={6} fill={colors[j]} />
            </g>
          );
        })}
        {centers.map(([x, y], j) => (
          <g key={j} transform={`translate(${x},${y})`}>
            <circle r={13} fill="#112742" stroke={colors[j]} strokeWidth={3} />
            <text y={5} fill="white">
              {j + 1}
            </text>
          </g>
        ))}
      </svg>
      <label className="lab-controls">
        Groups
        <input type="range" min="1" max="5" value={k} onChange={(e) => setK(+e.target.value)} />
        <output>{k}</output>
      </label>
      <p className="lab-result">
        Points per group · {centers.map((_, i) => labels.filter((n) => n === i).length).join(" / ")}
      </p>
    </>
  );
}

function Training() {
  const [step, setStep] = useState(0),
    [rate, setRate] = useState(0.6);
  const { slope, loss } = train(rate, step);
  const previous = train(rate, Math.max(0, step - 1));
  return (
    <>
      <p>
        Take a step to fit the line to the dots. Change the learning rate to start again. Try 0.6 and then
        4.5 to see how a big step can overshoot.
      </p>
      <svg
        className="lab-plot"
        viewBox="0 0 440 228"
        role="img"
        aria-label={`Slope ${slope.toFixed(3)} after ${step} training steps`}
      >
        <path d="M16 114H424M220 12V216" stroke="#56748d" />
        {samples.map(([x, y]) => (
          <g key={x}>
            <line
              x1={220 + x * 179}
              x2={220 + x * 179}
              y1={114 - y * 113}
              y2={114 - x * slope * 113}
              stroke="#ff9d71"
              strokeWidth="2"
              strokeDasharray="3 4"
            />
            <circle cx={220 + x * 179} cy={114 - y * 113} r={5} fill="#ffcf7c" />
          </g>
        ))}
        <line
          x1={41}
          x2={399}
          y1={114 + slope * 113}
          y2={114 - slope * 113}
          stroke="#58efd2"
          strokeWidth="4"
        />
      </svg>
      <label className="lab-controls">
        Learning rate
        <input
          type="range"
          min=".1"
          step=".1"
          max="4.5"
          value={rate}
          onChange={(e) => {
            setRate(+e.target.value);
            setStep(0);
          }}
        />
        <output>{rate.toFixed(1)}</output>
      </label>
      <div className="lab-controls">
        <button className="red" disabled={step === 16} onClick={() => setStep(step + 1)}>
          Train one step
        </button>
        <button onClick={() => setStep(0)} aria-label="Reset training">
          <RotateCcw />
        </button>
        <output>Step {step} / 16</output>
      </div>
      <p className="lab-result" aria-live="polite">
        Loss {loss.toFixed(4)} ·{" "}
        {!step
          ? "Starting line"
          : loss > previous.loss + 1e-8
            ? "Try a lower rate"
            : Math.abs(previous.loss - loss) < 1e-6
              ? "The line has settled"
              : rate >= 3.7
                ? "Overshooting the best slope"
                : "Getting closer"}
      </p>
    </>
  );
}
