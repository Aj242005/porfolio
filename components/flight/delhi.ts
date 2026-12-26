import * as T from "three";
import { buildWonders } from "./wonders";
import { across, along, eiffelPass, portal, radius, wonders } from "./atlas";
import { kit, monument } from "./models";
import { destinations } from "./destinations";
import { streetLife, roads, cross } from "./streetLife";
import { breeze, fields, halfStrip, halfWidth, homeId, separation } from "./navigation";

// A shared asphalt texture keeps grain, expansion seams and tyre rubs in
// world space. Mipmaps and anisotropy preserve detail on shallow approaches.
function pavement() {
  const surface = document.createElement("canvas");
  surface.width = 512;
  surface.height = 2048;
  const ctx = surface.getContext("2d")!;
  const image = ctx.createImageData(512, 2048);
  for (let i = 0; i < image.data.length; i += 4) {
    const g = 75 + Math.random() * 25;
    image.data[i] = g - 4;
    image.data[i + 1] = g - 3;
    image.data[i + 2] = g + 4;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  ctx.fillStyle = "#14142538";
  for (let i = 0; i < 2048; i += 180) ctx.fillRect(0, i, 512, 2);
  for (let x = 0; x < 512; x += 128) ctx.fillRect(x, 0, 1.6, 2048);
  for (let i = 0; i < 190; i++) {
    const x = 256 + (i % 2 ? -1 : 1) * (35 + Math.random() * 30);
    const y = Math.random() * 1500 + 200;
    const tint = ctx.createLinearGradient(x, y, x, y + 280);
    tint.addColorStop(0, "#201c2500");
    tint.addColorStop(0.4, "#1816231d");
    tint.addColorStop(1, "#201c2500");
    ctx.fillStyle = tint;
    ctx.fillRect(x, y, 2 + Math.random() * 5, 280);
  }
  const tex = new T.CanvasTexture(surface);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return new T.MeshLambertMaterial({ map: tex });
}

// Paint each storey once. Repeating it in UV space keeps the distant skyline
// detailed on integrated graphics without adding a mesh for each window.
function streets(scene: T.Scene) {
  const tile = document.createElement("canvas");
  tile.width = 512;
  tile.height = 256;
  const lights = tile.cloneNode() as HTMLCanvasElement;
  const ctx = tile.getContext("2d")!,
    glow = lights.getContext("2d")!;
  const plaster = ctx.createLinearGradient(0, 0, 0, 256);
  plaster.addColorStop(0, "#ac9e99");
  plaster.addColorStop(0.14, "#fffefd");
  plaster.addColorStop(1, "#f5edeb");
  ctx.fillStyle = plaster;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = "#907b6940";
  ctx.fillRect(0, 238, 512, 6);
  ctx.fillStyle = "#fffdf5";
  ctx.fillRect(0, 244, 512, 12);
  for (let i = 0; i < 3; i++) {
    const x = 44 + i * 168;
    ctx.fillStyle = "#a19998";
    ctx.fillRect(x - 5, 43, 98, 146);
    ctx.fillStyle = "#fff";
    ctx.fillRect(x - 3, 48, 95, 140);
    const sky = ctx.createLinearGradient(0, 55, 0, 181);
    sky.addColorStop(0, "#343c52");
    sky.addColorStop(0.35, "#7cb4db");
    sky.addColorStop(1, "#444e69");
    ctx.fillStyle = sky;
    for (const offset of [3, 46]) {
      ctx.fillRect(x + offset, 55, 39, 125);
      if (i !== 1) {
        glow.fillStyle = offset === 3 ? "#ffbb62" : "#ffdf93";
        glow.fillRect(x + offset, 55, 39, 125);
      }
    }
    ctx.fillStyle = "#e7e3e5";
    ctx.fillRect(x, 96, 88, 5);
    ctx.fillStyle = "#7863534f";
    ctx.fillRect(x - 12, 195, 106, 9);
    ctx.fillStyle = "#fff";
    ctx.fillRect(x - 10, 183, 109, 12);
  }
  const map = new T.CanvasTexture(tile),
    emissiveMap = new T.CanvasTexture(lights);
  for (const texture of [map, emissiveMap]) {
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
  }
  const material = new T.MeshLambertMaterial({
    map,
    emissiveMap,
    emissive: 0xffc775,
    emissiveIntensity: 0,
  });
  const levels = new Map<number, { matrix: T.Matrix4; color: T.Color }[]>();
  function house(color: number, x: number, z: number, w: number, height: number, d: number, yaw = 0) {
    const storeys = Math.max(1, Math.round(height / 4.1));
    const matrix = new T.Matrix4()
      .makeRotationY(yaw)
      .scale(new T.Vector3(w, height, d))
      .setPosition(x, height / 2, z);
    if (!levels.has(storeys)) levels.set(storeys, []);
    levels.get(storeys)!.push({ matrix, color: new T.Color(color) });
  }
  function finish() {
    for (const [n, buildings] of levels) {
      const geometry = new T.BoxGeometry();
      const uv = geometry.getAttribute("uv");
      for (let i = 0; i < uv.count; i++) {
        if (geometry.getAttribute("normal").getY(i)) uv.setXY(i, 0.02, 0.7);
        else uv.setXY(i, uv.getX(i) * (n >= 5 ? 2 : 1), uv.getY(i) * n);
      }
      const mesh = new T.InstancedMesh(geometry, material, buildings.length);
      buildings.forEach(({ matrix, color }, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
    }
  }
  return { house, finish, material };
}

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
const fieldColors = [0xd84523, 0x27776e, 0xb34658, 0xe29524, 0x365488, 0x277265, 0xba542c, 0xce4523];
// A repeatable diorama. Buildings, foliage, road paint and landmark details are
// grouped by geometry to keep the number of draw calls independent of city size.
export function buildDelhi(scene: T.Scene, compact = false) {
  let seed = 247;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = (palette: number[]) => palette[Math.floor(random() * palette.length)];
  const { box, gem, cyl, finish } = kit(true);
  const blocks = streets(scene);
  const origin = Math.ceil((radius + 140) / 2),
    stride = origin * 2 + 1;
  const heights = new Float32Array(stride * stride);
  function restrict(x: number, z: number, w: number, d: number, h: number) {
    for (let i = Math.floor((x - w / 2) / 2); i <= Math.ceil((x + w / 2) / 2); i++)
      for (let j = Math.floor((z - d / 2) / 2); j <= Math.ceil((z + d / 2) / 2); j++) {
        if (Math.abs(i) > origin || Math.abs(j) > origin) continue;
        const k = i + origin + (j + origin) * stride;
        heights[k] = Math.max(h, heights[k] || 0);
      }
  }
  function floor(x: number, z: number) {
    const i = Math.round(x / 2),
      j = Math.round(z / 2);
    return Math.abs(i) > origin || Math.abs(j) > origin ? 0 : heights[i + origin + (j + origin) * stride];
  }
  function tree(x: number, z: number, s = 1) {
    const size = s * (0.72 + random() * 0.49);
    cyl(0x79492f, x, 1.58 * size, z, 0.35 * size, 3.2 * size, 0.7, 6);
    const shade = pick([
      0x559458, 0x93b74b, 0x6f9d38, 0x307d5d, 0x58873e, 0x95aa49, 0x88ba65, 0x397654, 0xe27d48,
    ]);
    gem(shade, x, 4.3 * size, z, 2.26 * size, (2.2 + random() * 1.45) * size, 2.3 * size, random() * 2);
    if (size > 0.94 || !compact) {
      gem(shade, x + 1.38 * size, 3.39 * size, z + 0.75, 1.49 * size, 1.73 * size, 1.57 * size);
      gem(0x759e49, x - size, 3.51 * size, z - 1.2, 1.6 * size, 1.85 * size, 1.65 * size);
      gem(0x638d42, x, 0.48, z, 1.45, 0.74, 1.24);
    }
    restrict(x, z, 3, 3, 6.8 * size);
  }

  // Central boulevard and the landscaped city grid.
  box(0xb0c578, 0, -0.6, 0, 1600, 1, 1600);
  const north = cross[0],
    south = cross[cross.length - 1],
    east = roads[roads.length - 1];
  for (const x of roads) {
    box(0xeac693, x, -0.048, (north + south) / 2, 14, 0.14, south - north + 14);
    box(0x968684, x, 0.025, (north + south) / 2, 10, 0.044, south - north + 10);
    for (let z = north + 10; z < south - 8; z += 10) {
      if (cross.some((v) => Math.abs(v - z) < 8)) continue;
      box(0xf6dcaf, x, 0.06, z, 0.22, 0.038, 4);
    }
  }
  for (const z of cross) {
    // Split the shoulders between junctions so the lanes remain continuous.
    box(0x968684, 0, 0.081, z, 2 * east + 10, 0.041, 10);
    for (let j = 0; j < roads.length - 1; j++) {
      const l = roads[j],
        r = roads[j + 1];
      box(0xeac693, (l + r) / 2, -0.048, z, r - l - 14, 0.14, 14);
      for (let x = l + 10; x < r - 8; x += 10) box(0xf6dcaf, x, 0.118, z, 4, 0.022, 0.22);
    }
  }
  box(0x9ab65c, 0, 0.008, 82, 61, 0.12, 148);
  box(0xf2ce95, 0, 0.085, 85, 23, 0.065, 145);
  for (const z of [32, 129]) {
    box(0xffebba, 0, 0.154, z, 11, 0.13, 41);
    box(0x55b4b4, 0, 0.235, z, 9, 0.08, 39);
    for (let i = -16; i <= 16; i += 8) {
      cyl(0xb6f1ec, 0, 1.0, z + i, 0.16, 1.5, 0.4, 7);
      gem(0xf3f9e9, 0, 1.75, z + i, 0.39, 0.4, 0.4);
    }
  }
  for (const s of [-1, 1])
    for (let z = 12; z < 159; z += 8) {
      tree(s * 23, z, 1.12);
      box(0x547837, s * 15, 0.77, z, 3, 1.48, 7.93);
      for (let i = 0; i < 6; i++)
        gem(
          pick([0xf67768, 0xffac56, 0xdd4864]),
          s * (14 + random() * 1.8),
          1.56,
          z - 3 + i,
          0.48,
          0.46,
          0.52,
        );
    }

  const gz = 80,
    lx = 79,
    lz = 64,
    qx = -78,
    qz = 48;
  monument(scene, "gate", 0, gz);
  monument(scene, "lotus", lx, lz);
  monument(scene, "minar", qx, qz);
  monument(scene, "paris", -75, 125, 1, 0.29);
  monument(scene, "pisa", 78, 130, 1, -0.34);
  restrict(lx, lz, 46, 46, 36);
  restrict(qx, qz, 14, 14, 63);
  restrict(80, 130, 21, 21, 52);
  for (const side of [-1, 1]) restrict(11.4 * side, gz, 7.4, 13, 40);
  // Lawns, promenades and little reflecting pools at the international stops.
  for (const [x, z] of [
    [-75, 125],
    [78, 130],
  ]) {
    cyl(0xe8d398, x, 0.17, z, 29.4, 0.24, 1, 56);
    cyl(0x88ad51, x, 0.3, z, 27.3, 0.12, 1, 56);
    cyl(0xf8d7a5, x, 0.37, z, x > 0 ? 12 : 20, 0.12, 1, 56);
    for (let k = 0; k < 24; k++) {
      const a = (k * pi) / 12;
      if (k % 6 === 0) box(cream, x + Math.cos(a) * 19, 0.43, z + Math.sin(a) * 19, 23, 0.13, 4, -a);
      else if (x > 0 || Math.min(Math.abs(Math.cos(a + 0.29)), Math.abs(Math.sin(a + 0.29))) > 0.35)
        tree(x + Math.cos(a) * 25, z + Math.sin(a) * 25, 1.1);
    }
  }

  const flags: T.Group[] = [];
  const stripSurface = pavement();
  const stripShape = new T.PlaneGeometry(halfWidth * 2, halfStrip * 2).rotateX(-Math.PI / 2);
  for (const s of [-1, 1])
    for (let z = 16; z <= 152; z += 12) {
      const x = 18.5 * s;
      cyl(0x254343, x, 2.86, z, 0.105, 5.76, 0.72, 8);
      cyl(0x273c38, x, 0.64, z, 0.29, 1.34, 0.71, 8);
      cyl(0xffefb8, x, 5.93, z, 0.34, 0.8, 1.36, 8);
      cyl(navy, x, 6.47, z, 0.59, 0.42, 0.17, 8);
      for (const dir of [-1, 1]) {
        box(0x99663e, x, 0.63, z + dir * 2, 1.14, 0.17, 2.36);
        box(0xae643e, x + 0.48 * s, 1.02, z + dir * 2, 0.18, 0.82, 2.36);
        for (const end of [-1, 1]) box(navy, x, 0.36, z + dir * 2 + end * 0.82, 0.96, 0.59, 0.18);
      }
    }
  for (const f of fields) {
    const { x, z, id } = f;
    const tint = fieldColors[id];
    box(0xb6c469, x, 0.025, z, 56, 0.17, 95);
    box(0xeed6a7, x, 0.13, z, 22, 0.11, halfStrip * 2 + 3);
    const strip = new T.Mesh(stripShape, stripSurface);
    strip.position.set(x, 0.216, z);
    strip.receiveShadow = true;
    scene.add(strip);
    // Airfield landscaping, taxiway shoulders and alternating marker lights.
    for (const s of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        box(i % 2 ? 0x8db346 : 0x95b94c, x + s * 19.52, 0.114, z + i * 9 - 40.5, 16.5, 0.014, 9);
        for (let k = 0; k < 12; k++) {
          const u = x + s * (11.7 + random() * 14),
            v = z + i * 9 - 44 + random() * 8;
          if (s > 0 && v > z - 23 && v < z + 17) continue;
          gem(k % 2 ? 0x73962d : 0xb8cc54, u, 0.21, v, 0.32, 0.18, 0.4);
          if (k % 4 === 0) gem(k % 8 ? 0xffdd53 : white, u, 0.41, v, 0.14, 0.16, 0.14);
        }
      }
      box(gold, x + s * 7.79, 0.244, z, 0.12, 0.022, 81);
    }
    box(0xdabc93, x + 15, 0.115, z, 10, 0.17, 31);
    for (const s of [-1, 1]) {
      box(white, x + 8.8 * s, 0.25, z, 0.21, 0.04, 80);
      for (let i = -5; i <= 5; i++) {
        box(cream, x + s * 10.25, 0.45, z + i * 7.7, 0.44, 0.75, 0.44);
        box(i % 2 ? gold : tint, x + s * 10.25, 0.95, z + i * 7.7, 0.55, 0.4, 0.55);
      }
      for (let i = -4; i <= 4; i++) box(white, x + 1.83 * i, 0.251, z + s * 37, 0.93, 0.05, 5);
      for (let k = 0; k < 2; k++) box(white, x + s * 4, 0.253, z + (-1 + 2 * k) * 26, 2.65, 0.045, 5.9);
      for (let i = -5; i <= 5; i++) {
        if (Math.abs(i) > 2 || s < 0) tree(x + s * (28 + random() * 2), z + i * 8.2, 0.85);
      }
    }
    for (let i = -4; i <= 4; i++) box(cream, x, 0.25, z + i * 7, 0.4, 0.04, 3.3);
    // Small terminal, glazed tower, windsock and boarding canopy.
    box(cream, x + 22, 3.4, z, 11, 6.5, 19);
    box(navy, x + 22, 4.26, z, 11.3, 3.4, 19.1);
    for (let i = -4; i <= 4; i++) box(cream, x + 16.32, 4.31, z + i * 2.24, 0.42, 3.8, 0.21);
    for (let k = -3; k < 4; k++) {
      box(0x42627b, x + 16.29, 4.64, z + k * 2.24 + 1.12, 0.04, 1.98, 1.93);
      box(0x86abc0, x + 16.26, 5.41, z + k * 2.24 + 1.12, 0.03, 0.19, 1.93);
    }
    box(tint, x + 15, 3.1, z, 3.2, 0.22, 18);
    for (const t of [-1, 1]) {
      cyl(white, x + 13.8, 1.54, z + t * 8.66, 0.14, 3);
      for (let i = 0; i < 3; i++) box(i % 2 ? white : gold, x + 13.6, 0.38, z + t * 6 + i, 0.9, 0.5, 0.78);
    }
    box(tint, x + 21, 6.76, z, 15, 0.82, 21);
    box(white, x + 21, 7.23, z, 14, 0.21, 19.9);
    cyl(cream, x + 21, 6.4, z - 16, 2.57, 12.8, 0.79, 8);
    cyl(tint, x + 21, 12.2, z - 16, 2.36, 2.8, 1.65, 8);
    cyl(navy, x + 21, 15, z - 16, 3.72, 3.12, 1.14, 8);
    cyl(tint, x + 21, 16.8, z - 16, 4.54, 0.75, 1, 8);
    cyl(white, x + 21, 17.38, z - 16, 3.51, 0.42, 1, 8);
    for (let j = 0; j < 8; j++) {
      const a = (pi * j) / 4;
      box(white, x + 21 + Math.sin(a) * 3.97, 15, z - 16 + Math.cos(a) * 3.97, 0.17, 3.3, 0.52, a);
    }
    cyl(dark, x + 21, 19.35, z - 16, 0.12, 4);
    gem(gold, x + 21, 21.4, z - 16, 0.55, 0.55, 0.55);
    restrict(x + 21, z - 16, 10, 10, 22);
    restrict(x + 21, z, 15, 20, 10);
    cyl(white, x - 14, 4.8, z - 11, 0.15, 9.6);
    const sock = new T.Group();
    for (let i = 0; i < 5; i++) {
      const strip = new T.Mesh(
        new T.CylinderGeometry(0.81 - i * 0.1, 0.92 - i * 0.1, 1, 10, 1, true),
        new T.MeshLambertMaterial({ color: i % 2 ? cream : vermilion, side: T.DoubleSide }),
      );
      strip.rotation.z = -pi / 2;
      strip.position.x = i;
      sock.add(strip);
    }
    sock.position.set(x - 14, 9.5, z - 11);
    scene.add(sock);
    flags.push(sock);
    const board = document.createElement("canvas");
    board.width = 1024;
    board.height = 176;
    const ctx = board.getContext("2d")!;
    ctx.fillStyle = "#" + tint.toString(16).padStart(6, "0");
    ctx.fillRect(0, 0, 1024, 176);
    ctx.fillStyle = "#fff9e3";
    ctx.font = "bold 86px Georgia";
    ctx.textAlign = "center";
    ctx.fillText(id === homeId ? "Home runway" : "0" + (id + 1) + "   " + f.title, 512, 117, 965);
    const sign = new T.CanvasTexture(board);
    sign.colorSpace = T.SRGBColorSpace;
    const signMesh = new T.Mesh(new T.PlaneGeometry(14, 2.4), new T.MeshBasicMaterial({ map: sign }));
    signMesh.position.set(x + 21, 6.8, z + 10.55);
    signMesh.rotation.y = 0;
    scene.add(signMesh);
  }

  // Leave the entire valley clear, including the flanks beyond the park.
  function valley(x: number, z: number) {
    return Math.abs(x - 270) < 142 && Math.abs(z + 272) < 65;
  }
  function reserved(x: number, z: number) {
    return (
      Math.hypot(x, z) > 324 ||
      valley(x, z) ||
      wonders.some(
        (s) =>
          Math.hypot(x - s.x, z - s.z) < 89 || (Math.abs(x - s.x) < 22 && z > s.z && z < s.z + s.run + 40),
      ) ||
      (x > -115 && x < -30 && z > 84 && z < 258) ||
      fields.some((f) => Math.abs(x - f.x) < 37 && Math.abs(z - f.z) < 53) ||
      (Math.abs(x) < 36 && z > -146 && z < 288) ||
      separation({ x, z }, { x: lx, z: lz }) < 47 ||
      separation({ x, z }, { x: qx, z: qz }) < 27 ||
      Math.hypot(x + 75, z - 125) < 38 ||
      Math.hypot(x - 78, z - 130) < 38 ||
      (z > north - 16 && z < south + 16 && roads.some((i) => Math.abs(i - x) < 14)) ||
      (Math.abs(x) < east + 16 && cross.some((i) => Math.abs(i - z) < 14))
    );
  }
  for (let i = -19; i <= 19; i++)
    for (let j = -19; j <= 19; j++) {
      const x = i * 18,
        z = j * 18;
      if (reserved(x, z)) continue;
      if (compact && (Math.abs(x) > 245 || Math.abs(z) > 265)) {
        const h = 8 + random() * 10;
        blocks.house(pick([0xe6aa84, 0xe59b74, cream]), x, z, 12, h, 12);
        restrict(x, z, 14, 14, h + 2);
        continue;
      }
      if (random() < 0.36) {
        for (let k = 0; k < 5; k++) tree(x + random() * 11 - 5, z + random() * 11 - 5);
        continue;
      }
      const w = 9 + random() * 5,
        d = 10 + random() * 4,
        h = 4 + random() * 12;
      const paint = pick([
        0xf9dcad, 0xf6bb8b, 0xe88b65, 0xd07d54, 0xf5c5b4, 0xffebc8, 0x80abb2, 0xe3a057, 0xe68b66,
      ]);
      blocks.house(paint, x, z, w, h, d);
      box(cream, x, h, z, w + 0.75, 0.61, d + 0.78);
      box(paint, x, h + 0.21, z, w - 0.92, 0.48, d - 0.92);
      if (random() < 0.65) {
        box(white, x - 1.86, h + 1.26, z + 1.45, 4.88, 2.31, 4.91);
        cyl(pick([navy, 0x739aaa, 0x48555b]), x + 2.27, h + 1.55, z - 1.21, 1.38, 2.48, 1, 10);
      }
      for (const s of [-1, 1]) {
        if ((i + 2 * j) % 3 === 0 && h > 8) {
          box(cream, x, 4.2, z + s * d * 0.51, w * 0.91, 0.24, 1.5);
          box(navy, x, 4.97, z + s * (d * 0.51 + 0.7), w * 0.88, 0.13, 0.17);
          for (const part of [-1, 0, 1])
            box(navy, x + w * 0.43 * part, 4.53, z + s * (d * 0.51 + 0.7), 0.11, 1, 0.11);
        }
        if (random() < 0.6) tree(x + 7.5 * s, z - 6, 0.92);
      }
      restrict(x, z, w + 2, d + 2, h + 5);
    }
  for (let i = 0; i < 650; i++) {
    const a = i * 2.4,
      r = radius + 95 + random() * 163,
      h = 9 + random() * 37;
    blocks.house(
      pick([0xcfa681, 0xb48e72, 0xc77a64, 0xfac68d]),
      Math.cos(a) * r,
      Math.sin(a) * r,
      22,
      h,
      24,
      a,
    );
  }
  for (const i of roads)
    for (let j = north + 14; j < south - 10; j += 13) {
      if (
        wonders.every((s) => Math.hypot(i - s.x, j - s.z) > 91) &&
        cross.every((v) => Math.abs(j - v) > 10) &&
        !fields.some((f) => Math.abs(i - f.x) < 32 && Math.abs(j - f.z) < 56)
      )
        if (Math.abs(i) > 40 || i < 0 || Math.abs(j - 64) > 48) tree(i + 8.4, j, 0.77);
    }

  // A park belt between the eight districts, with the flight paths left clear.
  for (let i = 0; i < 680; i++) {
    const a = i * 2.4,
      r = 312 + random() * 237,
      x = r * Math.cos(a),
      z = r * Math.sin(a);
    if (
      wonders.some(
        (s) => Math.hypot(x - s.x, z - s.z) < 100 || (Math.abs(x - s.x) < 53 && Math.abs(z - s.z) < 199),
      ) ||
      valley(x, z)
    )
      continue;
    if (r > 485) {
      const h = random() * 31 + 8;
      gem(pick([0x739c48, 0x629055, 0x91ae5d]), x, -5, z, 36, h, 39, a);
      restrict(x, z, 53, 54, h - 3);
    } else tree(x, z, 0.93 + random() * 0.65);
  }
  // Use one shadow pass for the static architectural model.
  finish(scene);
  blocks.finish();
  const illuminate = buildWonders(scene, restrict);
  const exhibits = destinations(scene, restrict);
  const streetsInMotion = streetLife(scene, compact);
  function animate(time: number, night: number, weather: number) {
    blocks.material.emissiveIntensity = night * night * 1.22;
    flags.forEach((f, i) => {
      const wind = breeze(f.position.x, f.position.z, 19, weather);
      f.rotation.y = Math.atan2(-wind.z, wind.x);
      f.rotation.z =
        -0.42 + Math.min(0.29, Math.hypot(wind.x, wind.z) * 0.14) + 0.057 * Math.sin(time * 5 + i);
    });
    illuminate(night);
    exhibits(time);
    streetsInMotion(time, night);
  }
  return {
    animate,
    floor: (x: number, z: number, alt: number) => {
      const gap = portal(x, z, alt);
      if (gap) return gap.base;
      if (Math.abs(z - gz) < 8 && Math.abs(x) < 16) return 40;
      const edge = Math.max(Math.abs(across(eiffelPass, x, z)), Math.abs(along(eiffelPass, x, z)));
      if (edge < 7) return 98;
      if (edge < 13) return 42;
      if (edge < 19) return 22;
      return floor(x, z);
    },
  };
}

// The skydome stays centered on the chase camera. Elevation drives the
// atmospheric gradient, with a low sun on the right on departure.
export function atmosphere(scene: T.Scene) {
  const sky = new T.Mesh(
    new T.SphereGeometry(800, 42, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { night: { value: 0 }, time: { value: 0 }, aurora: { value: 0 } },
      vertexShader: `varying vec3 dir;void main(){
      dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `varying vec3 dir;uniform float night,time,aurora;
    void main(){
      vec3 v=normalize(dir);
      float h=smoothstep(-.12,.65,v.y);
      vec3 sky=mix(vec3(1.,.76,.54),vec3(.13,.47,.89),sqrt(h));
      vec3 sun=normalize(vec3(.55,.2,-1.));
      float d=max(dot(v,sun),0.);
      sky+=vec3(.86,.44,.13)*pow(d,14.)+vec3(1.,.8,.53)*pow(d,330.);
      sky=mix(sky,mix(vec3(.29,.156,.22),vec3(.005,.013,.079),sqrt(h)),night);
      // Fixed celestial coordinates keep stars stationary as the plane banks.
      vec2 grid=v.xz/(max(v.y,0.)+.18)*56.;
      float seed=fract(sin(dot(floor(grid),vec2(87.1,91.23)))*4351.2);
      float stars=step(.967,seed)*(1.-smoothstep(.012,.16,length(fract(grid)-.5)));
      sky+=night*smoothstep(.02,.39,v.y)*stars*(.67+.26*sin(time*2.+seed*300.));
      float moon=dot(v,normalize(vec3(-.32,.35,-1.)));
      sky+=night*vec3(.99,.91,.68)*(smoothstep(.9991,.99932,moon)+.19*pow(max(0.,moon),148.));
      if(aurora>.001) {
        float a=atan(v.x,v.z);
        float band=.135+.052*sin(4.*a+time*.33)+.038*cos(9.*a-time*.4);
        float dy=v.y-band;
        float glow=exp(-abs(dy)*mix(26.,6.,smoothstep(-.05,.04,dy)));
        sky+=aurora*glow*(.62+.21*cos(61.*a+time)+.12*sin(109.*a-time))*mix(vec3(.03,.83,.51),vec3(.32,.16,.91),smoothstep(0.,.23,dy));
      }
      sky+=(1.-night)*vec3(1.,.88,.72)*smoothstep(.9988,.9991,d);
      gl_FragColor=vec4(sky,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  sky.renderOrder = -2;
  scene.add(sky);
  const light = new T.DirectionalLight(0xffe1b8, 2.72);
  light.position.set(515, 500, 199);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  Object.assign(light.shadow.camera, {
    left: -555,
    right: 555,
    bottom: -555,
    top: 555,
    near: 1,
    far: 1450,
  });
  light.shadow.bias = -0.00035;
  light.shadow.normalBias = 0.27;
  const fill = new T.HemisphereLight(0xc4dfff, 0xf8c6a7, 1.36);
  scene.add(light, fill);
  const dayFog = new T.Color(0xffdeb8),
    duskFog = new T.Color(0x706c92);
  const fog = new T.FogExp2(dayFog, 0.00254);
  scene.fog = fog;
  const clouds = new T.InstancedMesh(
    new T.SphereGeometry(1, 14, 10),
    new T.MeshLambertMaterial({ color: 0xfff8e9, emissive: 0x756a68, fog: true }),
    23 * 8,
  );
  const cloud = new T.Object3D();
  for (let i = 0; i < 23; i++) {
    const a = i * 2.4;
    for (let k = 0; k < 8; k++) {
      const l = (k - 3.5) * 16,
        h = 13 + 9 * Math.cos((k - 4) * 0.66) + 7 * Math.sin(k * 1.72 + i * 12.5);
      cloud.position.set(
        510 * Math.sin(a) + l * Math.cos(a),
        82 + (i % 7) * 24 + h * 0.46,
        510 * Math.cos(a) - l * Math.sin(a),
      );
      cloud.scale.set(20 + Math.sin(i + k) * 4, Math.max(h, 6), 19);
      cloud.rotation.set(0, a, 0);
      cloud.updateMatrix();
      clouds.setMatrixAt(i * 8 + k, cloud.matrix);
    }
  }
  scene.add(clouds);
  const sunset = new T.Color(0xff9872);
  const noon = new T.Color(0xffe1b8);
  return (pos: T.Vector3, night: number, t: number, secret: boolean) => {
    sky.position.copy(pos);
    sky.material.uniforms.night.value = night;
    sky.material.uniforms.time.value = t;
    sky.material.uniforms.aurora.value = secret ? night : 0;
    fill.intensity = 1.36 - night * 0.32;
    light.color.copy(noon).lerp(sunset, night * 0.7);
    light.intensity = (2.65 + 0.115 * Math.cos(t * 0.21 + pos.x * 0.012)) * (1 - night * 0.53);
    fog.color.copy(dayFog).lerp(duskFog, night);
    clouds.rotation.y = t * 0.004;
    clouds.position.x = 8 * Math.sin(t * 0.17);
    clouds.material.emissiveIntensity = 0.84 - night * 0.68;
  };
}
