"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { useMission } from "./store";
import { STATIONS, BASE, SPAWN } from "./stations";
import { terrainHeight } from "./terrain";
import { Rover, roverControls } from "./moon/Rover";
import { Minimap } from "./moon/Minimap";
import { TiltControls } from "./moon/TiltControls";
import { DockingStationMarker } from "./DockingStationMarker";
import { WavingFlag } from "./WavingFlag";
import { useDeviceTilt } from "./useDeviceTilt";

const DRACO = "/draco/gltf/";

/* ---------------- terrain ---------------- */

function Terrain() {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(700, 700, 120, 120);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const low = new THREE.Color("#3f4947");
    const high = new THREE.Color("#89908b");
    const color = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const h = terrainHeight(px, -py);
      pos.setZ(i, h);
      // Matte, stylised regolith: tonal variation without texture seams or
      // the heavy photographic look that was swallowing the rover.
      const grain = (Math.sin(px * 0.09) + Math.cos(py * 0.07)) * 0.045;
      color.copy(low).lerp(high, THREE.MathUtils.clamp(0.42 + h * 0.055 + grain, 0, 1));
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }
    pos.needsUpdate = true;
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  return (
    <mesh geometry={geometry} rotation-x={-Math.PI / 2}>
      {/* Deliberately untextured: the driving surface stays evenly lit, with
          no photographic dark bands or normal-map shadows under the rover. */}
      <meshStandardMaterial color="#a9774f" roughness={1} metalness={0} />
    </mesh>
  );
}

/* ---------------- backdrop moon ---------------- */

function BackdropMoon() {
  const { scene } = useGLTF("/models/moon.glb", DRACO);
  const moonScene = useMemo(() => scene.clone(true), [scene]);
  const ref = useRef<THREE.Group>(null);

  useEffect(() => {
    const wrap = ref.current;
    if (!wrap) return;
    moonScene.traverse((o: any) => {
      if (o.isMesh && o.material) {
        o.material.fog = false;
        o.material.emissive = new THREE.Color("#101c19");
        o.material.emissiveIntensity = 0.55;
      }
    });
    const box = new THREE.Box3().setFromObject(moonScene);
    const size = box.getSize(new THREE.Vector3());
    const diameter = Math.max(size.x, size.y, size.z);
    if (diameter > 0) wrap.scale.setScalar(110 / diameter);
  }, [moonScene]);

  useFrame((_, delta) => { if (ref.current) ref.current.rotation.y += delta * 0.004; });

  return (
    <group ref={ref} position={[-190, 100, -300]} rotation={[0.15, 0, -0.1]}>
      <primitive object={moonScene} />
    </group>
  );
}

/* ---------------- finale base ---------------- */

function FinaleBase() {
  const y = terrainHeight(BASE.x, BASE.z);
  return (
    <group position={[BASE.x, y, BASE.z]}>
      {/* landing pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 0]}>
        <ringGeometry args={[3.2, 3.5, 48]} />
        <meshStandardMaterial
          color="#39ff6a"
          emissive="#39ff6a"
          emissiveIntensity={1.1}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      {/* habitat crates */}
      <mesh position={[3.6, 0.75, -1.4]} rotation={[0, 0.5, 0]}>
        <boxGeometry args={[1.5, 1.5, 1.5]} />
        <meshStandardMaterial color="#8b9490" metalness={0.55} roughness={0.45} />
      </mesh>
      <mesh position={[4.4, 0.55, 0.6]} rotation={[0, -0.3, 0]}>
        <boxGeometry args={[1.1, 1.1, 1.1]} />
        <meshStandardMaterial color="#6f7975" metalness={0.55} roughness={0.45} />
      </mesh>
      {/* the flag — the emotional closing beat */}
      <WavingFlag textureUrl="/textures/indian-flag.svg" position={[-1.5, 0, 0]} scale={1.7} />
      {/* sunrise rim */}
      <pointLight position={[0, 5, 4]} intensity={60} distance={38} color="#ffd9a0" />
    </group>
  );
}

/* ---------------- stations ---------------- */

function Stations() {
  const visited = useMission((s) => s.visitedStations);
  const activeStation = useMission((s) => s.activeStation);
  const setActiveStation = useMission((s) => s.setActiveStation);
  const navigateTo = useMission((s) => s.navigateTo);

  return (
    <>
      {STATIONS.map((st) => (
        <DockingStationMarker
          key={st.id}
          position={[st.x, terrainHeight(st.x, st.z), st.z]}
          label={st.label}
          tagline={st.tagline}
          description={st.description}
          stack={st.stack}
          link={st.link}
          linkLabel={st.linkLabel}
          visited={visited.has(st.id)}
          showCard={false}
          onSelect={() => {
            navigateTo({ x: st.x, z: st.z, stationId: st.id });
            setActiveStation(st.id);
          }}
        />
      ))}
    </>
  );
}

function Ready({ onReady }: { onReady?: () => void }) {
  useEffect(() => {
    onReady?.();
  }, [onReady]);
  return null;
}

/** Live UTC mission clock — updates via direct DOM write, no re-renders. */
function MissionClock() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const tick = () => {
      if (ref.current) ref.current.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  return <span ref={ref} style={{ color: "var(--ink-faint)" }} />;
}

/* ---------------- experience shell ---------------- */

const MODE_HINT: Record<string, string> = {
  tap: "TAP A STATION OR THE MAP TO DRIVE",
  tilt: "TILT DEVICE TO STEER",
  keys: "WASD / ARROWS · SHIFT BOOST · SPACE JUMP · DRAG TO LOOK",
};

export default function MoonExperience({ onReady }: { onReady?: () => void }) {
  const visitedCount = useMission((s) => s.visitedStations.size);
  const controlMode = useMission((s) => s.controlMode);

  // live tilt telemetry, shared between the DOM-side prompt and the
  // canvas-internal Rover without re-rendering either tree
  const gammaRef = useRef(0);

  // WebGL capability gate — low-end devices get the static routes instead
  const webglOk = useMemo(() => {
    try {
      const c = document.createElement("canvas");
      return !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      return false;
    }
  }, []);

  if (!webglOk) {
    return (
      <div className="screen" style={{ justifyContent: "center", textAlign: "center" }}>
        <p style={{ letterSpacing: "0.14em", maxWidth: 480, margin: "0 auto 20px" }}>
          SURFACE TRAVERSAL REQUIRES WEBGL — YOUR BROWSER DECLINED.
        </p>
        <div className="betrayed-links">
          <Link href="/resume">resume</Link> · <Link href="/contact">contact</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <Canvas
        dpr={[1, 1.75]}
        camera={{ fov: 62, near: 0.1, far: 1400, position: [SPAWN.x + Math.sin(SPAWN.z) * 8, 4, SPAWN.z - 8] }}
        gl={{ antialias: true, alpha: false }}
        performance={{ min: 0.4 }}
        style={{ position: "fixed", inset: 0, touchAction: "none" }}
      >
        <color attach="background" args={["#010302"]} />
        <fog attach="fog" args={["#010302", 90, 520]} />

        <hemisphereLight args={["#553b2d", "#17100b", 0.95]} />
        <directionalLight position={[90, 55, 40]} intensity={2.35} color="#ffe0b8" />
        <directionalLight position={[-70, 35, -50]} intensity={0.42} color="#7defff" />

        <Stars radius={420} depth={80} count={5200} factor={5} saturation={0} fade speed={0.5} />

        <Suspense fallback={null}>
          <Terrain />
          <BackdropMoon />
          <FinaleBase />
          <Stations />
          <Rover gammaRef={gammaRef} onReady={onReady} />
          <Ready onReady={onReady} />
        </Suspense>
      </Canvas>

      {/* HUD chrome */}
      <div className="hud-status">
        DOCKED {visitedCount}/{STATIONS.length}{visitedCount === STATIONS.length ? " — ALL STATIONS ✓" : ""} ·{" "}
        <MissionClock />
      </div>

      <div className="hud-corner">
        <Link className="hud-chip" href="/resume">
          RESUME ↓
        </Link>
        <Link className="hud-chip" href="/contact">
          CONTACT ✉
        </Link>
      </div>

      <div className="hud-mode">{MODE_HINT[controlMode]}</div>

      <TiltBridge gammaRef={gammaRef} />
      <Minimap />
      <MobileControls />
      <InstructionsPopup />
      <StationDossier />
      <FinaleCard />
    </>
  );
}

function StationDossier() {
  const activeStation = useMission((s) => s.activeStation);
  const visited = useMission((s) => s.visitedStations);
  const setActiveStation = useMission((s) => s.setActiveStation);
  const station = STATIONS.find((item) => item.id === activeStation);
  if (!station) return null;

  return (
    <aside className="station-dossier" aria-label={`${station.label} project details`}>
      <div className="dossier-signal">DOCKING STATION // {visited.has(station.id) ? "SYNCED" : "IN RANGE"}</div>
      <button className="dossier-close" onClick={() => setActiveStation(null)} aria-label="Close project details">×</button>
      <div className="dossier-body">
        <div className="dossier-mark">◆</div>
        <h2>{station.label}</h2>
        <p className="dossier-tagline">{station.tagline}</p>
        <dl className="dossier-meta">
          <div><dt>NODE</dt><dd>{station.id.toUpperCase()}</dd></div>
          <div><dt>STACK</dt><dd>{station.stack}</dd></div>
          <div><dt>STATUS</dt><dd>{visited.has(station.id) ? "DOCKED" : "AWAITING DOCK"}</dd></div>
        </dl>
        <section className="dossier-brief">
          <h3>TRANSMISSION</h3>
          <p>{station.description}</p>
        </section>
      </div>
      <div className="dossier-footer">
        <a className="dossier-action" href={station.link} target="_blank" rel="noopener noreferrer">{station.linkLabel}</a>
        <button onClick={() => setActiveStation(null)}>CONTINUE EXPLORING</button>
      </div>
    </aside>
  );
}

/** Owns the tilt hook; writes gamma into the shared ref and renders the prompt. */
function TiltBridge({ gammaRef }: { gammaRef: React.MutableRefObject<number> }) {
  const tilt = useDeviceTilt();
  const setControlMode = useMission((s) => s.setControlMode);
  const setHasTilt = useMission((s) => s.setHasTilt);

  useEffect(() => {
    gammaRef.current = tilt.gamma;
  }, [tilt.gamma, gammaRef]);

  useEffect(() => {
    if (tilt.permissionGranted) {
      setHasTilt();
      setControlMode("tilt");
    }
  }, [tilt.permissionGranted, setControlMode, setHasTilt]);

  return (
    <TiltControls
      supported={tilt.supported}
      permissionGranted={tilt.permissionGranted}
      permissionDenied={tilt.permissionDenied}
      requestPermission={tilt.requestPermission}
      gamma={tilt.gamma}
    />
  );
}

function FinaleCard() {
  const finaleReached = useMission((s) => s.finaleReached);
  const [dismissed, setDismissed] = useState(false);

  if (!finaleReached || dismissed) return null;

  return (
    <div className="finale-card">
      <h2>MISSION COMPLETE</h2>
      <p className="fc-line">
        You brought the rover home. Every station you docked at is a real system I built — agents,
        compilers, fine-tuned LLMs. If your team needs someone who ships them:
      </p>
      <div className="fc-row">
        <a className="btn-primary" href="/resume/Akshit_jain.pdf" download style={{ fontSize: 13, padding: "11px 20px" }}>
          DOWNLOAD RESUME ↓
        </a>
        <Link className="fc-secondary" href="/contact">
          contact →
        </Link>
        <button
          className="fc-secondary"
          style={{ background: "none", border: "none", cursor: "pointer", fontFamily: "inherit" }}
          onClick={() => setDismissed(true)}
        >
          keep driving
        </button>
      </div>
    </div>
  );
}

/** Mobile boost + jump touch buttons — only renders on touch devices. */
function MobileControls() {
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    setIsTouchDevice("ontouchstart" in window || navigator.maxTouchPoints > 0);
  }, []);

  const onBoostDown = useCallback(() => { roverControls.boost = true; }, []);
  const onBoostUp = useCallback(() => { roverControls.boost = false; }, []);
  const onJump = useCallback(() => { roverControls.jumpQueued = true; }, []);

  // Clean up boost on unmount / tab switch
  useEffect(() => {
    const release = () => { roverControls.boost = false; };
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
      release();
    };
  }, []);

  if (!isTouchDevice) return null;

  return (
    <div className="mobile-controls" aria-label="Touch controls">
      <button
        className="mobile-btn mobile-boost"
        onPointerDown={onBoostDown}
        onPointerUp={onBoostUp}
        onPointerLeave={onBoostUp}
        onPointerCancel={onBoostUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        <span className="mobile-btn-icon">⚡</span>
        <span className="mobile-btn-label">BOOST</span>
      </button>
      <button
        className="mobile-btn mobile-jump"
        onPointerDown={onJump}
        onContextMenu={(e) => e.preventDefault()}
      >
        <span className="mobile-btn-icon">↑</span>
        <span className="mobile-btn-label">JUMP</span>
      </button>
    </div>
  );
}

/** Instructions popup — appears once when the moon phase starts. */
function InstructionsPopup() {
  const [visible, setVisible] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mobile = "ontouchstart" in window || navigator.maxTouchPoints > 0 || window.innerWidth < 768;
    setIsMobile(mobile);
  }, []);

  if (!visible) return null;

  return (
    <div className="instructions-overlay" onClick={() => setVisible(false)}>
      <div className="instructions-popup" onClick={(e) => e.stopPropagation()}>
        <div className="instructions-header">
          <span className="instructions-signal">MISSION BRIEFING // CONTROLS</span>
        </div>
        <div className="instructions-body">
          {isMobile ? (
            <>
              <div className="instr-section">
                <h3>NAVIGATION</h3>
                <ul>
                  <li><span className="instr-key">TAP MAP</span> Tap any point on the minimap to auto-drive there</li>
                  <li><span className="instr-key">TAP STATION</span> Tap a station dot to navigate to it</li>
                </ul>
              </div>
              <div className="instr-section">
                <h3>TILT STEERING</h3>
                <ul>
                  <li><span className="instr-key">TILT DEVICE</span> Enable tilt to steer by tilting your phone</li>
                </ul>
              </div>
              <div className="instr-section">
                <h3>ACTIONS</h3>
                <ul>
                  <li><span className="instr-key">HOLD ⚡</span> Press and hold the boost button for speed boost</li>
                  <li><span className="instr-key">TAP ↑</span> Tap the jump button to jump</li>
                </ul>
              </div>
            </>
          ) : (
            <>
              <div className="instr-section">
                <h3>KEYBOARD</h3>
                <ul>
                  <li><span className="instr-key">W A S D</span> or <span className="instr-key">↑ ← ↓ →</span> Drive and steer the rover</li>
                  <li><span className="instr-key">SHIFT</span> Hold for speed boost</li>
                  <li><span className="instr-key">SPACE</span> Jump</li>
                </ul>
              </div>
              <div className="instr-section">
                <h3>MOUSE</h3>
                <ul>
                  <li><span className="instr-key">DRAG</span> Click and drag to orbit the camera</li>
                </ul>
              </div>
              <div className="instr-section">
                <h3>MAP</h3>
                <ul>
                  <li><span className="instr-key">TAP MAP</span> Click any point on the minimap to auto-drive</li>
                  <li><span className="instr-key">TAP STATION</span> Click a station dot for quick travel</li>
                </ul>
              </div>
            </>
          )}
        </div>
        <button className="instructions-dismiss" onClick={() => setVisible(false)}>
          BEGIN MISSION →
        </button>
      </div>
    </div>
  );
}

