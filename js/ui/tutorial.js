// First-time tutorial: an intro card explaining letter values, then one guided practice round.

import { STATES } from '../logic/game.js';
import { scoreWord } from '../logic/scoring.js';

export function createTutorial({ config, game, els, onStartPractice, onFinish }) {
  let active = false;
  let timers = [];

  const coachSay = (html, { next = null, top = false } = {}) => {
    els.coach.hidden = false;
    els.coach.classList.toggle('top', top);
    els.coachText.innerHTML = html;
    els.coachNext.hidden = !next;
    els.coachNext.textContent = next || '';
  };

  const clearSpot = () => document.querySelectorAll('.spotlight').forEach((e) => e.classList.remove('spotlight'));
  const spot = (sel) => { clearSpot(); document.querySelectorAll(sel).forEach((e) => e.classList.add('spotlight')); };

  function showIntro() {
    timers.forEach(clearTimeout); timers = [];
    const demo = 'CATS';
    els.demoReels.innerHTML = [...demo].map((l) =>
      `<div class="reel"><div class="strip"><div class="cell"><span class="letter">${l}</span><span class="val">${config.letterValues[l]}</span></div></div><div class="reel-shade"></div></div>`).join('');
    const score = scoreWord(demo, config.letterValues);
    els.demoSum.innerHTML = '';
    let text = '';
    score.parts.forEach((p, i) => {
      timers.push(setTimeout(() => {
        text += `${i ? ' + ' : ''}${p.letter}(${p.value})`;
        els.demoSum.innerHTML = text;
      }, 500 + i * 550));
    });
    timers.push(setTimeout(() => { els.demoSum.innerHTML = `${text} = <b>${score.total} coins</b>`; }, 500 + score.parts.length * 550));
    els.intro.hidden = false;
  }

  function start() {
    active = true;
    showIntro();
  }

  els.introGo.addEventListener('click', () => {
    els.intro.hidden = true;
    onStartPractice();
    update();
  });

  function update() {
    if (!active || !els.intro.hidden) return;
    const s = game.state;
    if (s === STATES.READY || (s === STATES.NEXT_ROUND && !game.lastResult)) {
      coachSay('Pull the <b>red lever</b> (tap or drag it down) to spin all six reels.');
      spot('#lever');
    } else if (s === STATES.FIRST_SPIN || s === STATES.SECOND_SPIN) {
      clearSpot();
      coachSay('Spinning…');
    } else if (s === STATES.HOLD_SELECTION) {
      if (!game.held.some(Boolean)) {
        coachSay('Tap <b>S, T, A</b> and <b>R</b> to hold them. Held reels glow green and won\'t spin again.', { top: true });
        spot('.reel[data-i="0"], .reel[data-i="1"], .reel[data-i="2"], .reel[data-i="3"]');
      } else {
        coachSay('Now pull the lever again. Only the reels that aren\'t held will spin.', { top: true });
        spot('#lever');
      }
    } else if (s === STATES.SOLVE) {
      clearSpot();
      const hasStared = ['S', 'T', 'A', 'R', 'E', 'D'].every((l) => game.letters.includes(l));
      coachSay(`Tap letters to build a word, in order. Tap a letter in your word to take it back, or drag it to move it.
        ${hasStared ? 'Try <b>STARED</b> for 7 coins, or any word you like,' : 'Make any word you like,'} then tap <b>SUBMIT</b>.`, { top: true });
    } else if (s === STATES.RESULT) {
      clearSpot();
      coachSay('Coins drop into the tray and your balance goes up. Tap anywhere to speed it up.');
    } else if (s === STATES.NEXT_ROUND) {
      clearSpot();
      coachSay('That\'s the whole game: spin, hold, spin, make a word, collect coins. You can replay this from Settings.', { next: 'Start playing' });
    }
  }

  function stop() {
    active = false;
    clearSpot();
    els.coach.hidden = true;
    els.intro.hidden = true;
    timers.forEach(clearTimeout);
    onFinish();
  }

  els.coachNext.addEventListener('click', stop);
  els.coachSkip.addEventListener('click', stop);

  return { start, update, stop, get active() { return active; } };
}
