"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Download,
  FileText,
  Mail,
  Moon,
  Pencil,
  ChevronLeft,
  ChevronRight,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { STATIONS } from "../stations";
import { drawMark, Mark, postcard, titles } from "./journal";
import { rustle, turnSound } from "./audio";
import Sky from "./Sky";
import { Playground } from "./Playground";
import { experiments, type Experiment } from "./experiments";
import Dispatch from "./Dispatch";
import Project from "./Project";

type Mode = "desk" | "sky" | "postcard";
type Panel = "dispatch" | Experiment | "book" | "draw" | "about" | "contact" | number;
const email = "akshitjain6661@gmail.com";

export default function Portfolio() {
  const [mode, setMode] = useState<Mode>("desk");
  const [panel, setPanel] = useState<Panel | null>(null);
  const [mark, setMark] = useState<Mark>([]);
  const [trip, setTrip] = useState<number[]>([]);
  const [sound, setSound] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [land, setLand] = useState(false);
  const [ready, setReady] = useState(false);

  const [secrets, setSecrets] = useState({
    progress: 0,
    unlocked: false,
    gate: false,
    wonders: [] as number[],
  });
  const [loaded, setLoaded] = useState(false);
  const [departing, setDeparting] = useState(false);
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("paper-flight-discoveries") || "{}");
      setSecrets({
        progress: [0, 1, 2, 3].includes(s.progress) ? s.progress : 0,
        unlocked: s.unlocked === true,
        gate: s.gate === true,
        wonders: Array.from(
          new Set<number>(
            Array.isArray(s.wonders)
              ? s.wonders.filter((id: number) => Number.isInteger(id) && id >= 0 && id < 8)
              : [],
          ),
        ),
      });
    } catch {
      /* Private mode still supports play for this visit. */
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem("paper-flight-discoveries", JSON.stringify(secrets));
    } catch {}
  }, [loaded, secrets]);
  useEffect(() => {
    if (!departing) return;
    const timer = setTimeout(() => setDeparting(false), 740);
    return () => clearTimeout(timer);
  }, [departing]);
  const modal = useRef<HTMLDialogElement>(null);
  const replay = useRef<HTMLCanvasElement>(null);
  const onDesk = mode === "desk";
  const flying = mode === "sky";

  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(m.matches);
    update();
    m.addEventListener("change", update);
    const timer = setTimeout(() => {
      if (!m.matches) void import("./airspace").catch(() => {});
      new Image().src = "/flight/dusk.webp";
    }, 800);
    if (location.hash === "#projects") setPanel("book");
    return () => {
      clearTimeout(timer);
      m.removeEventListener("change", update);
      turnSound(false);
    };
  }, []);

  useEffect(() => {
    const d = modal.current!;
    if (panel === null) d.close();
    else {
      if (!d.open) d.showModal();
      d.scrollTop = 0;
      d.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    }
  }, [panel]);

  useEffect(() => {
    if (replay.current) {
      const c = replay.current;
      if (mode === "postcard") postcard(c, trip, mark, false, secrets);
      else drawMark(c.getContext("2d")!, mark, 0, 0, c.width, c.height);
    }
  }, [mode, trip, mark, secrets]);

  function open(p: Panel | null) {
    rustle();
    setPanel(p);
    if (typeof p === "number") {
      setTrip((t) => (t.includes(p) ? t : [...t, p]));
    }
  }
  function launch() {
    setPanel(null);
    setLand(false);
    if (flying) return;
    rustle();
    setDeparting(!reduced && onDesk);
    setMode("sky");
    setReady(false);
  }
  function arrive() {
    setLand(false);
    setMode("postcard");
    setReady(false);
    rustle();
  }
  function home() {
    open(null);
    setReady(false);
    setLand(false);
    setDeparting(false);
    setMode("desk");
  }
  function finish() {
    open(null);
    if (flying && !reduced && ready) setLand(true);
    else arrive();
  }

  return (
    <main
      className={"air " + (flying ? "flying" : mode) + (ready ? " ready" : "") + (land ? " returning" : "")}
    >
      <a className="air-skip" href="/resume">
        Skip to résumé
      </a>
      <div className="landscape">
        {mode === "postcard" && (
          <img className="plate" src="/flight/dusk.webp" alt="The letter back on the desk at dusk." />
        )}
        {mode === "postcard" && (
          <div className="post">
            <div>
              <h1>
                Thanks for <br />
                flying<span>.</span>
              </h1>
              <p>
                I’d love to hear what you’re building.
                <br />— Akshit
              </p>
              <a className="red" href={"mailto:" + email}>
                <Mail />
                Write back
              </a>
            </div>
            <div className="stamps">
              <canvas
                ref={replay}
                aria-label={"Your flight through " + trip.map((i) => STATIONS[i].title).join(", ")}
              />
              {trip.length > 0 && (
                <div className="trip-names">{trip.map((id) => STATIONS[id].title).join(" · ")}</div>
              )}
              <button onClick={() => postcard(document.createElement("canvas"), trip, mark, true, secrets)}>
                Save postcard <Download />
              </button>
            </div>
          </div>
        )}
      </div>
      {(onDesk || departing) && (
        <section className={departing ? "cover departing" : "cover"} inert={departing}>
          <div className="clouds" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="invitation">
            <div className="salutation">Hello, I’m</div>
            <h1>
              Akshit Jain<span>.</span>
            </h1>
            <p>AI &amp; Machine Learning Engineer</p>
            <p className="route-intro">
              Explore my projects on screen or fly to seven wonders. This site is the eighth.
            </p>
            <div className="actions">
              <button className="fold-launch" onClick={launch}>
                <svg className="sketch-ring" viewBox="0 0 206 70" preserveAspectRatio="none" aria-hidden>
                  <path
                    className="wash"
                    d="M8 34C11 11 67 4 110 6Q195 7 199 31C205 52 156 63 101 64C47 67 4 57 8 34Z"
                  />
                  <path d="M157 9C117 -1 19 5 7 30C-8 61 73 68 130 63C166 60 203 49 200 30C196 7 119 1 77 7" />
                  <path
                    className="echo"
                    d="M112 5C54 3 10 17 8 35S51 67 102 66C151 66 203 53 202 32Q201 17 163 10"
                  />
                </svg>
                <svg className="sketch-plane" viewBox="0 0 42 36" aria-hidden>
                  <path d="M3 14 39 3 30 31 20 23 14 30 13 20 3 14ZM13 20 38 4 18 22 14 30M18 22 20 23" />
                  <path d="M4 16 12 21M18 24 29 33M30 27 36 8" />
                </svg>
                Fold &amp; fly
              </button>
              <button className="pencil" onClick={() => open("draw")}>
                <Pencil /> {mark.length ? "Edit doodle" : "Doodle"}
              </button>
            </div>
          </div>
          <Miniature mark={mark} reduced={reduced} open={open} launch={launch} />
          <button className="cover-book" onClick={() => open("book")}>
            Explore my projects <ArrowUpRight />
          </button>
        </section>
      )}
      {flying && (
        <Sky
          aurora={secrets.unlocked}
          collected={secrets.wonders}
          onDiscover={(id) =>
            setSecrets((s) => (s.wonders.includes(id) ? s : { ...s, wonders: [...s.wonders, id] }))
          }
          onGate={() => setSecrets((s) => ({ ...s, gate: true }))}
          mark={mark}
          reduced={reduced}
          paused={panel !== null}
          landing={land}
          visited={trip}
          onOpen={open}
          onReady={() => setReady(true)}
          onEnd={arrive}
          onReturn={finish}
          onExit={home}
        />
      )}
      {!flying && (
        <button className="initials" aria-label="Akshit Jain, about me" onClick={() => open("about")}>
          {onDesk ? (
            <>
              <svg viewBox="0 0 62 54" aria-hidden>
                <path fill="#e64024" d="M0 20 60 2 21 29Z" />
                <path fill="#a43223" d="M21 29 60 2 25 49Z" />
                <path fill="#e36c44" d="M25 49 30 32 43 39Z" />
                <path fill="#ff5b32" d="M30 32 60 2 53 44Z" />
              </svg>
              About me
            </>
          ) : (
            "AJ"
          )}
        </button>
      )}
      <button
        className="journal"
        onClick={() => open("book")}
        aria-label="Open notebook with projects, about, résumé and contact"
      >
        <BookOpen />
        Notebook
      </button>
      <button
        className="audio"
        onClick={() => {
          turnSound(!sound);
          setSound(!sound);
        }}
        aria-label={sound ? "Mute sound" : "Enable sound"}
        aria-pressed={sound}
      >
        {sound ? <Volume2 /> : <VolumeX />}
      </button>
      {mode === "postcard" && (
        <button
          className="again cream"
          onClick={() => {
            setTrip([]);
            setMark([]);
            home();
          }}
        >
          <Undo2 />
          Fly again
        </button>
      )}
      <noscript>
        <section className="plain-links">
          <a href="/resume">Projects and résumé</a> · <a href="/contact">Contact</a>
        </section>
      </noscript>
      <dialog
        ref={modal}
        className={typeof panel === "number" ? "project-modal" : "book-modal"}
        onCancel={(e) => {
          e.preventDefault();
          open(null);
        }}
        onClick={(e) => {
          if (e.target === modal.current) open(null);
        }}
      >
        {panel !== null && (
          <article key={panel}>
            <button className="close-page" aria-label="Close" onClick={() => open(null)}>
              <X />
            </button>
            {panel === "dispatch" ? (
              <Dispatch
                {...secrets}
                flying={flying}
                advance={(progress) =>
                  setSecrets((s) => ({ ...s, progress, unlocked: s.unlocked || progress === 3 }))
                }
                flight={() => (flying ? open(null) : launch())}
              />
            ) : panel === "training" || panel === "network" || panel === "clusters" ? (
              <Playground initial={panel} />
            ) : panel === "draw" ? (
              <Drawing
                mark={mark}
                save={(m) => {
                  setMark(m);
                  open(null);
                }}
              />
            ) : typeof panel === "number" ? (
              <Project
                index={panel}
                mark={mark}
                onIndex={() => open("book")}
                onFly={launch}
                onFinish={finish}
              />
            ) : (
              <Notebook page={panel} open={open} visited={trip} />
            )}
          </article>
        )}
      </dialog>
    </main>
  );
}

function Miniature({
  reduced,
  mark,
  open,
  launch,
}: {
  reduced: boolean;
  mark: Mark;
  open: (project: number | Experiment | "dispatch") => void;
  launch: () => void;
}) {
  const [index, setIndex] = useState(0);
  const controller = useRef<ReturnType<typeof import("./workstation").workstation> | null>(null);
  const first = useRef(0);
  function browse(step: number) {
    if (controller.current) controller.current.turn(step);
    else setIndex((i) => (i + step + STATIONS.length) % STATIONS.length);
  }
  const surface = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"waiting" | "ready" | "flat">("waiting");
  useEffect(() => {
    const node = surface.current!;
    let disposed = false;
    const fail = () => {
      if (!disposed) {
        controller.current?.dispose();
        controller.current = null;
        setStatus("flat");
      }
    };
    node.addEventListener("webglcontextlost", fail);
    if (!node.getContext("webgl2", { alpha: true, antialias: true })) fail();
    else
      void import("./workstation")
        .then(({ workstation }) => {
          if (disposed) return;
          controller.current = workstation(node, reduced, mark, first.current, setIndex, open, launch);
          setStatus("ready");
        })
        .catch(fail);
    return () => {
      disposed = true;
      controller.current?.dispose();
      controller.current = null;
      node.removeEventListener("webglcontextlost", fail);
    };
  }, [reduced, mark]);
  useEffect(() => {
    first.current = index;
  }, [index]);
  return (
    <div className={"miniature " + status}>
      <canvas
        ref={surface}
        aria-hidden={status !== "ready"}
        tabIndex={status === "ready" ? 0 : -1}
        aria-label="Project computer. Swipe or use the left and right arrows to browse. Press Enter or tap the screen to open a project. The rocket opens LLM Dock. The plane starts a flight."
      />
      {status !== "ready" && (
        <button
          className="computer-preview"
          style={{ backgroundImage: `url(/flight/monitor-${STATIONS[index].id}.webp)` }}
          onClick={() => open(index)}
          aria-label={`Explore ${STATIONS[index].title}`}
        />
      )}
      <div className="model-controls" role="group" aria-label="Machine learning playground">
        <button
          className="model-pick pick-star"
          aria-label="Investigate the strange signal"
          onClick={() => open("dispatch")}
        >
          <span>Strange signal</span>
        </button>
        {(Object.keys(experiments) as Experiment[]).map((id) => (
          <button
            className={`model-pick pick-${id}`}
            key={id}
            onClick={() => open(id)}
            aria-label={`Try ${experiments[id].name}`}
          >
            <span>{experiments[id].name}</span>
          </button>
        ))}
        <button className="lab-link" onClick={() => open("training")}>
          ML lab
          <svg viewBox="0 0 48 44" aria-hidden="true">
            <path d="M4 39Q42 44 36 6M27 16 36 5 44 15" />
          </svg>
        </button>
      </div>
      <div className="project-index" role="group" aria-label="Browse projects">
        <button aria-label="Previous project" onClick={() => browse(-1)}>
          <ChevronLeft />
        </button>
        <button
          className="featured-stop"
          onClick={() => open(index)}
          aria-label={"Open project " + STATIONS[index].title}
        >
          <small>
            {status === "ready" ? "Drag for projects" : "Projects"} · {index + 1} / {STATIONS.length}
          </small>
          <strong aria-live="polite">
            {STATIONS[index].title} <ArrowUpRight />
          </strong>
        </button>
        <button aria-label="Next project" onClick={() => browse(1)}>
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}

function Notebook({
  page,
  open,
  visited,
}: {
  page: string;
  open: (p: Panel | null) => void;
  visited: number[];
}) {
  return (
    <div className="pages">
      <aside>
        <h2 tabIndex={-1}>
          Akshit Jain<span>.</span>
        </h2>
        <p>
          AI &amp; ML engineer
          <br />
          New Delhi, India
        </p>
        <nav aria-label="Notebook pages">
          <button aria-current={page === "book"} onClick={() => open("book")}>
            Projects
          </button>
          <button aria-current={page === "about"} onClick={() => open("about")}>
            About me
          </button>
          <a href="/resume" target="_blank">
            Résumé <FileText />
          </a>
          <button aria-current={page === "contact"} onClick={() => open("contact")}>
            Contact
          </button>
        </nav>
        <button className="file-tab" onClick={() => open("dispatch")}>
          Case 07
        </button>
        <a
          className="moon-link"
          href="/mission"
          title="An old lunar transmission"
          aria-label="Explore the lunar mission"
        >
          <Moon />
        </a>
      </aside>
      <section>
        {page === "book" ? (
          <>
            <h3>Projects</h3>
            {STATIONS.map((s, i) => (
              <button className="entry" key={s.id} onClick={() => open(i)}>
                <span>
                  {s.title}
                  <small>{titles[i]}</small>
                </span>
                {visited.includes(i) ? <Check aria-label="Visited" /> : <ArrowUpRight />}
              </button>
            ))}
          </>
        ) : page === "about" ? (
          <>
            <h3>About me</h3>
            <p>
              I’m Akshit, a computer science student at Maharaja Agrasen Institute of Technology in Delhi.
              I’m interested in how AI makes decisions when the world around it changes.
            </p>
            <p>
              At DRDO I worked on language models for research retrieval and used graph neural networks to
              reroute journeys around weather hazards.
            </p>
            <p>
              At Lokachakra I built a multi-agent matching system and worked on a small language model for
              Indian law.
            </p>
            <a href="https://ieeexplore.ieee.org/document/11383730" target="_blank" rel="noreferrer">
              Read my IEEE paper <ArrowUpRight />
            </a>
            <a href="/resume/Akshit_jain.pdf" download>
              Download résumé <Download />
            </a>
          </>
        ) : (
          <>
            <h3>Write to me</h3>
            <p>Tell me what you’re building or ask about a project.</p>
            <a href={"mailto:" + email}>
              {email} <Mail />
            </a>
            <a href="https://github.com/Aj242005">
              GitHub <ArrowUpRight />
            </a>
            <a href="https://linkedin.com/in/akshitjain24">
              LinkedIn <ArrowUpRight />
            </a>
            <a href="https://huggingface.co/Akshit-jain">
              Hugging Face <ArrowUpRight />
            </a>
            <a href="/contact">
              All contact details <ArrowRight />
            </a>
          </>
        )}
      </section>
    </div>
  );
}

function Drawing({ mark, save }: { mark: Mark; save: (m: Mark) => void }) {
  const [lines, setLines] = useState(mark);
  const pad = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = pad.current!.getContext("2d")!;
    c.clearRect(0, 0, 840, 504);
    drawMark(c, lines, 0, 0, 840, 504);
  }, [lines]);
  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const b = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height];
  }
  return (
    <section className="drawing">
      <h2 tabIndex={-1}>
        A little doodle<span>.</span>
      </h2>
      <p>Your drawing will fly on the wing. Clear it to leave the plane blank.</p>
      <canvas
        aria-label="Drawing pad"
        width="840"
        height="504"
        ref={pad}
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const p = point(e);
          setLines((l) => [...l, [p, [p[0] + 0.001, p[1]]]]);
        }}
        onPointerMove={(e) => {
          if (e.isPrimary && e.currentTarget.hasPointerCapture(e.pointerId)) {
            const p = point(e);
            setLines((l) => (l.length ? [...l.slice(0, -1), [...l[l.length - 1], p]] : l));
          }
        }}
      />
      <div className="actions">
        <button disabled={!lines.length} onClick={() => setLines(lines.slice(0, -1))}>
          <Undo2 />
          Undo
        </button>
        <button disabled={!lines.length} onClick={() => setLines([])}>
          Clear
        </button>
        <button className="red" onClick={() => save(lines)}>
          Done <Check />
        </button>
      </div>
    </section>
  );
}
