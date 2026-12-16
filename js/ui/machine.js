// Cabinet rendering: bulbs, reels, LED panel, lever. Reads game state; never changes rules.

import { STATES } from '../logic/game.js';
import { scoreWord, formatBreakdown } from '../logic/scoring.js';

// ---------- bulbs ----------
// Gold marquee bulbs. "frame" and "marquee" are continuous loops around a rounded
// rectangle; three-phase timing makes the light appear to run around the loop.
function loopPoints(w, h, inset, radius, spacing) {
  const r = Math.max(0, Math.min(radius, w / 2 - inset, h / 2 - inset));
  const x0 = inset, y0 = inset, x1 = w - inset, y1 = h - inset;
  const straightW = x1 - x0 - 2 * r, straightH = y1 - y0 - 2 * r;
  const arc = (Math.PI / 2) * r;
  const total = 2 * straightW + 2 * straightH + 4 * arc;
  const n = Math.max(8, Math.round(total / spacing));
  const pts = [];
  for (let k = 0; k < n; k++) {
    let d = (total * k) / n;
    const seg = [
      [straightW, (t) => [x0 + r + t, y0]],
      [arc, (t) => { const a = -Math.PI / 2 + t / r; return [x1 - r + r * Math.cos(a), y0 + r + r * Math.sin(a)]; }],
      [straightH, (t) => [x1, y0 + r + t]],
      [arc, (t) => { const a = t / r; return [x1 - r + r * Math.cos(a), y1 - r + r * Math.sin(a)]; }],
      [straightW, (t) => [x1 - r - t, y1]],
      [arc, (t) => { const a = Math.PI / 2 + t / r; return [x0 + r + r * Math.cos(a), y1 - r + r * Math.sin(a)]; }],
      [straightH, (t) => [x0, y1 - r - t]],
      [arc, (t) => { const a = Math.PI + t / r; return [x0 + r + r * Math.cos(a), y0 + r + r * Math.sin(a)]; }],
    ];
    let placed = false;
    for (const [len, f] of seg) {
      if (d < len) { pts.push(f(d)); placed = true; break; }
      d -= len;
    }
    if (!placed) pts.push([x0 + r, y0]);
  }
  return pts;
}

export function placeBulbs(root) {
  const unit = root.offsetWidth / 100;
  for (const el of root.querySelectorAll('[data-bulbs]')) {
    const kind = el.dataset.bulbs;
    const w = el.offsetWidth, h = el.offsetHeight;
    let pts;
    if (kind === 'row') {
      const n = 9;
      pts = Array.from({ length: n }, (_, i) => [w * (0.05 + (0.9 * i) / (n - 1)), h / 2]);
    } else if (kind === 'frame') {
      pts = loopPoints(w, h, unit * 1.75, unit * 5, unit * 8.5);
    } else {
      pts = loopPoints(w, h, unit * 1.35, unit * 4.2, unit * 8);
    }
    const reverse = kind === 'marquee';
    el.innerHTML = pts.map(([x, y], i) =>
      `<i class="bulb p${(reverse ? pts.length - i : i) % 3}" style="left:${(100 * x) / w}%;top:${(100 * y) / h}%"></i>`).join('');
  }
}

export function keepBulbsPlaced(root) {
  placeBulbs(root);
  let t = null;
  const again = () => { clearTimeout(t); t = setTimeout(() => placeBulbs(root), 120); };
  if ('ResizeObserver' in window) new ResizeObserver(again).observe(root);
  else window.addEventListener('resize', again);
}

// ---------- reels ----------
export function createReels(container, config, { onTap }) {
  const valueOf = (l) => (l ? config.letterValues[l] ?? '' : '');
  const cell = (l) => `<div class="cell"><span class="letter">${l || ''}</span><span class="val">${valueOf(l)}</span></div>`;
  const letters = config.letterWeights ? Object.keys(config.letterWeights) : [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  const randomLetter = () => letters[Math.floor(Math.random() * letters.length)];

  const reels = [];
  container.innerHTML = '';
  for (let i = 0; i < config.reelCount; i++) {
    const btn = document.createElement('button');
    btn.className = 'reel';
    btn.dataset.i = i;
    btn.setAttribute('aria-label', `Reel ${i + 1}`);
    btn.innerHTML = `<div class="strip">${cell('')}</div><div class="reel-shade"></div>`;
    btn.addEventListener('click', () => onTap(i));
    container.appendChild(btn);
    reels.push({ el: btn, strip: btn.querySelector('.strip'), letter: '' });
  }

  let running = [];

  function setLetter(i, l) {
    reels[i].letter = l;
    reels[i].strip.innerHTML = cell(l);
    reels[i].strip.style.transform = '';
    reels[i].el.setAttribute('aria-label', l ? `Reel ${i + 1}: ${l}, worth ${valueOf(l)}` : `Reel ${i + 1}`);
  }

  /** Spin the reels flagged in `spinning`, landing on `finals`. Resolves when all stop. */
  function spin(spinning, finals, { fast = false, onStop = () => {} } = {}) {
    const timing = config.spin;
    running = [];
    const promises = [];
    let order = 0;
    spinning.forEach((on, i) => {
      if (!on) return;
      const r = reels[i];
      const k = (fast ? 5 : 12) + order * (fast ? 1 : 3);
      const seq = [randomLetter(), finals[i]];
      for (let j = 0; j < k; j++) seq.push(randomLetter());
      seq.push(r.letter);
      const n = seq.length;
      r.strip.innerHTML = seq.map(cell).join('');
      const duration = (fast ? timing.fastBaseMs : timing.baseMs) + order * (fast ? timing.fastStaggerMs : timing.staggerMs);
      const anim = r.strip.animate(
        [
          { transform: `translateY(${(-100 * (n - 1)) / n}%)`, filter: 'blur(0)' },
          { transform: `translateY(${(-100 * (n - 1)) / n + 6}%)`, filter: 'blur(1.5px)', offset: 0.15 },
          { transform: `translateY(${(-100 * 2) / n}%)`, filter: 'blur(1px)', offset: 0.8 },
          { transform: `translateY(${(-100 * 1) / n}%)`, filter: 'blur(0)' },
        ],
        { duration, easing: 'cubic-bezier(.25,.6,.35,1.08)', fill: 'forwards' },
      );
      running.push(anim);
      order += 1;
      promises.push(anim.finished.catch(() => {}).then(() => {
        anim.cancel();
        setLetter(i, finals[i]);
        onStop(i);
      }));
    });
    return Promise.all(promises);
  }

  /** Jump every running spin to its end. */
  function finishSpins() { running.forEach((a) => { try { a.finish(); } catch { /* done */ } }); }

  function setFlags(i, flags) {
    const el = reels[i].el;
    for (const [k, v] of Object.entries(flags)) el.classList.toggle(k, !!v);
  }

  return { setLetter, spin, finishSpins, setFlags, reels };
}

// ---------- LED panel ----------
export function renderLed(led, game, ui) {
  const s = game.state;
  const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const tile = (l, attrs = '', cls = '') =>
    `<button class="tile ${cls}" ${attrs}>${esc(l)}<span class="tv">${game.config.letterValues[l] ?? ''}</span></button>`;

  if (s === STATES.READY || s === STATES.NEXT_ROUND) {
    led.innerHTML = `<div class="led-msg blink">PULL THE LEVER TO SPIN</div>
      ${s === STATES.NEXT_ROUND ? '<div class="led-sub">NEW HAND</div>' : ''}`;
    return;
  }
  if (s === STATES.FIRST_SPIN || s === STATES.SECOND_SPIN) {
    led.innerHTML = `<div class="led-msg">SPINNING…</div><div class="led-sub">${s === STATES.FIRST_SPIN ? 'GOOD LUCK' : 'HELD REELS STAY PUT'}</div>`;
    return;
  }
  if (s === STATES.HOLD_SELECTION) {
    const anyHeld = game.held.some(Boolean);
    led.innerHTML = anyHeld
      ? `<div class="led-msg blink">PULL THE LEVER TO SPIN AGAIN</div><div class="led-sub">GREEN REELS STAY · TAP TO RELEASE</div>`
      : `<div class="led-msg">TAP REELS TO HOLD</div><div class="led-sub">THEN PULL THE LEVER TO SPIN THE REST</div>`;
    return;
  }
  if (s === STATES.SOLVE) {
    const msg = ui.warning
      ? `<div class="led-msg warn">${esc(ui.warning)}</div>`
      : `<div class="led-msg">BUILD YOUR WORD</div>`;
    const word = game.word.map((idx, pos) => tile(game.letters[idx], `data-pos="${pos}"`, 'w')).join('');
    const slots = Array(Math.max(0, game.config.reelCount - game.word.length)).fill('<span class="tile slot"></span>').join('');
    const hand = game.letters.map((l, i) => tile(l, `data-i="${i}"`, game.word.includes(i) ? 'used h' : 'h')).join('');
    const preview = game.word.length ? scoreWord(game.currentWord, game.config.letterValues).total : 0;
    led.innerHTML = `${msg}
      <div class="tile-row word-row${ui.shake ? ' shake' : ''}">${word}${slots}</div>
      <div class="tile-row hand-row">${hand}</div>
      <div class="led-buttons">
        <button class="led-btn" data-act="clear" ${game.word.length ? '' : 'disabled'}>CLEAR</button>
        <button class="led-btn" data-act="pass">NO WORD</button>
        <button class="led-btn primary" data-act="submit" ${game.word.length >= game.config.minWordLength ? '' : 'disabled'}>SUBMIT${preview ? ` · ${preview}` : ''}</button>
      </div>`;
    return;
  }
  if (s === STATES.RESULT) {
    const r = game.lastResult;
    if (!r.word) {
      led.innerHTML = `<div class="led-msg">NO WORD THIS TIME</div><div class="led-sub">NO COINS LOST · TRY A NEW HAND</div>`;
      return;
    }
    led.innerHTML = `<div class="tile-row">${[...r.word].map((l) => tile(l, 'tabindex="-1"')).join('')}</div>
      <div class="breakdown">${esc(formatBreakdown(r.score))}</div>
      <div class="led-msg win">+${r.score.total} COINS</div>`;
  }
}

// ---------- lever ----------
export function createLever(el, arm, { canPull, onPull, onRefuse }) {
  const shaft = arm.querySelector('.lever-shaft');
  const knob = arm.querySelector('.lever-knob');
  let p = 0;
  let drag = null;
  let busy = false;

  function setP(v) {
    p = Math.max(0, Math.min(1, v));
    const len = shaft.offsetHeight || 1;
    const s = 1 - 0.6 * p;
    shaft.style.transform = `scaleY(${s})`;
    knob.style.transform = `translateY(${(1 - s) * len}px) scale(${1 + 0.18 * p})`;
  }

  function tween(to, ms, ease = (t) => 1 - (1 - t) ** 3) {
    const from = p;
    const start = performance.now();
    return new Promise((res) => {
      const step = (now) => {
        const t = Math.min(1, (now - start) / ms);
        setP(from + (to - from) * ease(t));
        if (t < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }
  const springBack = (t) => 1 - Math.cos(t * Math.PI * 2.5) * Math.exp(-5 * t);

  async function pull() {
    if (busy) return;
    if (!canPull()) { onRefuse(); wiggle(); return; }
    busy = true;
    await tween(1, 110 * (1 - p) + 20);
    onPull();
    await tween(0, 520, springBack);
    busy = false;
  }

  async function wiggle() {
    if (busy) return;
    busy = true;
    await tween(0.12, 70);
    await tween(0, 200, springBack);
    busy = false;
  }

  el.addEventListener('pointerdown', (e) => {
    if (busy) return;
    el.setPointerCapture(e.pointerId);
    drag = { y: e.clientY, moved: 0 };
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag || busy) return;
    const dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.abs(dy));
    if (canPull()) setP(dy / (el.offsetHeight * 0.45));
  });
  const end = () => {
    if (!drag) return;
    const tapped = drag.moved < 8;
    drag = null;
    if (tapped || p > 0.3) pull();
    else tween(0, 250, springBack);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', () => { drag = null; tween(0, 200); });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pull(); }
  });

  return { pull, setReady(on) { el.classList.toggle('ready', on); } };
}
