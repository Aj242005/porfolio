import * as T from "three";
import { kit, monument } from "./models";
import { plane } from "./world";
import type { Mark } from "./journal";

const tau = Math.PI * 2;
const ivory = 0xfff2d3,
  red = 0xf54621,
  lake = 0x4aebec,
  slate = 0x384665;

// The cover is a miniature, freely rotatable edition of the flight world.
export function island(
  canvas: HTMLCanvasElement,
  reduced: boolean,
  mark: Mark,
  count: number,
  first: number,
  onChange: (i: number) => void,
) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new T.Scene();
  const sun = new T.DirectionalLight(0xffdfb2, 3.37);
  sun.position.set(-78, 91, 28);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -73, right: 73, top: 77, bottom: -73, near: 1, far: 260 });
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.09;
  scene.add(sun, new T.HemisphereLight(0xd3edff, 0xfbb09b, 1.39));
  const camera = new T.OrthographicCamera(-78, 78, 72, -72, 1, 450);
  let seed = 627;
  const rng = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const pick = (a: number[]) => a[Math.floor(rng() * a.length)];
  const { box, cyl, gem, finish, add } = kit();
  const addFoam = (x: number, y: number, r: number) =>
    add("mist", () => new T.SphereGeometry(1, 12, 9), 0xe3ffff, x, y, 57, r * 1.4, r, 3.3);
  const rock = [0x865448, 0x9b6553, 0xa96e55, 0xbd8863, 0xd48760, 0xb67950];
  const moss = [0x72ab35, 0xa2c949, 0x4c963d, 0x90be3b];
  const forest = [0x287f56, 0x4c982f, 0x70ab2b, 0x439550, 0x146f59, 0x91b937, 0xe99121, 0xdf6135];
  cyl(0x9cc541, 0, -1.01, 0, 54, 2, 1.01, 80);
  cyl(0x987054, 0, -6, 0, 51, 9, 1.063, 48);
  cyl(0x71434a, 0, -20, 0, 16, 22, 3.19, 40);
  for (let i = 0; i < 88; i++) {
    const a = (tau * i) / 88;
    const x = Math.sin(a),
      z = Math.cos(a),
      r = 52 + rng() * 1.3;
    const h = 6 + rng() * 9;
    cyl(pick(rock), x * r, -h / 2 - 1, z * r, 3.7, h, 1.2, 6);
    const lip = 1.8 + rng() * 0.84;
    if (i > 2 && i < 86) gem(pick(moss), x * r, -1.3, z * r, 5, lip, 4, a);
    gem(pick(rock), x * (r - 8), -12 - rng() * 3, z * (r - 8), 6, 4 + rng() * 7, 7, a);
    if (i > 2 && i < 86 && i % 3 === 0)
      gem(0x377e42, x * (r + 3), -3, z * (r + 3), 1.9, 3 + rng() * 4, 1.8, a);
    if (i % 7 === 0) gem(0x4b9942, x * (r + 4), -5, z * (r + 4), 0.74, 6 + rng() * 4, 0.95, a);
    if (i % 2 === 0) gem(pick(rock), x * (r - 21), -21 - rng() * 3, z * (r - 21), 7, 5 + rng() * 8, 6, a);
  }
  for (let i = 0; i < 26; i++) {
    const a = (tau * i) / 26,
      r = 12 + rng() * 13;
    gem(pick(rock), Math.sin(a) * r, -27, Math.cos(a) * r, 7, 5 + rng() * 7, 7, a);
  }
  // Broken ridges along the back, forest and a winding coastal lane.
  for (let i = 0; i < 12; i++) {
    const x = i * 5 - 29;
    const h = 8 + 12 * rng();
    gem(0x598651, x, h * 0.18, -38 + Math.abs(x) * 0.2, 10, h * 0.69, 10, 0.13 * i);
  }
  function tree(x: number, z: number, s: number, pine = false) {
    const c = pick(forest);
    cyl(0x703e2c, x, 1.46 * s, z, 0.24 * s, 2.92 * s, 0.64, 6);
    if (pine) {
      for (let j = 0; j < 3; j++)
        cyl(
          j === 0 ? 0x136444 : 0x268653,
          x,
          (2.6 + j * 1.46) * s,
          z,
          (1.8 - 0.32 * j) * s,
          3.3 * s,
          0.05,
          7,
        );
    } else {
      gem(c, x, s * 4.3, z, 1.95 * s, (2.14 + rng()) * s, 2.12 * s);
      gem(c, x - 1.02 * s, s * 3.4, z + 0.42 * s, 1.65 * s, 1.89 * s, 1.56 * s);
      gem(c, x + 1.3 * s, s * 3.56, z + 0.24 * s, 1.36 * s, 1.76 * s, 1.44 * s);
    }
    gem(0x618f2e, x, 0.09, z, s * 1.84, 0.25, s * 1.8);
  }
  for (let i = 0; i < 140; i++) {
    const a = i * 2.4,
      r = 45 + rng() * 7,
      x = r * Math.sin(a),
      z = r * Math.cos(a);
    if (z > 27 && x < 34 && x > -26) continue;
    tree(x, z, (0.52 + 1.26 * rng()) * (z > 0 ? 0.8 : 1.18), i % 4 === 0);
  }
  for (let i = 0; i < 340; i++) {
    const a = i * 2.39996,
      r = 27 + rng() * 26,
      x = r * Math.sin(a),
      z = r * Math.cos(a);
    if (z > 25 && x < 30 && x > -29) continue;
    gem(pick(moss), x, 0.4, z, 1.32, 0.72 + rng(), 1.1);
    if (i % 2) gem(pick([0xff5747, ivory, 0xffd141]), x, 1.42, z, 0.43, 0.49, 0.44);
  }
  function house(x: number, z: number, h: number, angle: number) {
    const wall = pick([0xffe3aa, 0xffefe1, 0xf69f75, 0xe5bc7a, 0xffdbb8]);
    const roof = pick([0xb34225, 0xda4921, 0x25496a, 0xdc532b]);
    const put = (c: number, u: number, y: number, v: number, w: number, t: number, d: number, roll = 0) =>
      box(
        c,
        x + Math.cos(angle) * u + Math.sin(angle) * v,
        y,
        z - Math.sin(angle) * u + Math.cos(angle) * v,
        w,
        t,
        d,
        angle,
        roll,
      );
    put(wall, 0, h / 2, 0, 5, h, 5.05);
    put(ivory, 0, h, 0, 5.6, 0.4, 5.6);
    for (const s of [-1, 1]) {
      put(roof, 1.32 * s, h + 0.79, 0, 3.27, 0.4, 5.73, -s * 0.57);
      for (let k = 1.48; k < h; k += 2.55) {
        put(slate, 1.08 * s, k, 2.56, 0.86, 1.42, 0.18);
        put(slate, 2.53 * s, k, 0, 0.18, 1.42, 1.85);
        put(ivory, 1.08 * s, k - 0.69, 2.73, 1.32, 0.22, 0.48);
      }
    }
    put(0xaf5031, 1.38, h + 1.74, -1.6, 0.69, 2.45, 0.73);
    put(ivory, 1.38, h + 3, -1.6, 0.91, 0.34, 0.92);
  }
  for (let i = 0; i < 5; i++) {
    house(16 + i * 5.5, 22 - i * 1.62, 4.4 + 4 * rng(), 0.3);
    house(-38 + 5.6 * i, 20 + 2.1 * i, 4.1 + 2.6 * rng(), -0.36);
    house(-37 + 5.6 * i, -19 - 1.7 * i, 4.1 + 8 * rng(), 0.29);
  }
  for (let i = 0; i < 8; i++) tree(14 + i * 3.4, 29 - i, 0.9 + rng() * 0.4, i % 2 === 0);
  for (let i = 0; i < 9; i++) tree(-15 + 3.7 * i, 4, 0.89 + rng() * 0.42, true);
  // Canal and footbridge. White foam and falls continue below the island.
  box(0xefd29c, 0, 0.14, 39, 15, 0.25, 30);
  box(lake, 0, 0.36, 40, 12.8, 0.22, 31);
  for (let j = 0; j < 43; j++)
    box(0xb9fbec, rng() * 12 - 6, 0.49, 29 + rng() * 24, 0.32 + rng() * 1.55, 0.06, 0.23);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      tree(side * (9.4 + rng() * 1.6), 24 + i * 3.4, 0.62 + rng() * 0.42, i % 3 === 0);
      box(ivory, side * 6.81, 0.52, 28 + i * 3.7, 0.73, 0.82, 3.65);
    }
    box(0xdab277, side * 19, 0.14, 36, 22, 0.27, 5.1);
  }
  for (let i = -11; i <= 11; i++) {
    const y = 0.36 + 2.45 * Math.cos(((i / 11) * tau) / 4);
    box(0xd5532f, i, y, 36, 1.09, 0.65, 5.7, 0, -i * 0.034);
    for (const s of [-1, 1]) {
      box(red, i, y + 1.35, 36 + 2.64 * s, 1.12, 0.22, 0.39, 0, -i * 0.034);
      if (i % 2 === 0) box(0x924221, i, y + 0.64, 36 + 2.64 * s, 0.28, 1.86, 0.36);
      if (Math.abs(i) === 6) box(0xb4552f, i, y / 2, 36 + s * 2, 0.8, y, 0.8);
    }
  }
  const falls = new T.Group();
  scene.add(falls);
  for (let i = 0; i < 25; i++) {
    const h = 21 + 7 * rng(),
      x = (i - 12) * 0.52;
    box(pick([0x42c4da, 0x39bccb, lake, 0x6fe4e1]), x, -h / 2, 56.7, 0.55, h, 2.7);
    gem(0xaffbf0, x, 0.19, 56, 0.59, 0.68, 2.35);
    const foam = 1.6 + rng() * 1.4;
    addFoam(x, -21 - Math.sin(i * 0.97) * 1.53, foam);
  }
  const streak = new T.InstancedMesh(
    new T.BoxGeometry(0.17, 2.52, 0.17),
    new T.MeshBasicMaterial({ color: 0xb8fffa }),
    42,
  );
  falls.add(streak);
  const stamp = new T.Matrix4();
  // Landmarks share their geometry with the full-scale city.
  monument(scene, "paris", -12, -14, 0.72, 0.27);
  monument(scene, "minar", 11, -22, 0.7, 0);
  monument(scene, "pisa", 32, -3, 0.78, -0.34);
  monument(scene, "lotus", -31, 1, 0.335);
  monument(scene, "gate", 0, 16, 0.63, -0.04);
  finish(scene);

  const balloon = new T.Group();
  const envelope = kit();
  envelope.add("balloon", () => new T.SphereGeometry(1, 32, 22), ivory, 0, 0, 0, 4.93, 6.12, 4.93);
  for (let j = 0; j < 14; j++) {
    const a = (j * tau) / 14;
    envelope.add(
      "silk",
      () => new T.SphereGeometry(1, 12, 14),
      j % 2 ? ivory : red,
      Math.sin(a) * 3.7,
      0,
      Math.cos(a) * 3.7,
      1.48,
      5.38,
      1.64,
      a,
    );
    for (let k = 0; k < 4; k++) {
      const r = 3.16 - 0.62 * k;
      envelope.box(
        j % 2 ? ivory : red,
        r * Math.sin(a),
        -3.3 - 1.22 * k,
        r * Math.cos(a),
        r * 0.48,
        2,
        0.68,
        a,
        0,
        0.5,
      );
    }
  }
  envelope.cyl(red, 0, -6.88, 0, 1.43, 0.81);
  for (const s of [-1, 1]) envelope.box(0x643821, s * 0.76, -8, 0, 0.12, 2.5, 0.12);
  envelope.box(0xa86236, 0, -9.46, 0, 2.2, 1.77, 2.2);
  envelope.finish(balloon);
  scene.add(balloon);
  balloon.traverse((o) => {
    o.castShadow = false;
  });
  const glider = plane(mark).group;
  const pivot = new T.Group();
  pivot.add(glider);
  scene.add(pivot);
  glider.rotation.x = -Math.PI / 2;
  pivot.scale.setScalar(11.5);
  const trail = new T.Line(
    new T.BufferGeometry(),
    new T.LineDashedMaterial({
      color: 0x325668,
      dashSize: 1.65,
      gapSize: 1.2,
      transparent: true,
      opacity: 0.71,
    }),
  );
  scene.add(trail);
  const trailPoints = Array.from({ length: 96 }, () => new T.Vector3());
  const target = new T.Vector3(0, 8, 0);
  const sector = tau / count,
    origin = 0.215;
  let selected = first,
    targetAngle: number | null = null;
  let azimuth = origin + first * sector,
    tilt = 0.4,
    spin = 0,
    last = 0,
    frame = 0,
    clock = 0,
    drag = false;
  let width = 0,
    height = 0;
  const resize = () => {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    const unit = Math.max(145 / width, 139 / height);
    camera.left = (-width * unit) / 2;
    camera.right = -camera.left;
    camera.top = (height * unit) / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(1850000 / (width * height))));
    renderer.setSize(width, height, false);
    draw(0);
  };
  function turn(step: number) {
    spin = 0;
    targetAngle = origin + (Math.round(((targetAngle ?? azimuth) - origin) / sector) + step) * sector;
    if (reduced) azimuth = targetAngle;
    draw(0);
  }
  function draw(dt: number) {
    if (targetAngle !== null) {
      azimuth += (targetAngle - azimuth) * (1 - Math.exp(-dt * 8));
      if (Math.abs(targetAngle - azimuth) < 0.001) {
        azimuth = targetAngle;
        targetAngle = null;
      }
    } else if (!drag) {
      azimuth += spin * dt;
      spin *= Math.exp(-dt * 4);
    }
    const sectorIndex = Math.round(((targetAngle ?? azimuth) - origin) / sector);
    const next = ((sectorIndex % count) + count) % count;
    if (next !== selected) {
      selected = next;
      onChange(next);
    }
    const a = azimuth + Math.sin(clock * 0.28) * 0.054;
    camera.position
      .set(Math.sin(a) * Math.cos(tilt), Math.sin(tilt), Math.cos(a) * Math.cos(tilt))
      .multiplyScalar(205)
      .add(target);
    camera.lookAt(target);
    balloon.position.set(46 + Math.cos(clock * 0.16) * 4, 51 + Math.sin(clock * 0.9) * 2, 1);
    balloon.rotation.z = 0.086 * Math.sin(clock * 0.68);
    // A gentle pass above the coast, always in view as the visitor turns the model.
    const offset = Math.sin(clock * 0.42) * 4;
    const place = (p: T.Vector3, x: number, y: number, z: number) =>
      p.set(x, y, z).applyAxisAngle(T.Object3D.DEFAULT_UP, a);
    place(pivot.position, -43 + offset, 53 + 2 * Math.sin(clock * 0.84), 20);
    pivot.rotation.set(0.24, -1.06 + a, -0.17 + 0.1 * Math.sin(clock * 0.72), "YXZ");
    trailPoints.forEach((p, i) => {
      const t = i / (trailPoints.length - 1);
      place(
        p,
        -50 + offset - 23 * t - 6 * Math.sin(t * tau * 1.36),
        50 + 2 * Math.sin(clock * 0.84) - 23 * t - 6.7 * (1 - Math.cos(t * tau * 1.36)),
        24,
      );
    });
    if (!trail.geometry.hasAttribute("position")) trail.geometry.setFromPoints(trailPoints);
    const points = trail.geometry.getAttribute("position");
    trailPoints.forEach((v, i) => points.setXYZ(i, v.x, v.y, v.z));
    points.needsUpdate = true;
    trail.frustumCulled = false;
    if (!trail.geometry.hasAttribute("lineDistance")) trail.computeLineDistances();
    for (let i = 0; i < 42; i++) {
      stamp.makeTranslation(((i * 4.85) % 12) - 6, -1 - ((i * 2.86 + clock * 14) % 19), 58.11);
      streak.setMatrixAt(i, stamp);
    }
    streak.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (document.hidden || canvas.closest(".air")?.querySelector("dialog[open]")) {
      last = now;
      return;
    }
    if (reduced && !drag && Math.abs(spin) < 0.01) return;
    if (!drag && now - last < 1000 / 25) return;
    const dt = Math.min(0.09, (now - last) / 1000);
    last = now;
    if (!reduced) clock += dt;
    draw(dt);
  };
  let px = 0,
    py = 0;
  const down = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    drag = true;
    targetAngle = null;
    spin = 0;
    px = e.clientX;
    py = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    const d = ((e.clientX - px) * 4.6) / width;
    spin = reduced ? 0 : T.MathUtils.clamp(-d * 20, -2.8, 2.8);
    azimuth -= d;
    tilt = T.MathUtils.clamp(tilt + ((e.clientY - py) * 1.5) / height, 0.19, 0.89);
    px = e.clientX;
    py = e.clientY;
  };
  const up = () => {
    drag = false;
    draw(0);
  };
  const key = (e: KeyboardEvent) => {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") return turn(e.key === "ArrowLeft" ? -1 : 1);
    else tilt = T.MathUtils.clamp(tilt + (e.key === "ArrowUp" ? 0.075 : -0.075), 0.19, 0.89);
    draw(0);
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("lostpointercapture", up);
  canvas.addEventListener("keydown", key);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  frame = requestAnimationFrame(tick);
  return {
    turn,
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("lostpointercapture", up);
      canvas.removeEventListener("keydown", key);
      scene.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
        if (o instanceof T.Mesh || o instanceof T.Line) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
