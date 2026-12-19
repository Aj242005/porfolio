import { STATIONS } from "../stations";

// Local coordinates in metres. North is -Z, heading increases clockwise.
export const fields = [
  [0, -83],
  [-165, 111],
  [174, 108],
  [183, -75],
  [-183, -76],
  [98, -219],
  [-97, -218],
  [0, 222],
].map(([x, z], id) => ({ x, z, id, title: STATIONS[id]?.title ?? "Home field" }));
export const homeId = fields.length - 1;
export const home = fields[homeId];
export const radius = 312;
export const halfStrip = 42;
export const halfWidth = 9.5;
const surface = 1.01;
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export const angle = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
export const separation = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export type Point = { x: number; z: number };
export type Input = { turn: number; climb: number; boost: boolean; slow: boolean };
export type Phase = "parked" | "takeoff" | "cruise" | "approach" | "landing";
export type FlightState = ReturnType<Pilot["read"]>;

export class Pilot {
  x = home.x;
  z = home.z + 23;
  alt = 1.01;
  heading = 0;
  bank = 0;
  pitch = 0;
  speed = 0;
  phase: Phase = "parked";
  parked = homeId;
  target = -1;
  waypoint = -1;
  private entrySign = 1;
  private time = 0;
  private yaw = 0;
  private lift = 0;
  private returning = false;
  private final = false;
  private lastDeparture = homeId;
  constructor(private onTouchdown: (id: number) => void) {}

  read() {
    const closest = fields
      .filter((f) => f.id !== this.lastDeparture)
      .sort((a, b) => separation(a, this) - separation(b, this))[0];
    const point = fields[this.waypoint >= 0 ? this.waypoint : this.target];
    return {
      waypoint: this.waypoint,
      bearing: point
        ? Math.round((angle(Math.atan2(point.x - this.x, this.z - point.z) - this.heading) * 180) / Math.PI)
        : 0,
      phase: this.phase,
      parked: this.parked,
      target: this.target,
      close:
        separation(closest, this) < 94 &&
        (this.runway() ||
          (closest.x - this.x) * Math.sin(this.heading) - (closest.z - this.z) * Math.cos(this.heading) > 0)
          ? closest.id
          : -1,
      over: this.runway()?.id ?? -1,
      distance: point ? Math.round(separation(this, point)) : 0,
      speed: Math.round(this.speed),
      alt: Math.max(0, Math.round((this.alt - surface) * 10) / 10),
      turning: this.returning,
    };
  }
  private runway() {
    return fields.find((f) => Math.abs(this.x - f.x) <= halfWidth && Math.abs(this.z - f.z) <= halfStrip);
  }
  takeoff() {
    if (this.phase !== "parked") return;
    this.phase = "takeoff";
    this.time = 0;
    this.lastDeparture = this.parked;
    this.lift = this.yaw = 0;
  }
  navigate(id: number) {
    this.cancel();
    this.waypoint = id;
  }
  cancel() {
    this.waypoint = -1;
    this.target = -1;
    this.final = false;
    if (this.phase === "approach") this.phase = "cruise";
  }
  guide(id: number) {
    if (this.phase === "landing" || (this.phase === "parked" && id === this.parked)) return;
    this.takeoff();
    this.waypoint = -1;
    this.target = id;
    this.entrySign = this.z >= fields[id].z ? 1 : -1;
    this.final = false;
    if (this.phase !== "takeoff") this.phase = "approach";
  }

  // Touchdown preserves the contact point and heading. Only forward friction
  // and the pilot's steering can move the plane during the short ground roll.
  private rollout(dt: number, input: Input) {
    const f = fields[this.parked];
    this.heading += input.turn * dt * this.speed * 0.066;
    const v = Math.max(0, this.speed - dt * (input.slow ? 31 : 14));
    const distance = ((v + this.speed) * dt) / 2;
    const dx = Math.sin(this.heading) * distance,
      dz = -Math.cos(this.heading) * distance;
    const edgeX = f.x + Math.sign(dx) * halfWidth;
    const edgeZ = f.z + Math.sign(dz) * halfStrip;
    const fraction = Math.min(1, dx ? (edgeX - this.x) / dx : 1, dz ? (edgeZ - this.z) / dz : 1);
    this.x += dx * fraction;
    this.z += dz * fraction;
    this.speed = fraction < 1 ? 0 : v;
    this.bank *= Math.exp(-12 * dt);
    this.pitch *= Math.exp(-12 * dt);
    if (!this.speed && this.time >= 0.48) {
      this.phase = "parked";
      this.bank = this.pitch = 0;
      this.onTouchdown(this.parked);
    }
  }
  step(dt: number, input: Input, floor: (x: number, z: number) => number) {
    if (this.phase === "parked") return;
    this.time += dt;
    if (this.phase === "landing") return this.rollout(dt, input);
    if (this.target >= 0 && (input.turn || input.climb || input.slow || input.boost)) this.cancel();
    const before = this.alt;
    let cruise = input.slow ? 8 : input.boost ? 46 : 25;
    let yaw = input.turn * (input.slow ? 0.69 : 1.25);
    let vertical = input.climb * (input.slow ? 6 : input.climb < 0 ? 12 : 15);
    let clearance = 0;
    if (this.lastDeparture >= 0 && separation(this, fields[this.lastDeparture]) > 55)
      this.lastDeparture = -1;
    if (this.phase === "takeoff") {
      cruise = 25;
      vertical = this.time < 0.48 ? 0 : Math.min(12, (14 - this.alt) * 4);
      yaw *= Math.min(1, this.time * 0.7);
      if (this.time >= 2.35 || (this.time > 0.85 && input.climb)) {
        this.phase = this.target < 0 ? "cruise" : "approach";
      }
    }
    const r = Math.hypot(this.x, this.z);
    if (r > radius && this.target < 0) this.returning = true;
    if (r < radius - 15 || this.target >= 0) this.returning = false;
    if (this.phase === "approach") {
      // Optional assistance uses the same steering, descent and contact rules.
      const f = fields[this.target];
      const entry = { x: f.x, z: f.z + this.entrySign * 64 };
      if (separation(this, entry) < 10) this.final = true;
      const aim = this.final ? f : entry;
      const distance = separation(this, aim);
      const error = angle(Math.atan2(aim.x - this.x, this.z - aim.z) - this.heading);
      yaw = clamp(error * 3.7, -1.98, 1.98);
      cruise = Math.abs(error) > 0.63 ? 9 : this.final ? 13 : Math.min(44, 15 + distance * 0.4);
      const desired = this.final
        ? surface + Math.max(0, (distance - 23) * 0.32)
        : clamp(distance * 0.44 + 15, 15, 56);
      vertical = clamp((desired - this.alt) * 3.5 - (this.final ? 1.8 : 0), -16, 16);
    } else if (this.returning) {
      yaw = clamp(angle(Math.atan2(-this.x, this.z) - this.heading) * 2, -1.7, 1.7);
      vertical = Math.max(0, Math.min(12, 25 - this.alt));
      cruise = 19;
    }
    const damp = (rate: number) => 1 - Math.exp(-rate * dt);
    this.speed += (cruise - this.speed) * damp(input.slow ? 4.6 : 2.5);
    this.yaw += (yaw - this.yaw) * damp(this.phase === "approach" ? 10 : 6.8);
    this.heading += this.yaw * dt;
    const vx = Math.sin(this.heading),
      vz = -Math.cos(this.heading);
    this.x += vx * this.speed * dt;
    this.z += vz * this.speed * dt;

    const strip = this.runway();
    const canLand = this.phase !== "takeoff" && strip && (this.target < 0 || strip.id === this.target);
    // Keep terrain assistance out of the entire painted runway, including its ends.
    if (!strip) {
      const lookAhead = Math.min(34, 5 + this.speed * 0.85);
      for (let d = 0; d <= lookAhead; d += 2)
        clearance = Math.max(clearance, floor(this.x + vx * d, this.z + vz * d) - d * 0.46);
    }
    this.lift += (vertical - this.lift) * damp(vertical === 0 ? 8 : 5.4);
    if (clearance > this.alt) this.lift = Math.max(this.lift, Math.min(38, (clearance - this.alt) * 5));
    const lower = strip ? surface : Math.max(surface + 0.65, floor(this.x, this.z));
    this.alt = clamp(this.alt + this.lift * dt, lower, 106);
    if (canLand && this.alt <= surface && this.lift <= 0) {
      this.parked = strip.id;
      this.phase = "landing";
      this.cancel();
      this.time = 0;
      this.speed *= 0.53;
      this.returning = false;
      return;
    }
    if (this.alt === lower && this.lift < 0) this.lift = 0;
    this.bank += (-this.yaw * 0.44 - this.bank) * damp(5);
    const pitch = clamp(Math.atan2(this.alt - before, dt * Math.max(12, this.speed)) * 0.65, -0.42, 0.45);
    this.pitch += (pitch - this.pitch) * damp(6);
  }
}

export function smoothStep(t: number) {
  return t * t * (3 - 2 * t);
}
