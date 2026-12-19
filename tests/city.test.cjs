const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Scene } = require("three");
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
    return city;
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
