// Cabinet rendering: bulbs, reels, LED panel, lever. Reads game state; never changes rules.

import { STATES } from '../logic/game.js';
import { symbolSvg } from './symbols.js';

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
export function faceHTML(face) {
  if (!face) return '<div class="cell"></div>';
  if (face.type === 'letter') return `<div class="cell"><span class="letter">${face.letter}</span></div>`;
  return `<div class="cell sym-${face.kind}">${symbolSvg(face.id)}</div>`;
}

export function createReels(container, config, { onTap }) {
  const letters = Object.keys(config.letterWeights);
  const syms = [...Object.keys(config.plainSymbols), ...Object.keys(config.actionSymbols)];
  const randomFace = () => (Math.random() < 0.6
    ? { type: 'letter', letter: letters[Math.floor(Math.random() * letters.length)] }
    : { type: 'symbol', id: syms[Math.floor(Math.random() * syms.length)], kind: 'plain' });

  const reels = [];
  container.innerHTML = '';
  for (let i = 0; i < config.reelCount; i++) {
    const btn = document.createElement('button');
    btn.className = 'reel';
    btn.dataset.i = i;
    btn.setAttribute('aria-label', `Reel ${i + 1}`);
    btn.innerHTML = `<div class="strip">${faceHTML(null)}</div><div class="reel-shade"></div><div class="frost"></div>`;
    btn.addEventListener('click', () => onTap(i));
    container.appendChild(btn);
    reels.push({ el: btn, strip: btn.querySelector('.strip'), face: null });
  }

  let running = [];

  function setFace(i, face) {
    reels[i].face = face;
    reels[i].strip.innerHTML = faceHTML(face);
    reels[i].strip.style.transform = '';
    const label = !face ? '' : face.type === 'letter' ? face.letter : (config.plainSymbols[face.id] || config.actionSymbols[face.id]).name;
    reels[i].el.setAttribute('aria-label', `Reel ${i + 1}${label ? `: ${label}` : ''}`);
  }

  /** Spin every reel, landing on `finals`. Resolves when all stop. */
  function spin(finals, { fast = false, onStop = () => {} } = {}) {
    const timing = config.spin;
    running = [];
    const promises = finals.map((final, i) => {
      const r = reels[i];
      const k = (fast ? 5 : 12) + i * (fast ? 1 : 3);
      const seq = [randomFace(), final];
      for (let j = 0; j < k; j++) seq.push(randomFace());
      seq.push(r.face);
      const n = seq.length;
      r.strip.innerHTML = seq.map(faceHTML).join('');
      const duration = (fast ? timing.fastBaseMs : timing.baseMs) + i * (fast ? timing.fastStaggerMs : timing.staggerMs);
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
      return anim.finished.catch(() => {}).then(() => {
        anim.cancel();
        setFace(i, final);
        onStop(i, final);
      });
    });
    return Promise.all(promises);
  }

  function finishSpins() { running.forEach((a) => { try { a.finish(); } catch { /* done */ } }); }

  function setFlags(i, flags) {
    const el = reels[i].el;
    for (const [k, v] of Object.entries(flags)) el.classList.toggle(k, !!v);
  }

  return { setFace, spin, finishSpins, setFlags, reels };
}

// ---------- LED panel ----------
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function boardHTML(game, ui) {
  if (!game.puzzle) return '';
  const words = game.puzzle.answer.split(' ');
  const longest = Math.max(...words.map((w) => w.length));
  const size = Math.min(8.4, 74 / longest - 0.7);
  const tiles = words.map((w) => `<span class="word">${[...w].map((c) => {
    const shown = game.revealed.has(c);
    const fresh = shown && ui.freshLetters?.has(c);
    return `<span class="ptile${shown ? ' on' : ''}${fresh ? ' fresh' : ''}">${shown ? c : ''}</span>`;
  }).join('')}</span>`).join('');
  return `<div class="board${ui.lost ? ' lost' : ''}" style="--t:calc(${size.toFixed(2)} * var(--u))">${tiles}</div>`;
}

function lampsHTML(game) {
  const n = game.config.maxPulls;
  const left = game.puzzle ? game.pullsLeft : n;
  let html = '';
  for (let k = 0; k < n; k++) html += `<i class="lamp${k < left ? ' lit' : ''}${k < left && left <= 2 ? ' low' : ''}"></i>`;
  return `<div class="lamps" aria-label="${left} pulls left"><span>PULLS</span>${html}</div>`;
}

export function renderLed(led, game, ui) {
  const s = game.state;
  const clue = game.puzzle ? `<div class="clue">${esc(game.puzzle.clue.toUpperCase())}</div>` : '';
  let msg = '';
  let sub = '';
  let buttons = '';

  if (s === STATES.NEXT_PUZZLE) {
    if (!game.puzzle) {
      led.innerHTML = `<div class="led-msg blink">PULL THE LEVER TO START</div>
        <div class="led-sub">EACH PULL COSTS ${game.config.pullCost} COIN · SOLVE IN FEWER PULLS FOR MORE COINS</div>`;
      return;
    }
    msg = '<div class="led-msg blink">PULL FOR A NEW PUZZLE</div>';
  } else if (s === STATES.SPINNING) {
    msg = `<div class="led-msg">${game.pull?.onTheHouse ? 'ON THE HOUSE! SPINNING…' : 'SPINNING…'}</div>`;
  } else if (s === STATES.PICK) {
    const head = ui.flash || (game.pull?.action ? game.config.actionSymbols[game.pull.action].text : '');
    msg = head ? `<div class="led-msg ${ui.flashKind || (game.pull?.action && !game.config.actionSymbols[game.pull.action].good ? 'warn' : 'win')}">${esc(head)}</div>` : '';
    sub = game.pull?.wild ? 'PICK ANY LETTER — OR A LETTER ON THE REELS' : 'TAP ONE LETTER ON THE REELS';
    buttons = `<button class="led-btn" data-act="skip">SKIP</button>${game.pull?.wild ? '<button class="led-btn" data-act="wild">ANY LETTER</button>' : ''}<button class="led-btn primary" data-act="solve">SOLVE</button>`;
  } else if (s === STATES.READY) {
    msg = ui.flash ? `<div class="led-msg ${ui.flashKind || ''}">${esc(ui.flash)}</div>` : '<div class="led-msg blink">PULL THE LEVER</div>';
    sub = `SOLVE NOW FOR ${game.currentPayout} COINS`;
    buttons = '<button class="led-btn primary" data-act="solve">SOLVE</button>';
  } else if (s === STATES.LAST_CHANCE) {
    msg = `<div class="led-msg warn">${esc(ui.flash || 'OUT OF PULLS! LAST CHANCE')}</div>`;
    sub = 'ONE FREE GUESS';
    buttons = '<button class="led-btn" data-act="giveup">GIVE UP</button><button class="led-btn primary" data-act="solve">SOLVE</button>';
  } else if (s === STATES.RESULT) {
    const r = game.lastResult;
    msg = r.won
      ? `<div class="led-msg win">SOLVED IN ${r.pullsUsed} PULL${r.pullsUsed === 1 ? '' : 'S'}! +${r.payout} COINS</div>`
      : '<div class="led-msg warn">SO CLOSE! HERE’S THE ANSWER</div>';
  }

  led.innerHTML = `${clue}${boardHTML(game, ui)}${lampsHTML(game)}
    <div class="led-status">${msg}${sub ? `<div class="led-sub">${sub}</div>` : ''}</div>
    ${buttons ? `<div class="led-buttons">${buttons}</div>` : ''}`;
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
