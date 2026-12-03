// Sound synthesised with WebAudio (no files): effects and a pentatonic tune, after the first gesture.

let ctx = null;
let master = null;
let musicTimer = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, start, duration, type = 'sine', gain = 0.2, slide = 0) {
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + start);
  if (slide) osc.frequency.exponentialRampToValueAtTime(freq * slide, ac.currentTime + start + duration);
  amp.gain.setValueAtTime(0.0001, ac.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(gain, ac.currentTime + start + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + duration);
  osc.connect(amp);
  amp.connect(master);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + duration + 0.05);
}

let lastCoin = 0;
export const sfx = {
  coin() {
    const now = performance.now();
    if (now - lastCoin < 70) return;
    lastCoin = now;
    tone(1320, 0, 0.12, 'triangle', 0.08);
    tone(1980, 0.05, 0.16, 'triangle', 0.06);
  },
  build: () => [[140, 0, 0.25, 'square', 0.12, 0.5], [520, 0.08, 0.2, 'triangle', 0.1], [780, 0.16, 0.3, 'triangle', 0.1]].forEach((t) => tone(...t)),
  click: () => tone(660, 0, 0.05, 'square', 0.04),
  error: () => tone(220, 0, 0.18, 'sawtooth', 0.06, 0.7),
  lost: () => tone(330, 0, 0.12, 'triangle', 0.03, 0.8),
  gong: () => [[110, 0, 2.2, 'sine', 0.25, 0.98], [220, 0, 1.6, 'sine', 0.1], [331, 0.02, 1.2, 'sine', 0.06]].forEach((t) => tone(...t)),
  open: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.35, 'triangle', 0.09)),
  win: () => [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, i * 0.12, 0.6, 'triangle', 0.1)),
};

const SCALE = [392, 440, 523, 587, 659, 784, 880];
let step = 0;
/** A slow plucked pentatonic line that loops while the market is open. */
export function startMusic() {
  if (musicTimer || !ensure()) return;
  musicTimer = setInterval(() => {
    if (muted) return;
    const note = SCALE[(step * 3 + (step % 5) * 2) % SCALE.length];
    if (step % 2 === 0) tone(note, 0, 0.7, 'triangle', 0.035);
    if (step % 8 === 0) tone(note / 2, 0, 1.6, 'sine', 0.04);
    step += 1;
  }, 360);
}

export function resumeAudio() {
  const ac = ensure();
  if (ac && ac.state === 'suspended') ac.resume();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}
