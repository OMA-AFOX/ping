// The effects are made on the spot, and the tune is tune.mp3. Creatures are heard from the side they are on, so listen.
import { playTune, quiet } from './music.js';
let ctx = null, out = null, wet = null, tune = null, muted = quiet('ping');

export function wake() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = muted ? 0 : 1; out.connect(ctx.destination);
    // A long, dull echo makes it feel like a cave
    const room = ctx.createConvolver(), n = ctx.sampleRate * 2.8, b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { low += (Math.random() * 2 - 1 - low) * 0.22; d[i] = low * (1 - i / n) ** 3; } }
    room.buffer = b; wet = ctx.createGain(); wet.gain.value = 1.6; wet.connect(room).connect(out); drone(); tune = playTune(ctx, out, { length: 66.2069, volume: 0.28 });
  }
  ctx.resume();
}
export function mute(on) { muted = on; quiet('ping', on); if (out) out.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.03); }
export const isMuted = () => muted;

/** The tune sinks away as something gets close, so you can hear your heart. 0 is far off, 1 is on top of you */
export const near = (k) => tune?.(1 - Math.round(k * 5) * 0.16, 18000 * 0.035 ** (Math.round(k * 5) / 5), 0.4);
function drone() {
  for (const [f, v] of [[41, 0.05], [61.7, 0.025], [82.6, 0.012]]) { const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); o.frequency.value = f; g.gain.value = v; l.frequency.value = 0.07 + Math.random() * 0.06; lg.gain.value = v * 0.6; l.connect(lg).connect(g.gain); o.connect(g).connect(out); o.start(); l.start(); }
}
function tone(from, to, length, volume, { type = 'sine', wait = 0, pan = 0, echo = 0.5 } = {}) {
  if (!ctx) return;
  const o = ctx.createOscillator(), v = ctx.createGain(), p = ctx.createStereoPanner(), e = ctx.createGain(), t = ctx.currentTime + wait;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length); p.pan.value = Math.max(-1, Math.min(1, pan)); e.gain.value = echo;
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(volume, t + 0.015); v.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(v).connect(p); p.connect(out); p.connect(e).connect(wet); o.start(t); o.stop(t + length + 0.02);
}
export const ping = () => { tone(1320, 1180, 0.7, 0.11, { echo: 1 }); tone(2640, 2300, 0.25, 0.02, { echo: 1 }); };
export const found = (pan, wait) => tone(1976, 1976, 0.5, 0.05, { pan, wait, echo: 1 });
export const growl = (pan, near) => { tone(74, 40, 1.4, 0.07 + near * 0.13, { type: 'sawtooth', pan, wait: 0.45, echo: 0.9 }); tone(111, 58, 1.1, 0.03 + near * 0.05, { type: 'square', pan, wait: 0.5 }); };
export const heart = (near) => { tone(62, 40, 0.13, 0.1 + near * 0.2, { echo: 0 }); tone(56, 36, 0.13, 0.08 + near * 0.16, { wait: 0.17, echo: 0 }); };
export const bite = () => { tone(190, 28, 1.3, 0.3, { type: 'sawtooth' }); tone(95, 30, 1.5, 0.25, { type: 'square' }); };
export const out_ = () => { for (const [i, f] of [392, 523, 659, 784].entries()) tone(f, f, 0.7, 0.06, { type: 'triangle', wait: i * 0.13, echo: 1 }); };
