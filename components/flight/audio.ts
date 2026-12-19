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

// A filtered, looped noise bed follows the relative airflow over the paper.
// The first user gesture still owns AudioContext creation and the master mute.
export function windSound() {
  let source: AudioBufferSourceNode | undefined;
  let low: BiquadFilterNode, band: BiquadFilterNode, volume: GainNode;
  let last = 0,
    quiet = true;
  function update(speed: number, bank: number, climb: number) {
    if (!ctx || !enabled || (quiet && speed === 0)) return;
    quiet = speed === 0;
    if (!source) {
      const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let j = 0; j < samples.length; j++) samples[j] = Math.random() * 2 - 1;
      source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      low = ctx.createBiquadFilter();
      low.type = "lowpass";
      band = ctx.createBiquadFilter();
      band.type = "highpass";
      band.frequency.value = 130;
      volume = ctx.createGain();
      volume.gain.value = 0;
      source.connect(band).connect(low).connect(volume).connect(ctx.destination);
      source.start();
    }
    const now = ctx.currentTime;
    if (speed && now - last < 0.045) return;
    last = now;
    const load = Math.abs(bank) + Math.min(1, Math.abs(climb) * 0.045);
    low.frequency.setTargetAtTime(380 + speed * 22 + load * 470, now, 0.1);
    volume.gain.setTargetAtTime(Math.min(0.22, speed * speed * 0.000081 * (1 + load * 0.26)), now, 0.09);
  }
  return {
    update,
    dispose() {
      source?.stop();
      source?.disconnect();
      volume?.disconnect();
    },
  };
}
