import * as T from "three";
import { Pilot, fields, clamp, homeId, separation, smoothStep, type FlightState } from "./navigation";
import { buildDelhi, atmosphere } from "./delhi";
import { plane } from "./world";
import { type Mark } from "./journal";
import { note, rustle } from "./audio";

export type Controls = {
  pause: boolean;
  evening: boolean;
  reduced: boolean;
  returning: boolean;
  turn: number;
  climb: number;
  boost: boolean;
  brake: boolean;
  gaze: number;
  roll: boolean;
  loop: boolean;
};
export interface Tower {
  publish: (s: FlightState) => void;
  land: (id: number) => void;
  ready: () => void;
  end: () => void;
  failure: () => void;
}

export function fly(
  canvas: HTMLCanvasElement,
  marks: Mark,
  hud: HTMLElement,
  controls: Controls,
  tower: Tower,
) {
  const gl = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(53, 1, 0.25, 1150);
  const context = gl.getContext();
  const debug = context.getExtension("WEBGL_debug_renderer_info");
  const software =
    !!debug && /SwiftShader|llvmpipe|software/i.test(context.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = software ? T.BasicShadowMap : T.PCFShadowMap;
  gl.shadowMap.autoUpdate = false;
  gl.shadowMap.needsUpdate = true;
  let pixelRatio = Math.min(devicePixelRatio, 2);
  const sky = atmosphere(scene);
  const city = buildDelhi(scene, software);
  const player = new Pilot((id) => {
    note(880);
    if (id === homeId) tower.end();
    else tower.land(id);
  });
  const rig = new T.Group(),
    craft = plane(marks);
  const wing = craft.group;
  wing.rotation.x = -Math.PI / 2;
  rig.add(wing);
  scene.add(rig);
  // Soft contact shadow follows the folded outline and turns with the wing.
  const shadow = document.createElement("canvas");
  shadow.width = shadow.height = 256;
  const ctx = shadow.getContext("2d")!;
  ctx.filter = "blur(9px)";
  ctx.fillStyle = "#251521";
  ctx.beginPath();
  ctx.moveTo(128, 18);
  ctx.lineTo(237, 193);
  ctx.lineTo(128, 222);
  ctx.lineTo(19, 193);
  ctx.fill();
  const silhouette = new T.Mesh(
    new T.PlaneGeometry(2.42, 2.42),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shadow),
      transparent: true,
      depthWrite: false,
    }),
  );
  silhouette.rotation.order = "YXZ";
  silhouette.rotation.x = -Math.PI / 2;
  scene.add(silhouette);

  const labels = Array.from(hud.querySelectorAll<HTMLElement>("[data-airport]"));

  const marker = new T.Vector3();
  let w = 1,
    h = 1;
  function resize() {
    w = canvas.clientWidth || 1;
    h = canvas.clientHeight || 1;
    gl.setPixelRatio(Math.min(pixelRatio, Math.sqrt((software ? 545000 : 3300000) / (w * h))));
    gl.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? 67 : 53;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  // Orthographic folding over the desk and perspective flight use the same paper.
  const paperScene = new T.Scene();
  const paperCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  paperCamera.position.z = 10;
  const foldLight = new T.DirectionalLight(0xffecce, 2);
  foldLight.position.set(-2, 3, 4);
  paperScene.add(foldLight, new T.AmbientLight(0xffefda, 1.64));
  let clock = 0,
    fold = controls.reduced ? 1 : 0,
    night = 0;
  let roll = 0,
    loop = 0,
    last = performance.now(),
    frame = 0,
    acc = 0,
    started = false;
  const keys = new Set<string>();
  const down = (e: KeyboardEvent) => {
    if (controls.pause || !started || controls.returning || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (
      [
        "w",
        "s",
        "a",
        "d",
        "arrowleft",
        "arrowright",
        "arrowup",
        "arrowdown",
        "shift",
        " ",
        "q",
        "e",
      ].includes(k)
    ) {
      if (k === " " && e.target instanceof HTMLButtonElement) return;
      keys.add(k);
      e.preventDefault();
      if (player.phase === "parked" && (k === "w" || k === "arrowup" || k === " ")) player.takeoff();
    }
    if (e.repeat) return;
    if (k === "r") controls.roll = true;
    if (k === "l") controls.loop = true;
  };
  const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
  let zoom = 1,
    zoomTarget = 1,
    gaze = 0;
  function wheel(e: WheelEvent) {
    if (controls.pause || !started || e.ctrlKey) return;
    e.preventDefault();
    zoomTarget = clamp(zoomTarget + e.deltaY * 0.001, 0.68, 1.85);
  }
  canvas.addEventListener("wheel", wheel, { passive: false });
  function release() {
    controls.gaze = 0;
    keys.clear();
    controls.turn = 0;
    controls.climb = 0;
    controls.brake = controls.boost = false;
  }
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", release);
  canvas.addEventListener("webglcontextlost", tower.failure);

  function overlay() {
    const arrow = hud.querySelector<HTMLElement>("[data-aircraft]");
    if (!arrow) {
      labels.forEach((label) => (label.hidden = true));
      return;
    }
    arrow.style.left = 50 + player.x / 6.8 + "%";
    arrow.style.top = 50 + player.z / 6.8 + "%";
    arrow.style.transform = "translate(-50%,-50%) rotate(" + (player.heading - Math.PI / 4) + "rad)";
    const candidates: HTMLElement[] = [];
    const order = fields.map((f) => ({ f, d: separation(f, player) })).sort((a, b) => a.d - b.d);
    for (const { f, d } of order) {
      const label = labels[f.id];
      marker.set(f.x, 24, f.z).project(camera);
      const x = ((1 + marker.x) * w) / 2,
        y = ((1 - marker.y) * h) / 2;
      const visible =
        player.phase !== "parked" &&
        player.phase !== "landing" &&
        marker.z < 1 &&
        marker.z > 0 &&
        d > 42 &&
        d < 300 &&
        x > 0 &&
        x < w &&
        y > 0 &&
        y < h * 0.69;
      label.hidden = !visible;
      if (!visible) continue;
      label.style.transform =
        "translate(-50%,-100%) translate(" + Math.round(x) + "px," + Math.round(y) + "px)";
      label.lastElementChild!.textContent = Math.round(d) + " m";
      candidates.push(label);
    }
    if (!candidates.length) return;

    // Measure in one batch to account for responsive controls, type and distance text.
    const panels = hud.parentElement!.querySelectorAll(
      ".radar, .instruments, .sky-toolbar, .exit, .return, .stick, .flight-note, .journal, .audio",
    );
    const occupied = Array.from(panels, (el) => el.getBoundingClientRect()).filter((r) => r.width);
    const boxes = candidates.map((el) => el.getBoundingClientRect());
    let slots = w < 660 ? 2 : 4;
    candidates.forEach((label, i) => {
      const box = boxes[i];
      const clear =
        slots > 0 &&
        box.left >= 8 &&
        box.right <= w - 8 &&
        box.top >= 8 &&
        occupied.every(
          (r) =>
            box.right + 8 < r.left ||
            box.left > r.right + 8 ||
            box.bottom + 15 < r.top ||
            box.top > r.bottom + 15,
        );
      label.hidden = !clear;
      if (clear) {
        occupied.push(box);
        slots--;
      }
    });
  }

  const look = new T.Vector3();
  let qualityFrames = 0,
    slow = 0;
  function render(now: number) {
    frame = requestAnimationFrame(render);
    const elapsed = (now - last) * 0.001;
    if (started && player.phase === "parked" && !controls.returning && elapsed < 1 / 24) return;
    const dt = clamp(elapsed, 0, 0.25);
    last = now;
    if (document.hidden || (controls.pause && !controls.returning)) {
      release();
      return;
    }
    if (controls.returning || !started) {
      if (controls.returning) labels.forEach((label) => (label.hidden = true));
      if (controls.returning) fold = Math.max(0, fold - dt / 1.25);
      else fold = Math.min(1, fold + dt / 1.64);
      paperScene.add(wing);
      paperCamera.left = -w / h;
      paperCamera.right = w / h;
      paperCamera.updateProjectionMatrix();
      const take = smoothStep(clamp((fold - 0.61) / 0.39, 0, 1));
      const sc = Math.min(0.62, (0.51 * w) / h);
      wing.scale.setScalar(sc * (1 - take * 0.85));
      wing.rotation.set(-0.16 - take * 0.78, -0.26 * take, 0.07 - take * 0.35);
      wing.position.set(0.045 + 0.18 * take, -0.23 + 1.48 * take, 0);
      craft.fold(Math.min(1, fold / 0.65));
      gl.render(paperScene, paperCamera);
      if (controls.returning && fold <= 0) {
        tower.end();
        return;
      }
      if (fold < 1 || controls.returning) return;
      rig.add(wing);
      wing.position.set(0, 0, 0);
      wing.rotation.set(-Math.PI / 2, 0, 0);
      started = true;
      tower.publish(player.read());
      tower.ready();
      gl.shadowMap.needsUpdate = true;
    }
    if (!software && ++qualityFrames >= 40) {
      if (slow > 19 && pixelRatio > 0.84) {
        pixelRatio = Math.max(0.84, pixelRatio * 0.84);
        resize();
      }
      qualityFrames = 0;
      slow = 0;
    }
    if (elapsed > 0.055) slow++;
    const key = (...codes: string[]) => (codes.some((c) => keys.has(c)) ? 1 : 0);
    const input = {
      turn: clamp(key("arrowright", "d") - key("arrowleft", "a") + controls.turn, -1, 1),
      climb: clamp(key("arrowup", "w") - key("arrowdown", "s") + controls.climb, -1, 1),
      boost: controls.boost || keys.has("shift"),
      slow: controls.brake || keys.has(" "),
    };
    if (controls.roll || controls.loop) {
      if (player.phase === "cruise" && !controls.reduced) {
        if (controls.roll) roll = 1;
        if (controls.loop) loop = 1;
        rustle();
      }
      controls.roll = controls.loop = false;
    }
    const moving = controls.reduced ? 0 : dt;
    clock += moving;
    for (let left = dt; left > 0; left -= 1 / 60) {
      player.step(Math.min(left, 1 / 60), input, (x, z) => city.floor(x, z, player.alt));
    }
    const ground = player.phase === "parked";
    const glance = controls.gaze || (key("e") - key("q")) * 1.33;
    gaze += (glance - gaze) * (controls.reduced ? 1 : 1 - Math.exp(-dt * 6));
    zoom += (zoomTarget - zoom) * (1 - Math.exp(-dt * 7));
    // Keep the camera on the near side of the arch when the pilot looks around.
    const tunnel =
      player.alt < 20 && Math.abs(player.x) < 10
        ? smoothStep(clamp((Math.abs(player.z - 80) - 14) / 20, 0, 1))
        : 1;
    const viewYaw = player.heading + gaze * tunnel;
    const vx = Math.sin(viewYaw),
      vz = -Math.cos(viewYaw);
    const rise = clamp((player.alt - 1) / 13, 0, 1);
    const distance = (w / h < 1 ? 10.5 : 11.8) * zoom;
    const scale = w / h < 1 ? Math.min(2.18, (4.2 * w) / h) : 2.52;
    const targetY = player.alt + (scale * 0.34 - 0.73) * (1 - rise);
    rig.position.set(player.x, targetY, player.z);
    rig.rotation.set(player.pitch, -player.heading, player.bank, "YXZ");
    wing.scale.setScalar(scale);
    wing.rotation.z = 0;
    wing.rotation.y = roll * Math.PI * 2;
    wing.rotation.x = -Math.PI / 2 + loop * Math.PI * 2;
    wing.position.y = rise * (0.13 * Math.sin(clock * 3) + 2.75 * Math.sin(loop * Math.PI));
    roll = Math.max(0, roll - dt);
    loop = Math.max(0, loop - dt * 0.72);
    silhouette.position.set(player.x - 0.51 * player.alt, 0.31, player.z - 0.32 * player.alt);
    silhouette.rotation.y = -player.heading;
    silhouette.scale.setScalar(scale);
    silhouette.material.opacity = 0.48 * (1 - clamp(player.alt / 25, 0, 1));

    let back = distance + rise * 1.45;
    back = Math.min(back, 11 + tunnel * 14);
    let viewHeight = targetY + (4.02 + rise * 1.8) * zoom;
    if (tunnel < 1) viewHeight = Math.min(viewHeight, 21 + 20 * tunnel);
    // Probe the whole sightline, so a tower cannot slip between camera and plane.
    for (let d = 1; d < back; d += 1) {
      const obstruction = city.floor(player.x - vx * d, player.z - vz * d, player.alt);
      if (obstruction > targetY + ((viewHeight - targetY) * d) / back) {
        back = Math.max(3, d - 1);
        break;
      }
    }
    const cx = player.x - vx * back,
      cz = player.z - vz * back;
    camera.position.set(cx, Math.max(viewHeight, city.floor(cx, cz, player.alt) + 1.05), cz);
    const forward = 8 * zoom;
    look.set(player.x + vx * forward, targetY + (0.97 - rise * 2.1) * zoom, player.z + vz * forward);
    camera.lookAt(look);
    if (!controls.reduced) camera.rotateZ(player.bank * 0.1);
    night += (Number(controls.evening) - night) * (controls.reduced ? 1 : Math.min(1, dt * 2));
    sky(camera.position, night, clock);
    city.animate(clock);
    gl.render(scene, camera);
    acc += dt;
    if (acc > 0.085 || (ground && acc > 0.06)) {
      overlay();
      tower.publish(player.read());
      acc = 0;
    }
  }
  frame = requestAnimationFrame(render);
  return {
    player,
    release,
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("webglcontextlost", tower.failure);
      for (const root of [paperScene, scene])
        root.traverse((o) => {
          if (o instanceof T.InstancedMesh) o.dispose();
          if (o instanceof T.Mesh || o instanceof T.Sprite) {
            o.geometry.dispose();
            o.material.map?.dispose();
            o.material.dispose();
          }
          if (o instanceof T.DirectionalLight) o.shadow.dispose();
        });
      gl.dispose();
    },
  };
}
