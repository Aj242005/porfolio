const rad = Math.PI / 180;
export type Attitude = { roll: number; pitch: number };
export type Axes = { turn: number; climb: number };

// Project gravity onto the screen rather than swapping Euler angles. This
// handles both landscape directions and the beta/gamma wrap near upright.
export function attitude(beta: number, gamma: number, rotation: number): Attitude {
  const b = beta * rad,
    g = gamma * rad,
    a = rotation * rad;
  const x = Math.cos(b) * Math.sin(g),
    y = Math.sin(b),
    z = Math.cos(b) * Math.cos(g);
  const right = x * Math.cos(a) + y * Math.sin(a);
  const up = y * Math.cos(a) - x * Math.sin(a);
  return { roll: Math.atan2(right, Math.hypot(up, z)) / rad, pitch: Math.atan2(up, z) / rad };
}

function command(angle: number) {
  const delta = ((angle + 540) % 360) - 180;
  const travel = Math.min(1, Math.max(0, (Math.abs(delta) - 3) / 18));
  return Math.sign(delta) * travel * (0.5 + 0.5 * travel);
}

export function tiltAxes(neutral: Attitude, current: Attitude): Axes {
  return { turn: command(current.roll - neutral.roll), climb: command(current.pitch - neutral.pitch) };
}

export function blendTilt(output: Axes, next: Axes, seconds: number) {
  const gain = 1 - Math.exp(-seconds * 13);
  for (const key of ["turn", "climb"] as const) {
    output[key] += (next[key] - output[key]) * gain;
    if (Math.abs(output[key]) < 0.006 && next[key] === 0) output[key] = 0;
  }
}
