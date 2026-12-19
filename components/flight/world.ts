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

// Each half uses the same seven paper vertices. The top corners tuck below
// the nose, the center ridge drops, and the outer panels lift into wings.
export function plane(mark: Mark) {
  const group = new T.Group();
  const paper = document.createElement("canvas");
  paper.width = paper.height = 512;
  const c = paper.getContext("2d")!;
  const pixels = c.createImageData(512, 512);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const n = Math.random() * 13;
    pixels.data.set([255 - n, 249 - n, 230 - n, 255], i);
  }
  c.putImageData(pixels, 0, 0);
  const panels = [-1, 1].map((s) => {
    const geom = new T.BufferGeometry();
    geom.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(21), 3));
    geom.setAttribute(
      "uv",
      new T.Float32BufferAttribute([0, 1, 0.21, 0.08, 1, 0, 1, 1, 0.21, 0.49, 0, 0, 0.11, 0.04], 2),
    );
    geom.setIndex([0, 1, 2, 0, 2, 3, 0, 4, 1, 0, 6, 4, 0, 5, 6, 4, 6, 1]);
    if (s === 1) drawMark(c, mark, 169, 329, 171, 105);
    const data = c.getImageData(0, 0, 512, 512);
    const map = new T.DataTexture(new Uint8Array(data.data.buffer), 512, 512);
    map.flipY = true;
    map.colorSpace = T.SRGBColorSpace;
    map.needsUpdate = true;
    map.minFilter = T.LinearFilter;
    map.magFilter = T.LinearFilter;
    const face = new T.Mesh(geom, new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.95 }));
    group.add(face);
    return { geom, s };
  });
  function fold(t: number) {
    const tuck = smooth(t * 2.2),
      spine = smooth((t - 0.28) * 2.2),
      lift = smooth((t - 0.54) * 2.18);
    panels.forEach(({ geom, s }) => {
      const pos = geom.attributes.position;
      pos.setXYZ(0, 0, 0.94, 0);
      pos.setXYZ(1, s * (0.26 - 0.13 * spine), -0.9 + 0.22 * lift, 0.16 * lift);
      pos.setXYZ(2, s * (1.25 - 0.28 * spine), -0.9 + 0.45 * lift, 0.21 * lift);
      pos.setXYZ(
        3,
        s * (1.25 - 1.19 * tuck),
        0.94 - 1.51 * tuck,
        -Math.sin(Math.PI * tuck) * 0.97 - 0.1 * tuck,
      );
      pos.setXYZ(4, s * (0.26 - 0.21 * spine), 0.1, -0.04 * spine);
      pos.setXYZ(5, 0, -0.9, -0.34 * spine);
      pos.setXYZ(6, s * (0.12 - 0.1 * spine), -0.9 + 0.09 * spine, -0.09 * spine);
      pos.needsUpdate = true;
      geom.computeVertexNormals();
    });
  }
  fold(1);
  return { group, fold };
}
