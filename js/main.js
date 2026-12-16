// Wires the game rules to the cabinet UI.

import { CONFIG, TUTORIAL } from './config.js';
import { PUZZLES } from './puzzles.js';
import { createRng } from './logic/rng.js';
import { createFaceSource } from './logic/faces.js';
import { createPuzzleSource } from './logic/puzzles.js';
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
if (save.coins === null || save.coins === undefined) save.coins = CONFIG.startCoins;
setSoundEnabled(save.sound);

// ---------- sources ----------
const rng = createRng(params.get('seed'));
const scriptParam = params.get('pulls')?.split('|').map((p) => p.split(',')) || null;
const makeFaces = (script = null) => createFaceSource({ config: CONFIG, rng, script });
const normalFaces = makeFaces(scriptParam);
const puzzles = createPuzzleSource({
  puzzles: PUZZLES, rng, seen: save.seenPuzzles || [],
  onSeen: (ids) => { save.seenPuzzles = ids; writeSave(save); },
});
if (params.get('puzzle')) puzzles.force(params.get('puzzle'));

$('loading').remove();

const game = new Game({ config: CONFIG, faceSource: normalFaces, puzzleSource: puzzles, coins: save.coins, rng });
const ui = { spinning: false, flash: '', flashKind: '', freshLetters: new Set(), lost: false };
let flashTimer = null;

keepBulbsPlaced($('machine'));
const reels = createReels($('reels'), CONFIG, { onTap: onReelTap });
const tray = createCoinTray({ tray: $('tray'), pile: $('pile'), balanceEl: $('balance'), config: CONFIG, sfx });
tray.sync(game.coins);
const lever = createLever($('lever'), $('leverArm'), {
  canPull: () => game.canPull && !ui.spinning && !tray.busy,
  onPull: () => { sfx.lever(); game.pullLever(); },
  onRefuse: () => sfx.nope(),
});

function persist() { save.coins = game.coins; writeSave(save); }

// ---------- rendering ----------
function renderReelFlags() {
  const s = game.state;
  const p = game.pull;
  for (let i = 0; i < CONFIG.reelCount; i++) {
    const f = game.reelFaces[i];
    const inPick = s === STATES.PICK;
    const pickable = inPick && game.isPickable(i);
    const frozen = inPick && p?.frozen && f?.type === 'letter' && CONFIG.vowels.includes(f.letter);
    const isAction = f?.kind === 'action' && [STATES.PICK, STATES.READY].includes(s) && p?.action === f.id;
    const isTriple = f?.kind === 'plain' && p?.triples?.includes(f.id) && [STATES.PICK, STATES.READY].includes(s);
    reels.setFlags(i, {
      pickable,
      frozen,
      'lit-good': (isAction && CONFIG.actionSymbols[f.id].good) || isTriple,
      'lit-bad': isAction && !CONFIG.actionSymbols[f.id].good,
      dim: inPick && !pickable && !isAction && !isTriple,
    });
  }
}

function render() {
  renderLed($('led'), game, ui);
  renderReelFlags();
  lever.setReady(game.canPull && !ui.spinning);
}

function flash(text, kind = '', ms = 2200) {
  ui.flash = text;
  ui.flashKind = kind;
  render();
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => { ui.flash = ''; ui.flashKind = ''; ui.freshLetters.clear(); render(); }, ms);
}

// ---------- game events ----------
let activeSkip = null;
game.on(async (e) => {
  switch (e.type) {
    case 'puzzle':
      ui.freshLetters.clear();
      ui.lost = false;
      break;
    case 'spin': {
      ui.spinning = true;
      ui.flash = '';
      tray.sync(e.coins, false);
      persist();
      if (e.pull.paid) sfx.coin();
      render();
      const spin = reels.spin(e.faces, { fast: save.fast, onStop: (i) => sfx.reelStop(i) });
      activeSkip = () => reels.finishSpins();
      await spin;
      activeSkip = null;
      ui.spinning = false;
      game.spinDone();
      break;
    }
    case 'effects': {
      const p = e.pull;
      const notes = [];
      if (p.action === 'horseshoe' && p.freeLetter) { notes.push(`HORSESHOE! FREE ${p.freeLetter}`); ui.freshLetters.add(p.freeLetter); }
      if (p.action === 'bell') notes.push('BELL! THIS PULL IS FREE');
      for (const id of p.triples) {
        const t = CONFIG.plainSymbols[id];
        notes.push(t.triple.coins ? `3 ${t.name.toUpperCase()}! +${t.triple.coins} COINS`
          : t.triple.freePull ? `3 ${t.name.toUpperCase()}! FREE PULL` : `3 ${t.name.toUpperCase()}… SOUR!`);
      }
      if (p.action) (CONFIG.actionSymbols[p.action].good ? sfx.lucky : sfx.unlucky)();
      if (p.bonusCoins) { sfx.win(); tray.payout(p.bonusCoins, game.coins, { fast: save.fast }); }
      else if (p.refunded) tray.sync(game.coins, false);
      persist();
      if (notes.length) flash(notes.join(' · '), 'win', 2600);
      break;
    }
    case 'nothingToPick':
      flash('NO LETTERS TO PICK THIS TIME', 'warn');
      break;
    case 'picked':
      if (e.hit) {
        ui.freshLetters = new Set([e.letter]);
        sfx.hit();
        flash(`YES! ${e.count} ${e.letter}${e.count > 1 ? '’S' : ''}`, 'win');
      } else {
        sfx.miss();
        flash(`NO ${e.letter}`, 'warn');
      }
      break;
    case 'wrongGuess':
      sfx.error();
      flash(game.state === STATES.RESULT ? 'NOT QUITE!' : CONFIG.wrongGuessCostsPull ? 'NOT IT! THAT COST A PULL' : 'NOT IT!', 'warn');
      break;
    case 'state':
      if (e.state === STATES.PICK && game.pull?.wild) setTimeout(openWild, save.fast ? 150 : 600);
      render();
      tutorial.update();
      break;
    case 'payout': {
      persist();
      const { won, payout } = e.result;
      ui.flash = '';
      ui.freshLetters.clear();
      clearTimeout(flashTimer);
      ui.lost = !won;
      render();
      if (won) {
        sfx.win();
        const p = tray.payout(payout, e.coins, { fast: save.fast });
        activeSkip = () => p.skip();
        await Promise.all([p.done, wait(900)]);
      } else {
        sfx.unlucky();
        activeSkip = null;
        await wait(2600);
      }
      activeSkip = null;
      game.payoutDone();
      break;
    }
    default:
  }
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Tap anywhere to skip the current spin or coin animation.
document.addEventListener('pointerdown', (ev) => {
  sfx.unlock();
  if (activeSkip && !ev.target.closest('.modal, .coach')) activeSkip();
}, true);

// ---------- input ----------
function onReelTap(i) {
  if (game.state !== STATES.PICK) return;
  if (!game.pick(i)) sfx.nope();
}

$('led').addEventListener('click', (ev) => {
  const act = ev.target.closest('[data-act]')?.dataset.act;
  if (act === 'skip') game.skipPick();
  else if (act === 'solve') openSolve();
  else if (act === 'wild') openWild();
  else if (act === 'giveup') game.giveUp();
});

// Solve
const solveModal = $('solveModal');
function openSolve() {
  if (!game.canSolve) return;
  $('solveClue').textContent = game.puzzle.clue;
  $('solveNote').textContent = game.state === STATES.LAST_CHANCE ? 'Last chance: one free guess.'
    : CONFIG.wrongGuessCostsPull ? `Worth ${game.currentPayout} coins. A wrong guess costs a pull.` : '';
  $('solveInput').value = '';
  solveModal.hidden = false;
  setTimeout(() => $('solveInput').focus(), 50);
}
$('solveForm').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const v = $('solveInput').value.trim();
  if (!v) return;
  solveModal.hidden = true;
  game.solve(v);
});
$('solveCancel').addEventListener('click', () => { solveModal.hidden = true; });

// Lucky 7: pick any letter
const wildModal = $('wildModal');
function openWild() {
  if (game.state !== STATES.PICK || !game.pull?.wild) return;
  $('wildKeys').innerHTML = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((l) =>
    `<button class="key" data-l="${l}" ${game.guessed.has(l) ? 'disabled' : ''}>${l}</button>`).join('');
  wildModal.hidden = false;
}
$('wildKeys').addEventListener('click', (ev) => {
  const l = ev.target.closest('[data-l]')?.dataset.l;
  if (!l) return;
  wildModal.hidden = true;
  game.pickWild(l);
});
$('wildCancel').addEventListener('click', () => { wildModal.hidden = true; });

document.addEventListener('keydown', (ev) => {
  if (ev.metaKey || ev.ctrlKey || !solveModal.hidden || !wildModal.hidden) return;
  const k = ev.key.toUpperCase();
  if (ev.key === 'Enter' && game.canSolve) { ev.preventDefault(); openSolve(); return; }
  if (game.state !== STATES.PICK || !/^[A-Z]$/.test(k)) return;
  const i = game.reelFaces.findIndex((f, idx) => f?.letter === k && game.isPickable(idx));
  if (i !== -1) game.pick(i);
  else if (game.pull?.wild) game.pickWild(k);
});

// ---------- tutorial ----------
const tutorial = createTutorial({
  game,
  els: {
    coach: $('coach'), coachText: $('coachText'), coachNext: $('coachNext'), coachSkip: $('coachSkip'),
    intro: $('introModal'), introGo: $('introGo'), introSkip: $('introSkip'),
  },
  onStartPractice: () => {
    game.setFaceSource(makeFaces(TUTORIAL.pulls));
    puzzles.force(TUTORIAL.puzzleId);
    render();
  },
  onFinish: () => {
    game.setFaceSource(normalFaces);
    save.tutorialDone = true;
    writeSave(save);
    render();
  },
});
$('introSkip').addEventListener('click', () => tutorial.stop());

function startTutorial() {
  if (ui.spinning || game.state === STATES.RESULT || tray.busy) return;
  // Leave any puzzle in progress; the practice puzzle comes up on the next pull.
  game.state = STATES.NEXT_PUZZLE;
  game.puzzle = null;
  game.lastResult = null;
  render();
  tutorial.start();
}

// ---------- settings ----------
const settings = $('settingsModal');
$('optSound').checked = save.sound;
$('optFast').checked = save.fast;
$('settingsBtn').addEventListener('click', () => {
  $('optTutorial').disabled = ui.spinning || game.state === STATES.RESULT;
  settings.hidden = false;
});
$('settingsClose').addEventListener('click', () => { settings.hidden = true; });
settings.addEventListener('click', (ev) => { if (ev.target === settings) settings.hidden = true; });
$('optSound').addEventListener('change', (ev) => { save.sound = ev.target.checked; setSoundEnabled(save.sound); writeSave(save); });
$('optFast').addEventListener('change', (ev) => { save.fast = ev.target.checked; writeSave(save); });
$('optTutorial').addEventListener('click', () => { settings.hidden = true; startTutorial(); });
$('optReset').addEventListener('click', () => {
  if (!confirm(`Reset your coins to ${CONFIG.startCoins}?`)) return;
  game.coins = CONFIG.startCoins;
  persist();
  tray.sync(game.coins);
});
$('helpBtn').addEventListener('click', () => tutorial.showHelp());

// ---------- go ----------
render();
if (!save.tutorialDone || params.has('tutorial')) startTutorial();

// Exposed for console debugging / playtesting.
window.slotwords = { game, CONFIG, puzzles };
