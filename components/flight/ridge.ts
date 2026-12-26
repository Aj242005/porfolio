import * as T from "three";
import type { kit } from "./models";

// A section runs across the ridge from north to south. All faces at a
// station share the same edge, including the top and foot of each parapet.
type Vertex = [number, number, number];
type Section = Vertex[];
type Restrict = (x: number, z: number, w: number, d: number, h: number) => void;
const { sin, cos, PI } = Math;
const ease = (t: number) => 0.5 - 0.5 * cos(PI * Math.max(0, Math.min(1, t)));

export function ridge(root: T.Group, p: ReturnType<typeof kit>, block: Restrict) {
  const { box, cyl, gem } = p;
  const positions: number[] = [],
    colors: number[] = [];
  const color = new T.Color();
  function face(a: Vertex, b: Vertex, c: Vertex, d: Vertex, tint: number, shade = 1) {
    color.setHex(tint).multiplyScalar(shade);
    for (const pt of c[0] < a[0] ? [a, d, c, c, b, a] : [a, b, c, c, d, a]) {
      positions.push(...pt);
      colors.push(color.r, color.g, color.b);
    }
  }
  function connect(a: Section, b: Section, palette: number[], brightness = 1) {
    for (let k = 0; k < a.length - 1; k++) face(a[k], a[k + 1], b[k + 1], b[k], palette[k], brightness);
  }
  const granite = 0xaa8b70,
    stone = 0xc19972,
    coping = 0xe5c28d,
    slate = 0x415057,
    recess = 0x442f2a;
  const path = [granite, stone, coping, stone, 0x9d7a5c, 0xd9b98a, 0x9d7a5c, stone, coping, stone, granite];
  const greens = [
    0x93af52, 0x849f4c, 0x719245, 0x60884a, 0x527b45, 0x547847, 0x648349, 0x779743, 0x8ba54e, 0x91ad59,
  ];
  for (const s of [-1, 1]) {
    function sample(u: number) {
      const a = (u - 15) / 92;
      const z = 8.4 * sin(2.7 * PI * a) + 3.4 * sin(4.6 * PI * a) * s;
      const y = 11 + 19 * ease((u - 17) / 32) - 13 * ease((u - 49) / 27) + 16 * ease((u - 76) / 29);
      return { x: s * u, z, y };
    }
    let previous: Section = [],
      ground: Section = [];
    for (let u = 12; u <= 132; u += 2) {
      const { x, y, z } = sample(u);
      const rise = ease((u - 12) / 24) * (1 - ease((u - 106) / 26));
      const hill: Section = [];
      for (let j = -5; j <= 5; j++) {
        const t = j / 5;
        const v = t * (33 + 4 * sin(u * 0.073 + s) + 2 * sin(u * 0.29 + 1.7 * j));
        const high = Math.max(0, (y - 6.4 + 1.4 * cos(u * 0.16 + j * 0.6)) * rise * (1 - t * t) ** 2);
        hill.push([x, -0.22 + high, z + v]);
        if (high > 1) block(x, z + v, 2, 7, high + 1.6);
      }
      if (ground.length) connect(ground, hill, greens, 0.96 + 0.04 * sin(0.37 * u));
      ground = hill;
      if (u < 16 || u > 108) continue;
      const section: Section = [
        [x, 0, z - 5.9],
        [x, y - 0.48, z - 4.45],
        [x, y, z - 4.65],
        [x, y + 1.23, z - 4.65],
        [x, y + 1.23, z - 3.45],
        [x, y, z - 3.45],
        [x, y, z + 3.45],
        [x, y + 1.23, z + 3.45],
        [x, y + 1.23, z + 4.65],
        [x, y, z + 4.65],
        [x, y - 0.48, z + 4.45],
        [x, 0, z + 5.9],
      ];
      if (previous.length) connect(previous, section, path);
      previous = section;
      block(x, z, 3.2, 13, y + 4.2);
      if (Math.abs(u - 48) < 7 || u >= 100 || u <= 16) continue;
      const next = sample(u + 1),
        last = sample(u - 1);
      const yaw = -s * Math.atan((next.z - last.z) * 0.5);
      const slope = s * Math.atan((next.y - last.y) * cos(yaw) * 0.5);
      for (const dir of [-1, 1]) {
        const at = z + dir * 4.05;
        box(stone, x, y + 1.74, at, 1.18, 1.29, 1.14, yaw, slope);
        box(coping, x, y + 2.36, at, 1.29, 0.19, 1.29, yaw, slope);
        box(0x81634b, x, y - 1.12, z + dir * 4.55, 2.13 / cos(yaw), 0.19, 0.26, yaw, slope);
      }
    }
    // Towers are supported all the way down to the rock. Arched recesses,
    // sill stones and battlements wrap the two faces seen on a return flight.
    for (const u of [48, 106]) {
      const { x, y, z } = sample(u);
      box(0x98745a, x, y / 2, z, 13.4, y, 14.6);
      box(coping, x, y - 0.36, z, 14.1, 0.87, 15.3);
      box(granite, x, y + 3.76, z, 12.8, 7.74, 14.1);
      for (const dir of [-1, 1]) {
        for (let j = -1; j <= 1; j++) {
          const a = x + j * 3.62,
            b = z + 7.11 * dir;
          p.light(a, y + 3.8, b, 1.88, 2.97, 0.18, recess);
          box(coping, a, y + 2.28, b, 2.37, 0.34, 0.64);
          box(coping, a, y + 5.36, b, 2.3, 0.37, 0.49);
          box(0x794630, a, y + 3.78, b + dir * 0.15, 0.14, 2.84, 0.16);
          p.light(x + 6.44 * dir, y + 3.85, z + j * 3.6, 0.15, 3, 1.64);
          box(coping, x + 6.51 * dir, y + 2.3, z + j * 3.6, 0.48, 0.36, 2.13);
        }
        for (let j = -2; j <= 2; j++) {
          box(stone, x + j * 2.92, y + 8.84, z + dir * 6.65, 1.63, 1.98, 1.23);
          if (Math.abs(j) < 2) box(stone, x + dir * 6.18, y + 8.84, z + j * 3.17, 1.26, 1.98, 1.66);
        }
      }
      box(slate, x, y + 7.76, z, 14.52, 0.95, 15.79);
      box(coping, x, y + 8.23, z, 14.7, 0.26, 15.95);
      block(x, z, 16, 17, y + 11.6);
    }
    for (let j = 0; j < 39; j++) {
      const u = 18 + ((j * 37) % 98);
      const { x, z } = sample(u),
        dir = j % 2 ? 1 : -1;
      const d = z + dir * (36 + 6 * sin(j * 2.17) + (j % 7) * 1.42);
      const height = 4.6 + 1.9 * sin(j * 1.71 + s);
      cyl(0x715038, x, 1.6, d, 0.32, 3.2, 0.8, 7);
      gem(
        j % 9 === 1 ? 0xc87b38 : j % 2 ? 0x44804c : 0x356749,
        x,
        height * 0.68,
        d,
        2.4,
        height * 0.66,
        2.58,
        j,
      );
      block(x, d, 4, 4, height * 1.4 + 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new T.Mesh(
    geo,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true }),
  );
  mesh.material.shadowSide = T.BackSide;
  mesh.name = "Ridge and ramparts";
  mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh);
}
