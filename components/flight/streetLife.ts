import * as T from "three";
import { fields } from "./navigation";

// One instanced box batch for moving parts, one for bulbs, one for soft
// ground shadows. Keep animated actors out of the baked architecture pass.
export function streetLife(scene: T.Scene, roads: number[], compact: boolean) {
  const cube = new T.BoxGeometry();
  const boxes = new T.InstancedMesh(cube, new T.MeshLambertMaterial(), 1600);
  const lamps = new T.InstancedMesh(
    cube,
    new T.MeshBasicMaterial(),
    8 * roads.length * 5 + fields.length * 23,
  );
  const blob = document.createElement("canvas");
  blob.width = blob.height = 64;
  const ctx = blob.getContext("2d")!;
  const gradient = ctx.createRadialGradient(32, 32, 8, 32, 32, 32);
  gradient.addColorStop(0, "#20162b99");
  gradient.addColorStop(1, "#20162b00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const shade = new T.InstancedMesh(
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(blob), transparent: true, depthWrite: false }),
    170,
  );
  for (const m of [boxes, lamps, shade]) {
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(m);
  }
  const obj = new T.Object3D(),
    color = new T.Color();
  const palette = [0xe94b23, 0xf9e6c3, 0x33949b, 0xffb923, 0x416299, 0x982847];
  const black = 0x223040,
    cream = 0xffedd2;
  function part(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    ry = 0,
    m: T.InstancedMesh = boxes,
  ) {
    obj.position.set(x, y, z);
    obj.rotation.set(0, ry, rz, "YXZ");
    obj.scale.set(w, h, d);
    obj.updateMatrix();
    m.setMatrixAt(m.count, obj.matrix);
    if (m !== shade) m.setColorAt(m.count, color.setHex(c));
    m.count++;
  }
  function shadow(x: number, y: number, z: number, w: number, d: number) {
    part(0, x, y, z, w, 1, d, 0, 0, shade);
  }
  return (time: number, night: number) => {
    boxes.count = lamps.count = shade.count = 0;
    // Both directions use the left lane. Space vehicles at constant intervals
    // per lane so faster cars never pass through slower ones.
    const cars = compact ? 3 : 5;
    roads.forEach((road, j) => {
      for (const dir of [-1, 1])
        for (let i = 0; i < cars; i++) {
          const x = road + 2.43 * dir,
            z = dir * (((time * (9 + (j % 3)) + (i * 738) / cars + j * 67 + dir * 36 + 738) % 738) - 369);
          const bus = (j + i * 3 + dir) % 6 === 0,
            d = bus ? 6.8 : 3.81,
            w = bus ? 2.43 : 1.88;
          const tint = palette[(j * 5 + i + dir + 6) % 6];
          shadow(x - 0.46, 0.14, z - 0.27, w * 2.17, d * 1.6);
          part(tint, x, 0.84, z, w, 0.92, d);
          part(black, x, 1.51, z - dir * 0.15, w * 0.88, bus ? 1.25 : 0.62, d * (bus ? 0.93 : 0.61));
          part(
            bus ? cream : tint,
            x,
            bus ? 2.23 : 1.85,
            z - dir * 0.15,
            w * 0.89,
            0.16,
            d * (bus ? 0.94 : 0.6),
          );
          for (const k of [-1, 1]) {
            part(black, x, 0.47, z + k * d * 0.32, w + 0.09, 0.62, 0.66);
            part(0xffe6a7, x + k * w * 0.33, 0.94, z + dir * d * 0.5, 0.41, 0.24, 0.09, 0, 0, lamps);
            part(0xff3621, x + k * w * 0.34, 1, z - dir * d * 0.5, 0.29, 0.21, 0.1, 0, 0, lamps);
            if (bus) part(tint, x, 1.59, z + k * 1.14, w * 0.91, 1.27, 0.14);
          }
        }
    });
    // Walkers on the two promenades turn back before the ends of the pools.
    for (let j = 0; j < (compact ? 16 : 32); j++) {
      const phase = 0.052 * time + j * 1.72;
      const x = (j % 2 ? -1 : 1) * (7.39 + (j % 4) * 0.51);
      const z = (j % 4 < 2 ? 42 : 121) + 24 * Math.sin(phase);
      const gait = 0.46 * Math.sin(7 * time + 3 * j) * Math.cos(phase);
      const y = 0.18 + 0.05 * Math.abs(gait);
      shadow(x - 0.35, 0.159, z - 0.15, 1.7, 1.07);
      part(palette[j % 6], x, y + 0.97, z, 0.51, 0.69, 0.38);
      part(j % 3 ? 0xc98057 : 0x8a5236, x, y + 1.5, z, 0.36, 0.39, 0.39);
      part(black, x, y + 1.72, z, 0.38, 0.15, 0.4);
      for (const s of [-1, 1]) {
        part(black, x + 0.132 * s, y + 0.35, z + gait * s * 0.29, 0.18, 0.72, 0.19, gait * s, Math.PI / 2);
        part(
          palette[j % 6],
          x + 0.294 * s,
          y + 0.97,
          z - gait * s * 0.24,
          0.13,
          0.6,
          0.2,
          -gait * s,
          Math.PI / 2,
        );
      }
    }
    for (let j = 0; j < (compact ? 12 : 26); j++) {
      const row = Math.ceil((j % 9) / 2);
      const t = 0.215 * time + Math.floor(j / 9) * 2.2 - row * 0.069;
      const x = 69 * Math.sin(t),
        z = 44 + 82 * Math.cos(t) + (j % 2 ? 1 : -1) * row * 2.45;
      const y = 26 + 3.3 * Math.sin(t * 2 + j * 0.14) + 1.1 * (j % 3);
      const flap = 0.69 * Math.sin(6.1 * time + j * 0.61);
      for (const s of [-1, 1]) {
        const a = flap + 0.18;
        part(
          black,
          x + s * 0.61 * Math.cos(a) * Math.sin(t),
          y + Math.sin(a) * 0.61,
          z + s * 0.61 * Math.cos(a) * Math.cos(t),
          1.28,
          0.092,
          0.34,
          s * a,
          t - Math.PI / 2,
        );
      }
    }
    for (const f of fields) {
      for (let i = -5; i <= 5; i++)
        for (const s of [-1, 1]) {
          const active = (Math.floor(time * 4) + i + 5) % 11 === 0;
          part(
            active ? 0xffef92 : 0xffdbc0,
            f.x + s * 10.25,
            1.195,
            f.z + i * 7.7,
            0.43,
            active ? 0.29 : 0.1,
            0.42,
            0,
            0,
            lamps,
          );
        }
      part(
        0xff351b,
        f.x + 21,
        21.99,
        f.z - 16,
        0.48,
        Math.sin(time * 5 + f.id) > 0.64 ? 0.64 : 0.02,
        0.48,
        0,
        0,
        lamps,
      );
    }
    lamps.material.color.setScalar(0.74 + night * 0.75);
    for (const m of [boxes, lamps, shade]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  };
}
