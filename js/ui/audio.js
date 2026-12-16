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

let noiseBuf = null;
function noise(a) {
  if (!noiseBuf) {
    noiseBuf = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = a.createBufferSource();
  src.buffer = noiseBuf;
  return src;
}

// A metal coin strike: a short bright click plus a few inharmonic ringing partials.
function clink({ pitch = 1, vol = 0.12, delay = 0, ring = 1 } = {}) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + delay;
  const out = a.createGain();
  out.gain.value = vol;
  out.connect(a.destination);

  const n = noise(a);
  const hp = a.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 5000;
  const ng = a.createGain();
  ng.gain.setValueAtTime(0.9, t);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.012);
  n.connect(hp).connect(ng).connect(out);
  n.start(t, Math.random() * 0.4);
  n.stop(t + 0.02);

  const base = (2300 + Math.random() * 700) * pitch;
  [[1, 0.5, 0.22], [1.58, 0.35, 0.16], [2.43, 0.28, 0.11], [3.21, 0.2, 0.08], [4.47, 0.14, 0.05]].forEach(([ratio, amp, decay]) => {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = 'sine';
    o.frequency.value = base * ratio * (1 + (Math.random() - 0.5) * 0.02);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(amp, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay * ring);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + decay * ring + 0.02);
  });
}

// A dull mechanical knock (reels stopping, lever).
function thunk({ freq = 180, vol = 0.18, delay = 0, len = 0.07 } = {}) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + delay;
  const n = noise(a);
  const lp = a.createBiquadFilter();
  lp.type = 'bandpass';
  lp.frequency.value = freq * 4;
  lp.Q.value = 1.2;
  const g = a.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  n.connect(lp).connect(g).connect(a.destination);
  n.start(t, Math.random() * 0.4);
  n.stop(t + len + 0.02);
  tone({ freq, type: 'sine', dur: len * 1.4, vol: vol * 0.6, slide: -freq * 0.4, delay });
}

export const sfx = {
  unlock() { ac(); },
  lever() { thunk({ freq: 120, vol: 0.22, len: 0.12 }); thunk({ freq: 90, vol: 0.18, len: 0.16, delay: 0.1 }); },
  reelStop() { thunk({ freq: 220 + Math.random() * 40, vol: 0.16, len: 0.06 }); },
  hold(on) { thunk({ freq: on ? 340 : 240, vol: 0.12, len: 0.05 }); },
  tap() { thunk({ freq: 520, vol: 0.07, len: 0.03 }); },
  // A coin landing in the tray: it hits, then often taps a second coin.
  coin() {
    clink({ pitch: 0.95 + Math.random() * 0.15, vol: 0.1 });
    if (Math.random() < 0.7) clink({ pitch: 1.05 + Math.random() * 0.2, vol: 0.05 + Math.random() * 0.04, delay: 0.035 + Math.random() * 0.05, ring: 0.6 });
  },
  // A short shower of coins tipping out of the chute.
  win() { for (let i = 0; i < 5; i++) clink({ pitch: 0.9 + Math.random() * 0.4, vol: 0.05, delay: i * 0.045 + Math.random() * 0.02, ring: 0.7 }); },
  hit() { [1, 1.25, 1.5].forEach((m, i) => clink({ pitch: 0.8 * m, vol: 0.08, delay: i * 0.07, ring: 1.4 })); },
  miss() { thunk({ freq: 140, vol: 0.2, len: 0.14 }); },
  lucky() { [0, 1, 2, 3].forEach((i) => tone({ freq: [784, 988, 1175, 1568][i], type: 'triangle', dur: 0.16, vol: 0.07, delay: i * 0.07 })); },
  unlucky() { tone({ freq: 330, type: 'triangle', dur: 0.22, vol: 0.08, slide: -120 }); tone({ freq: 220, type: 'triangle', dur: 0.3, vol: 0.08, slide: -90, delay: 0.18 }); },
  error() { tone({ freq: 180, type: 'sawtooth', dur: 0.18, vol: 0.07, slide: -60 }); },
  nope() { tone({ freq: 220, type: 'triangle', dur: 0.08, vol: 0.06 }); },
};
