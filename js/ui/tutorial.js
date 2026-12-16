// First-time tutorial: an intro card with the symbol legend, then a guided practice puzzle.

import { STATES } from '../logic/game.js';
import { symbolSvg } from './symbols.js';

export function createTutorial({ game, els, onStartPractice, onFinish }) {
  let active = false;
  let practicing = false;
  let picksSeen = 0;

  for (const el of els.intro.querySelectorAll('[data-sym]')) el.innerHTML = symbolSvg(el.dataset.sym);

  const coachSay = (html, { next = null, place = 'bottom' } = {}) => {
    els.coach.hidden = false;
    els.coach.className = `coach ${place}`;
    els.coachText.innerHTML = html;
    els.coachNext.hidden = !next;
    els.coachNext.textContent = next || '';
  };
  const clearSpot = () => document.querySelectorAll('.spotlight').forEach((e) => e.classList.remove('spotlight'));
  const spot = (sel) => { clearSpot(); document.querySelectorAll(sel).forEach((e) => e.classList.add('spotlight')); };

  let helpOnly = false;
  function showHelp() {
    helpOnly = true;
    els.introGo.textContent = 'Got it';
    els.introSkip.hidden = true;
    els.intro.hidden = false;
  }

  function start() {
    helpOnly = false;
    els.introGo.textContent = 'Try a practice puzzle';
    els.introSkip.hidden = false;
    active = true;
    practicing = false;
    picksSeen = 0;
    els.coach.hidden = true;
    els.intro.hidden = false;
  }

  els.introGo.addEventListener('click', () => {
    els.intro.hidden = true;
    if (helpOnly) { helpOnly = false; return; }
    practicing = true;
    onStartPractice();
    update();
  });

  function update() {
    if (!active || !practicing) return;
    const s = game.state;
    if (s === STATES.NEXT_PUZZLE && !game.lastResult) {
      coachSay('Pull the <b>red lever</b> to spin. Each pull costs 1 coin.', { place: 'left' });
      spot('#lever');
    } else if (s === STATES.SPINNING) {
      clearSpot();
      coachSay('Spinning…', { place: 'left' });
    } else if (s === STATES.PICK) {
      picksSeen += 1;
      const idx = game.pickableIndices().map((i) => `.reel[data-i="${i}"]`).join(', ');
      if (idx) spot(idx); else clearSpot();
      const a = game.pull?.action;
      const lead = a === 'horseshoe'
        ? `The <b>horseshoe</b> gave you a free <b>${game.pull.freeLetter}</b>! `
        : a === 'bell' ? 'The <b>bell</b> makes this pull free! ' : '';
      coachSay(`${lead}Now <b>tap one letter</b> on the reels to try it in the puzzle. Symbols like the cherries and lemon are blanks.`);
    } else if (s === STATES.READY) {
      clearSpot();
      coachSay(picksSeen <= 1
        ? 'Pull again for more letters. You have 8 pulls, and fewer pulls means more coins.'
        : 'Know the answer? Tap <b>SOLVE</b> on the marquee and type it in. A wrong guess costs a pull.', { place: 'left' });
      if (picksSeen > 1) spot('[data-act="solve"]'); else spot('#lever');
    } else if (s === STATES.LAST_CHANCE) {
      clearSpot();
      coachSay('Out of pulls! You get one free guess.');
    } else if (s === STATES.RESULT) {
      clearSpot();
      coachSay('Coins drop into the tray. Tap anywhere to speed it up.');
    } else if (s === STATES.NEXT_PUZZLE) {
      clearSpot();
      coachSay('That’s it! Tap <b>?</b> anytime to see what the symbols do.', { next: 'Start playing' });
    }
  }

  function stop() {
    active = false;
    practicing = false;
    clearSpot();
    els.coach.hidden = true;
    els.intro.hidden = true;
    onFinish();
  }

  els.coachNext.addEventListener('click', stop);
  els.coachSkip.addEventListener('click', stop);

  return { start, showHelp, update, stop, get active() { return active; }, get practicing() { return practicing; } };
}
