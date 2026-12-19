let ctx: AudioContext | undefined;
let enabled = false;
let melody: ReturnType<typeof setInterval> | undefined;
let phase = 0;

export function note(hz = 523, length = 0.32) {
  if (!ctx || !enabled) return;
  const osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    now = ctx.currentTime;
  osc.type = "sine";
  osc.frequency.value = hz;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.06, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(now + length);
}

export function turnSound(on: boolean) {
  clearInterval(melody);
  enabled = on;
  if (!on || !window.AudioContext) {
    void ctx?.suspend();
    return;
  }
  ctx ??= new AudioContext();
  void ctx.resume();
  note(659);
  melody = setInterval(() => {
    if (document.hidden) return;
    const tones = [261.6, 392, 493.9, 587.3, 440, 329.6, 392, 293.7];
    const hz = tones[phase++ % tones.length];
    note(hz, 2.8);
    if (phase % 4 === 0) note(hz / 2, 4);
  }, 1550);
}

export function rustle() {
  if (!ctx || !enabled) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.36, ctx.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < channel.length; i++)
    channel[i] = (Math.random() - 0.5) * Math.sin((Math.PI * i) / channel.length) * 0.065;
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(950, ctx.currentTime);
  filter.frequency.linearRampToValueAtTime(3900, ctx.currentTime + 0.31);
  src.buffer = buffer;
  src.connect(filter).connect(ctx.destination);
  src.start();
}
