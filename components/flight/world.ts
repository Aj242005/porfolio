import * as T from "three";
import { drawMark, type Mark } from "./journal";

const cream = 0xffebc8,
  ink = 0x162e55,
  gold = 0xe99e3c;

export function smooth(t: number) {
  t = T.MathUtils.clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
}

export function stage(canvas: HTMLCanvasElement) {
  const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 5000);
  camera.position.z = 2400;
  const scene = new T.Scene();
  const key = new T.DirectionalLight(0xfff4dc, 2.15);
  key.position.set(4, 6, 5);
  scene.add(key, new T.HemisphereLight(0xfff5ec, 0xffd5c1, 1.65));
  gl.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const box = { w: 1, h: 1 };
  function resize() {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1;
    box.w = w;
    box.h = h;
    gl.setSize(w, h, false);
    Object.assign(camera, { left: 0, right: w, top: h, bottom: 0 });
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  let id = 0;
  function run(update: (dt: number, w: number, h: number) => boolean) {
    let last = performance.now();
    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!document.hidden && update(dt, box.w, box.h)) gl.render(scene, camera);
      id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
  }
  function dispose() {
    cancelAnimationFrame(id);
    observer.disconnect();
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    gl.dispose();
  }
  return { scene, run, dispose };
}

function solid(g: T.Group, shape: T.BufferGeometry, color: number, x: number, y: number, z: number) {
  const obj = new T.Mesh(shape, new T.MeshStandardMaterial({ color, roughness: 0.84 }));
  obj.position.set(x, y, z);
  g.add(obj);
  return obj;
}
function block(
  g: T.Group,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  return solid(g, new T.BoxGeometry(w, h, d), color, x, y, z);
}
function drum(g: T.Group, color: number, x: number, y: number, z: number, r: number, length: number) {
  const m = solid(g, new T.CylinderGeometry(r, r, length, 16), color, x, y, z);
  m.rotation.z = Math.PI / 2;
  return m;
}

export function satellite() {
  const g = new T.Group();
  drum(g, ink, 0, 0, 0, 0.08, 2.66);
  for (const s of [-1, 1]) {
    for (const side of [-1, 1]) {
      const x = s * 0.82,
        y = side * 0.455;
      block(g, gold, x, y, 0, 0.72, 0.84, 0.056);
      block(g, ink, x, y, 0.01, 0.69, 0.8, 0.069);
      for (let i = -2; i <= 2; i++) block(g, 0x7090aa, x, y + i * 0.141, 0.05, 0.69, 0.009, 0.008);
      for (let i = -1; i <= 1; i++) block(g, 0x7090aa, x + i * 0.18, y, 0.05, 0.009, 0.8, 0.008);
    }
    drum(g, cream, s * 0.37, 0, 0.26, 0.235, 0.49);
    for (let i = 0; i < 4; i++) drum(g, 0xd4b593, s * (0.17 + 0.108 * i), 0, 0.26, 0.25, 0.021);
  }
  drum(g, gold, 0, 0, 0.24, 0.34, 0.34);
  drum(g, ink, 0, 0, 0.24, 0.35, 0.15);
  drum(g, gold, -0.66, 0, 0.26, 0.225, 0.18);
  drum(g, ink, -0.765, 0, 0.26, 0.17, 0.042);
  drum(g, 0xfac567, -0.8, 0, 0.26, 0.093, 0.04);
  block(g, cream, 0.02, 0.34, 0.24, 0.05, 0.49, 0.05);
  solid(g, new T.SphereGeometry(0.16, 16, 8), cream, 0.02, 0.58, 0.24);
  return g;
}

// Each side starts as a rectangular half-sheet. The radial cuts coincide with
// creases, so all layers stay joined as the corners, shoulders and keel fold.
const length = 2.24,
  width = 1.04,
  keel = 0.122;
const corner = Math.PI / 4,
  shoulder = corner / 2;
const hinge = (a: number) => new T.Vector3(Math.sin(a), -Math.cos(a), 0);
const axis = [hinge(corner), hinge(shoulder), hinge(keel), hinge(0)];

function stock(mark: Mark) {
  const paper = document.createElement("canvas");
  paper.width = 512;
  paper.height = 1024;
  const c = paper.getContext("2d")!;
  const grain = c.createImageData(512, 1024);
  let seed = 423;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < grain.data.length; i += 4) {
    const shade = (random() + random() - 1) * 13;
    grain.data[i] = 248 + shade;
    grain.data[i + 1] = 247 + shade;
    grain.data[i + 2] = 241 + shade;
    grain.data[i + 3] = 255;
  }
  c.putImageData(grain, 0, 0);
  c.strokeStyle = "rgba(106,95,79,.08)";
  for (let i = 0; i < 4300; i++) {
    const x = random() * 512,
      y = random() * 1024;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + random() * 6 - 3, y + random() * 5);
    c.stroke();
  }
  // Contact shading inside the folded ridge and along the doubled leading edge.
  c.save();
  c.scale(512 / width, 1024 / length);
  for (const [a, d] of [
    [keel, 0.055],
    [shoulder, 0.019],
    [corner, 0.012],
  ]) {
    c.save();
    c.rotate(-a);
    const shade = c.createLinearGradient(-d, 0, d, 0);
    shade.addColorStop(0, "rgba(92,74,69,0)");
    shade.addColorStop(0.44, "rgba(76,61,54,0.32)");
    shade.addColorStop(0.5, "rgba(255,255,255,0.98)");
    shade.addColorStop(0.59, "rgba(113,89,66,0.16)");
    shade.addColorStop(1, "rgba(93,74,49,0)");
    c.fillStyle = shade;
    c.fillRect(-d, 0, 2 * d, 3);
    c.restore();
  }
  c.restore();
  if (mark.length) drawMark(c, mark, 166, 758, 157, 105);
  const map = new T.CanvasTexture(paper);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    roughness: 0.93,
    flatShading: true,
    vertexColors: true,
  });
}

export function plane(mark: Mark) {
  const group = new T.Group();
  const divisions = [
    0,
    keel,
    shoulder,
    Math.atan(width / length),
    corner - keel,
    corner,
    corner + keel,
    3 * shoulder,
    2 * corner - keel,
    2 * corner,
  ];
  const rows = 7;
  const panels = [-1, 1].map((side) => {
    const geom = new T.BufferGeometry();
    const coords: number[] = [],
      uv: number[] = [],
      colors: number[] = [],
      indices: number[] = [];
    const vertices: { x: number; y: number; theta: number; t: number }[] = [];
    for (let edge = 1; edge < divisions.length; edge++) {
      const start = vertices.length;
      const a = divisions[edge - 1],
        b = divisions[edge];
      for (let j = 0; j <= rows; j++) {
        const t = j / rows;
        for (const theta of [a, b]) {
          const r = t * Math.min(width / Math.sin(theta), length / Math.cos(theta));
          const x = Math.sin(theta) * r,
            y = Math.cos(theta) * r;
          vertices.push({ x, y, theta, t });
          coords.push(x * side, 1.2 - y, 0);
          uv.push(x / width, 1 - y / length);
          const tone = (a === 0 ? 0.62 : a >= shoulder ? 0.84 : 1) * (0.96 + t * 0.04);
          colors.push(tone, tone, tone);
        }
        if (j) {
          const k = start + j * 2;
          indices.push(k - 2, k + 1, k);
          if (j > 1) indices.push(k - 2, k - 1, k + 1);
        }
      }
    }
    geom.setAttribute("position", new T.Float32BufferAttribute(coords, 3).setUsage(T.DynamicDrawUsage));
    geom.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geom.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geom.setIndex(indices);
    geom.boundingSphere = new T.Sphere(new T.Vector3(), 3);
    const face = new T.Mesh(geom, stock(side > 0 ? mark : []));
    face.receiveShadow = true;
    group.add(face);
    return { geom, vertices, side, rest: new Float32Array(coords.length) };
  });
  const p = new T.Vector3();
  function fold(t: number) {
    const first = smooth(t * 3.1);
    const second = smooth((t - 0.21) * 3.1);
    const pinch = smooth((t - 0.48) * 2.8);
    const open = smooth((t - 0.62) * 2.64);
    for (const { geom, vertices, side, rest } of panels) {
      const pos = geom.getAttribute("position");
      vertices.forEach(({ x, y, theta }, i) => {
        p.set(x, -y, 0);
        if (theta > corner) p.applyAxisAngle(axis[0], -(Math.PI - 0.014) * first);
        const angle = Math.min(theta, 2 * corner - theta);
        if (angle > shoulder) p.applyAxisAngle(axis[1], -(Math.PI - 0.053) * second);
        if (Math.min(angle, corner - angle) > keel) p.applyAxisAngle(axis[2], -1.333 * open);
        p.applyAxisAngle(axis[3], 1.431 * pinch);
        const span = Math.max(0, p.x);
        // Slight reflex on the trailing edge and a swept, lifted tip.
        const tip = smooth((span - 0.53) / 0.19) * open;
        pos.setXYZ(
          i,
          side * p.x * (1 + 0.31 * open),
          1.2 + p.y + 0.26 * span * open,
          p.z - 0.145 * pinch + 0.024 * tip + 0.024 * open * smooth((-p.y - 2.05) / 0.19),
        );
      });
      pos.needsUpdate = true;
      geom.computeVertexNormals();
      if (t === 1) rest.set(pos.array);
    }
  }
  // Bending is rooted at the centre crease. No stretching or shaking of the nose.
  function flex(load: number, twist: number) {
    for (const { geom, side, rest } of panels) {
      const pos = geom.getAttribute("position");
      for (let i = 0; i < pos.count; i++) {
        const reach = Math.abs(rest[i * 3]);
        const a = reach * (load + side * twist);
        pos.setX(i, rest[i * 3] * Math.cos(a));
        pos.setZ(i, rest[i * 3 + 2] + reach * Math.sin(a));
      }
      pos.needsUpdate = true;
      geom.computeVertexNormals();
    }
  }
  fold(1);
  return { group, fold, flex };
}
