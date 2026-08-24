"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useMission } from "../store";
import { STATIONS, BASE, SPAWN } from "../stations";
import { terrainHeight, WORLD_HALF } from "../terrain";
import { roverState } from "../roverBus";

const TAP_SPEED = 9.3;
const KEYS_SPEED = 11.2;
const TURN_RATE = 1.9;
const DOCK_RADIUS = 3;
const ACTIVE_RADIUS = 10;
const FINALE_RADIUS = 8;
const BOOST_MULTIPLIER = 2.0;
const JUMP_SPEED = 9.6;
const GRAVITY = 22;

/** Mutable bus for mobile touch controls — written by DOM buttons, read by the frame loop. */
export const roverControls = { boost: false, jumpQueued: false };

function wrapAngle(a: number) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/** A reliable, readable rover built from low-poly primitives. */
function RoverBody({ boostRef }: { boostRef: React.MutableRefObject<boolean> }) {
  const wheelRefs = useRef<THREE.Mesh[]>([]);
  const trailRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }, delta) => {
    wheelRefs.current.forEach((wheel) => { wheel.rotation.x -= delta * 2.5; });
    const trail = trailRef.current;
    if (trail) {
      trail.visible = boostRef.current;
      trail.scale.set(1, 1, 0.85 + Math.sin(clock.elapsedTime * 28) * 0.16);
    }
  });

  const wheel = (x: number, z: number, index: number) => (
    <mesh key={`${x}:${z}`} ref={(node) => { if (node) wheelRefs.current[index] = node; }} position={[x, 0.4, z]} rotation={[0, Math.PI, Math.PI / 2]}>
      <cylinderGeometry args={[0.43, 0.43, 0.28, 12]} />
      <meshStandardMaterial color="#151b1a" roughness={0.8} metalness={0.45} />
    </mesh>
  );

  return (
    <group>
      {/* One rotating lateral axle: left/right wheels keep the same 180° Y
          orientation and rotate together around X, never as four separate animations. */}
      {wheel(-1.3, -0.72, 0)}{wheel(1.3, -0.72, 1)}
      {wheel(-1.3, 0.72, 2)}{wheel(1.3, 0.72, 3)}
      <mesh ref={trailRef} position={[0, 0.56, -1.85]} rotation={[Math.PI / 2, 0, 0]} visible={false}>
        <coneGeometry args={[0.32, 2.7, 12, 1, true]} />
        <meshBasicMaterial color="#4acbff" transparent opacity={0.84} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <boxGeometry args={[2.55, 0.62, 1.75]} />
        <meshStandardMaterial color="#5a6862" roughness={0.58} metalness={0.62} />
      </mesh>
      <mesh position={[0, 1.22, 0.22]}>
        <boxGeometry args={[1.45, 0.62, 1.05]} />
        <meshStandardMaterial color="#263530" roughness={0.4} metalness={0.72} />
      </mesh>
      <mesh position={[0, 1.28, 0.79]} rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[0.76, 0.28, 0.16]} />
        <meshStandardMaterial color="#7defff" emissive="#7defff" emissiveIntensity={2.2} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.78, -0.15]}>
        <cylinderGeometry args={[0.045, 0.06, 0.8, 8]} />
        <meshStandardMaterial color="#b6c7be" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 2.22, -0.15]}>
        <sphereGeometry args={[0.12, 12, 12]} />
        <meshStandardMaterial color="#39ff6a" emissive="#39ff6a" emissiveIntensity={2.5} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 1.45, 1.5]} color="#7defff" intensity={5} distance={8} />
    </group>
  );
}

export function Rover({ gammaRef, onReady }: { gammaRef: React.MutableRefObject<number>; onReady?: () => void }) {
  const group = useRef<THREE.Group>(null);
  const { camera, gl } = useThree();
  const navTarget = useMission((s) => s.navTarget);
  const heading = useRef(Math.atan2(STATIONS[0].x - SPAWN.x, STATIONS[0].z - SPAWN.z));
  const pos = useRef(new THREE.Vector2(SPAWN.x, SPAWN.z));
  const keys = useRef<Record<string, boolean>>({});
  const orbitYaw = useRef(0);
  const dragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const checkAccum = useRef(0);
  const lastActive = useRef<string | null>(null);
  const boostRef = useRef(false);
  const jumpVelocity = useRef(0);
  const jumpOffset = useRef(0);
  const jumpQueued = useRef(false);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift", " "].includes(k)) {
        e.preventDefault();
        keys.current[k] = true;
        if (k === " " && !e.repeat) jumpQueued.current = true;
        if (useMission.getState().controlMode !== "keys") { useMission.getState().setControlMode("keys"); useMission.getState().navigateTo(null); }
      }
    };
    const up = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);

  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => { dragging.current = true; lastPointer.current = { x: e.clientX, y: e.clientY }; };
    const move = (e: PointerEvent) => { if (!dragging.current) return; orbitYaw.current -= (e.clientX - lastPointer.current.x) * 0.005; lastPointer.current = { x: e.clientX, y: e.clientY }; };
    const up = () => { dragging.current = false; };
    el.addEventListener("pointerdown", down); window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
    return () => { el.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, [gl]);

  useEffect(() => { onReady?.(); }, [onReady]);
  const cameraTarget = new THREE.Vector3();

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const rover = group.current;
    if (!rover) return;
    const store = useMission.getState();
    let speed = 0;
    if (store.controlMode === "tilt") { heading.current -= THREE.MathUtils.clamp(gammaRef.current / 30, -1, 1) * dt * 1.25; speed = TAP_SPEED * 0.85; }
    else if (store.controlMode === "keys") {
      const k = keys.current;
      heading.current += ((k.a || k.arrowleft ? 1 : 0) - (k.d || k.arrowright ? 1 : 0)) * TURN_RATE * dt;
      speed = (k.w || k.arrowup ? KEYS_SPEED : 0) - (k.s || k.arrowdown ? KEYS_SPEED * 0.45 : 0);
    } else if (navTarget) {
      const dx = navTarget.x - pos.current.x, dz = navTarget.z - pos.current.y, distance = Math.hypot(dx, dz);
      if (distance < 2.3) store.navigateTo(null);
      else { const diff = wrapAngle(Math.atan2(dx, dz) - heading.current); heading.current += THREE.MathUtils.clamp(diff, -TURN_RATE * 1.7 * dt, TURN_RATE * 1.7 * dt); speed = TAP_SPEED * (Math.abs(diff) > 1.15 ? 0.32 : 1); }
    }
    boostRef.current = (store.controlMode === "keys" && !!keys.current.shift && speed > 0) || (roverControls.boost && speed > 0);
    if (boostRef.current) speed *= BOOST_MULTIPLIER;
    if ((jumpQueued.current || roverControls.jumpQueued) && jumpOffset.current <= 0) { jumpVelocity.current = JUMP_SPEED; jumpQueued.current = false; roverControls.jumpQueued = false; }
    if (jumpOffset.current > 0 || jumpVelocity.current > 0) {
      jumpVelocity.current -= GRAVITY * dt;
      jumpOffset.current += jumpVelocity.current * dt;
      if (jumpOffset.current <= 0) { jumpOffset.current = 0; jumpVelocity.current = 0; }
    }
    pos.current.x = THREE.MathUtils.clamp(pos.current.x + Math.sin(heading.current) * speed * dt, -WORLD_HALF + 6, WORLD_HALF - 6);
    pos.current.y = THREE.MathUtils.clamp(pos.current.y + Math.cos(heading.current) * speed * dt, -WORLD_HALF + 6, WORLD_HALF - 6);
    const x = pos.current.x, z = pos.current.y, y = terrainHeight(x, z);
    const fx = Math.sin(heading.current), fz = Math.cos(heading.current);
    rover.rotation.order = "YXZ";
    rover.rotation.set(-Math.atan2(terrainHeight(x + fx, z + fz) - terrainHeight(x - fx, z - fz), 2), heading.current, 0);
    rover.position.set(x, y + 0.02 + jumpOffset.current, z);
    roverState.x = x; roverState.z = z; roverState.heading = heading.current;

    checkAccum.current += dt;
    if (checkAccum.current > 0.14) {
      checkAccum.current = 0;
      for (const station of STATIONS) if (Math.hypot(x - station.x, z - station.z) < DOCK_RADIUS && !store.visitedStations.has(station.id)) { store.markVisited(station.id); import("../sound").then((s) => s.dockChime()); }
      let nearest: string | null = null, nearestDistance = ACTIVE_RADIUS;
      for (const station of STATIONS) { const distance = Math.hypot(x - station.x, z - station.z); if (distance < nearestDistance) { nearestDistance = distance; nearest = station.id; } }
      if (nearest !== lastActive.current) { lastActive.current = nearest; store.setActiveStation(nearest); }
      if (!store.finaleReached && Math.hypot(x - BASE.x, z - BASE.z) < FINALE_RADIUS) { store.setFinaleReached(); import("../sound").then((s) => s.confirmChime()); }
    }
    if (!dragging.current && store.controlMode !== "keys") orbitYaw.current *= Math.exp(-dt * 1.1);
    const angle = heading.current + Math.PI + orbitYaw.current;
    cameraTarget.set(x + Math.sin(angle) * 9.5, y + 5.6 + jumpOffset.current, z + Math.cos(angle) * 9.5);
    camera.position.lerp(cameraTarget, 1 - Math.exp(-dt * 4.5));
    camera.lookAt(x + fx * 4.3, y + 1.05 + jumpOffset.current, z + fz * 4.3);
  });

  return <group ref={group} position={[SPAWN.x, 0, SPAWN.z]}><RoverBody boostRef={boostRef} /></group>;
}
