export const experiments = {
  network: { name: "Neural network", title: "Light the output" },
  clusters: { name: "K-means", title: "Find the clusters" },
  training: { name: "Gradient descent", title: "Fit the line" },
};
export type Experiment = keyof typeof experiments;

// A two-layer threshold network. Its hidden neurons detect OR and NAND.
export function xor(a: boolean, b: boolean) {
  const sum = Number(a) + Number(b);
  const top = sum >= 1,
    bottom = 2 - sum >= 1;
  return { top, bottom, output: top && bottom };
}

type Point = [number, number];
export const points: Point[] = [
  [57, 55],
  [81, 40],
  [62, 88],
  [103, 69],
  [125, 58],
  [86, 94],
  [118, 100],
  [102, 33],
  [172, 184],
  [157, 151],
  [192, 129],
  [230, 155],
  [218, 180],
  [195, 163],
  [240, 119],
  [181, 198],
  [342, 52],
  [362, 93],
  [292, 84],
  [321, 108],
  [378, 63],
  [319, 56],
  [365, 125],
  [334, 87],
];

export function kMeans(k: number) {
  const distance = ([x, y]: Point, [a, b]: Point) => (x - a) ** 2 + (y - b) ** 2;
  // Farthest-first seeds keep the same data and starting conditions on every run.
  let centers = [points[0]];
  function nearest(p: Point) {
    return centers.reduce((best, c, i) => (distance(p, c) < distance(p, centers[best]) ? i : best), 0);
  }
  while (centers.length < Math.min(k, points.length)) {
    const gap = (p: Point) => distance(p, centers[nearest(p)]);
    centers.push(points.reduce((best, p) => (gap(p) > gap(best) ? p : best)));
  }
  for (let step = 0; step < 32; step++) {
    const labels = points.map(nearest);
    const next = centers.map((c, i): Point => {
      const members = points.filter((_, j) => labels[j] === i);
      if (!members.length) return c;
      const mean = (axis: 0 | 1) => members.reduce((sum, p) => sum + p[axis], 0) / members.length;
      return [mean(0), mean(1)];
    });
    if (centers.every((c, i) => distance(c, next[i]) === 0)) break;
    centers = next;
  }
  return { centers, labels: points.map(nearest) };
}

// One-parameter regression on centred data. Half squared error keeps the
// derivative simple and lets the learning-rate slider show oscillation.
export const samples: Point[] = [
  [-1, -0.76],
  [-0.9, -0.49],
  [-0.7, -0.54],
  [-0.52, -0.22],
  [-0.45, -0.43],
  [-0.22, -0.09],
  [0.07, 0.14],
  [0.22, 0.03],
  [0.31, 0.35],
  [0.55, 0.25],
  [0.64, 0.5],
  [0.8, 0.46],
  [0.92, 0.79],
  [1, 0.64],
];
export function train(rate: number, steps: number) {
  let slope = -0.63;
  for (let i = 0; i < steps; i++) {
    const gradient = samples.reduce((sum, [x, y]) => sum + (slope * x - y) * x, 0) / samples.length;
    slope -= rate * gradient;
  }
  const loss = samples.reduce((sum, [x, y]) => sum + (slope * x - y) ** 2, 0) / (2 * samples.length);
  return { slope, loss };
}
