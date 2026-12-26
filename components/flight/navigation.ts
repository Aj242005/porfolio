import { radius as worldRadius, portal, along, across, approach, sights } from "./atlas";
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
export const radius = worldRadius;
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

// Local air velocity in metres per second. The central avenue is sheltered
// by the tree line, and the ground layer decays before the flare.
export function breeze(x: number, z: number, height: number, t: number) {
  // Monuments shelter the final approach from crosswind.
  const exposed = portal(x, z, height, 110) ? 0 : smoothStep(clamp((height - 4) / 22, 0, 1));
  const channel = clamp(Math.abs(x) / 32 + (height - 17) / 26, 0.12, 1);
  const front = t * 0.74 + z * 0.019 - x * 0.013;
  return {
    x: exposed * channel * (1.58 + 1.12 * Math.sin(front) + 0.52 * Math.sin(front * 2.41)),
    z: exposed * (-1.25 + 0.88 * Math.cos(0.34 * t + x * 0.024)),
    up: exposed * channel * (0.43 * Math.sin(front * 1.76) + 0.27 * Math.cos(t * 1.47 + z * 0.025)),
  };
}

export class Pilot {
  weatherTime = 0;
  driftX = 0;
  driftZ = 0;
  private gust = 0;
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
  sight = -1;
  private entrySign = 1;
  private time = 0;
  private yaw = 0;
  private turnVelocity = 0;
  private loopRadius = 0;
  private loopBase = 0;
  loopAngle = 0;
  get verticalSpeed() {
    return this.loopRadius ? Math.sin(this.loopAngle) * this.speed : this.lift;
  }
  get looping() {
    return this.loopRadius > 0;
  }

  // Fly an arc in world space. Check both halves before committing to a loop,
  // including the part of the manoeuvre that passes behind the launch point.
  loop(floor: (x: number, z: number) => number) {
    if (this.phase !== "cruise" || this.looping || this.returning || this.speed < 16 || this.alt < 5)
      return false;
    const radius = clamp(this.speed * 0.29, 5, 10);
    if (this.alt + radius * 2 > 106) return false;
    for (let k = 0; k < 32; k++) {
      const a = (k * Math.PI) / 16,
        d = radius * Math.sin(a);
      const x = this.x + Math.sin(this.heading) * d,
        z = this.z - Math.cos(this.heading) * d;
      if (this.alt + radius * (1 - Math.cos(a)) < floor(x, z) + 3 || Math.hypot(x, z) > worldRadius - 2)
        return false;
      if (portal(x, z, this.alt, 4)) return false;
    }
    this.loopRadius = radius;
    this.loopBase = this.alt;
    this.loopAngle = 0;
    this.lift = this.yaw = this.turnVelocity = 0;
    return true;
  }

  private flyLoop(dt: number) {
    const a = this.loopAngle;
    const r = this.loopRadius;
    this.loopAngle = Math.min(Math.PI * 2, a + (this.speed * dt) / r);
    const d = r * (Math.sin(this.loopAngle) - Math.sin(a));
    this.x += Math.sin(this.heading) * d;
    this.z -= Math.cos(this.heading) * d;
    const previous = this.alt;
    this.alt = this.loopBase + r * (1 - Math.cos(this.loopAngle));
    // Trade airspeed for altitude on the way up, recover it on the dive.
    this.speed = Math.sqrt(Math.max(10 ** 2, this.speed ** 2 + 19.62 * (previous - this.alt)));
    this.pitch *= Math.exp(-9 * dt);
    this.bank *= Math.exp(-8 * dt);
    if (this.loopAngle >= Math.PI * 2) this.loopAngle = this.loopRadius = 0;
  }
  private lift = 0;
  private returning = false;
  private final = false;
  private lastDeparture = homeId;
  constructor(private onTouchdown: (id: number) => void) {}

  read() {
    const closest = fields
      .filter((f) => f.id !== this.lastDeparture)
      .sort((a, b) => separation(a, this) - separation(b, this))[0];
    // Choose the nearest sight when city landmarks are close together.
    let nearby = -1;
    let nearest = 102;
    sights.forEach((s, i) => {
      const d = separation(s, this);
      if (d < nearest) {
        nearby = i;
        nearest = d;
      }
    });
    const point = sights[this.sight] ?? fields[this.waypoint >= 0 ? this.waypoint : this.target];
    return {
      sight: this.sight,
      nearby,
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
    this.lift = this.yaw = this.turnVelocity = 0;
  }
  navigate(id: number) {
    this.cancel();
    this.waypoint = id;
  }
  explore(index: number, nearby = false) {
    if (!sights[index] || this.phase === "landing") return;
    this.cancel();
    this.sight = index;
    if (!nearby) return;
    // Only the explicit "Start nearby" action resets position. A pinned
    // landmark is a compass bearing and never applies steering.
    Object.assign(this, approach(sights[index]));
    this.phase = "cruise";
    this.pitch = this.bank = this.lift = this.yaw = this.turnVelocity = this.time = 0;
    this.loopRadius = this.loopAngle = this.driftX = this.driftZ = this.gust = 0;
    this.speed = 19;
    this.returning = false;
    this.lastDeparture = -1;
  }
  cancel() {
    this.sight = -1;
    this.waypoint = -1;
    this.target = -1;
    this.final = false;
    if (this.phase === "approach") this.phase = "cruise";
  }
  guide(id: number) {
    if (this.phase === "landing" || (this.phase === "parked" && id === this.parked)) return;
    this.takeoff();
    this.sight = -1;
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
    this.weatherTime += dt;
    if (this.phase === "parked") return;
    this.time += dt;
    if (this.phase === "landing") return this.rollout(dt, input);
    if (this.looping) return this.flyLoop(dt);
    if (this.target >= 0 && (input.turn || input.climb || input.slow || input.boost)) this.cancel();
    const before = this.alt;
    let cruise = input.slow ? 8 : input.boost ? 46 : 25;
    let yaw = input.turn * (input.slow ? 0.69 : 1.25);
    let vertical = input.climb * (input.slow ? 6 : input.climb < 0 ? 12 : 15);
    let requiredLift = 0;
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
    const manual = this.phase === "cruise" && !this.returning;
    if (manual) {
      // With a steady hand the glider trims level. Pulling up or banking
      // bleeds forward speed, while lowering the nose lets it accelerate.
      const authority = clamp(this.speed / 24, 0.5, 1.12);
      cruise += input.slow ? 0 : -clamp(this.lift, -13, 14) * 0.4 - 4.6 * this.bank * this.bank;
      const wind = breeze(this.x, this.z, this.alt, this.weatherTime);
      // Lateral inertia filters gusts. The pilot can still trim the approach
      // by slowing down or dropping into the calm layer near the surface.
      this.driftX += (wind.x - this.driftX) * damp(2.3);
      this.driftZ += (wind.z - this.driftZ) * damp(2.3);
      this.gust += (wind.up - this.gust) * damp(3.7);
      vertical *= input.slow ? 1 : authority;
      vertical += this.gust - Math.abs(this.bank) * 0.68 * clamp((this.alt - 5) / 10, 0, 1);
      if (input.climb < 0 && this.alt < 6)
        vertical *= 0.38 + 0.62 * smoothStep(clamp((this.alt - surface) / 5, 0, 1));
      const desiredBank = -input.turn * (input.slow ? 0.31 : 0.66);
      // Critically damped roll, followed by a coordinated turn. A fast pass
      // needs a wider turning circle than a slow final approach.
      this.turnVelocity += ((desiredBank - this.bank) * 121 - 22 * this.turnVelocity) * dt;
      this.bank += this.turnVelocity * dt;
      yaw = -Math.tan(this.bank) * clamp(38 / Math.max(14, this.speed), 0.8, 2.06);
      this.yaw += (yaw - this.yaw) * damp(13);
    } else {
      this.driftX = this.driftZ = this.gust = 0;
      this.turnVelocity = 0;
      this.yaw += (yaw - this.yaw) * damp(this.phase === "approach" ? 10 : 6.8);
      this.bank += (-this.yaw * 0.39 - this.bank) * damp(5);
    }
    this.speed += (cruise - this.speed) * damp(input.slow ? 3.7 : manual ? 1.32 : 2.5);
    this.heading += this.yaw * dt;
    const vx = Math.sin(this.heading),
      vz = -Math.cos(this.heading);
    const exposure = manual ? smoothStep(clamp((this.alt - 4) / 5, 0, 1)) : 0;
    const inside = portal(this.x, this.z, before);
    const dx = vx * this.speed + this.driftX * exposure,
      dz = vz * this.speed + this.driftZ * exposure;
    const startX = this.x,
      startZ = this.z;
    let advance = 1;
    // Estimate time to the obstacle using ground velocity, including drift.
    // Braking is preferable to an instantaneous change in altitude at a cliff.
    if (!inside && !this.runway()) {
      const range = Math.min(74, Math.max(18, this.speed * 1.55));
      for (let d = 1; d <= range; d += 2) {
        const seconds = d / Math.max(1, this.speed);
        const x = startX + dx * seconds,
          z = startZ + dz * seconds;
        const gap = portal(x, z, before);
        const obstacle = floor(x, z);
        if (obstacle > before && (obstacle - before > d * 0.13 || d < 7)) {
          requiredLift = Math.max(requiredLift, (obstacle - before) / Math.max(0.08, seconds - 0.09));
        }
        // Do not react to a distant building on the other side of an opening.
        if (gap) break;
      }
      advance = Math.min(1, 30 / Math.max(1, requiredLift));
    }
    this.x += dx * advance * dt;
    this.z += dz * advance * dt;

    // Slide along the opening rather than popping up through the roof
    // when a turn would graze a pier. Both ends remain open.
    if (
      inside &&
      Math.abs(along(inside, this.x, this.z)) <= inside.depth &&
      !portal(this.x, this.z, before)
    ) {
      const side = across(inside, this.x, this.z);
      const correction = clamp(side, -inside.half, inside.half) - side;
      this.x += correction * inside.cos;
      this.z -= correction * inside.sin;
    }
    let crossing = portal(this.x, this.z, before);
    let strip = this.runway();
    let support = strip ? surface : Math.max(surface + 0.65, floor(this.x, this.z));
    // A turn, side gust or runway departure can expose a new face between
    // projections. Hold short of the face until there is room to clear it.
    if (!strip && support > before + dt * 36) {
      this.x = startX;
      this.z = startZ;
      requiredLift = 36;
      crossing = inside;
      strip = this.runway();
      support = strip ? surface : Math.max(surface + 0.65, floor(this.x, this.z));
    }
    const canLand = this.phase !== "takeoff" && strip && (this.target < 0 || strip.id === this.target);
    const levelOff = manual && !input.climb;
    this.lift += (vertical - this.lift) * damp(levelOff ? 6.6 : vertical === 0 ? 8 : 5.4);
    if (requiredLift > 0 && !crossing) this.lift = Math.max(this.lift, Math.min(36, requiredLift));
    const lower = Math.min(support, before + dt * 36);
    this.alt = clamp(before + this.lift * dt, lower, crossing?.roof ?? 106);
    if (crossing && this.alt >= crossing.roof && this.lift > 0) this.lift = 0;
    if (strip && canLand && this.alt <= surface && this.lift <= 0) {
      this.parked = strip.id;
      this.phase = "landing";
      this.cancel();
      this.time = 0;
      this.speed *= 0.53;
      this.driftX = this.driftZ = this.gust = 0;
      this.returning = false;
      return;
    }
    if (this.alt === lower && this.lift < 0) this.lift = 0;

    const flare = strip && this.lift < 0 ? 1 - smoothStep(clamp((this.alt - surface) / 3.5, 0, 1)) : 0;
    const path = Math.atan2(this.alt - before, dt * Math.max(12, this.speed));
    const pitch = clamp(path * 0.74 * (1 - flare) + 0.085 * flare, -0.46, 0.48);
    this.pitch += (pitch - this.pitch) * damp(6);
  }
}

export function smoothStep(t: number) {
  return t * t * (3 - 2 * t);
}
