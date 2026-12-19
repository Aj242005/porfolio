import * as T from "three";
import { kit } from "./models";
import { fields } from "./navigation";

const ink = 0x203755,
  sky = 0x6cd7e6,
  paper = 0xfff3db,
  sun = 0xffb939,
  red = 0xf0462a,
  sea = 0x18827a,
  rose = 0xdb586e;
const pi = Math.PI;

// The western apron of every station is an outdoor exhibit. All static
// components share the same instance batches across the entire circuit.
export function destinations(
  scene: T.Scene,
  restrict: (x: number, z: number, w: number, d: number, h: number) => void,
) {
  const { box, cyl, add, gem, finish } = kit();
  const moving: ((t: number) => void)[] = [];
  for (const f of fields) {
    const x = f.x - 20.2,
      z = f.z + 6;
    const tint = [red, sea, rose, sun, 0x416cc0, sea, 0xb8502e, red][f.id];
    const heights = [24, 16, 16, 16, 15, 22, 14, 9];
    restrict(x, z, 15, 20, heights[f.id]);
    cyl(0xe8ca98, x, 0.19, z, 7.7, 0.13, 1, 40);
    cyl(tint, x, 0.52, z, 6.85, 0.65, 1, 40);
    cyl(paper, x, 0.94, z, 6.56, 0.23, 1, 40);
    for (let i = 0; i < 16; i++) {
      const a = (i * pi) / 8;
      box(ink, x + 7 * Math.sin(a), 0.36, z + 7 * Math.cos(a), 0.36, 0.51, 0.36);
      box(sun, x + 7 * Math.sin(a), 0.72, z + 7 * Math.cos(a), 0.3, 0.22, 0.3);
    }
    if (f.id === 0) {
      // Radio telescope, counterweight and a tracking satellite with cell arrays.
      cyl(ink, x, 3, z, 2.6, 4, 0.55);
      cyl(red, x, 5, z, 1.84, 0.9);
      const dish = new T.Group();
      const profile = [
        [0.04, 0],
        [1, 0.08],
        [2, 0.31],
        [3, 0.73],
        [4, 1.33],
        [5, 2.11],
        [5, 1.77],
        [4, 1],
        [3, 0.42],
        [2, 0],
        [1, -0.28],
        [0.04, -0.36],
      ];
      dish.add(
        new T.Mesh(
          new T.LatheGeometry(
            profile.map(([a, b]) => new T.Vector2(a, b)),
            36,
          ),
          new T.MeshLambertMaterial({ color: paper, side: T.DoubleSide }),
        ),
      );
      const mount = kit();
      for (let j = 0; j < 4; j++) {
        const a = (j * pi) / 2;
        mount.box(ink, 1.96 * Math.sin(a), 3.5, 1.96 * Math.cos(a), 0.11, 0.12, 5.05, a, 0, 0.66);
      }
      mount.cyl(red, 0, 5.09, 0, 0.61, 0.99);
      mount.finish(dish);
      dish.position.set(x, 5.53, z);
      scene.add(dish);
      const sat = new T.Group(),
        s = kit();
      s.box(sun, 0, 0, 0, 2.7, 3.18, 2.4);
      s.box(ink, 0, 0, 0, 13, 0.29, 0.35);
      for (const side of [-1, 1]) {
        s.box(paper, side * 4.39, 0, 0, 4.74, 3.38, 0.24);
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 3; j++)
            s.box(
              (i + j) % 2 ? 0x3062a5 : 0x1e487b,
              side * (2.68 + i * 1.14),
              1.08 * (j - 1),
              0,
              1.05,
              0.99,
              0.32,
            );
      }
      s.cyl(paper, 0, -1.91, 0, 0.84, 0.93, 0.68);
      s.cyl(ink, 0, 2.1, 0, 0.1, 1.2);
      s.gem(red, 0, 2.7, 0, 0.25, 0.25, 0.25);
      s.finish(sat);
      scene.add(sat);
      moving.push((t) => {
        dish.rotation.set(0.39, 0.8 + 0.66 * Math.sin(0.42 * t), 0, "YXZ");
        sat.position.set(x, 18 + 0.98 * Math.sin(t * 0.87), z + 2 * Math.sin(t * 0.53));
        sat.rotation.set(0.22, 0.55 + 0.46 * Math.sin(0.54 * t), -0.24 + 0.11 * Math.sin(t));
      });
    } else if (f.id === 1) {
      // Qurate — three glass database platters and the bars of a spoken query.
      for (let i = 0; i < 3; i++) {
        cyl(ink, x, 2.57 + 3 * i, z, 4.4, 2.8, 1, 32);
        cyl(sea, x, 3 + 3 * i, z, 4.47, 1.68, 1, 32);
        cyl(paper, x, 3.87 + 3 * i, z, 4.49, 0.26, 1, 32);
        for (let j = 0; j < 3; j++)
          gem(j === 0 ? sun : sky, x + 1.66 + j * 0.67, 3 + 3 * i, z + 4.18 - j * 0.4, 0.27, 0.26, 0.26);
      }
      const voice = new T.Group();
      scene.add(voice);
      for (let i = -5; i <= 5; i++) {
        const bar = new T.Mesh(
          new T.CapsuleGeometry(0.23, 0.64, 3, 7),
          new T.MeshLambertMaterial({ color: i % 2 ? sea : ink }),
        );
        bar.position.set(x + i * 0.61, 12.37, z);
        voice.add(bar);
        moving.push((t) => {
          bar.scale.y = 1 + (1 + Math.cos(5 * t + i * 1.3)) * (1.3 - 0.17 * Math.abs(i));
        });
      }
    } else if (f.id === 2) {
      // The Therapist — a listening garden under an arch of headphones.
      add(
        "headband",
        () => new T.TorusGeometry(1, 0.113, 10, 44, pi),
        ink,
        x,
        7.15,
        z,
        5.24,
        5.24,
        5.24,
        0.54,
      );
      for (const sign of [-1, 1]) {
        const u = x + sign * 4.47,
          v = z - sign * 2.68;
        gem(rose, u, 5.7, v, 1.78, 3.34, 2.62, 0.54);
        gem(ink, u - sign * 1.1, 5.74, v + sign * 0.64, 1.06, 2.94, 2.17, 0.54);
      }
      const heart = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"];
      heart.forEach((row, i) =>
        [...row].forEach((v, j) => {
          if (v === "1")
            box(
              i > 3 ? 0xbc264f : 0xff5163,
              x + (j - 3) * 0.68,
              8.9 - i * 0.75,
              z - (j - 3) * 0.39,
              0.79,
              0.76,
              1.05,
              0.52,
            );
        }),
      );
      for (let i = -3; i <= 3; i++)
        gem(0x539253, x + i * 1.21, 1.3, z + 3, 1.03, 1.72 - 0.12 * i * i, 1.46);
    } else if (f.id === 3) {
      // Kadabra — vinyl decks, tonearm and two speakers.
      box(sun, x, 2.28, z, 11, 2.53, 7.8);
      cyl(ink, x, 3.65, z, 4.12, 0.38, 1, 40);
      cyl(red, x, 3.9, z, 1.5, 0.19, 1, 36);
      cyl(paper, x, 4.14, z, 0.29, 0.34);
      box(paper, x + 2.88, 4.15, z + 0.1, 0.32, 0.32, 5.3, -0.48);
      for (const d of [-1, 1]) {
        box(0x60322d, x + d * 3.12, 6.3, z - 3.89, 4.68, 10.5, 2.5);
        for (const i of [0, 1]) {
          const r = i ? 1.24 : 2.05;
          add(
            "cone",
            () => new T.CylinderGeometry(0.76, 1, 1, 28),
            ink,
            x + d * 3.12,
            4.55 + 4.4 * i,
            z - 2.52,
            r,
            0.64,
            r,
            0,
            0,
            pi / 2,
          );
          gem(sun, x + d * 3.12, 4.55 + 4.4 * i, z - 2.1, r * 0.43, r * 0.43, 0.41);
        }
      }
      box(ink, x, 13, z, 4.76, 0.75, 0.5, 0, 0.15);
      for (const d of [-1, 1]) {
        box(ink, x + d * 2.12, 11 + d * 0.32, z, 0.49, 4.32, 0.46);
        gem(ink, x + d * 2.12 - 0.55, 8.9 + d * 0.32, z, 1.16, 0.74, 0.63);
      }
    } else if (f.id === 4) {
      box(ink, x, 2.1, z, 5.22, 2.1, 3.12);
      box(paper, x, 7, z, 12, 9, 3.72);
      box(ink, x, 7.55, z + 1.87, 10.94, 6.96, 0.42);
      box(0x4178a2, x, 10.24, z + 2.1, 10.62, 1.21, 0.14);
      for (let i = 0; i < 3; i++)
        gem([red, sun, sea][i], x - 4.5 + i * 0.72, 10.23, z + 2.22, 0.26, 0.26, 0.2);
      for (const s of [-1, 1]) box(sky, x - 2.8, 7.02 + s * 0.55, z + 2.19, 1.92, 0.37, 0.4, 0, -s * 0.64);
      box(sky, x + 0.85, 5.95, z + 2.19, 3, 0.44, 0.26);
      for (let j = 0; j < 3; j++)
        for (let i = -5; i <= 5; i++)
          box(j === 0 ? ink : paper, x + i * 0.89, 1.46, z + 2.67 + j * 0.79, 0.81, 0.44, 0.72);
    } else if (f.id === 5) {
      cyl(paper, x, 7.41, z, 1.1, 13.2, 0.52);
      const turbine = new T.Group(),
        wheel = kit();
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * pi) / 3;
        wheel.box(paper, -Math.sin(a) * 3.38, Math.cos(a) * 3.38, 0, 0.77, 6.57, 0.38, 0, a);
        wheel.box(red, -Math.sin(a) * 6.11, Math.cos(a) * 6.11, 0, 0.8, 0.75, 0.4, 0, a);
      }
      wheel.gem(ink, 0, 0, 0, 0.96, 0.96, 0.91);
      wheel.finish(turbine);
      turbine.position.set(x, 14, z + 1.32);
      scene.add(turbine);
      moving.push((t) => {
        turbine.rotation.z = t * 1.14;
      });
      for (const s of [-1, 1]) {
        box(paper, x + s * 3.1, 2.37, z + 1.18, 4.83, 0.35, 6, 0, 0, 0.32);
        for (let j = 0; j < 3; j++)
          for (let i = -1; i <= 1; i++)
            box(
              0x26639a,
              x + s * 3.1 + i * 1.54,
              3.26 - j * 0.6,
              z - 0.59 + j * 1.8,
              1.42,
              0.21,
              1.77,
              0,
              0,
              0.32,
            );
      }
    } else if (f.id === 6) {
      box(0xd77636, x, 5.22, z, 9.82, 8.33, 5.9);
      for (const side of [-1, 1]) gem(0xef9441, x + side * 2.55, 9.1, z, 3.36, 2.51, 3.14);
      box(0xffdc90, x, 5.42, z + 3, 8.53, 7.36, 0.61);
      for (const side of [-1, 1])
        for (const dir of [-1, 1])
          box(
            0x783929,
            x + side * 2.28,
            5.62 + dir * 0.64,
            z + 3.39,
            2.23,
            0.55,
            0.34,
            0,
            side * dir * 0.71,
          );
      box(0x783929, x, 5.54, z + 3.39, 0.49, 4.29, 0.36, 0, -0.32);
      for (let i = 0; i < 3; i++) box(paper, x - 2.36 + i * 2.41, 10.9, z + 0.37, 0.66, 0.32, 3.07, 0.28);
    } else {
      // Home flying club. A scarlet biplane on the compass rose.
      cyl(ink, x, 2.18, z, 1.57, 2.45, 0.67);
      gem(red, x, 4.74, z, 1.48, 1.44, 5.66);
      for (const y of [3.91, 6.27]) {
        box(red, x, y, z + 1.22, 13.76, 0.3, 2.17);
        for (const d of [-1, 1]) box(paper, x + d * 5.68, y, z + 1.22, 0.66, 0.33, 2.22);
      }
      for (const d of [-1, 1]) box(ink, x + d * 4.6, 5.1, z + 1.22, 0.13, 2.44, 0.13);
      box(red, x, 5.6, z - 4, 0.22, 2.48, 1.9);
      box(red, x, 4.9, z - 4, 4.5, 0.2, 1.68);
      gem(sun, x, 4.75, z + 5.06, 0.87, 0.87, 0.83);
      box(ink, x, 4.75, z + 5.79, 0.25, 4.18, 0.15, 0, 0.93);
    }
  }
  finish(scene);
  return (time: number) => moving.forEach((update) => update(time));
}
