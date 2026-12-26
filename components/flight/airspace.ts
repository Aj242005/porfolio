import * as T from "three";
import { along, mapPct, portal, sights, wonders, visitDistance } from "./atlas";
import { Pilot, fields, clamp, homeId, separation, smoothStep, type FlightState } from "./navigation";
import { buildDelhi, atmosphere } from "./delhi";
import { plane } from "./world";
import { type Mark } from "./journal";
import { note, rustle, windSound } from "./audio";

export type Controls = {
  aurora: boolean;
  pause: boolean;
  evening: boolean;
  reduced: boolean;
  returning: boolean;
  tilt: { turn: number; climb: number };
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
  hint: (text: string) => void;
  ready: () => void;
  end: () => void;
  gate: () => void;
  discover: (index: number) => void;
  collected: number[];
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
  const compact =
    software || navigator.hardwareConcurrency <= 4 || matchMedia("(any-pointer: coarse)").matches;
  const sky = atmosphere(scene);
  const city = buildDelhi(scene, compact);
  let discovery = false,
    arrival = -1,
    arrivalTime = 0;
  let settle = controls.reduced ? 1 : 0;
  const player = new Pilot((id) => {
    note(880);
    if (id === homeId) tower.end();
    else if (controls.reduced) tower.land(id);
    else {
      arrival = id;
      arrivalTime = 0;
    }
  });
  const found = new Set(tower.collected);
  const wind = windSound();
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
  ctx.fillStyle = "#010103";
  ctx.beginPath();
  ctx.moveTo(128, 2);
  ctx.lineTo(226, 214);
  ctx.lineTo(128, 238);
  ctx.lineTo(30, 214);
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
  let needsRedraw = false;
  let w = 1,
    h = 1;
  function resize() {
    w = canvas.clientWidth || 1;
    h = canvas.clientHeight || 1;
    gl.setPixelRatio(
      Math.min(pixelRatio, Math.sqrt((software ? 545000 : compact ? 1270000 : 3300000) / (w * h))),
    );
    gl.setSize(w, h, false);
    needsRedraw = true;
    // Keep the glider's tail above the touch row and route prompt, including
    // phones in landscape. Shift the projection without pitching the aircraft.
    const touch = w <= 760 || matchMedia("(pointer: coarse)").matches;
    const bottomRoom = touch ? Math.max(0, w > h ? 114 - h * 0.2 : Math.min(42, 170 - h * 0.212)) : 0;
    camera.setViewOffset(w, h, 0, bottomRoom, w, h);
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
    headingLag = 0,
    previousHeading = 0,
    cameraPitch = 0,
    cameraRoll = 0,
    lens = 0,
    showcase = 0,
    scenic = 0,
    boom = 30,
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
    controls.brake = controls.boost = controls.roll = controls.loop = false;
  }
  function visibility() {
    last = performance.now();
    release();
    if (document.hidden) wind.update(0, 0, 0);
  }
  document.addEventListener("visibilitychange", visibility);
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
    arrow.style.left = mapPct(player.x);
    arrow.style.top = mapPct(player.z);
    arrow.style.transform = "translate(-50%,-50%) rotate(" + (player.heading - Math.PI / 4) + "rad)";
    const candidates: HTMLElement[] = [];
    if (player.sight >= 0 || scenic >= 0.1 || portal(player.x, player.z, player.alt, 18)) {
      labels.forEach((label) => (label.hidden = true));
      return;
    }
    const order = fields.map((f) => ({ f, d: separation(f, player) })).sort((a, b) => a.d - b.d);
    for (const { f, d } of order) {
      const label = labels[f.id];
      marker.set(f.x, 24, f.z).project(camera);
      const x = ((1 + marker.x) * w) / 2,
        y = ((1 - marker.y) * h) / 2;
      let visible =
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
      // Do not offer a runway through a wall, peak or tower in front of it.
      if (visible) {
        const from = camera.position;
        for (let u = 5 / d; u < 0.98; u += 4 / d) {
          const height = from.y + (24 - from.y) * u;
          if (city.floor(from.x + (f.x - from.x) * u, from.z + (f.z - from.z) * u, height) > height) {
            visible = false;
            break;
          }
        }
      }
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
      ".radar-stack, .instruments, .sky-toolbar, .exit, .return, .stick, .flight-note, .journal, .audio",
    );
    const occupied = Array.from(panels, (el) => el.getBoundingClientRect()).filter((r) => r.width);
    // Leave a clear sightline over the nose, including during steep climbs.
    marker.copy(rig.position).project(camera);
    const centreX = ((1 + marker.x) * w) / 2,
      centreY = ((1 - marker.y) * h) / 2;
    const span = Math.min(w * 0.26, h * 0.21) / zoom;
    occupied.push(new DOMRect(centreX - span, centreY - span * 0.64, span * 2, span * 1.36));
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
    if (
      started &&
      settle >= 1 &&
      arrival < 0 &&
      player.phase === "parked" &&
      !controls.returning &&
      elapsed < 1 / 24
    )
      return;
    const dt = clamp(elapsed, 0, 0.25);
    last = now;
    if (document.hidden || (controls.pause && !controls.returning)) {
      if (started && needsRedraw && !document.hidden) {
        gl.render(scene, camera);
        needsRedraw = false;
        overlay();
      }
      release();
      wind.update(0, 0, 0);
      return;
    }
    needsRedraw = false;
    if (controls.returning || !started) {
      if (controls.returning) wind.update(0, 0, 0);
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
    if (!software && player.phase !== "parked" && ++qualityFrames >= 40) {
      if (slow > 19 && pixelRatio > 0.84) {
        pixelRatio = Math.max(0.84, pixelRatio * 0.84);
        resize();
      } else if (slow < 3 && pixelRatio < Math.min(devicePixelRatio, 2)) {
        pixelRatio = Math.min(devicePixelRatio, 2, pixelRatio * 1.08);
        resize();
      }
      qualityFrames = 0;
      slow = 0;
    }
    if (player.phase !== "parked" && elapsed > 0.052) slow++;
    const key = (...codes: string[]) => (codes.some((c) => keys.has(c)) ? 1 : 0);
    const manualTurn = clamp(key("arrowright", "d") - key("arrowleft", "a") + controls.turn, -1, 1);
    const manualClimb = clamp(key("arrowup", "w") - key("arrowdown", "s") + controls.climb, -1, 1);
    // Explicit controls win. A phone shifting in the hand must never cancel
    // an assisted approach or steer the ground roll after touchdown.
    const useTilt = player.target < 0 && player.phase === "cruise" && !manualTurn && !manualClimb;
    const input = {
      turn: useTilt ? controls.tilt.turn : manualTurn,
      climb: useTilt ? controls.tilt.climb : manualClimb,
      boost: controls.boost || keys.has("shift"),
      slow: controls.brake || keys.has(" "),
    };
    if (controls.roll || controls.loop) {
      if (player.phase === "cruise" && !controls.reduced && !player.looping && !roll) {
        if (controls.roll && player.alt > 4 && !portal(player.x, player.z, player.alt, 8)) roll = 1;
        const success = roll || (controls.loop && player.loop((x, z) => city.floor(x, z, player.alt)));
        if (success) rustle();
        else tower.hint("Find open sky and build speed first");
      }
      controls.roll = controls.loop = false;
    }
    const moving = controls.reduced ? 0 : dt;
    clock += moving;
    for (let left = dt; left > 0; left -= 1 / 60) {
      const before = player.z;
      player.step(Math.min(left, 1 / 60), input, (x, z) => city.floor(x, z, player.alt));
      if (
        !discovery &&
        (before - 80) * (player.z - 80) <= 0 &&
        portal(player.x, player.z, player.alt)?.id === "gate" &&
        player.phase === "cruise"
      ) {
        discovery = true;
        tower.gate();
        tower.hint("Secret stamp found · India Gate");
        note(1046);
      }
    }
    const ground = player.phase === "parked";
    if (player.phase === "cruise") {
      // A flyby counts from any direction, even without an active pin.
      wonders.forEach((s, i) => {
        if (!found.has(i) && separation(player, s) <= visitDistance) {
          found.add(i);
          tower.discover(i);
          tower.hint(
            found.size === wonders.length
              ? "All eight wonders found!"
              : s.title + " · " + found.size + " of 8 wonders",
          );
        }
      });
      const pin = sights[player.sight];
      if (pin && separation(player, pin) < 26) player.sight = -1;
    }
    settle = controls.reduced ? 1 : Math.min(1, settle + dt * 0.83);
    if (arrival >= 0) {
      if (!ground) arrival = -1;
      else if ((arrivalTime += dt) > 1.48) {
        tower.land(arrival);
        arrival = -1;
      }
    }
    const flow = clamp((player.speed - 5) / 35, 0, 1);
    const bank = player.bank;
    const lift = player.verticalSpeed;
    wind.update(player.speed, bank, lift);
    const respond = (hz: number) => (controls.reduced ? 1 : 1 - Math.exp(-hz * dt));
    const headingChange = player.heading - previousHeading;
    previousHeading = player.heading;
    headingLag = clamp((headingLag - headingChange) * (1 - respond(8)), -0.145, 0.145);
    cameraPitch += (player.pitch - cameraPitch) * respond(3.8);
    cameraRoll += (bank - cameraRoll) * respond(4.2);
    const stretch = controls.reduced ? 0 : clamp((player.speed - 25) / 20, -0.23, 1);
    lens += (stretch - lens) * respond(3.5);
    const exhibit = ground && player.parked !== homeId && !controls.reduced;
    showcase += (Number(exhibit) - showcase) * respond(5);
    const nearSight = player.sight >= 0 && separation(player, sights[player.sight]) < 200;
    scenic += (Number(nearSight) - scenic) * respond(2.4);
    const fov = (w / h < 1 ? 67 : 53) + lens * 6 + showcase * 15 + scenic * 11;
    if (Math.abs(fov - camera.fov) > 0.015) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const pad = fields[player.parked];
    const scan = exhibit ? Math.atan2(pad.x - 20 - player.x, player.z - pad.z - 6) - player.heading : 0;
    const glance =
      controls.gaze || (key("e") - key("q")) * 1.33 || Math.atan2(Math.sin(scan), Math.cos(scan));
    gaze += (glance - gaze) * (controls.reduced ? 1 : 1 - Math.exp(-dt * 6));
    zoom += (zoomTarget - zoom) * (1 - Math.exp(-dt * 7));
    // Keep the camera on the near side of the arch when the pilot looks around.
    const gap = portal(player.x, player.z, player.alt, 35);
    const tunnel = gap
      ? smoothStep(clamp((Math.abs(along(gap, player.x, player.z)) - gap.depth - 13) / 22, 0, 1))
      : 1;
    const reveal = 1 - smoothStep(settle);
    const crosswind =
      (player.driftX * Math.cos(player.heading) + player.driftZ * Math.sin(player.heading)) /
      Math.max(14, player.speed);
    const viewYaw =
      player.heading +
      (gaze + headingLag + (controls.reduced ? 0 : crosswind * 0.48)) * tunnel -
      0.43 * reveal;
    const vx = Math.sin(viewYaw),
      vz = -Math.cos(viewYaw);
    const rise = clamp((player.alt - 1) / 13, 0, 1);
    const distance = (w / h < 1 ? 10.5 : 11.8) * zoom;
    const scale = w / h < 1 ? Math.min(2.18, (4.2 * w) / h) : 2.52;
    const targetY = player.alt + (scale * 0.165 - 0.73) * (1 - rise);
    rig.position.set(player.x, targetY, player.z);
    const flutter = controls.reduced
      ? 0
      : flow * (0.009 * Math.sin(clock * 7.6) + 0.006 * Math.sin(clock * 12.7));
    const sweep = smoothStep(1 - roll) * Math.PI * 2;
    rig.rotation.set(
      player.pitch + player.loopAngle + flutter,
      -player.heading,
      bank + (roll ? sweep : 0),
      "YXZ",
    );
    wing.rotation.set(-Math.PI / 2, 0, 0);
    wing.position.y = rise * (0.067 * Math.sin(clock * 2.8) + flutter);
    if (!controls.reduced) {
      craft.flex(
        0.045 * flow + 0.026 * Math.abs(bank) + clamp(lift * 0.002, -0.025, 0.04) + flutter,
        -bank * 0.067 + flutter * 0.5,
      );
    }
    roll = Math.max(0, roll - dt / 1.26);
    silhouette.position.set(player.x - 0.76 * targetY, 0.31, player.z - 0.32 * targetY);
    silhouette.rotation.y = -player.heading;
    silhouette.scale.set(scale * Math.abs(Math.cos(bank + sweep)), scale, 1);
    silhouette.material.opacity = 0.64 * (1 - clamp(player.alt / 25, 0, 1));

    let back = distance + rise * 1.45 + lens * 1.24 + 12 * reveal;
    back = Math.min(back, 11 + tunnel * 14);
    let viewHeight = targetY + (4.02 + rise * 2.12 - cameraPitch * 3.4) * zoom + 12 * reveal;
    if (gap) viewHeight = Math.min(viewHeight, gap.roof + 20 * tunnel);
    // Sweep from the glider to the intended eye position at the actual ray
    // height. Pull forward immediately, then extend gently after a close pass.
    const slope = (viewHeight - targetY) / back;
    let available = back;
    for (let d = 0.5; d < back + 0.5; d += 0.5) {
      const probe = Math.min(d, back),
        y = targetY + slope * probe;
      const obstruction = city.floor(player.x - vx * probe, player.z - vz * probe, y);
      if (obstruction > y + 0.05) {
        available = Math.max(0.55, probe - 0.64);
        break;
      }
    }
    boom = Math.min(available, boom + (available - boom) * respond(6));
    // Keep the tail and wingtips in frame even at minimum camera clearance.
    const squeeze = clamp(boom / (7.5 * zoom), 0.06, 1);
    wing.scale.setScalar(scale * squeeze);
    camera.position.set(player.x - vx * boom, targetY + slope * boom, player.z - vz * boom);
    const forward = 8 * zoom * squeeze;
    look.set(
      player.x + vx * forward,
      targetY + ((0.71 - rise * 2.0 + cameraPitch * 1.8) * zoom + showcase * 2.92 + scenic * 3.4) * squeeze,
      player.z + vz * forward,
    );
    camera.lookAt(look);
    if (!controls.reduced) camera.rotateZ(cameraRoll * 0.21);
    night += (Number(controls.evening) - night) * (controls.reduced ? 1 : Math.min(1, dt * 2));
    sky(camera.position, night, clock, controls.aurora);
    city.animate(clock, night, controls.reduced ? 0 : player.weatherTime);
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
    explore(index: number, nearby: boolean) {
      release();
      player.explore(index, nearby);
      if (nearby) {
        boom = 30;
        zoom = zoomTarget = 1;
        gaze = headingLag = cameraPitch = cameraRoll = roll = showcase = lens = 0;
        settle = scenic = 1;
        previousHeading = player.heading;
        arrival = -1;
      }
      tower.publish(player.read());
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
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
            o.material.emissiveMap?.dispose();
            o.material.map?.dispose();
            o.material.dispose();
          }
          if (o instanceof T.DirectionalLight) o.shadow.dispose();
        });
      wind.dispose();
      gl.dispose();
    },
  };
}
