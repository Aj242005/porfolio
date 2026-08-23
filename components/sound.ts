"use client";

/**
 * Tiny WebAudio synth for the mission — no Howler, no audio files.
 * Everything is muted until the user flips the sound toggle.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let humNodes: { osc: OscillatorNode[]; gain: GainNode } | null = null;

function ensureCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0; // muted by default
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function setMuted(muted: boolean) {
  const c = ensureCtx();
  if (!c || !master) return;
  master.gain.linearRampToValueAtTime(muted ? 0 : 1, c.currentTime + 0.15);
}

export function blip(freq = 880, dur = 0.045, gain = 0.05, type: OscillatorType = "square") {
  const c = ensureCtx();
  if (!c || !master) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  osc.connect(g).connect(master);
  osc.start();
  osc.stop(c.currentTime + dur + 0.02);
}

let lastTick = 0;

export function typeTick() {
  const now = performance.now();
  if (now - lastTick < 34) return; // throttle so typing doesn't machine-gun
  lastTick = now;
  blip(1100 + Math.random() * 500, 0.02, 0.022);
}

export function confirmChime() {
  blip(660, 0.07, 0.05);
  setTimeout(() => blip(990, 0.09, 0.05), 70);
}

export function denyBuzz() {
  blip(140, 0.28, 0.08, "sawtooth");
}

/** Down-sweeping burst for the boot glitch — disruptive, not a failure cue. */
export function glitchNoise() {
  const c = ensureCtx();
  if (!c || !master) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(320, c.currentTime);
  osc.frequency.exponentialRampToValueAtTime(70, c.currentTime + 0.2);
  g.gain.setValueAtTime(0.07, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.22);
  osc.connect(g).connect(master);
  osc.start();
  osc.stop(c.currentTime + 0.24);
}

export function dockChime() {
  blip(520, 0.06, 0.05, "triangle");
  setTimeout(() => blip(780, 0.06, 0.05, "triangle"), 80);
  setTimeout(() => blip(1040, 0.12, 0.05, "triangle"), 160);
}

export function boom() {
  const c = ensureCtx();
  if (!c || !master) return;
  const len = 1.4;
  const buffer = c.createBuffer(1, c.sampleRate * len, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2.2);
  }
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(900, c.currentTime);
  filter.frequency.exponentialRampToValueAtTime(60, c.currentTime + len);
  const g = c.createGain();
  g.gain.setValueAtTime(0.5, c.currentTime);
  src.connect(filter).connect(g).connect(master);
  src.start();
}

export function startHum() {
  const c = ensureCtx();
  if (!c || !master || humNodes) return;
  const gain = c.createGain();
  gain.gain.value = 0.014;
  const o1 = c.createOscillator();
  const o2 = c.createOscillator();
  o1.type = "sine";
  o2.type = "sine";
  o1.frequency.value = 55;
  o2.frequency.value = 57.3;
  o1.connect(gain);
  o2.connect(gain);
  gain.connect(master);
  o1.start();
  o2.start();
  humNodes = { osc: [o1, o2], gain };
}

export function stopHum() {
  if (!humNodes) return;
  humNodes.osc.forEach((o) => o.stop());
  humNodes = null;
}
