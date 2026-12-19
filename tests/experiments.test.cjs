const { test } = require("node:test");
const assert = require("node:assert/strict");
const { xor, points, kMeans, train } = require("../.next/flight-tests/flight/experiments");

test("the two hidden gates light the output exactly when one input is on", () => {
  for (const a of [false, true])
    for (const b of [false, true]) {
      assert.deepEqual(xor(a, b), { top: a || b, bottom: !(a && b), output: a !== b });
    }
});

test("K-means assigns each point to the nearest group mean", () => {
  for (let k = 1; k <= 5; k++) {
    const { centers, labels } = kMeans(k);
    assert.equal(centers.length, k);
    centers.forEach((center, i) => {
      const members = points.filter((_, j) => labels[j] === i);
      assert.ok(members.length > 0);
      for (const axis of [0, 1])
        assert.equal(center[axis], members.reduce((sum, p) => sum + p[axis], 0) / members.length);
    });
    points.forEach(([x, y], i) => {
      const distances = centers.map(([a, b]) => Math.hypot(a - x, b - y));
      assert.equal(distances[labels[i]], Math.min(...distances));
    });
  }
});

test("training reduces loss and the largest learning rate visibly overshoots", () => {
  const fit = train(0.6, 16);
  assert.ok(fit.loss < 0.01);
  assert.ok(train(0.6, 1).loss < train(0.6, 0).loss);
  assert.ok(train(4.5, 1).slope > fit.slope);
  assert.ok(train(4.5, 2).slope < fit.slope);
  assert.ok(train(4.5, 16).loss > fit.loss);
});
