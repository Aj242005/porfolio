const { test } = require("node:test");
const assert = require("node:assert/strict");
const { fields, homeId, Pilot, radius } = require("../.next/flight-tests/flight/navigation");
const neutral = { turn: 0, climb: 0, boost: false, slow: false };
const flat = () => 0;

test("guided flight from every runway in either departure direction", () => {
  for (const a of fields)
    for (const b of fields) {
      if (a === b) continue;
      for (const dir of [-1, 1]) {
        const arrivals = [];
        const p = new Pilot((i) => arrivals.push(i));
        Object.assign(p, { x: a.x, z: a.z + dir * 13, parked: a.id, heading: dir === 1 ? Math.PI : 0 });
        p.guide(b.id);
        for (let j = 0; j < 60 * 30; j++) p.step(1 / 60, neutral, flat);
        assert.deepEqual(arrivals, [b.id], a.title + " to " + b.title + " facing " + dir);
        assert.equal(p.speed, 0);
        assert.equal(p.phase, "parked");
        assert.equal(p.parked, b.id);
        assert.ok(Math.abs(p.x - b.x) <= 9.5);
        assert.ok(Math.abs(p.z - b.z) < 42);
      }
    }
});

test("take off, fly the boulevard and descend manually to LLM Dock", () => {
  const arrivals = [];
  const p = new Pilot((i) => arrivals.push(i));
  assert.equal(p.parked, homeId);
  p.takeoff();
  for (let i = 0; i < 60 * 20; i++) p.step(1 / 60, { ...neutral, climb: p.z < 6 ? -1 : 0 }, flat);
  assert.deepEqual(arrivals, [0]);
  assert.equal(p.phase, "parked");
});

test("steering cancels guidance and the boundary turns the plane back", () => {
  const p = new Pilot(() => assert.fail("Unexpected touchdown"));
  p.guide(3);
  for (let i = 0; i < 60 * 3; i++) p.step(1 / 60, neutral, flat);
  p.step(1 / 60, { ...neutral, turn: 1 }, flat);
  assert.equal(p.target, -1);
  assert.equal(p.phase, "cruise");
  let turned = false;
  for (let i = 0; i < 60 * 60; i++) {
    p.step(1 / 60, { ...neutral, boost: true }, flat);
    turned ||= p.read().turning;
    assert.ok(Math.hypot(p.x, p.z) < radius + 50);
  }
  assert.ok(turned);
});

test("touchdown works across the full strip and never snaps to a common point", () => {
  for (const field of fields)
    for (const x of [-9.49, -5, 0, 6, 9.49])
      for (const z of [-41.99, 0, 41.99]) {
        const arrivals = [];
        const p = new Pilot((id) => arrivals.push(id));
        const heading = z > 0 ? 0 : Math.PI;
        Object.assign(p, {
          phase: "cruise",
          x: field.x + x,
          z: field.z + z,
          heading,
          alt: 1.011,
          speed: 11,
        });
        p.step(1 / 60, { ...neutral, climb: -1 }, flat);
        assert.equal(p.phase, "landing");
        assert.ok(Math.abs(p.x - field.x - x) < 1e-8);
        assert.ok(Math.abs(p.z - field.z - z) < 0.25);
        for (let k = 0; k < 90; k++) p.step(1 / 60, neutral, flat);
        assert.deepEqual(arrivals, [field.id]);
        assert.equal(p.heading, heading);
        assert.ok(Math.abs(p.x - field.x - x) < 1e-8);
        assert.ok(Math.abs(p.z - field.z - z) < 2);
      }
});

test("a low pass stays under manual control, and the grass is not a runway", () => {
  for (const x of [0, 9.51, -9.51]) {
    const p = new Pilot(() => assert.fail("unexpected landing"));
    Object.assign(p, { phase: "cruise", x, z: fields[0].z + 20, alt: 2.8, speed: 20 });
    for (let i = 0; i < 120; i++) p.step(1 / 60, { ...neutral, climb: x === 0 ? 0 : -1 }, flat);
    assert.equal(p.phase, "cruise");
    assert.equal(p.x, x);
  }
});

test("the pilot can brake and steer during rollout, then depart from the same spot", () => {
  const p = new Pilot(() => {});
  Object.assign(p, { phase: "cruise", x: 6, z: fields[0].z, alt: 1.011, speed: 25 });
  p.step(1 / 60, { ...neutral, climb: -1 }, flat);
  for (let i = 0; i < 120; i++) p.step(1 / 60, { ...neutral, turn: -1, slow: true }, flat);
  assert.ok(p.heading < 0 && p.x < 6 && p.x > 4);
  assert.equal(p.phase, "parked");
  const x = p.x,
    z = p.z;
  p.takeoff();
  assert.equal(p.x, x);
  assert.equal(p.z, z);
  for (let i = 0; i < 150; i++) p.step(1 / 60, neutral, flat);
  assert.equal(p.phase, "cruise");
});

test("a compass selection never starts the engines, changes steering or commands landing", () => {
  const manual = new Pilot(() => assert.fail("landed without input"));
  const pointed = new Pilot(() => assert.fail("landed without input"));
  pointed.navigate(0);
  assert.equal(pointed.read().bearing, 0);
  assert.equal(pointed.phase, "parked");
  manual.takeoff();
  pointed.takeoff();
  for (let i = 0; i < 16 * 60; i++) {
    manual.step(1 / 60, neutral, flat);
    pointed.step(1 / 60, neutral, flat);
    assert.equal(pointed.x, manual.x);
    assert.equal(pointed.z, manual.z);
    assert.equal(pointed.alt, manual.alt);
  }
  assert.equal(pointed.phase, "cruise");
  assert.equal(pointed.read().waypoint, 0);
});

test("climbs bleed speed, descents gain it, and banking precedes a change of heading", () => {
  function fly(input) {
    const p = new Pilot(() => assert.fail("unexpected touchdown"));
    Object.assign(p, { phase: "cruise", alt: 40, speed: 25 });
    for (let j = 0; j < 60; j++) p.step(1 / 60, { ...neutral, ...input }, flat);
    return p;
  }
  const up = fly({ climb: 1 }),
    down = fly({ climb: -1 });
  assert.ok(up.speed < 25 && up.alt > 40 && down.speed > 25 && down.alt < 40);
  const turn = fly({ turn: 1 });
  assert.ok(turn.bank < 0 && turn.heading > 0 && turn.x > 0);
  const was = turn.heading;
  turn.step(1 / 60, neutral, flat);
  assert.ok(turn.heading > was);
  for (let i = 0; i < 100; i++) turn.step(1 / 60, neutral, flat);
  assert.ok(Math.abs(turn.bank) < 0.002);
});

test("loops exchange altitude and speed, complete a spatial arc and respect clearance", () => {
  const p = new Pilot(() => assert.fail("unexpected touchdown"));
  assert.equal(p.loop(flat), false);
  Object.assign(p, { phase: "cruise", alt: 22, speed: 25, x: 32, z: 90 });
  assert.equal(
    p.loop(() => 30),
    false,
  );
  assert.equal(p.loop(flat), true);
  let top = p.alt,
    slowest = p.speed,
    nearest = p.z,
    farthest = p.z;
  for (let i = 0; i < 300 && p.looping; i++) {
    p.step(1 / 60, neutral, flat);
    top = Math.max(p.alt, top);
    slowest = Math.min(p.speed, slowest);
    nearest = Math.min(p.z, nearest);
    farthest = Math.max(p.z, farthest);
  }
  assert.ok(top > 35 && slowest < 21 && nearest < 85 && farthest > 95);
  assert.ok(!p.looping && Math.abs(p.alt - 22) < 0.001 && Math.abs(p.z - 90) < 0.001);
  assert.ok(Math.abs(p.speed - 25) < 0.001);
});

const { attitude, tiltAxes, blendTilt } = require("../.next/flight-tests/flight/attitude");

test("tilt follows screen axes in portrait and both landscape orientations", () => {
  for (const [angle, rightBeta, rightGamma, upBeta, upGamma] of [
    [0, 0, 22, 22, 0],
    [90, 22, 0, 0, -22],
    [180, 0, -22, -22, 0],
    [-90, -22, 0, 0, 22],
  ]) {
    const centre = attitude(0, 0, angle);
    for (const sign of [-1, 1]) {
      const bank = tiltAxes(centre, attitude(sign * rightBeta, sign * rightGamma, angle));
      const pitch = tiltAxes(centre, attitude(sign * upBeta, sign * upGamma, angle));
      assert.equal(bank.turn, sign);
      assert.equal(Math.abs(bank.climb), 0);
      assert.equal(pitch.climb, sign);
      assert.equal(Math.abs(pitch.turn), 0);
    }
  }
});

test("tilt ignores small hand movements and wraps pitch at 180 degrees", () => {
  const centre = attitude(36, 0, 0);
  const slight = tiltAxes(centre, attitude(38, -2, 0));
  assert.equal(Math.abs(slight.turn) + Math.abs(slight.climb), 0);
  assert.equal(tiltAxes(centre, attitude(58, 0, 0)).climb, 1);
  assert.equal(Math.abs(tiltAxes(attitude(179, 0, 0), attitude(-179, 0, 0)).climb), 0);
});

test("tilt eases into turns and returns to a complete stop", () => {
  const output = { turn: 0, climb: 0 };
  blendTilt(output, { turn: 1, climb: -1 }, 1 / 60);
  assert.ok(output.turn > 0 && output.turn < 1);
  assert.equal(output.turn, -output.climb);
  for (let i = 0; i < 60; i++) blendTilt(output, { turn: 0, climb: 0 }, 1 / 60);
  assert.deepEqual(output, { turn: 0, climb: 0 });
});
