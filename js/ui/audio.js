// Tiny synthesized sound effects (no audio files needed).

let ctx = null;
let enabled = true;

export function setSoundEnabled(on) { enabled = on; }

function ac() {
  if (!enabled) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone({ freq = 440, type = 'sine', dur = 0.1, vol = 0.15, slide = 0, delay = 0 }) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  unlock() { ac(); },
  lever() { tone({ freq: 140, type: 'square', dur: 0.12, vol: 0.08, slide: -60 }); tone({ freq: 90, type: 'triangle', dur: 0.2, vol: 0.12, delay: 0.08 }); },
  reelStop(i = 0) { tone({ freq: 520 + i * 40, type: 'square', dur: 0.05, vol: 0.06 }); },
  hold(on) { tone({ freq: on ? 880 : 520, type: 'triangle', dur: 0.08, vol: 0.1 }); },
  tap() { tone({ freq: 660, type: 'triangle', dur: 0.05, vol: 0.07 }); },
  coin() { tone({ freq: 1900 + Math.random() * 400, type: 'sine', dur: 0.09, vol: 0.07 }); tone({ freq: 2800, type: 'sine', dur: 0.06, vol: 0.04, delay: 0.02 }); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.14, vol: 0.1, delay: i * 0.08 })); },
  error() { tone({ freq: 180, type: 'sawtooth', dur: 0.18, vol: 0.07, slide: -60 }); },
  nope() { tone({ freq: 220, type: 'triangle', dur: 0.08, vol: 0.06 }); },
};
