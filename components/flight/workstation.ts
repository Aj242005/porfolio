import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { STATIONS } from "../stations";
import { train } from "./experiments";
import { drawDisplay } from "./display";
import type { Mark } from "./journal";
import { plane } from "./world";

const ivory = 0xffedca,
  plastic = 0xe5d1af,
  trim = 0xa08f7c,
  dark = 0x242839,
  blue = 0x415d7d,
  orange = 0xfa4820,
  gold = 0xffac20,
  mint = 0x35b6ad;
const { PI, sin, cos } = Math;

function place<O extends T.Object3D>(parent: T.Object3D, object: O, x: number, y: number, z: number) {
  parent.add(object);
  object.position.set(x, y, z);
  return object;
}
function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  return place(parent, new T.Group(), x, y, z);
}
function solid(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  color: number | T.Material,
  x: number,
  y: number,
  z: number,
) {
  const mat =
    typeof color === "number"
      ? new T.MeshPhongMaterial({ color, shininess: 29, specular: 0x17151a })
      : color;
  const m = place(parent, new T.Mesh(geometry, mat), x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function box(
  p: T.Object3D,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.06,
) {
  return solid(p, new RoundedBoxGeometry(w, h, d, r > 0.12 ? 5 : 2, r), color, x, y, z);
}
function disc(p: T.Object3D, color: number, x: number, y: number, z: number, r: number, d: number) {
  const m = solid(p, new T.CylinderGeometry(r, r, d, 48), color, x, y, z);
  m.rotation.x = PI / 2;
  return m;
}
function decal(
  p: T.Object3D,
  canvas: HTMLCanvasElement,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return place(
    p,
    new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    ),
    x,
    y,
    z,
  );
}
function paper(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}
function computer(p: T.Group) {
  // Curved shell, separate front panel and recessed pedestal.
  box(p, trim, 0, -2.46, 0, 5.35, 0.56, 3, 0.16);
  box(p, plastic, 0, -2.61, 0, 5.45, 0.27, 3.1, 0.12);
  box(p, plastic, 0, 0, -0.28, 5.89, 4.93, 3.28, 0.39);
  box(p, trim, 0, 0, 1.14, 5.92, 4.95, 0.29, 0.14);
  box(p, ivory, 0, 0, 1.57, 6.02, 5.02, 0.64, 0.3);
  // A layered lip bevel around the convex CRT.
  box(p, 0xc9b89d, 0, 0.3, 1.762, 5.48, 3.92, 0.5, 0.245);
  box(p, 0x796e64, 0, 0.3, 1.787, 5.27, 3.73, 0.55, 0.27);
  box(p, dark, 0, 0.3, 1.8, 5.14, 3.62, 0.61, 0.3);
  const glass = new T.PlaneGeometry(4.97, 3.41, 56, 40);
  const pos = glass.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i);
    const u = x / 2.485,
      v = y / 1.705;
    pos.setXYZ(i, x * (1 - 0.026 * v ** 4), y * (1 - 0.04 * u ** 6), 0.15 * (1 - u * u) * (1 - v * v));
  }
  const screen = paper(960, 640);
  const map = new T.CanvasTexture(screen);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const tube = place(p, new T.Mesh(glass, new T.MeshBasicMaterial({ map })), 0, 0.3, 2.116);
  tube.userData.action = "open";
  // Enamel initials beside the floppy drive.
  box(p, trim, -2.13, -1.97, 1.885, 1.01, 0.46, 0.08, 0.04);
  box(p, 0xfff0d0, -2.13, -1.97, 1.922, 0.96, 0.42, 0.06, 0.03);
  const badge = paper(300, 120),
    c = badge.getContext("2d")!;
  c.fillStyle = "#27344e";
  c.font = "bold italic 99px Georgia";
  c.fillText("AJ", 16, 96);
  [orange, gold, mint, blue].forEach((col, i) => {
    c.fillStyle = "#" + col.toString(16);
    c.fillRect(175 + i * 22, 23, 20, 74);
  });
  decal(p, badge, -2.13, -1.97, 1.958, 0.91, 0.38);
  box(p, trim, 1.39, -1.91, 1.89, 2.17, 0.22, 0.05, 0.025);
  box(p, dark, 1.39, -1.92, 1.922, 2.05, 0.1, 0.03, 0.012);
  box(p, trim, 2.2, -2.16, 1.91, 0.42, 0.125, 0.08, 0.04);
  box(p, ivory, 2.2, -2.14, 1.96, 0.35, 0.102, 0.064, 0.03);
  disc(p, trim, 0, -1.92, 1.897, 0.098, 0.035);
  const led = disc(p, mint, 0, -1.92, 1.92, 0.067, 0.041);
  if (led.material instanceof T.MeshPhongMaterial) led.material.emissive.setHex(0x17c089);
  for (let i = 0; i < 10; i++) {
    const z = -1.38 + i * 0.176;
    box(p, 0x806e61, 2.944, 1.48, z, 0.031, 1.22, 0.097, 0.014);
    box(p, 0x4c4541, 2.955, 1.52, z, 0.024, 1.15, 0.066, 0.012);
    box(p, trim, 1.87, 2.466, z, 1.21, 0.02, 0.085, 0.01);
  }
  for (let i = 0; i < 5; i++) box(p, 0x807165, 2.947, -1.89 + i * 0.151, -0.34, 0.02, 0.065, 2.11, 0.01);
  return (index: number) => {
    drawDisplay(screen, index);
    map.needsUpdate = true;
  };
}

function keyboard(parent: T.Group) {
  const keys = group(parent, 0, -2.61, 3.42);
  keys.rotation.x = 0.18;
  box(keys, trim, 0, -0.13, 0, 5.96, 0.34, 2.29, 0.15);
  box(keys, ivory, 0, -0.03, 0, 5.97, 0.35, 2.28, 0.14);
  box(keys, 0x665c56, 0, 0.13, 0, 5.69, 0.068, 2.01, 0.033);
  const letters = paper(1420, 500),
    ctx = letters.getContext("2d")!;
  ctx.font = "bold 39px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const rows = [
    ["esc", ..."1234567890-=", "del"],
    ["tab", ..."QWERTYUIOP[]", "\\"],
    ["caps", ..."ASDFGHJKL;'", "↵"],
    ["shift", ..."ZXCVBNM,./", "↑", "fn"],
    ["ctrl", "alt", "cmd", " ", "cmd", "←", "↓", "→"],
  ];
  const caps = new Map<number, T.Matrix4[]>();
  const unit = new T.Matrix4();
  rows.forEach((row, i) => {
    let start = -2.8;
    row.forEach((letter, j) => {
      const span = letter === " " ? 7 : row.length === 13 && (j === 0 || j === 12) ? 1.5 : 1;
      const x = start + 0.2 * span,
        z = (i - 2) * 0.386;
      start += span * 0.4;
      const color =
        letter === "esc" || letter === "↵"
          ? orange
          : letter === " "
            ? ivory
            : letter.length > 1 || i === 4 || letter === "↑"
              ? blue
              : i === 0
                ? plastic
                : ivory;
      const list = caps.get(color) ?? [];
      list.push(
        unit
          .makeScale(span * 0.4 - 0.037, 0.225, 0.346)
          .setPosition(x, 0.254, z)
          .clone(),
      );
      caps.set(color, list);
      ctx.fillStyle = color === ivory || color === plastic ? "#413d3b" : "#fff5d4";
      ctx.fillText(letter, 710 + 250 * x, 250 + 250 * z, span * 77);
    });
  });
  // Keep the keycaps instanced and print all legends in one transparent layer.
  for (const [color, matrices] of caps) {
    const inst = place(
      keys,
      new T.InstancedMesh(
        new RoundedBoxGeometry(1, 1, 1, 2, 0.19),
        new T.MeshPhongMaterial({ color }),
        matrices.length,
      ),
      0,
      0,
      0,
    );
    matrices.forEach((matrix, i) => inst.setMatrixAt(i, matrix));
    inst.castShadow = inst.receiveShadow = true;
  }
  decal(keys, letters, 0, 0.37, 0, 5.68, 2).rotation.x = -PI / 2;
  const path = [
    [2.84, -2.82, 3.34],
    [3.52, -2.82, 3.25],
    [3.88, -2.37, 2.73],
    [3.93, -2.15, 1.87],
    [3.7, -1.9, 1.13],
    [2.95, -1.82, 0.92],
  ];
  const cord = new T.CatmullRomCurve3(path.map(([x, y, z]) => new T.Vector3(x, y, z)));
  solid(parent, new T.TubeGeometry(cord, 45, 0.069, 10, false), blue, 0, 0, 0);
  box(parent, dark, 3.04, -1.82, 0.92, 0.24, 0.24, 0.24, 0.055);
  return keys;
}

function rocket(parent: T.Object3D) {
  const body = group(parent);
  body.userData.action = "dock";
  body.rotation.z = -0.398;
  body.scale.setScalar(0.91);
  function shell(points: number[][], color: number) {
    return solid(
      body,
      new T.LatheGeometry(
        points.map(([x, y]) => new T.Vector2(x, y)),
        56,
      ),
      color,
      0,
      0,
      0,
    );
  }
  shell(
    [
      [0.49, -1.41],
      [0.64, -1.1],
      [0.73, -0.65],
      [0.76, -0.25],
      [0.75, 0.22],
      [0.68, 0.71],
      [0.59, 1.06],
    ],
    ivory,
  );
  shell(
    [
      [0.59, 1.045],
      [0.52, 1.27],
      [0.41, 1.51],
      [0.29, 1.72],
      [0.13, 1.94],
      [0.04, 2.02],
      [0, 2.03],
    ],
    orange,
  );
  shell(
    [
      [0.6, 1.01],
      [0.599, 1.06],
      [0.585, 1.075],
    ],
    0xbb3221,
  );
  shell(
    [
      [0.53, -1.37],
      [0.65, -1.11],
      [0.692, -0.9],
    ],
    orange,
  );
  shell(
    [
      [0.59, -1.65],
      [0.53, -1.42],
      [0.49, -1.29],
    ],
    blue,
  );
  shell(
    [
      [0.59, -1.68],
      [0.6, -1.61],
      [0.576, -1.57],
    ],
    dark,
  );
  for (const sign of [-1, 1]) {
    const fin = new T.Shape();
    fin.moveTo(0.52, -1.21);
    fin.lineTo(0.68, -0.32);
    fin.bezierCurveTo(1.16, -0.7, 1.3, -1.18, 1.24, -1.88);
    fin.quadraticCurveTo(0.92, -1.46, 0.52, -1.37);
    const panel = solid(
      body,
      new T.ExtrudeGeometry(fin, { depth: 0.14, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 5 }),
      orange,
      0,
      0,
      -0.07,
    );
    panel.scale.x = sign;
  }
  const fin = box(body, orange, 0, -1.06, 0.722, 0.19, 1.18, 0.38, 0.093);
  fin.rotation.x = -0.31;
  disc(body, 0x997a5d, 0, 0.219, 0.733, 0.467, 0.14);
  disc(body, ivory, 0, 0.219, 0.8, 0.441, 0.12);
  disc(body, blue, 0, 0.219, 0.862, 0.376, 0.062);
  const window = solid(
    body,
    new T.SphereGeometry(0.331, 40, 20),
    new T.MeshPhongMaterial({ color: 0x237cab, specular: 0xababab, shininess: 55 }),
    0,
    0.219,
    0.89,
  );
  window.scale.z = 0.48;
  solid(body, new T.SphereGeometry(0.085, 18, 10), 0xf6ffff, -0.125, 0.333, 1.025);
  for (let i = 0; i < 8; i++)
    disc(body, trim, 0.405 * sin((i * PI) / 4), 0.219 + 0.405 * cos((i * PI) / 4), 0.87, 0.023, 0.028);
  const flame = group(body, 0, -1.655, 0);
  for (const [r, h, color, z] of [
    [0.455, 1.52, 0xff681b, 0],
    [0.33, 1.08, 0xffc125, 0.19],
    [0.187, 0.84, 0xfff4ac, 0.34],
  ]) {
    const jet = solid(
      flame,
      new T.LatheGeometry(
        [
          new T.Vector2(0, -h),
          new T.Vector2(r * 0.76, -h * 0.47),
          new T.Vector2(r, -h * 0.24),
          new T.Vector2(r * 0.9, 0),
        ],
        32,
      ),
      new T.MeshBasicMaterial({ color }),
      0,
      0,
      z,
    );
    jet.castShadow = false;
  }
  return { body, flame };
}

// Small teaching models around the computer, each with an accessible HTML
// control at the same position in the orthographic view.
function models(scene: T.Scene) {
  const network = group(scene, -0.37, 3.79, 3);
  const clusters = group(scene, -4.69, -1.35, 3);
  clusters.scale.setScalar(0.91);
  const training = group(scene, 4.19, -1.51, 3);
  const spheres = new T.SphereGeometry(1, 24, 16);
  function bead(p: T.Object3D, v: T.Vector3, color: number, r: number) {
    const m = solid(
      p,
      spheres,
      new T.MeshPhongMaterial({ color, shininess: 35, specular: 0x969288 }),
      v.x,
      v.y,
      v.z,
    );
    m.scale.setScalar(r);
    return m;
  }
  const cylinder = new T.CylinderGeometry(1, 1, 1, 9);
  function rod(p: T.Object3D, a: T.Vector3, b: T.Vector3, color: number, r: number) {
    const mid = a.clone().lerp(b, 0.5);
    const m = solid(p, cylinder, color, mid.x, mid.y, mid.z);
    m.scale.set(r, a.distanceTo(b), r);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  }
  const layers = [
    [new T.Vector3(-1, 0.42, 0.05), new T.Vector3(-1, -0.42, 0.05)],
    [new T.Vector3(0, 0.6, -0.18), new T.Vector3(0, -0.6, 0.18)],
    [new T.Vector3(1, 0, 0)],
  ];
  const signals: T.Mesh[] = [];
  layers.forEach((layer, i) =>
    layer.forEach((v) => {
      bead(network, v, [orange, mint, gold][i], i === 2 ? 0.245 : 0.208);
      if (i)
        for (const from of layers[i - 1]) {
          rod(network, from, v, 0x355177, 0.031);
          const pulse = bead(network, v, ivory, 0.061);
          pulse.userData = { from, to: v, layer: i };
          signals.push(pulse);
        }
    }),
  );
  // A wireframe sample space with three clouds of observations.
  for (const a of [-0.56, 0.56])
    for (const b of [-0.56, 0.56]) {
      for (const axis of [0, 1, 2]) {
        const end = new T.Vector3(a, b, b);
        if (axis === 0) end.y = a;
        end.setComponent(axis, 0.56);
        rod(clusters, end, end.clone().setComponent(axis, -0.56), 0x355177, 0.023);
      }
    }
  [
    [-0.27, 0.25, 0.19],
    [0.27, 0.13, -0.19],
    [0.08, -0.285, 0.24],
  ].forEach(([x, y, z], i) => {
    const colour = [0xfe5a2c, 0x159eab, 0xfca411][i];
    for (let j = 0; j < 6; j++) {
      bead(
        clusters,
        new T.Vector3(x + cos(j * 2.4) * 0.17, y + sin(j * 2.4) * 0.17, z + ((j % 3) - 1) * 0.12),
        colour,
        j === 0 ? 0.124 : 0.086,
      );
    }
  });
  // A miniature oscilloscope plotting the actual training loss.
  box(training, 0x377888, 0, 0, 0, 2.04, 1.45, 0.65, 0.19);
  box(training, ivory, 0, 0, 0.24, 2.08, 1.48, 0.33, 0.155);
  box(training, trim, -0.21, 0, 0.404, 1.49, 1.18, 0.113, 0.055);
  box(training, dark, -0.21, 0, 0.439, 1.405, 1.086, 0.11, 0.05);
  const screen = paper(360, 270),
    ctx = screen.getContext("2d")!;
  ctx.fillStyle = "#102d3b";
  ctx.fillRect(0, 0, 360, 270);
  ctx.fillStyle = "#27505b";
  for (let i = 0; i <= 360; i += 36) {
    ctx.fillRect(i, 0, 2, 270);
    ctx.fillRect(0, i, 360, 2);
  }
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#70ffcf";
  ctx.lineJoin = "round";
  const loss = (i: number) => 226 - (190 * train(0.37, i).loss) / train(0.37, 0).loss;
  ctx.beginPath();
  for (let i = 0; i < 17; i++) ctx.lineTo(22 + i * 19.6, loss(i));
  ctx.stroke();
  ctx.fillStyle = "#fdb944";
  ctx.beginPath();
  ctx.arc(336, loss(16), 13, 0, PI * 2);
  ctx.fill();
  decal(training, screen, -0.21, 0, 0.501, 1.32, 1.0);
  for (const y of [0.35, -0.09]) {
    disc(training, trim, 0.737, y, 0.432, 0.18, 0.076);
    disc(training, y > 0 ? orange : blue, 0.737, y, 0.519, 0.155, 0.15);
    box(training, ivory, 0.759, y + 0.055, 0.597, 0.027, 0.112, 0.01, 0.004).rotation.z = -0.39;
  }
  for (let i = 0; i < 3; i++)
    disc(training, i === 0 ? mint : trim, 0.62 + i * 0.12, -0.468, 0.411, 0.044, 0.03);
  for (const obj of [network, clusters, training])
    obj.traverse((m) => {
      m.castShadow = m.receiveShadow = false;
    });
  return (time: number) => {
    network.scale.setScalar(0.92);
    network.rotation.set(0.04, 0.18 * sin(time), -0.128 + 0.066 * sin(time * 1.3));
    network.position.y = 3.79 + 0.08 * sin(time * 1.4);
    signals.forEach((s) => {
      const { from, to, layer } = s.userData;
      const t = ((time * 0.64 + 0.23) % 1) * 2 - layer + 1;
      s.visible = t > 0.1 && t < 0.9;
      s.position.lerpVectors(from, to, t);
    });
    clusters.rotation.set(0.39, 0.3 + 0.29 * sin(time * 0.9), -0.19);
    clusters.position.y = -1.35 + 0.09 * sin(time * 1.15);
    training.rotation.set(0.19, -0.38 + 0.12 * sin(time * 1.4), 0.155 + 0.047 * sin(time));
    training.position.y = -1.51 + 0.097 * sin(time * 1.32);
  };
}

export function workstation(
  canvas: HTMLCanvasElement,
  reduced: boolean,
  mark: Mark,
  first: number,
  onChange: (i: number) => void,
  open: (i: number) => void,
  launch: () => void,
) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-6, 6, 5, -5, 0.1, 100);
  camera.position.z = 24;
  scene.add(new T.HemisphereLight(0xe1f5ff, 0xffbea7, 1.36));
  place(scene, new T.DirectionalLight(0xffe1ab, 2.1), 4, 5, -5);
  const rig = group(scene);
  const sun = place(rig, new T.DirectionalLight(0xffefd7, 2.45), -5, 10, 12);
  sun.target = rig;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 4, far: 28 });
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.012;
  const animateModels = models(scene);
  const paint = computer(rig);
  const board = keyboard(rig);
  rig.userData.action = "open";
  board.userData.action = "keyboard";
  const { body, flame } = rocket(scene);
  const glider = group(scene);
  glider.userData.action = "fly";
  const dart = plane(mark).group;
  glider.add(dart);
  dart.rotation.x = -PI / 2;
  glider.scale.setScalar(0.99);
  const trail = new T.Line(
    new T.BufferGeometry().setFromPoints(
      Array.from({ length: 84 }, (_, i) => {
        const u = i / 83;
        return new T.Vector3(
          -3.44 - 1.51 * u - 0.55 * sin(PI * 2.25 * u),
          3.01 - 2.47 * u - 0.59 * (1 - cos(PI * 2.25 * u)),
          0,
        );
      }),
    ),
    new T.LineDashedMaterial({
      color: 0x335471,
      dashSize: 0.101,
      gapSize: 0.092,
      transparent: true,
      opacity: 0.74,
    }),
  );
  trail.computeLineDistances();
  scene.add(trail);
  // Tiny enamel stars mark the ascent of the docking rocket.
  const stars = [
    [1.94, 3.56, 0.23],
    [1.55, 3.28, 0.097],
  ].map(([x, y, size]) => {
    const shape = new T.Shape();
    shape.moveTo(0, 1);
    for (let i = 0; i < 4; i++)
      shape.quadraticCurveTo(
        0.14 * (sin((i * PI) / 2) + cos((i * PI) / 2)),
        0.14 * (cos((i * PI) / 2) - sin((i * PI) / 2)),
        sin(((i + 1) * PI) / 2),
        cos(((i + 1) * PI) / 2),
      );
    const star = solid(
      scene,
      new T.ExtrudeGeometry(shape, {
        depth: 0.16,
        bevelSize: 0.06,
        bevelThickness: 0.05,
        bevelSegments: 2,
      }),
      gold,
      x,
      y,
      0,
    );
    star.scale.set(size * 0.79, size, size);
    return star;
  });
  for (const o of [body, glider, ...stars])
    o.traverse((m) => {
      m.castShadow = m.receiveShadow = false;
    });
  let selected = first,
    clock = 0,
    last = 0,
    frame = 0,
    drag = false,
    moved = false,
    startX = 0,
    startY = 0,
    swipe = 0;
  let yaw = 0,
    pitch = 0,
    dx = 0,
    dy = 0,
    impulse = 0;
  paint(first);
  function draw() {
    animateModels(clock);
    rig.position.set(-0.39, -0.015 + 0.073 * sin(clock * 1.27), 0);
    rig.rotation.set(0.305 + pitch, -0.365 + yaw + impulse + 0.032 * sin(clock * 0.86), -0.035);
    board.position.y = -2.84 + 0.04 * sin(clock * 1.27 - 0.4);
    body.position.set(4.07 + 0.067 * sin(clock * 1.71), 2.5 + 0.135 * sin(clock * 1.71), -2.8);
    flame.scale.y = 0.98 + 0.072 * sin(clock * 16) + 0.07 * sin(clock * 11);
    glider.position.set(-3.36 + 0.23 * sin(clock * 0.81), 3.43 + 0.13 * sin(clock * 1.62), 2);
    glider.rotation.set(0.29, -1.06, -0.42 + 0.112 * sin(clock * 0.8), "YXZ");
    trail.position.set(0.23 * sin(clock * 0.81), 0.13 * sin(clock * 1.62), 0);
    stars.forEach((s, i) => (s.rotation.z = 0.17 * sin(clock * 2 + i)));
    renderer.render(scene, camera);
  }
  function turn(step: number) {
    selected = (selected + step + STATIONS.length) % STATIONS.length;
    paint(selected);
    if (!reduced) impulse = 0.116 * Math.sign(step);
    onChange(selected);
    draw();
  }
  function resize() {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1;
    const unit = Math.max(11.32 / w, 9.85 / h);
    camera.left = (-w * unit) / 2;
    camera.right = -camera.left;
    camera.top = (h * unit) / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(1700000 / (w * h))));
    renderer.setSize(w, h, false);
    draw();
  }
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    if (document.hidden || canvas.closest(".air")?.querySelector("dialog[open]")) {
      last = now;
      return;
    }
    if (reduced || now - last < (drag ? 16 : 32)) return;
    const dt = Math.min(0.065, (now - last) / 1000);
    last = now;
    clock += dt;
    yaw = T.MathUtils.damp(yaw, dx, 10, dt);
    pitch = T.MathUtils.damp(pitch, dy, 10, dt);
    impulse *= Math.exp(-dt * 6);
    draw();
  }
  const ray = new T.Raycaster(),
    pointer = new T.Vector2();
  function pick(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    pointer.set((2 * (e.clientX - r.left)) / r.width - 1, 1 - (2 * (e.clientY - r.top)) / r.height);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects([rig, body, glider], true)[0];
    let o: T.Object3D | null = hit?.object;
    while (o && !o.userData.action) o = o.parent;
    // The folded edge is too thin to hit reliably on a small touch screen.
    if (
      !o &&
      Math.abs(ray.ray.origin.x - glider.position.x) < 1.15 &&
      Math.abs(ray.ray.origin.y - glider.position.y) < 0.56
    )
      return "fly";
    if (o === board) {
      const { x, z } = board.worldToLocal(hit.point);
      return x < 0 || (z > 0.55 && x > 1.6 && x < 2.0) ? "prev" : "next";
    }
    return o?.userData.action;
  }
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return;
    startX = e.clientX;
    startY = e.clientY;
    swipe = 0;
    drag = true;
    moved = false;
    canvas.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!e.isPrimary) return;
    if (!drag) {
      if (e.pointerType === "mouse") {
        const target = pick(e);
        canvas.style.cursor = target ? "pointer" : "grab";
        dx = pointer.x * 0.134;
        dy = -pointer.y * 0.069;
      }
      return;
    }
    const x = e.clientX - startX,
      y = e.clientY - startY;
    if (Math.hypot(x, y) > 7) moved = true;
    dx = T.MathUtils.clamp((x / canvas.clientWidth) * 1.1, -0.31, 0.3);
    dy = T.MathUtils.clamp((y / canvas.clientHeight) * 0.91, -0.19, 0.32);
    const step = Math.round(-x / Math.max(92, canvas.clientWidth * 0.25));
    if (step !== swipe) {
      turn(step - swipe);
      swipe = step;
    }
  }
  function up(e: PointerEvent) {
    if (!drag || !e.isPrimary) return;
    drag = false;
    dx = dy = 0;
    if (moved || e.type !== "pointerup") return;
    switch (pick(e)) {
      case "open":
        open(selected);
        break;
      case "dock":
        open(STATIONS.findIndex((s) => s.id === "llm-dock"));
        break;
      case "fly":
        launch();
        break;
      case "next":
        turn(1);
        break;
      case "prev":
        turn(-1);
        break;
    }
  }
  function leave() {
    if (!drag) dx = dy = 0;
  }
  function key(e: KeyboardEvent) {
    switch (e.key) {
      case "ArrowLeft":
        turn(-1);
        break;
      case "ArrowRight":
        turn(1);
        break;
      case "Enter":
      case " ":
        open(selected);
        break;
      default:
        return;
    }
    e.preventDefault();
  }
  const events = {
    pointerdown: down,
    pointermove: move,
    pointerup: up,
    lostpointercapture: up,
    pointerleave: leave,
    keydown: key,
  };
  const observer = new ResizeObserver(resize);
  resize();
  observer.observe(canvas);
  const stop = new AbortController();
  for (const [name, fn] of Object.entries(events))
    canvas.addEventListener(name, fn as EventListener, { signal: stop.signal });
  if (!reduced) frame = requestAnimationFrame(tick);
  return {
    turn,
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      stop.abort();
      scene.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
        if (o instanceof T.Mesh || o instanceof T.Line) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      sun.shadow.dispose();
      // Doodle and motion changes reuse this canvas. Undo the screen texture's
      // upload flags before Three creates 3D textures on the next mount.
      const gl = renderer.getContext();
      if (!gl.isContextLost()) {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      }
      renderer.dispose();
    },
  };
}
