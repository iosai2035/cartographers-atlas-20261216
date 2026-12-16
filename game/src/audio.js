// WebAudio ink-and-parchment sounds: oscillator chimes, a soft thud, page turns.
// No audio files. Everything is created lazily on first user gesture.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { type = 'sine', dur = 0.22, gain = 0.12, at = 0, slide = 0 } = {}) {
  if (muted) return;
  const ac = ensure(); if (!ac) return;
  const t = ac.currentTime + at;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.05);
}

function noise({ dur = 0.18, gain = 0.05, freq = 900 } = {}) {
  if (muted) return;
  const ac = ensure(); if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buffer;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start();
}

// A found difference: a bell note that climbs the scale with the combo.
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
export function sfxFind(combo = 0) {
  const f = SCALE[Math.min(combo, SCALE.length - 1)];
  tone(f, { type: 'triangle', dur: 0.34, gain: 0.14 });
  tone(f * 2, { type: 'sine', dur: 0.22, gain: 0.05, at: 0.02 });
  tone(f * 1.5, { type: 'sine', dur: 0.18, gain: 0.035, at: 0.05 }); // soft fifth, wax-seal warmth
}
export function sfxWrong() { tone(140, { type: 'sine', dur: 0.28, gain: 0.16, slide: -70 }); noise({ dur: 0.1, gain: 0.04, freq: 300 }); }
export function sfxHint() { tone(880, { type: 'sine', dur: 0.16, gain: 0.07 }); tone(1318.5, { type: 'sine', dur: 0.24, gain: 0.07, at: 0.1 }); }
export function sfxPage() { noise({ dur: 0.32, gain: 0.06, freq: 1400 }); }
export function sfxClick() { tone(660, { type: 'triangle', dur: 0.07, gain: 0.05 }); }
export function sfxWin() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.42, gain: 0.13, at: i * 0.13 }));
  tone(1567.98, { type: 'sine', dur: 0.6, gain: 0.08, at: 0.55 });
}
export function sfxLose() {
  [392, 349.23, 311.13].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.4, gain: 0.11, at: i * 0.18 }));
}
