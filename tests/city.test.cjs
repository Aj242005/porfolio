const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Scene, Raycaster, Vector3 } = require("three");
const { buildDelhi } = require("../.next/flight-tests/flight/delhi");
const { fields, Pilot, breeze } = require("../.next/flight-tests/flight/navigation");
const neutral = { turn: 0, climb: 0, boost: false, slow: false };

// The city uses canvases only to paint materials. Stub those operations so
// tests can use the real geometry and obstacle grid without a GPU or browser.
function build(compact) {
  const gradient = { addColorStop() {} };
  const context = {
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createImageData: () => ({ data: [] }),
    putImageData() {},
    fillRect() {},
    fillText() {},
    beginPath() {},
    lineTo() {},
    stroke() {},
    arc() {},
    fill() {},
  };
  const canvas = () => ({ getContext: () => context, cloneNode: canvas });
  const scene = new Scene();
  global.document = { createElement: canvas };
  try {
    const city = buildDelhi(scene, compact);
    city.animate(6, 1, 6);
    scene.traverse((o) => {
      if (o.isInstancedMesh) assert.ok(o.count <= o.instanceMatrix.count, "instance budget exceeded");
    });
    return { ...city, scene };
  } finally {
    delete global.document;
  }
}

test("wind changes with exposure and subsides before touchdown", () => {
  assert.equal(Math.abs(breeze(100, 0, 2, 0).x), 0);
  const a = breeze(100, 0, 30, 0),
    b = breeze(100, 0, 30, 2);
  assert.notEqual(a.up, b.up);
  const p = new Pilot(() => {});
  Object.assign(p, { phase: "cruise", alt: 38, x: 100, z: 0, speed: 25 });
  for (let i = 0; i < 120; i++) p.step(1 / 60, neutral, () => 0);
  assert.ok(p.x > 100 && p.x < 107);
  assert.equal(p.heading, 0);
});
for (const compact of [true, false]) {
  test(`exhibits keep every guided approach and the arch route clear (compact=${compact})`, () => {
    const city = build(compact);
    for (const a of fields)
      for (const b of fields) {
        if (a === b) continue;
        for (const dir of [-1, 1]) {
          let destination;
          const p = new Pilot((i) => (destination = i));
          Object.assign(p, { x: a.x, z: a.z + dir * 13, parked: a.id, heading: dir === 1 ? Math.PI : 0 });
          p.guide(b.id);
          for (let i = 0; i < 60 * 38 && destination === undefined; i++)
            p.step(1 / 60, neutral, (x, z) => city.floor(x, z, p.alt));
          assert.equal(destination, b.id, `${a.title} to ${b.title}, direction ${dir}`);
        }
      }
    for (let start = 0; start < 40; start++) {
      const p = new Pilot(() => {});
      p.weatherTime = start;
      p.takeoff();
      let through = false;
      for (let i = 0; i < 60 * 20; i++) {
        if (Math.abs(p.z - 80) < 1 && Math.abs(p.x) < 6.7 && p.alt < 16) through = true;
        p.step(1 / 60, { ...neutral, climb: p.z < 6 ? -1 : 0 }, (x, z) => city.floor(x, z, p.alt));
      }
      assert.ok(through, "Missed the arch in wind phase " + start);
      assert.equal(p.parked, 0);
      assert.equal(p.phase, "parked");
    }
  });
}

const {
  radius,
  sights,
  wonders,
  approach,
  passages,
  portal,
  along,
  across,
  mapPct,
} = require("../.next/flight-tests/flight/atlas");
test("the larger atlas is navigable, and compass pins don't move the plane", () => {
  assert.ok(radius >= 312 * 1.5);
  assert.equal(mapPct(radius), "95%");
  assert.equal(mapPct(-radius), "5%");
  assert.equal(wonders.length, 8);
  assert.equal(wonders[7].id, "site");
  const city = build(true);
  for (const [i, s] of sights.entries()) {
    const p = new Pilot(() => {});
    const origin = p.read();
    p.explore(i);
    assert.equal(p.read().sight, i);
    assert.equal(p.phase, origin.phase);
    assert.equal(p.speed, origin.speed);
    p.guide(0);
    assert.equal(p.read().sight, -1);
    p.explore(i, true);
    const { x, z, alt } = approach(s);
    assert.ok(Math.hypot(x, z) < radius);
    assert.ok(city.floor(x, z, alt) < alt, s.title + " starts inside scenery");
    let distance = Infinity;
    const visited = new Set();
    for (let tick = 0; tick < 60 * 8; tick++) {
      distance = Math.min(distance, Math.hypot(p.x - s.x, p.z - s.z));
      const passage = portal(p.x, p.z, p.alt);
      if (passage && Math.abs(along(passage, p.x, p.z)) < 0.5) visited.add(passage);
      p.step(1 / 60, neutral, (x, z) => city.floor(x, z, p.alt));
    }
    assert.ok(distance < 26, s.title + " missed");
    const count = s.id === "rome" ? 2 : passages.some((q) => q.id === s.id) ? 1 : 0;
    assert.ok(visited.size >= count, s.title + " should fly through " + count + " openings");
  }
});
test("every opening supports level flight from either side with headroom and solid walls", () => {
  const city = build(false);
  for (const q of passages)
    for (const direction of [-1, 1]) {
      const start = (q.depth + 7) * direction,
        alt = (q.roof + q.base) / 2;
      const p = new Pilot(() => {});
      Object.assign(p, {
        x: q.x + q.sin * start,
        z: q.z + q.cos * start,
        alt,
        speed: 23,
        heading: Math.atan2(-q.sin * direction, q.cos * direction),
        phase: "cruise",
      });
      assert.ok(city.floor(q.x, q.z, q.roof + 1) > q.roof, q.id + " ceiling");
      const edge = q.half + 3.5;
      if (q.id !== "paris")
        assert.ok(city.floor(q.x + edge * q.cos, q.z - edge * q.sin, alt) > alt, q.id + " pier");
      let passed = false;
      for (let t = 0; t < 250; t++) {
        p.step(1 / 60, neutral, (x, z) => city.floor(x, z, p.alt));
        const plane = along(q, p.x, p.z) * direction;
        if (plane < -q.depth) {
          passed = true;
          break;
        }
        if (plane <= q.depth) {
          assert.ok(Math.abs(across(q, p.x, p.z)) < 0.1);
          assert.ok(
            Math.abs(p.alt - alt) < 0.1,
            q.id + " lifted to " + p.alt + " instead of " + alt + " from " + direction,
          );
        }
      }
      assert.ok(passed, q.id + " blocked");
    }
});

test("the rendered geometry leaves space for both wings on the marked flight lines", () => {
  const { scene } = build(true);
  scene.updateMatrixWorld(true);
  const ray = new Raycaster();
  for (const q of passages) {
    for (const side of [-q.half - 2.5, -2.5, 0, 2.5, q.half + 2.5])
      for (const height of [q.base + 0.3, (q.base + q.roof) / 2, q.roof]) {
        const origin = new Vector3(
          q.x + q.sin * q.depth + side * q.cos,
          height,
          q.z + q.cos * q.depth - side * q.sin,
        );
        ray.set(origin, new Vector3(-q.sin, 0, -q.cos));
        ray.far = q.depth * 2;
        const collisions = ray.intersectObjects(scene.children, true);
        assert.ok(!collisions.length, [q.id, side, height, JSON.stringify(collisions[0]?.point)].join(" "));
      }
  }
});

test("a bank or climb inside an arch cannot throw the glider through the roof", () => {
  const city = build(false);
  for (const q of passages) {
    const p = new Pilot(() => {});
    const side = q.half - 0.12,
      start = q.depth - 1;
    Object.assign(p, {
      x: q.x + q.sin * start + q.cos * side,
      z: q.z + q.cos * start - q.sin * side,
      heading: Math.atan2(-q.sin, q.cos) + 0.23,
      speed: 21,
      alt: q.roof - 0.08,
      phase: "cruise",
    });
    assert.equal(
      p.loop((x, z) => city.floor(x, z, p.alt)),
      false,
    );
    for (let tick = 0; tick < 18; tick++) {
      p.step(1 / 60, { ...neutral, climb: 1 }, (x, z) => city.floor(x, z, p.alt));
      assert.ok(p.alt <= q.roof && p.alt >= q.base, q.id + " broke vertical clearance");
      assert.ok(Math.abs(across(q, p.x, p.z)) <= q.half + 0.001, q.id + " clipped a pier");
    }
  }
});
test("guided arrivals work from the entrance, mid-flight and exit of all 13 sights", () => {
  const city = build(true);
  for (const [i, s] of sights.entries())
    for (const flyTicks of [0, 85, 190, 290, 480])
      for (const f of fields) {
        let touchdown;
        const p = new Pilot((id) => (touchdown = id));
        const floor = (x, z) => city.floor(x, z, p.alt);
        p.explore(i, true);
        for (let t = 0; t < flyTicks; t++) p.step(1 / 60, neutral, floor);
        p.guide(f.id);
        for (let t = 0; t < 60 * 58 && touchdown === undefined; t++) p.step(1 / 60, neutral, floor);
        assert.equal(touchdown, f.id, s.title + " → " + f.title + " at " + flyTicks);
      }
});

test("neither face of the masonry above the arches is missing", () => {
  const { scene } = build(true);
  scene.updateMatrixWorld(true);
  // Inside the curved spandrel, immediately above the shoulder of the opening.
  for (const [id, dx, dy, dz, depth] of [
    ["wall", 8.1, 24, 0, 8],
    ["gate", 5.3, 24, 0, 6],
    ["taj", 7.5, 24, 58, 5],
    ["rome", 7.5, 18, 32, 4.5],
    ["rome", 7.5, 18, -32, 4.5],
  ]) {
    const sight = sights.find((s) => s.id === id);
    const model = scene.getObjectByName(id);
    for (const side of [-1, 1])
      for (const face of [-1, 1]) {
        const pos = new Vector3(sight.x + side * dx, dy, sight.z + dz + face * (depth + 2));
        const ray = new Raycaster(pos, new Vector3(0, 0, -face), 1.96, 2.04);
        assert.ok(ray.intersectObject(model, true).length, id + " open masonry on " + face);
      }
  }
});

test("fast and glancing passes never teleport onto the top of a monument", () => {
  const { floor } = build(false);
  for (const q of passages)
    for (const speed of [25, 45])
      for (const offset of [0, 1.1, -1.1])
        for (const correction of [0, 0.1, -0.1]) {
          const p = new Pilot(() => {}),
            side = offset * q.half,
            start = q.depth + 45;
          Object.assign(p, {
            phase: "cruise",
            x: q.x + q.sin * start + q.cos * side,
            z: q.z + q.cos * start - q.sin * side,
            speed,
            alt: (q.base + q.roof) / 2,
            heading: Math.atan2(-q.sin, q.cos) + correction,
          });
          const input = { ...neutral, boost: speed > 40 };
          for (let tick = 0; tick < 200; tick++) {
            const before = p.alt;
            p.step(1 / 60, input, (x, z) => floor(x, z, p.alt));
            assert.ok(
              Math.abs(p.alt - before) <= 0.601,
              q.id + " abrupt jump from " + before + " to " + p.alt,
            );
          }
        }
});

test("moving traffic stays on continuous lanes clear of the airstrips and monuments", () => {
  const { roads, cross, avenue } = require("../.next/flight-tests/flight/streetLife");
  for (let j = 0; j < roads.length; j += 2)
    for (const dir of [-1, 1]) {
      const loop = avenue(roads[j], roads[j + 1], dir);
      assert.ok(loop.getPoint(0).distanceTo(loop.getPoint(1)) < 0.001);
      for (let k = 0; k < 800; k++) {
        const { x, y: z } = loop.getPoint(k / 800);
        assert.ok(roads.some((v) => Math.abs(v - x) < 4.5) || cross.some((v) => Math.abs(v - z) < 4.5));
        assert.ok(!fields.some((f) => Math.abs(f.x - x) < 14 && Math.abs(f.z - z) < 46));
        assert.ok(!wonders.some((s) => Math.hypot(x - s.x, z - s.z) < 91));
      }
    }
});
