// World coordinates in metres. Each approach starts on a clear sightline
// looking north, except the Eiffel Tower which follows its rotated base.
export const radius = 500;
export const visitDistance = 40;
export const mapPct = (p: number) => 50 + Math.max(-46, Math.min(46, (p * 45) / radius)) + "%";
export const sights = [
  {
    id: "taj",
    title: "Taj Mahal",
    place: "India",
    x: 0,
    z: -372,
    alt: 13,
    run: 171,
    tip: "Fly through the red garden gate, then climb over the dome.",
  },
  {
    id: "wall",
    title: "Great Wall",
    place: "China",
    x: 270,
    z: -272,
    alt: 13,
    run: 146,
    tip: "Pass through the watchtower between the hills.",
  },
  {
    id: "rome",
    title: "Colosseum",
    place: "Italy",
    x: 383,
    z: 0,
    alt: 10,
    run: 144,
    tip: "Thread the two arches across the arena.",
  },
  {
    id: "petra",
    title: "Petra",
    place: "Jordan",
    x: 274,
    z: 270,
    alt: 22,
    run: 121,
    tip: "Follow the canyon to the Treasury and climb above its crown.",
  },
  {
    id: "andes",
    title: "Machu Picchu",
    place: "Peru",
    x: -270,
    z: 270,
    alt: 30,
    run: 121,
    tip: "Skim the terraces and head between the two peaks.",
  },
  {
    id: "itza",
    title: "Chichén Itzá",
    place: "Mexico",
    x: -383,
    z: 0,
    alt: 26,
    run: 145,
    tip: "Trace the central stair up to the temple.",
  },
  {
    id: "rio",
    title: "Christ the Redeemer",
    place: "Brazil",
    x: -270,
    z: -272,
    alt: 32,
    run: 141,
    offset: 17,
    tip: "Fly below an outstretched arm, clear of the pedestal.",
  },
  {
    id: "site",
    title: "This portfolio",
    place: "Akshit’s world",
    x: 0,
    z: 368,
    alt: 16,
    run: 114,
    tip: "Fly right through the monitor that started your journey.",
  },
  {
    id: "gate",
    title: "India Gate",
    place: "India",
    x: 0,
    z: 80,
    alt: 14,
    run: 130,
    tip: "Keep the central arch lined up with the avenue.",
  },
  {
    id: "paris",
    title: "Eiffel Tower",
    place: "France",
    x: -75,
    z: 125,
    alt: 8,
    run: 83,
    yaw: 0.29,
    tip: "Fly between the iron legs under the first deck.",
  },
  {
    id: "lotus",
    title: "Lotus Temple",
    place: "India",
    x: 79,
    z: 64,
    alt: 42,
    run: 90,
    offset: -20,
    tip: "Circle the marble petals.",
  },
  {
    id: "minar",
    title: "Qutub Minar",
    place: "India",
    x: -78,
    z: 48,
    alt: 41,
    run: 97,
    offset: 22,
    tip: "Bank around the sandstone tower.",
  },
  {
    id: "pisa",
    title: "Leaning Tower",
    place: "Italy",
    x: 78,
    z: 130,
    alt: 28,
    run: 103,
    offset: 20,
    tip: "Pass the leaning bell tower on its eastern side.",
  },
];
export const wonders = sights.slice(0, 8);
export type Sight = (typeof sights)[number];

export function approach(s: Sight) {
  const yaw = s.yaw ?? 0;
  return {
    x: s.x + (s.offset ?? 0) + Math.sin(yaw) * s.run,
    z: s.z + Math.cos(yaw) * s.run,
    alt: s.alt,
    heading: -yaw,
  };
}

// Half-width and half-depth describe the usable horizontal corridor.
// Base and roof are absolute altitudes. The inset leaves room for the
// paper wings and the curved stonework on either side.
function opening(
  id: string,
  dx: number,
  dz: number,
  half: number,
  depth: number,
  roof: number,
  base: number,
  turn = 0,
) {
  const s = sights.find((s) => s.id === id)!;
  const yaw = (s.yaw ?? 0) + turn;
  return { id, x: s.x + dx, z: s.z + dz, half, depth, roof, base, sin: Math.sin(yaw), cos: Math.cos(yaw) };
}
export const eiffelPass = opening("paris", 0, 0, 6, 20, 10.5, 2.6);
export const passages = [
  opening("taj", 0, 58, 6.1, 8, 19, 2.6),
  opening("wall", 0, 0, 6.4, 12, 20, 2.4),
  opening("rome", 0, 32, 5.6, 10, 14, 2.5),
  opening("rome", 0, -32, 5.6, 10, 14, 2.5),
  opening("rio", -17, 0, 6.2, 9, 39, 22),
  opening("rio", 17, 0, 6.2, 9, 39, 22),
  opening("site", 0, 0, 18.1, 11, 29, 10),
  opening("gate", 0, 0, 3.4, 8, 20, 2.6),
  eiffelPass,
  opening("paris", 0, 0, 6, 20, 10.5, 2.6, Math.PI / 2),
];
export type Passage = (typeof passages)[number];
export const across = (p: Passage, x: number, z: number) => (x - p.x) * p.cos - (z - p.z) * p.sin;
export const along = (p: Passage, x: number, z: number) => (x - p.x) * p.sin + (z - p.z) * p.cos;
export function portal(x: number, z: number, alt: number, margin = 0) {
  for (const p of passages) {
    if (
      alt > p.roof ||
      Math.abs(x - p.x) > p.depth + p.half + margin ||
      Math.abs(z - p.z) > p.depth + p.half + margin
    )
      continue;
    if (Math.abs(across(p, x, z)) <= p.half + 0.001 && Math.abs(along(p, x, z)) <= p.depth + margin)
      return p;
  }
}
