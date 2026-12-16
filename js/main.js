// Wires the game logic to the cabinet UI.

import { CONFIG, TEST_HANDS, TUTORIAL_HAND } from './config.js';
import { createRng } from './logic/rng.js';
import { createLetterSource } from './logic/letters.js';
import { loadDictionary } from './logic/dictionary.js';
import { Game, STATES } from './logic/game.js';
import { keepBulbsPlaced, createReels, renderLed, createLever } from './ui/machine.js';
import { createCoinTray } from './ui/coins.js';
import { createTutorial } from './ui/tutorial.js';
import { sfx, setSoundEnabled } from './ui/audio.js';
import { loadSave, writeSave, clearSave } from './ui/storage.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
if (params.has('reset')) clearSave();
const save = loadSave();
setSoundEnabled(save.sound);

// ---------- letter sources (normal, test hand, tutorial) ----------
const rng = createRng(params.get('seed'));
function parseHandParam() {
  const h = params.get('hand');
  if (!h) return null;
  if (TEST_HANDS[h.toLowerCase()]) return TEST_HANDS[h.toLowerCase()];
  return h.toUpperCase().split(/[-,]/).filter((x) => /^[A-Z]{6}$/.test(x));
}
const makeSource = (script = null) => createLetterSource({
  weights: CONFIG.letterWeights, vowels: CONFIG.vowels, minVowels: CONFIG.minVowels, rng, script,
});
const normalSource = makeSource(parseHandParam());

// ---------- boot ----------
let dictionary;
try {
  dictionary = await loadDictionary(CONFIG.dictionaryUrl);
} catch (err) {
  $('loading').textContent = 'Could not load the word list. Please reload.';
  throw err;
}
$('loading').remove();

const game = new Game({ config: CONFIG, letterSource: normalSource, dictionary, coins: save.coins });
const ui = { warning: '', shake: false, spinning: false };
let warnTimer = null;

keepBulbsPlaced($('machine'));
const reels = createReels($('reels'), CONFIG, { onTap: onReelTap });
const tray = createCoinTray({ tray: $('tray'), pile: $('pile'), balanceEl: $('balance'), config: CONFIG, sfx });
tray.sync(game.coins);
const lever = createLever($('lever'), $('leverArm'), {
  canPull: () => game.canPull && !ui.spinning,
  onPull: () => { sfx.lever(); game.pullLever(); },
  onRefuse: () => sfx.nope(),
});

function persist() {
  save.coins = game.coins;
  writeSave(save);
}

// ---------- rendering ----------
function renderReelFlags() {
  const s = game.state;
  for (let i = 0; i < CONFIG.reelCount; i++) {
    const picked = game.word.includes(i);
    const resultUsed = game.lastResult?.used?.includes(i);
    reels.setFlags(i, {
      held: (s === STATES.HOLD_SELECTION || s === STATES.SECOND_SPIN) && game.held[i],
      picked: s === STATES.SOLVE && picked,
      dim: (s === STATES.SOLVE && game.word.length > 0 && !picked) || (s === STATES.RESULT && !resultUsed),
    });
  }
}

function render() {
  renderLed($('led'), game, ui);
  ui.shake = false;
  renderReelFlags();
  lever.setReady(game.canPull && !ui.spinning);
}

function warn(text) {
  ui.warning = text;
  ui.shake = true;
  render();
  clearTimeout(warnTimer);
  warnTimer = setTimeout(() => { ui.warning = ''; if (game.state === STATES.SOLVE) render(); }, 1600);
}

// ---------- game events ----------
let activeSkip = null;
game.on(async (e) => {
  switch (e.type) {
    case 'spin': {
      ui.spinning = true;
      render();
      const spin = reels.spin(e.spinning, e.letters, { fast: save.fast, onStop: (i) => sfx.reelStop(i) });
      activeSkip = () => reels.finishSpins();
      await spin;
      activeSkip = null;
      ui.spinning = false;
      game.spinDone();
      break;
    }
    case 'state':
      if (e.state !== STATES.SOLVE) ui.warning = '';
      render();
      tutorial.update();
      break;
    case 'hold':
      sfx.hold(e.held);
      render();
      tutorial.update();
      break;
    case 'word':
      sfx.tap();
      render();
      break;
    case 'invalid':
      sfx.error();
      warn({ TOO_SHORT: 'TOO SHORT', NOT_A_WORD: `${e.word} IS NOT A WORD`, NOT_IN_HAND: 'USE THE REEL LETTERS' }[e.reason] || 'TRY AGAIN');
      break;
    case 'payout': {
      persist();
      const amount = e.result.score.total;
      if (amount > 0) sfx.win();
      const p = tray.payout(amount, e.coins, { fast: save.fast });
      activeSkip = () => p.skip();
      await Promise.all([p.done, new Promise((r) => setTimeout(r, amount ? 400 : 1400))]);
      activeSkip = null;
      game.payoutDone();
      break;
    }
    default:
  }
});

// Tap anywhere to skip the current spin or coin animation.
document.addEventListener('pointerdown', (ev) => {
  sfx.unlock();
  if (activeSkip && !ev.target.closest('.modal, .coach')) activeSkip();
}, true);

// ---------- input ----------
function onReelTap(i) {
  if (game.state === STATES.HOLD_SELECTION) game.toggleHold(i);
  else if (game.state === STATES.SOLVE) {
    const pos = game.word.indexOf(i);
    if (pos === -1) game.pick(i); else game.unpickAt(pos);
  }
}

// LED panel: hand tiles, word tiles (tap to remove, drag to reorder), buttons.
const led = $('led');
let drag = null;
led.addEventListener('click', (ev) => {
  const act = ev.target.closest('[data-act]')?.dataset.act;
  if (act === 'clear') game.clearWord();
  else if (act === 'pass') game.pass();
  else if (act === 'submit') game.submit();
  const hand = ev.target.closest('.tile.h');
  if (hand) {
    const i = Number(hand.dataset.i);
    if (game.word.includes(i)) game.unpickAt(game.word.indexOf(i)); else game.pick(i);
  }
});
led.addEventListener('pointerdown', (ev) => {
  const t = ev.target.closest('.tile.w');
  if (!t) return;
  drag = { from: Number(t.dataset.pos), x: ev.clientX, moved: false, el: t, to: null };
  t.setPointerCapture(ev.pointerId);
});
led.addEventListener('pointermove', (ev) => {
  if (!drag) return;
  if (Math.abs(ev.clientX - drag.x) > 8) drag.moved = true;
  if (!drag.moved) return;
  drag.el.classList.add('dragging');
  const tiles = [...led.querySelectorAll('.tile.w')];
  let to = tiles.length;
  for (let k = 0; k < tiles.length; k++) {
    const r = tiles[k].getBoundingClientRect();
    if (ev.clientX < r.left + r.width / 2) { to = k; break; }
  }
  tiles.forEach((t, k) => t.classList.toggle('drop-before', k === to && k !== drag.from && k !== drag.from + 1));
  drag.to = to;
});
led.addEventListener('pointerup', () => {
  if (!drag) return;
  const d = drag;
  drag = null;
  if (!d.moved) { game.unpickAt(d.from); return; }
  if (d.to === null) { render(); return; }
  const to = d.to > d.from ? d.to - 1 : d.to;
  if (to !== d.from) game.moveLetter(d.from, to); else render();
});
led.addEventListener('pointercancel', () => { drag = null; render(); });

document.addEventListener('keydown', (ev) => {
  if (game.state !== STATES.SOLVE || ev.metaKey || ev.ctrlKey) return;
  const k = ev.key.toUpperCase();
  if (ev.key === 'Enter') game.submit();
  else if (ev.key === 'Backspace') game.unpickAt(game.word.length - 1);
  else if (/^[A-Z]$/.test(k)) {
    const i = game.letters.findIndex((l, idx) => l === k && !game.word.includes(idx));
    if (i !== -1) game.pick(i);
  }
});

// ---------- tutorial ----------
const tutorial = createTutorial({
  config: CONFIG,
  game,
  els: {
    coach: $('coach'), coachText: $('coachText'), coachNext: $('coachNext'), coachSkip: $('coachSkip'),
    intro: $('introModal'), introGo: $('introGo'), demoReels: $('demoReels'), demoSum: $('demoSum'),
  },
  onStartPractice: () => game.setLetterSource(makeSource(TUTORIAL_HAND)),
  onFinish: () => {
    game.setLetterSource(normalSource);
    save.tutorialDone = true;
    writeSave(save);
    render();
  },
});
$('introSkip').addEventListener('click', () => tutorial.stop());

function startTutorial() {
  if (game.state !== STATES.READY) game.resetRound();
  tutorial.start();
}

// ---------- settings ----------
const settings = $('settingsModal');
$('optSound').checked = save.sound;
$('optFast').checked = save.fast;
$('settingsBtn').addEventListener('click', () => {
  const midSpin = ui.spinning || game.state === STATES.RESULT;
  $('optTutorial').disabled = midSpin;
  settings.hidden = false;
});
$('settingsClose').addEventListener('click', () => { settings.hidden = true; });
settings.addEventListener('click', (ev) => { if (ev.target === settings) settings.hidden = true; });
$('optSound').addEventListener('change', (ev) => { save.sound = ev.target.checked; setSoundEnabled(save.sound); writeSave(save); });
$('optFast').addEventListener('change', (ev) => { save.fast = ev.target.checked; writeSave(save); });
$('optTutorial').addEventListener('click', () => { settings.hidden = true; startTutorial(); });
$('optReset').addEventListener('click', () => {
  if (!confirm('Reset your coins to 0?')) return;
  game.coins = 0;
  persist();
  tray.sync(0);
});
$('helpBtn').addEventListener('click', () => {
  if (ui.spinning || game.state === STATES.RESULT) return;
  startTutorial();
});

// ---------- go ----------
render();
if (!save.tutorialDone || params.has('tutorial')) startTutorial();

// Expose for console debugging / playtesting.
window.slotwords = { game, CONFIG };
