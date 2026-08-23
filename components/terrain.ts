/**
 * Deterministic lunar terrain heightfield. Shared by the displaced ground
 * mesh AND the rover placement so wheels always kiss the surface.
 */

import { BASE, SPAWN, STATIONS } from "./stations";

const FLAT_POINTS: { x: number; z: number }[] = [
  { x: SPAWN.x, z: SPAWN.z },
  ...STATIONS.map((s) => ({ x: s.x, z: s.z })),
  { x: BASE.x, z: BASE.z },
];

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Rolling moonscape with level docking areas. */
export function terrainHeight(x: number, z: number): number {
  let h =
    Math.sin(x * 0.012) * Math.cos(z * 0.01) * 2.4 +
    Math.sin((x + z) * 0.021) * 1.15 +
    Math.sin(x * 0.043 + 1.7) * Math.sin(z * 0.05 + 0.6) * 0.5 +
    Math.cos(x * 0.007 - z * 0.008) * 1.6;
  let nearest = Infinity;
  for (const point of FLAT_POINTS) nearest = Math.min(nearest, Math.hypot(x - point.x, z - point.z));
  h *= smoothstep(5, 17, nearest);
  return h;
}

export const WORLD_HALF = 240;
