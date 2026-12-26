import * as T from "three";
const pi = Math.PI;
const cream = 0xffedce,
  sandstone = 0xdf8655,
  stone = 0xf4b075,
  dark = 0x914834,
  navy = 0x213658,
  teal = 0x227679,
  gold = 0xffb231,
  white = 0xfff6e4,
  vermilion = 0xe34123;
type Batch = { shape: T.BufferGeometry; matrices: T.Matrix4[]; colors: T.Color[] };

export function kit(spatial = false) {
  const batches = new Map<string, Batch>();
  const transform = new T.Object3D();
  function add(
    key: string,
    geo: () => T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rz = 0,
    rx = 0,
  ) {
    if (spatial && (key === "block" || key === "canopy" || key.startsWith("cyl")) && w < 45 && d < 45)
      key += ":" + Math.floor(x / 118) + ":" + Math.floor(z / 118);
    if (!batches.has(key)) batches.set(key, { shape: geo(), matrices: [], colors: [] });
    const b = batches.get(key)!;
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.set(rx, ry, rz, "YXZ");
    transform.updateMatrix();
    b.matrices.push(transform.matrix.clone());
    b.colors.push(new T.Color(color));
  }
  function box(
    col: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rz = 0,
    rx = 0,
  ) {
    add("block", () => new T.BoxGeometry(), col, x, y, z, w, h, d, ry, rz, rx);
  }
  function cyl(col: number, x: number, y: number, z: number, r: number, h: number, ratio = 1, n = 16) {
    add("cyl" + ratio + "_" + n, () => new T.CylinderGeometry(ratio, 1, 1, n), col, x, y, z, r, h, r);
  }
  function gem(col: number, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) {
    add("canopy", () => new T.DodecahedronGeometry(1), col, x, y, z, w, h, d, yaw);
  }
  function finish(scene: T.Object3D, glow?: T.MeshLambertMaterial) {
    const shared = new T.MeshLambertMaterial({ flatShading: true });
    const petals = new T.MeshLambertMaterial({ side: T.DoubleSide, flatShading: true });
    let terrain: T.MeshLambertMaterial | undefined;
    batches.forEach(({ shape, matrices, colors }, key) => {
      const mesh = new T.InstancedMesh(
        shape,
        shape.hasAttribute("color")
          ? (terrain ??= new T.MeshLambertMaterial({
              vertexColors: true,
              flatShading: true,
              side: T.DoubleSide,
            }))
          : key === "light" && glow
            ? glow
            : shape.type === "BufferGeometry"
              ? petals
              : shared,
        matrices.length,
      );
      matrices.forEach((m, i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, colors[i]);
      });
      mesh.castShadow = true;
      mesh.receiveShadow =
        shape.type === "BoxGeometry" ||
        shape.type === "CylinderGeometry" ||
        shape.type === "BufferGeometry";
      mesh.computeBoundingSphere();
      scene.add(mesh);
    });
  }
  function light(x: number, y: number, z: number, w: number, h: number, d: number, color = 0x41332c) {
    add("light", () => new T.BoxGeometry(), color, x, y, z, w, h, d);
  }
  // Nine-fold Lotus Temple. Each petal has two curved faces and a central seam.
  function lotus() {
    const lx = 0,
      lz = 0;
    cyl(cream, lx, 0.1, lz, 42, 0.5, 1, 54);
    cyl(0x3da7b6, lx, 0.38, lz, 39, 0.24, 1, 54);
    for (let i = 0; i < 6; i++) cyl(i % 2 ? cream : 0xe6ccae, lx, 0.7 + i * 0.48, lz, 26 - i, 0.58, 1, 36);
    for (let layer = 0; layer < 3; layer++) {
      const petal = () => {
        const points: number[] = [],
          faces: number[] = [];
        for (let j = 0; j <= 14; j++) {
          const t = j / 14;
          const r = [
            10 + 7 * Math.sin(t * pi * 0.99) - 6 * t,
            15 + 4 * Math.sin(t * pi * 0.97) + 1.2 * t,
            15 + 14 * t,
          ][layer];
          const height = [31 * t, 26 * t, 12 * Math.sin(t * 2.21) + 2 * t][layer];
          const breadth = (1 - t ** 2.4) * [5.65, 6.8, 7.5][layer];
          for (let k = 0; k <= 6; k++) {
            const f = k / 3 - 1;
            points.push(
              f * breadth,
              height + 3.3 - Math.abs(f) * breadth * 0.33,
              r - f * f * breadth * 0.45,
            );
            const a = j * 7 + k;
            if (j < 14 && k < 6) faces.push(a, a + 1, a + 7, a + 1, a + 8, a + 7);
          }
        }
        const geo = new T.BufferGeometry();
        geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
        geo.setIndex(faces);
        geo.computeVertexNormals();
        return geo;
      };
      for (let i = 0; i < 9; i++) {
        const a = (pi * (2 * i + (layer % 2))) / 9;
        add("petal" + layer, petal, layer === 0 ? 0xfffdf9 : 0xfff9ef, lx, 0, lz, 1, 1, 1, a);
        if (layer === 0) box(cream, lx + Math.sin(a) * 33, 0.53, lz + Math.cos(a) * 33, 3, 0.38, 18, a);
      }
    }
  }
  function minar() {
    // Qutub Minar with alternating sandstone bands and projecting balconies.
    const qx = 0,
      qz = 0;
    cyl(0xdeb180, qx, 0.27, qz, 21, 0.68, 1, 32);
    for (let i = 0; i < 5; i++) {
      const bottom = [0.6, 19, 33, 44, 53][i],
        height = [18.4, 14, 11, 9, 7][i],
        r = 7 - i * 1.14;
      cyl(i === 3 ? cream : 0xc35f39, qx, bottom + height / 2, qz, r, height, 0.84, 24);
      for (let j = 0; j < 5; j++)
        cyl(
          j === 2 ? stone : dark,
          qx,
          bottom + 1.6 + j * 0.16 * height,
          qz,
          r * (1 - j * 0.023),
          0.36,
          1,
          24,
        );
      cyl(stone, qx, bottom + height - 0.25, qz, r * 1.13, 0.94, 1, 24);
      cyl(dark, qx, bottom + height - 0.97, qz, r * 0.93, 0.68, 1.16, 24);
    }
    cyl(gold, qx, 61, qz, 1.68, 2, 0.42);
  }
  return { box, gem, cyl, add, light, finish, lotus, minar };
}

type Kit = ReturnType<typeof kit>;
export type Landmark = "lotus" | "minar" | "paris" | "pisa" | "gate";

export function monument(parent: T.Object3D, name: Landmark, x: number, z: number, scale = 1, yaw = 0) {
  const group = new T.Group();
  group.name = name;
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);
  group.rotation.y = yaw;
  const parts = kit();
  if (name === "gate") indiaGate(parts, group);
  else if (name === "pisa") pisa(parts, group);
  else if (name === "paris") eiffel(parts);
  else parts[name]();
  parts.finish(group);
  parent.add(group);
  return group;
}

// Build the stone above a semicircular opening, leaving the passage hollow.
export function vault(width: number, rise: number, depth: number) {
  // Explicitly skin the two faces, curved soffit and outside of the stone.
  // Unbevelled ExtrudeGeometry in the installed renderer produces only the
  // side strip here, leaving a see-through gap above every arch.
  type Point = [number, number, number];
  const vertices: number[] = [],
    r = width / 2,
    front = depth / 2;
  function quad(a: Point, b: Point, c: Point, d: Point) {
    vertices.push(...a, ...b, ...c, ...c, ...d, ...a);
  }
  const n = 36;
  const arc = (i: number, z: number): Point => [
    -r * Math.cos((pi * i) / n),
    i === n ? 0 : r * Math.sin((pi * i) / n),
    z,
  ];
  for (let i = 0; i < n; i++) {
    const a = arc(i, front),
      b = arc(i + 1, front),
      c = arc(i + 1, -front),
      d = arc(i, -front);
    quad(a, b, [b[0], rise, front], [a[0], rise, front]);
    quad(c, d, [d[0], rise, -front], [c[0], rise, -front]);
    quad(d, c, b, a);
  }
  quad([-r, rise, front], [r, rise, front], [r, rise, -front], [-r, rise, -front]);
  quad([-r, 0, front], [-r, rise, front], [-r, rise, -front], [-r, 0, -front]);
  quad([r, 0, -front], [r, rise, -front], [r, rise, front], [r, 0, front]);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function indiaGate({ box, cyl, add }: Kit, group: T.Group) {
  const sand = 0xe2ab79,
    ridge = 0xf6cf9f,
    shade = 0xb57653,
    base = 0xaf5639;
  for (let i = 0; i < 4; i++)
    cyl(i % 2 ? 0xdc986d : 0xf1c298, 0, 0.14 + i * 0.22, 0, 23 - i * 0.92, 0.24, 1, 64);
  const r = 6.5,
    spring = 19,
    span = 9,
    depth = 12;
  add("front-vault", () => vault(13, 8.5, depth), sand, 0, spring, 0, 1, 1, 1);
  for (const side of [-1, 1]) {
    const x = side * (r + span / 2);
    // Each pier has a smaller transverse arch.
    add("pier-vault", () => vault(5, 9, span), sand, x, 10, 0, 1, 1, 1, pi / 2);
    box(sand, x, 23.25, 0, span, 8.5, depth);
    for (const f of [-1, 1]) {
      box(sand, x, 5.42, f * 4.25, span, 9.16, 3.5);
      for (const [y, w, h, d, c] of [
        [1.3, 10.2, 0.8, 4.56, base],
        [2.45, 9.85, 1.55, 4.2, 0xcc794e],
        [3.38, 9.92, 0.32, 4.32, shade],
        [3.72, 9.64, 0.36, 4.1, ridge],
        [4.35, 9.36, 0.9, 3.82, 0xd69369],
        [4.93, 9.66, 0.26, 4.03, ridge],
        [10, 9.34, 0.28, 3.83, ridge],
        [18.35, 9.52, 0.34, 4.14, shade],
        [18.71, 9.8, 0.4, 4.2, ridge],
      ])
        box(c, x, y, f * 4.25, w, h, d);
      for (let j = 0; j < 18; j++) {
        const y = 5.35 + j * 0.73;
        box(j % 3 === 0 ? 0xeac091 : 0xe7b682, x, y, 6.02 * f, 8.96, 0.712, 0.1);
      }
      for (const sign of [-1, 1]) {
        box(sand, x + sign * 3.77, 11.7, f * 6.1, 1.12, 12.92, 0.26);
        box(ridge, x + sign * 3.22, 11.7, f * 6.16, 0.12, 12.92, 0.2);
      }
      // Relief medallions and carved stone surrounds.
      for (const [size, z, c] of [
        [2.18, 6.1, shade],
        [2.08, 6.24, ridge],
        [1.82, 6.38, sand],
        [1.46, 6.5, 0xd69a66],
      ]) {
        add(
          "roundel",
          () => new T.CylinderGeometry(1, 1, 1, 44),
          c,
          side * 11.6,
          23.1,
          z * f,
          size,
          0.24,
          size,
          0,
          0,
          pi / 2,
        );
      }
      for (let k = 0; k < 24; k++) {
        const a = (k * pi) / 12;
        box(
          ridge,
          side * 11.6 + 1.65 * Math.cos(a),
          23.1 + 1.65 * Math.sin(a),
          6.54 * f,
          0.26,
          0.125,
          0.12,
          0,
          a,
        );
      }
    }
    for (let i = 0; i < 17; i++) {
      const a = (pi * (i + 0.5)) / 17;
      box(ridge, side * 15.58, 10 + 2.84 * Math.sin(a), 2.84 * Math.cos(a), 0.38, 0.51, 0.7, 0, 0, -a);
    }
  }
  for (let i = 0; i < 35; i++) {
    const a = (pi * (i + 0.5)) / 35;
    for (const face of [-1, 1]) {
      for (const [rad, w, d, c] of [
        [6.75, 0.55, 0.4, ridge],
        [7.32, 0.64, 0.28, 0xd99969],
        [7.76, 0.31, 0.47, ridge],
      ])
        box(
          i === 17 ? ridge : c,
          rad * Math.cos(a),
          spring + rad * Math.sin(a),
          face * 6.11,
          w,
          ((rad * pi) / 35) * 0.974,
          d,
          0,
          a,
        );
    }
    box(
      i % 2 ? 0xc98c60 : 0xd79c72,
      6.47 * Math.cos(a),
      spring + 6.47 * Math.sin(a),
      0,
      0.16,
      0.57,
      11.95,
      0,
      a,
    );
  }
  for (const [y, w, h, d, c] of [
    [27.51, 32, 0.39, 12.7, shade],
    [28, 33, 0.63, 13.15, ridge],
    [28.55, 32.1, 0.49, 12.86, sand],
    [29, 33.5, 0.5, 13.7, shade],
    [29.48, 34.1, 0.48, 14.1, ridge],
    [31.45, 29.85, 3.5, 11.6, sand],
    [33.36, 30.55, 0.35, 12.2, ridge],
    [33.85, 29.5, 0.62, 11.84, shade],
    [34.4, 28.7, 0.5, 11.48, sand],
    [35, 21, 0.85, 10.3, 0xd49062],
    [35.6, 18.5, 0.43, 9.76, ridge],
    [36.12, 16, 0.66, 9.15, sand],
  ])
    box(c, 0, y, 0, w, h, d);
  cyl(shade, 0, 36.68, 0, 3.45, 0.52, 1.2, 32);
  cyl(ridge, 0, 37.04, 0, 4.23, 0.24, 1, 32);

  const face = document.createElement("canvas");
  face.width = 1536;
  face.height = 768;
  const ctx = face.getContext("2d")!;
  ctx.fillStyle = "#804624";
  ctx.font = "bold 116px Georgia";
  ctx.textAlign = "center";
  ctx.shadowColor = "#fff1ce";
  ctx.shadowOffsetY = 5;
  ctx.fillText("I N D I A", 768, 125);
  ctx.font = "34px Georgia";
  ctx.fillText("MCMXIV", 300, 115);
  ctx.fillText("MCMXIX", 1236, 115);
  ctx.shadowOffsetY = 2;
  ctx.font = "24px Georgia";
  ctx.fillText("TO THE DEAD OF THE INDIAN ARMIES", 768, 179);
  ctx.fillText("WHO FELL AND ARE HONOURED", 768, 214);
  for (let i = 0; i < 38; i++)
    for (let col = 0; col < 4; col++)
      for (let j = 0; j < 7; j++) {
        ctx.globalAlpha = 0.23 + 0.21 * Math.sin(i * 3.2 + j * 4.53 + col);
        ctx.fillRect(41 + col * 370 + j * 47, 262 + i * 13, 41 - 12 * Math.sin(i + j), 4);
      }
  const map = new T.CanvasTexture(face);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  function relief(x: number, y: number, z: number, w: number, h: number, lower: boolean) {
    const geo = new T.PlaneGeometry(w, h);
    const uv = geo.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setY(i, lower ? uv.getY(i) * 0.69 : 0.69 + uv.getY(i) * 0.31);
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    m.position.set(x, y, z);
    m.rotation.y = z < 0 ? pi : 0;
    group.add(m);
  }
  for (const f of [-1, 1]) {
    relief(0, 31.56, f * 5.82, 20.4, 3.1, false);
    for (const s of [-1, 1]) relief(s * 11, 11.8, 6.09 * f, 6.15, 12.8, true);
  }
}

function pisa({ cyl, add, box }: Kit, group: T.Group) {
  group.rotation.z = -0.083;
  const marble = 0xfff2d7,
    grey = 0xbfa994;
  cyl(grey, 0, 0.41, 0, 10, 1.05, 1, 48);
  cyl(marble, 0, 4.45, 0, 8.2, 8.15, 1, 48);
  cyl(0xd4bba0, 0, 25.2, 0, 6.78, 34, 1, 48);
  cyl(0xc8b09a, 0, 45.35, 0, 5.8, 7.8, 1, 48);
  for (let i = 0; i < 8; i++) {
    const r = i === 7 ? 6.33 : 8.43,
      y = i === 0 ? 1 : 9 + (i - 1) * 5.45,
      h = i === 0 ? 8 : 5.45;
    const count = i === 0 ? 16 : i === 7 ? 14 : 30;
    const width = 2 * r * Math.sin(pi / count);
    for (const [offset, d, c] of [
      [0, 0.5, marble],
      [0.36, 0.24, grey],
      [0.58, 0.26, marble],
    ])
      cyl(c, 0, y + offset, 0, r + 0.63, d, 1, 48);
    const rise = h - 0.64 - width * 0.52;
    for (let j = 0; j < count; j++) {
      const a = (j * pi * 2) / count,
        b = a + pi / count;
      const x = r * Math.sin(a),
        z = r * Math.cos(a);
      cyl(marble, x, y + 0.55 + rise / 2, z, i === 0 ? 0.46 : 0.24, rise, 1, 8);
      box(marble, x, y + rise + 0.48, z, 0.75, 0.34, 0.79, a);
      add(
        "arcade" + count,
        () => vault(width, width * 0.56, 0.73),
        marble,
        r * Math.cos(pi / count) * Math.sin(b),
        y + rise + 0.55,
        r * Math.cos(pi / count) * Math.cos(b),
        1,
        1,
        1,
        b,
      );
      if (i === 0 || i === 7)
        box(
          0x514039,
          (r - 0.19) * Math.sin(b),
          y + h * 0.45,
          (r - 0.19) * Math.cos(b),
          0.78,
          2.55,
          0.39,
          b,
        );
    }
  }
  cyl(marble, 0, 47.35, 0, 7.18, 0.91, 1, 48);
  cyl(grey, 0, 47.94, 0, 6.87, 0.23, 1, 48);
  cyl(marble, 0, 48.47, 0, 6.54, 0.81, 1, 48);
}

function eiffel({ add, box, cyl }: Kit) {
  const iron = 0x61443b,
    copper = 0xa25c3b,
    light = 0xbd7e50;
  const vec = new T.Vector3(),
    rot = new T.Quaternion(),
    euler = new T.Euler();
  function beam(x: number, y: number, z: number, u: number, v: number, w: number, t: number, color = iron) {
    vec.set(u - x, v - y, w - z);
    const length = vec.length();
    rot.setFromUnitVectors(T.Object3D.DEFAULT_UP, vec.normalize());
    euler.setFromQuaternion(rot, "YXZ");
    box(color, (x + u) / 2, (y + v) / 2, (z + w) / 2, t, length, t, euler.y, euler.z, euler.x);
  }
  const levels = [
    [0, 17, 5.2],
    [6, 14, 4.3],
    [12, 11.5, 3.6],
    [18, 9.1, 3.4],
    [24, 7, 2.8],
    [30, 5.55, 2.35],
    [36, 4.35, 2.1],
    [42, 3.43, 1.86],
    [49, 2.82, 1.65],
    [57, 2.25, 1.39],
    [65, 1.84, 1.16],
    [73, 1.51, 0.94],
    [81, 1.15, 0.78],
    [86, 0.9, 0.62],
  ];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      box(0xe5c095, 17 * sx, 0.82, 17 * sz, 7, 1.65, 7);
      for (let i = 1; i < levels.length; i++) {
        const [y, r, d] = levels[i - 1],
          [v, s, e] = levels[i];
        for (const a of [-0.5, 0.5])
          for (const b of [-0.5, 0.5])
            beam(
              sx * (r + a * d),
              y,
              sz * (r + b * d),
              sx * (s + a * e),
              v,
              sz * (s + b * e),
              0.25 + d * 0.13,
              copper,
            );
        for (const a of [-0.5, 0.5]) {
          beam(
            sx * (r + d * a),
            y,
            sz * (r + d / 2),
            sx * (s - e * a),
            v,
            sz * (s + e / 2),
            0.16 + d * 0.07,
          );
          beam(
            sx * (r + d / 2),
            y,
            sz * (r + d * a),
            sx * (s + e / 2),
            v,
            sz * (s - e * a),
            0.16 + d * 0.07,
          );
          if (i > 3) {
            beam(sx * r, y, sz * r, 0, v, sz * s, 0.29);
            beam(sx * r, y, sz * r, sx * s, v, 0, 0.29);
          }
        }
        box(light, sx * s, v, sz * s, e + 0.75, 0.34, e + 0.75);
      }
    }
  for (const s of [-1, 1])
    for (let j = 0; j < 16; j++) {
      const t = (k: number) => pi * (0.12 + (0.76 * k) / 16);
      const x = (k: number) => 14 * Math.cos(t(k)),
        y = (k: number) => 15 * Math.sin(t(k)),
        z = (k: number) => s * (19 - y(k) * 0.44);
      beam(x(j), y(j), z(j), x(j + 1), y(j + 1), z(j + 1), 0.78, copper);
      beam(z(j), y(j), x(j), z(j + 1), y(j + 1), x(j + 1), 0.78, copper);
      beam(x(j), y(j), z(j), x(j), 18, s * 11, 0.27);
      beam(z(j), y(j), x(j), s * 11, 18, x(j), 0.27);
    }
  for (const [y, w] of [
    [18, 24],
    [36, 12.8],
    [84, 5.3],
  ]) {
    box(iron, 0, y, 0, w, 1.6, w);
    box(light, 0, y + 0.93, 0, w + 0.2, 0.42, w + 0.2);
    box(copper, 0, y - 0.87, 0, w + 0.12, 0.37, w + 0.12);
    for (let k = -w / 2 + 0.6; k < w / 2; k += 1.15)
      for (const s of [-1, 1]) {
        box(0xfac97a, k, y, (s * w) / 2, 0.56, 0.65, 0.08);
        box(0xfac97a, (s * w) / 2, y, k, 0.08, 0.65, 0.56);
      }
  }
  cyl(copper, 0, 86.7, 0, 1.85, 3.2, 0.66);
  cyl(iron, 0, 91.8, 0, 0.45, 8.2, 0.38);
  cyl(0xfe5537, 0, 96, 0, 0.37, 0.7);
}
