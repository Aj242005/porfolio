import * as T from "three";
import { kit, vault } from "./models";
import { ridge } from "./ridge";
import { wonders } from "./atlas";

type Parts = ReturnType<typeof kit>;
type Restrict = (x: number, z: number, w: number, d: number, h: number) => void;
const { PI: pi, cos, sin } = Math;
const chalk = 0xfff3d8,
  marble = 0xf9e5c6,
  ochre = 0xcd8446,
  gold = 0xffb732,
  turquoise = 0x449ca1,
  ink = 0x21354d,
  coral = 0xeb4d2d,
  pine = 0x237353,
  sand = 0xe8bc82,
  wine = 0x963a24;

function arch(
  p: Parts,
  x: number,
  y: number,
  z: number,
  width: number,
  rise: number,
  depth: number,
  colour: number,
  rotation = 0,
) {
  const aspect = rise / width;
  p.add(
    "arch-" + aspect.toFixed(2),
    () => vault(1, aspect, 1),
    colour,
    x,
    y,
    z,
    width,
    width,
    depth,
    rotation,
  );
}
function beadArch(p: Parts, x: number, y: number, z: number, r: number, colour: number) {
  for (let j = 0; j < 24; j++) {
    const a = ((j + 0.5) * pi) / 24;
    p.box(j === 11 ? gold : colour, x + r * cos(a), y + r * sin(a), z, 0.51, (pi * r) / 24, 0.46, 0, a);
  }
}
function spire({ cyl }: Parts, x: number, y: number, z: number) {
  cyl(gold, x, y + 1, z, 0.32, 2.4, 0.28, 10);
  cyl(gold, x, y + 1.5, z, 0.48, 0.43, 0.6, 10);
}
function onion(p: Parts, x: number, y: number, z: number, r: number) {
  const profile = [
    [0, 0],
    [0.78, 0],
    [0.94, 0.23],
    [1, 0.49],
    [0.96, 0.71],
    [0.84, 0.93],
    [0.64, 1.12],
    [0.32, 1.32],
    [0.09, 1.5],
    [0, 1.6],
  ];
  p.add(
    "onion",
    () =>
      new T.LatheGeometry(
        profile.map(([a, b]) => new T.Vector2(a, b)),
        36,
      ),
    chalk,
    x,
    y,
    z,
    r,
    r,
    r,
  );
  spire(p, x, y + r * 1.51, z);
}
function kiosk(p: Parts, x: number, y: number, z: number, r: number) {
  p.cyl(marble, x, y, z, r * 1.24, 0.66);
  for (let j = 0; j < 8; j++)
    p.cyl(
      chalk,
      x + r * 0.84 * cos((j * pi) / 4),
      y + r * 0.57,
      z + r * 0.84 * sin((j * pi) / 4),
      r * 0.099,
      r * 1.16,
      1,
      8,
    );
  p.cyl(chalk, x, y + r * 1.14, z, r * 1.16, 0.46);
  onion(p, x, y + r * 1.21, z, r);
}
function taj(p: Parts, block: Restrict) {
  const { box, cyl, gem } = p;
  box(0xf4ce9f, 0, 1, 0, 90, 2, 82);
  box(chalk, 0, 3, 0, 84, 2.1, 76);
  box(marble, 0, 18, 0, 49, 28, 45);
  box(chalk, 0, 32.3, 0, 50, 0.95, 46);
  block(0, 0, 53, 49, 36);
  for (const side of [-1, 1]) {
    const z = side * 22.67;
    box(chalk, 0, 20.4, z, 21, 32.8, 2.6);
    // Inlaid pointed niches, recessed within their marble surrounds.
    for (const [x, y, w, h] of [
      [0, 5, 16, 27],
      ...[-17.4, 17.4].flatMap((x) => [
        [x, 6, 8, 11],
        [x, 18.6, 8, 11],
      ]),
    ]) {
      for (const [shrink, depth, col] of [
        [0, 0, ochre],
        [0.63, 0.1, chalk],
        [1.44, 0.2, 0x73534c],
      ]) {
        const face = z + side * ((x === 0 ? 1.38 : 0.28) + depth);
        box(col, x, y + h * 0.34, face, w - shrink, h * 0.68, 0.11);
        for (let j = 0; j < 10; j++)
          box(
            col,
            x,
            y + h * (0.68 + 0.016 + j * 0.032),
            face,
            (w - shrink) * Math.sqrt(1 - (j / 10) ** 1.35),
            h * 0.034,
            0.11,
          );
      }
    }
    for (const dx of [-1, 1]) {
      for (const column of [10, 24]) {
        cyl(chalk, dx * column, 20.3, z + side, 0.63, 33, 1, 8);
        spire(p, dx * column, 36.8, z + side);
      }
      kiosk(p, dx * 17, 33, side * 15, 4);
      const x = dx * 37,
        t = side * 32;
      block(x, t, 8, 8, 54);
      cyl(chalk, x, 24, t, 2.93, 40, 0.62, 22);
      for (const h of [5, 16, 29, 43]) {
        cyl(0xcba071, x, h, t, 3.55 - h * 0.02, 0.77);
        cyl(chalk, x, h + 0.51, t, 3.82 - h * 0.02, 0.5);
      }
      kiosk(p, x, 44, t, 2.64);
    }
  }
  cyl(chalk, 0, 36, 0, 14.8, 7, 1, 40);
  cyl(gold, 0, 39.6, 0, 15.1, 0.42, 1, 40);
  onion(p, 0, 39.8, 0, 16.5);
  block(0, 0, 31, 31, 69);
  box(0x689751, 0, 0.14, 87, 91, 0.38, 91);
  box(chalk, 0, 0.38, 90, 14, 0.18, 88);
  box(turquoise, 0, 0.51, 90, 10, 0.18, 86);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      const z = 68 + j * 7.4;
      cyl(pine, side * 11, 4.56, z, 1.8, 8, 0.05, 9);
      gem(0x5fa047, side * 22, 1.3, z, 7, 1.6, 2);
      block(side * 11, z, 4, 4, 9);
    }
    box(wine, side * 17, 14, 58, 16, 28, 10);
    box(0xc35032, side * 17, 14.3, 58, 15, 27, 10.36);
    for (let j = 0; j < 3; j++) box(marble, side * 17, 5 + j * 9, 58, 16, 0.37, 10.61);
    for (const k of [9.35, 24.35]) {
      cyl(chalk, side * k, 14.7, 58, 0.6, 29);
      kiosk(p, side * k, 29, 58, 1.86);
    }
    for (const front of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const y = 9 + j * 6.5,
          z = 58 + front * 5.22;
        box(ochre, side * 17, y, z, 6.1, 5.68, 0.16);
        box(marble, side * 17, y, z + front * 0.12, 5.7, 5.23, 0.18);
        box(wine, side * 17, y, z + front * 0.24, 5.32, 4.98, 0.15);
        for (const k of [-1, 0, 1])
          p.light(side * 17 + k * 1.35, y, z + front * 0.35, 0.91, 3.13, 0.14, 0x512c22);
      }
    block(side * 17, 58, 18, 11, 36);
  }
  arch(p, 0, 17, 58, 18, 12, 10, wine);
  for (const s of [-1, 1]) beadArch(p, 0, 17, 58 + s * 5.11, 9.3, chalk);
  box(marble, 0, 29, 58, 50, 0.74, 11);
  for (let i = -3; i <= 3; i++) kiosk(p, i * 4.6, 29.5, 58, 1.35);
  block(0, 58, 20, 10, 36);
}
function wall(p: Parts, block: Restrict, root: T.Group) {
  const { box, cyl } = p,
    stone = 0xba8d65,
    trim = 0xe8bd83,
    roof = 0x3d5050;
  ridge(root, p, block);
  for (const sign of [-1, 1]) {
    const x = sign * 13.5;
    box(stone, x, 13, 0, 7, 26, 16);
    box(0x8a6549, x, 1.1, 0, 7.25, 2.2, 17);
    box(trim, x, 2.38, 0, 7.29, 0.42, 17.16);
    for (let j = 0; j < 14; j++) box(0x976d51, x, 3.75 + j * 1.55, 0, 7.02, 0.082, 16.09);
    box(trim, x, 16.84, 0, 7.22, 0.6, 16.85);
    for (const face of [-1, 1]) {
      box(0x73412d, x, 13.62, face * 8.67, 0.3, 1.8, 1.53);
      cyl(0xcc3d22, x, 11.86, face * 9.31, 0.86, 2.31, 0.96, 10);
      p.light(x, 11.86, face * 10.08, 0.71, 1.61, 0.19, 0xffb64b);
      for (const h of [10.67, 13.03]) cyl(roof, x, h, face * 9.31, 0.65, 0.25);
      cyl(gold, x, 10.17, face * 9.31, 0.14, 0.91);
    }
  }
  arch(p, 0, 17, 0, 20, 12, 16, stone);
  for (const s of [-1, 1]) beadArch(p, 0, 17, s * 8.2, 10.23, trim);
  box(stone, 0, 27.5, 0, 34, 4, 16);
  box(trim, 0, 28.45, 0, 34.78, 0.68, 16.72);
  box(roof, 0, 29.5, 0, 36, 1, 18);
  box(0x8d422c, 0, 33, 0, 23, 7, 12);
  for (const sign of [-1, 1]) {
    for (let j = -3; j <= 3; j++) {
      p.light(j * 3, 33, sign * 6.05, 1.84, 3.7, 0.14, ink);
      box(0x652d26, j * 3, 33, sign * 6.18, 0.13, 3.74, 0.18);
      box(trim, j * 3, 31.12, sign * 6.15, 2.08, 0.24, 0.47);
      box(stone, j * 3 + 1.43, 33, sign * 6.12, 0.38, 6.5, 0.37);
    }
    for (let j = -6; j <= 6; j++) box(trim, j * 2.65, 30.75, sign * 7.77, 1.38, 1.65, 1.4);
    for (let j = -1; j <= 1; j++) p.light(sign * 11.53, 33, j * 3, 0.16, 3.7, 1.72);
  }
  box(coral, 0, 36, 0, 26, 0.53, 14);
  for (let i = 0; i < 6; i++) box(roof, 0, 36.5 + i * 0.81, 0, 30 - i * 2, 0.86, 17 - i * 2);
  box(0x273943, 0, 41, 0, 21.4, 0.65, 1.46);
  cyl(gold, 0, 44, 0, 0.16, 7);
  box(coral, 2.27, 46, 0, 4.6, 2.4, 0.25);
  block(0, 0, 34, 17, 48);
}
function rome(p: Parts, block: Restrict) {
  const { box, cyl } = p;
  cyl(sand, 0, 0.23, 0, 49, 0.52, 1, 60);
  cyl(0xe7c08c, 0, 0.58, 0, 29, 0.2, 1, 52);
  for (const s of [-1, 1]) {
    arch(p, 0, 11, 32 * s, 19, 11, 9, 0xcd8d5b);
    for (const j of [-1, 1]) beadArch(p, 0, 11, s * 32 + j * 4.57, 9.57, chalk);
    for (const i of [-1, 1]) {
      box(sand, i * 10.9, 11, 32 * s, 3, 22, 9);
      p.light(i * 10.9, 9, 36.73 * s, 1, 1.75, 0.53, 0xf3b15a);
      for (const y of [8, 10]) box(wine, i * 10.9, y, 36.8 * s, 1.44, 0.33, 0.9);
    }
    box(ochre, 0, 22, 32 * s, 25, 1.3, 10);
  }
  for (let i = 0; i < 36; i++) {
    const a = (pi * 2 * i) / 36,
      x = 40 * sin(a),
      z = 32 * cos(a),
      yaw = Math.atan2(32 * sin(a), 40 * cos(a));
    const cap = i >= 3 && i <= 14 ? 3 : i >= 22 && i <= 29 ? 4 : 2;
    const gate = Math.abs(x) < 12;
    for (let k = gate ? 2 : 0; k < cap; k++) {
      const y = k * 11,
        width = 6.97 - 1.33 * Math.abs(sin(a));
      const material = k % 2 ? 0xdca675 : 0xe5b282;
      for (const d of [-1, 1]) {
        const edge = width * 0.436 * d;
        box(material, x + edge * cos(yaw), y + 5.4, z - edge * sin(yaw), width * 0.23, 10.9, 7, yaw);
        box(
          marble,
          x + edge * cos(yaw) + sin(yaw) * 3.53,
          y + 5,
          z - edge * sin(yaw) + cos(yaw) * 3.53,
          0.69,
          10.3,
          0.8,
          yaw,
        );
      }
      arch(p, x, y + 5.7, z, width * 0.693, 5.36, 7, material, yaw);
      box(0xb87d53, x, y + 10.01, z, width * 1.12, 0.6, 7.7, yaw);
      box(marble, x, y + 10.7, z, width * 1.11, 0.7, 8, yaw);
    }
    if (!gate)
      for (let j = 0; j < 6; j++) {
        const r = 1 - (j + 3) * 0.047;
        box(
          0xd19968,
          Math.sign(x) * Math.max(11.5, Math.abs(x * r)),
          4.75 - 0.72 * j,
          z * r,
          7 * r,
          9.51 - j * 1.44,
          2.46,
          yaw,
        );
      }
    block(x, z, 11, 11, cap * 11 + 1);
    if (!gate) block(x * 0.77, z * 0.77, 11, 12, 12);
  }
}

function petra(p: Parts, block: Restrict) {
  const { box, cyl, gem } = p;
  const red = 0xcb704a,
    rose = 0xf1986b,
    light = 0xffbd84,
    shade = 0x703529;
  box(sand, 0, 0.05, 0, 135, 0.44, 150);
  // Rounded sandstone cliffs and a narrow, terraced sandstone Treasury.
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const x = s * (i < 5 ? 39 + i * 6 : 36 + 5 * Math.sin(i)),
        z = i < 5 ? -10 + i * 3 : 23 + (i - 5) * 14;
      const h = 39 + 14 * sin(i * 1.34 + s) + i * 1.42;
      for (let j = 0; j < 13; j++) {
        const r = 15.6 + 2 * sin(j * 0.62 + i) - j * 0.33;
        cyl(
          [0xad543e, 0xbb5b3e, 0xc76949, 0xd57b50][(j + 2 * i) % 4],
          x,
          ((j + 0.5) * h) / 13,
          z,
          r,
          h / 13 + 0.2,
          0.98,
          9,
        );
      }
      block(x, z, 34, 33, h + 2);
    }
  box(red, 0, 26, -11, 62, 52, 16);
  box(0xb36149, 0, 24, -3, 43, 48, 4);
  box(rose, 0, 1, 5, 44, 2, 19);
  for (const x of [-13, 0, 13]) {
    box(shade, x, 9.7, -0.78, x === 0 ? 8 : 4.1, 15, 0.6);
    box(light, x, 17.5, -0.42, x === 0 ? 10 : 5.3, 1, 1);
  }
  for (let i = 0; i < 6; i++) {
    const x = [-19, -12, -6, 6, 12, 19][i];
    for (const base of [2, 27]) {
      const height = base === 2 ? 19 : 12;
      cyl(light, x, base + height * 0.5, 5, 1.16, height, 0.861, 14);
      cyl(rose, x, base + 0.75, 5, 1.65, 1.5, 1, 12);
      cyl(light, x, base + height - 0.5, 5, 1.29, 1.49, 1.36, 12);
      box(rose, x, base + height + 0.5, 5, 3.44, 1, 3.44);
    }
  }
  for (const h of [22, 23.22, 24.58, 26]) box(h === 23.22 ? red : light, 0, h, 3, 43, 1.25, 9);
  for (const s of [-1, 1]) {
    box(light, s * 7.7, 26.4, 7.83, 16.5, 1, 0.93, 0, -s * 0.32);
    box(rose, s * 15, 39.87, 3, 12, 1.51, 8);
    box(light, s * 15, 42, 3, 13, 1, 8, 0, -s * 0.35);
  }
  cyl(light, 0, 39.6, 4, 6.65, 2);
  cyl(rose, 0, 42.74, 4, 6.78, 4.4, 0.21);
  gem(light, 0, 46, 4, 1.71, 2.35, 1.71);
  block(0, -3, 59, 27, 55);
}
function andes({ box, gem, add }: Parts, block: Restrict) {
  // Bands of rock share their edges. Leave a valley between the summit
  // spurs and register each tier separately so the sky above it stays open.
  for (const side of [-1, 1]) {
    const points: number[] = [],
      colours: number[] = [];
    const shade = new T.Color();
    const h = side > 0 ? 79 : 61;
    for (let i = 0; i < 9; i++) {
      const t = i / 9,
        r = 33 * Math.pow(1 - t, 0.62),
        x = side * (42 + 6 * t + 3 * sin(5 * t));
      function pt(j: number, a: number) {
        const angle = ((j % 16) * pi) / 8;
        const f = 1 + 0.09 * cos(angle * 3 + side) + 0.077 * sin(angle * 5 + 4 * a);
        const rad = f * 33 * Math.pow(1 - a, 0.62);
        return [
          side * (42 + 6 * a + 3 * sin(5 * a)) + rad * cos(angle),
          a * h - 1.2 + sin(angle * 3 + side) * sin(pi * a) * 2,
          -44 + rad * sin(angle) * 0.87 + 7 * a,
        ];
      }
      for (let j = 0; j < 16; j++) {
        const a = pt(j, t),
          b = pt(j, t + 1 / 9),
          c = pt(j + 1, t + 1 / 9),
          d = pt(j + 1, t);
        shade
          .setHex(t > 0.63 && j % 4 ? 0x777d5c : j % 5 ? 0x50794f : 0x7b914c)
          .multiplyScalar(1 + 0.12 * sin(j * 2.7 + i * 0.7));
        for (const v of [a, b, c, c, d, a]) {
          points.push(...v);
          colours.push(shade.r, shade.g, shade.b);
        }
      }
      block(x, -44 + 7 * t, r * 2.12, r * 1.95, (t + 1 / 9) * h + 2);
    }
    add(
      "summit" + side,
      () => {
        const geo = new T.BufferGeometry();
        geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
        geo.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
        geo.computeVertexNormals();
        return geo;
      },
      0xffffff,
      0,
      0,
      0,
      1,
      1,
      1,
    );
    for (let j = 0; j < 11; j++)
      gem(j % 2 ? 0x305c42 : 0x437544, side * (42 + 25 * cos(j * 2)), 7, -40 + 22 * sin(j * 2), 5, 11, 5);
  }
  for (let j = 0; j < 9; j++) {
    const w = 119 - j * 8.8,
      d = 86 - 6.7 * j;
    box(0x827256, 0, 1.42 + 2.54 * j, 0, w, 2.92, d);
    box(0x8fb14b, 0, 2.9 + j * 2.54, 0, w, 0.65, d);
    block(0, 0, w, d, 4 + j * 2.54);
    for (let i = 0; i < 4; i++)
      box(0xb9b183, -5, 2.78 + j * 2.54 + i * 0.65, d / 2 - i * 0.86, 4.04, 0.68, 1);
  }
  for (let i = 0; i < 18; i++) {
    const ring = Math.floor(i / 6),
      x = (i % 2 ? 1 : -1) * (11 + ring * 9.3),
      z = (Math.floor((i % 6) / 2) - 1) * 8.75;
    // Use the exact terrace top. Each doorway opens to a small courtyard.
    const h = 3.225 + (8 - ring * 2) * 2.54;
    box(0x8d795c, x, h - 3.18, z, 8.4, 6.38, 8.28);
    for (const sign of [-1, 1]) {
      box(0xab9a7c, x + sign * 3.54, h + 2, z, 0.84, 5, 6);
      box(0x877965, x + sign * 2.53, h + 1.67, z + 2.86, 2.36, 4.36, 0.7);
    }
    box(0x968772, x, h + 1.97, z - 3, 7.7, 4.67, 0.82);
    box(0xb9ad8e, x, h + 4, z + 2.86, 7, 1, 0.81);
    if ((i + 1) % 4 < 2)
      for (const s of [-1, 1]) box(0xa96a39, x + s * 2, h + 5.54, z, 5.17, 0.59, 7.55, 0, -s * 0.51);
    block(x, z, 9, 7, h + 8.7);
  }
}
function itza({ box, cyl, gem }: Parts, block: Restrict) {
  box(0x96ac56, 0, 0.15, 0, 124, 0.4, 124);
  for (let j = 0; j < 9; j++) {
    const w = 75 - j * 6.31;
    box(0xb9a07b, 0, j * 3.88 + 2, 0, w, 4, w);
    box(0xe0c697, 0, j * 3.88 + 3.84, 0, w + 0.62, 0.6, w + 0.62);
    block(0, 0, w, w, j * 3.88 + 5.6);
    for (let i = 0; i < 4; i++) {
      const n = i + j * 4,
        k = 40 - n * 0.88;
      for (const side of [-1, 1]) {
        box(0xcdb18a, 0, n + 0.53, side * k, 11, 1, 1.36);
        box(0xcdb18a, side * k, n + 0.53, 0, 1.36, 1, 11);
      }
    }
  }
  for (const s of [-1, 1])
    for (const a of [-1, 1]) {
      box(sand, a * 5.8, 18, s * 25, 1.5, 1.36, 49, 0, 0, s * 0.84);
      box(sand, s * 25, 18, a * 5.8, 49, 1.36, 1.5, 0, -s * 0.84);
      gem(0xbda683, a * 5.8, 1.42, s * 42, 1.7, 1.58, 3);
    }
  box(0xc8af86, 0, 40, 0, 17, 10, 15);
  for (const s of [-1, 1]) {
    box(0x3b3935, 0, 39, 7.58 * s, 10, 7.92, 0.21);
    box(ink, 8.6 * s, 39, 0, 0.21, 8, 4);
    for (let j = -1; j <= 1; j++) cyl(sand, j * 4.55, 39.5, s * 7.96, 0.66, 9);
  }
  box(0x956846, 0, 44, 0, 18, 1.23, 16);
  box(marble, 0, 45.41, 0, 19, 1.6, 17);
  block(0, 0, 20, 20, 48);
}
function rio(p: Parts, block: Restrict) {
  const { gem, cyl, box, add } = p;
  const stone = 0xd9d7bd;
  for (let i = 0; i < 7; i++) {
    const r = 45 - i * 4.23;
    cyl(i % 2 ? 0x406b47 : 0x577956, 0, 1.08 + i * 2.12, 0, r, 2.31, 1 - 4.15 / r, 14);
    block(0, 0, 2 * r, 2 * r, i * 2.12 + 4);
  }
  cyl(0xa88773, 0, 16, 0, 15, 2.2);
  box(ink, 0, 20, 0, 15, 7, 12);
  box(marble, 0, 23.47, 0, 16, 1, 13);
  cyl(stone, 0, 36, 0, 8.74, 24, 0.66, 16);
  for (let j = -3; j <= 3; j++)
    box(0xc3c1af, 1.45 * j, 36, 6.16 - Math.abs(j) * 0.48, 0.93, 23, 1.29, 0, 0.048 * j, -0.11);
  gem(stone, 0, 48, 0, 10.5, 5.6, 6);
  for (const s of [-1, 1]) {
    add(
      "sleeve",
      () => new T.CylinderGeometry(0.45, 1, 1, 13),
      stone,
      16.65 * s,
      47.25,
      0,
      5.3,
      22,
      5,
      0,
      -s * 1.46,
    );
    box(chalk, s * 28.36, 48.64, 0, 4, 2.74, 3.73, 0, s * 0.12);
    gem(stone, s * 32, 49, 0, 3.26, 1.22, 2.29);
    gem(stone, s * 30.96, 50.14, 0, 1.05, 1.29, 1.09);
    for (let j = 0; j < 4; j++) box(stone, s * (34 + j * 0.12), 48.9, 1.4 - j * 0.83, 2.38, 0.89, 0.72);
    box(0xc1c3ab, s * 13, 45.73, 3.46, 15, 0.64, 0.88, 0, 0.31 * s);
    block(s * 18, 0, 36, 11, 54);
  }
  cyl(stone, 0, 52, 0, 2.4, 5, 1.2, 12);
  gem(0xb3b6a6, 0, 57.4, -0.47, 4.5, 5.54, 4.3);
  gem(stone, 0, 56.6, 1.14, 3.72, 4.57, 3.17);
  for (const s of [-1, 1]) {
    box(0x83867d, s * 1.44, 57, 3.98, 1.33, 0.31, 0.38);
    box(chalk, s * 1.32, 57.48, 4, 1.91, 0.43, 0.45, 0, 0.12 * s);
  }
  gem(stone, 0, 56.57, 4.15, 0.61, 1.12, 0.73);
  block(0, 0, 19, 18, 65);
}
function portfolio(p: Parts, block: Restrict, signs: T.Group) {
  const { box, cyl, gem, add } = p;
  // A hollow version of the cover's CRT, built around the flight corridor.
  for (const s of [-1, 1]) {
    box(chalk, 26 * s, 20, 0, 8, 39, 14);
    box(ink, 22.3 * s, 19.5, 0, 2.7, 26, 15);
    box(turquoise, 21.35 * s, 19.5, 0, 0.42, 25.2, 15.1);
    for (let i = 0; i < 8; i++) box(ink, 26 * s, 23 + i * 1.4, 7.08, 3.12, 0.66, 0.14);
    for (const sign of [-1, 1]) {
      box(0xffdbaa, 28.51 * s, 36, sign * 4.34, 1.68, 5, 3);
    }
    gem(gold, s * 18, 45, 0, 1.32, 1.32, 1.32);
  }
  box(chalk, 0, 4, 0, 59, 7.75, 14);
  box(chalk, 0, 35.84, 0, 59, 7.46, 14);
  for (const y of [8, 32]) {
    box(ink, 0, y, 0, 46, 2.11, 15);
    box(turquoise, 0, y === 8 ? 8.84 : 31.16, 0, 43, 0.51, 15.1);
  }
  for (let i = 0; i < 4; i++) box([coral, gold, turquoise, ink][i], i * 1.69 - 24, 4, 7.1, 1.37, 3, 0.36);
  box(ink, 15, 4, 7.11, 18, 0.9, 0.29);
  gem(turquoise, 2, 4, 7.17, 0.81, 0.81, 0.6);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 14; j++)
      box(j === 0 ? coral : i === 3 ? ink : chalk, (j - 6.5) * 3.36, 1.3, 12 + i * 2.61, 3.12, 2, 2.31);
  for (const z of [-7.25, 7.25]) {
    const face = document.createElement("canvas");
    face.width = 1024;
    face.height = 132;
    const c = face.getContext("2d")!;
    c.fillStyle = "#172e51";
    c.textAlign = "center";
    c.font = "bold 93px Georgia";
    c.fillText("08   /   Akshit Jain", 512, 99, 970);
    const map = new T.CanvasTexture(face);
    map.colorSpace = T.SRGBColorSpace;
    const label = new T.Mesh(
      new T.PlaneGeometry(36, 4.64),
      new T.MeshBasicMaterial({ map, transparent: true }),
    );
    label.position.set(0, 36.4, z);
    label.rotation.y = z < 0 ? pi : 0;
    // Add the two decals to the same local group as the cabinet.
    signs.add(label);
  }
  const x = 41;
  cyl(chalk, x, 24, 0, 5.36, 19, 0.88, 20);
  cyl(coral, x, 39, 0, 4.78, 11, 0.08, 20);
  cyl(ink, x, 13.1, 0, 4, 3, 0.84);
  for (let i = 0; i < 3; i++) cyl(i === 1 ? gold : coral, x, 16 + i, 0, 5.51, 1);
  for (const s of [-1, 1]) box(coral, x + s * 5.64, 17, 0, 4, 12, 1.3, 0, s * 0.35);
  add(
    "porthole",
    () => new T.CylinderGeometry(1, 1, 1, 28),
    ink,
    x,
    27,
    4.85,
    2.96,
    1.2,
    2.96,
    0,
    0,
    pi / 2,
  );
  gem(0x4eafde, x, 27, 5.45, 2.32, 2.38, 0.87);
  cyl(gold, x, 7, 0, 0.17, 10, 21, 16);
  block(0, 0, 61, 15, 41);
  block(x, 0, 19, 13, 46);
  block(0, 16, 50, 12, 4);
}

export function buildWonders(scene: T.Scene, restrict: Restrict) {
  const build: Record<string, typeof portfolio> = {
    taj,
    wall,
    rome,
    petra,
    andes,
    itza,
    rio,
    site: portfolio,
  };
  const glow = new T.MeshLambertMaterial({ emissive: 0xff9f39, emissiveIntensity: 0 });
  wonders.forEach((s, i) => {
    const root = new T.Group();
    root.position.set(s.x, 0, s.z);
    root.name = s.id;
    const p = kit();
    const block: Restrict = (x, z, w, d, h) => restrict(x + s.x, z + s.z, w, d, h);
    const lawn = [0x92b855, 0x94ae5b, 0xa9bc65, 0xe6bb80, 0x72a054, 0x7fac49, 0x72a654, 0x91c475][i];
    if (s.id === "wall") {
      // The pass opens into the valley on both sides of the wall.
      p.box(0xd5b37e, 0, 0.06, 0, 11, 0.2, 164);
      for (const end of [-1, 1]) {
        p.cyl(0xd5b37e, 0, 0.05, end * 82, 9, 0.24, 1, 28);
        for (const side of [-1, 1])
          for (let j = 0; j < 6; j++) {
            const x = side * 10.6,
              z = end * (17 + j * 12.5);
            p.box(0x79543b, x, 1, z, 0.64, 2, 0.64);
            p.box(0x493a34, x, 2, z, 1.09, 0.4, 1.09);
            p.light(x, 2.61, z, 0.93, 1.1, 0.93, 0xf5b564);
            p.box(0x423a30, x, 3.23, z, 1.5, 0.23, 1.5);
            p.cyl(0x55483b, x, 3.52, z, 0.74, 0.55, 0.23, 4);
            block(x, z, 0.95, 0.98, 4.2);
          }
      }
      for (const side of [-1, 1])
        for (let j = 0; j < 38; j++) {
          p.box(0xe9cc98, side * 4.79, 0.19, (j - 18.5) * 4, 1.19, 0.16, 3.94);
        }
    } else {
      p.cyl(lawn, 0, -0.12, 0, 91, 0.32, 1, 54);
      p.cyl(i === 3 ? sand : 0xf1cf97, 0, 0.06, 0, 66, 0.15, 1, 54);
      p.cyl(lawn, 0, 0.13, 0, 61, 0.09, 1, 54);
      if (i !== 3) {
        p.box(0xf5d19b, 0, 0.19, 0, 10, 0.04, 132);
        for (let j = 0; j < 54; j++) {
          const a = (j * pi) / 27,
            x = 70 * sin(a),
            z = 70 * cos(a);
          if (Math.abs(x) < 15 || (i === 4 && z < 0)) continue;
          const size = 3.4 + 0.83 * cos(j * 8);
          p.cyl(0x8a5633, x, 1.64, z, 0.43, 3, 1, 6);
          p.gem(
            j % 6 === 1 ? 0xe9823c : j % 3 ? pine : 0x609438,
            x,
            2.4 + size,
            z,
            i === 2 ? 1.55 : size,
            size * 1.34,
            i === 2 ? 1.55 : size,
            a,
          );
          p.gem(0x86a144, x + 1.7, 1, z + 2, 2, 1, 1.7, a);
          block(x, z, 4, 4, 3 + size * 2.34);
        }
      }
    }
    build[s.id](p, block, root);
    p.finish(root, glow);
    scene.add(root);
  });
  return (night: number) => {
    glow.emissiveIntensity = night * night * 1.25;
  };
}
