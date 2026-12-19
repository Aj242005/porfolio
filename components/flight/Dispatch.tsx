"use client";

import { useState } from "react";
import { Moon, Radio, Satellite, Star, Plane, Check, RotateCcw, Lightbulb } from "lucide-react";
import { note } from "./audio";

const reports = [
  {
    title: "A faint signal",
    body: "Agent, our satellite Firefly has gone quiet. Its last three lines point to a project. Where should we look?",
    hint: "Read the first letter of each line, from top to bottom. Then look for those initials.",
  },
  {
    title: "Trace the beacon",
    body: "The crew at LLM Dock picked up one last ping. Tap the sector where the column and row meet.",
    hint: "Column B is in the middle. Row 3 is at the bottom.",
  },
  {
    title: "Send the reply",
    body: "You found Firefly! Copy the three symbols from left to right to switch its transmitter back on.",
    hint: "Tap the star, then the moon, then the paper plane. The strip stays visible.",
  },
  {
    title: "Firefly is back",
    body: "The satellite is sending pictures of the northern lights. Your evening sky now has an aurora, and your postcard carries an agent stamp.",
    hint: "",
  },
];
const keys = [
  { label: "Moon", Icon: Moon },
  { label: "Plane", Icon: Plane },
  { label: "Star", Icon: Star },
];
const reply = [2, 0, 1];

type Props = {
  progress: number;
  advance: (i: number) => void;
  unlocked: boolean;
  flight: () => void;
  gate: boolean;
  flying: boolean;
};
export default function Dispatch({ progress, advance, unlocked, flight, gate, flying }: Props) {
  const [help, setHelp] = useState(false);
  const [error, setError] = useState("");
  const [signal, setSignal] = useState(0);
  const step = reports[progress];
  function next(i: number) {
    setSignal(0);
    setHelp(false);
    setError("");
    advance(i);
    note(i === 3 ? 1046 : 660);
  }
  function press(i: number) {
    if (reply[signal] !== i) {
      setError("Try the next unlit symbol on the strip.");
      return;
    }
    setError("");
    note(440 + i * 110);
    if (signal === 2) next(3);
    else setSignal(signal + 1);
  }
  return (
    <section className="dispatch">
      <header>
        <Radio /> Operation Firefly
      </header>
      <div className="case-strip">
        {progress < 3 ? `Intercept 0${progress + 1} / 03` : "Transmission restored"}
      </div>
      <h2 tabIndex={-1} aria-live="polite">
        {step.title}
        <span>.</span>
      </h2>
      <p>{step.body}</p>
      {progress === 0 && (
        <>
          <div className="intercept">
            {["Low battery.", "Lost above the city.", "Meet me at the dock."].map((line) => (
              <div key={line}>
                <b className={help ? "lit" : ""}>{line[0]}</b>
                {line.slice(1)}
              </div>
            ))}
          </div>
          <div className="frequencies">
            {["Bread", "LLM Dock", "Qurate"].map((name, i) => (
              <button
                key={name}
                onClick={() => (i === 1 ? next(1) : setError("No signal there. Check the first letters."))}
              >
                {name}
              </button>
            ))}
          </div>
        </>
      )}
      {progress === 1 && (
        <>
          <div className="receiver">
            <div className="radar-grid" role="group" aria-label="Search grid">
              {["A", "B", "C"].map((col) => (
                <b key={col}>{col}</b>
              ))}
              {[1, 2, 3].map((row) => (
                <div key={row}>
                  <b>{row}</b>
                  {["A", "B", "C"].map((col) => (
                    <button
                      key={col}
                      aria-label={col + row}
                      onClick={() =>
                        col + row === "B3" ? next(2) : setError("Static. Check the column, then the row.")
                      }
                    >
                      <i />
                    </button>
                  ))}
                </div>
              ))}
            </div>
            <div className="location">
              <Satellite />
              <strong>B3</strong>Last ping
            </div>
          </div>
        </>
      )}
      {progress === 2 && (
        <>
          <div className="sequence" aria-label="Star, moon, plane">
            {reply.map((n, i) => {
              const Icon = keys[n].Icon;
              return (
                <span key={n} className={signal > i ? "sent" : ""}>
                  <Icon />
                  {signal > i && <Check />}
                </span>
              );
            })}
          </div>
          <div className="frequencies">
            {keys.map(({ label, Icon }, i) => (
              <button key={label} onClick={() => press(i)}>
                <Icon />
                {label}
              </button>
            ))}
          </div>
        </>
      )}
      {progress < 3 ? (
        <div className="dispatch-help">
          <button aria-expanded={help} onClick={() => setHelp(!help)}>
            <Lightbulb />
            {help ? "Hide hint" : "Get a hint"}
          </button>
          <span role="status">{error || (progress === 2 ? `${signal} / 3 sent` : "")}</span>
          {help && <p>{step.hint}</p>}
        </div>
      ) : (
        <>
          <div className="polar-night" aria-hidden>
            <Satellite />
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="actions">
            <button className="red" onClick={flight}>
              <Moon />
              {flying ? "Return to flight" : "Fly under the lights"}
            </button>
            <button onClick={() => next(0)}>
              <RotateCcw />
              Replay
            </button>
          </div>
        </>
      )}
      <footer>
        {unlocked ? "✦ Firefly agent" : "Field notes"} ·{" "}
        {gate ? "India Gate stamp collected" : "A second stamp waits under the arch at India Gate."}
      </footer>
    </section>
  );
}
