// Core game state machine. No DOM here: the renderer listens for events and
// calls back (spinDone / payoutDone) when its animations finish.
//
// READY → FIRST_SPIN → HOLD_SELECTION → SECOND_SPIN → SOLVE → RESULT → NEXT_ROUND → FIRST_SPIN …

import { scoreWord, validateWord } from './scoring.js';

export const STATES = Object.freeze({
  READY: 'READY',
  FIRST_SPIN: 'FIRST_SPIN',
  HOLD_SELECTION: 'HOLD_SELECTION',
  SECOND_SPIN: 'SECOND_SPIN',
  SOLVE: 'SOLVE',
  RESULT: 'RESULT',
  NEXT_ROUND: 'NEXT_ROUND',
});

export class Game {
  constructor({ config, letterSource, dictionary, coins = 0 }) {
    this.config = config;
    this.source = letterSource;
    this.dictionary = dictionary;
    this.coins = coins;
    this.state = STATES.READY;
    this.letters = Array(config.reelCount).fill('');
    this.held = Array(config.reelCount).fill(false);
    this.word = [];          // reel indices in the order the player picked them
    this.lastResult = null;  // { word, score, coins }
    this.listeners = new Set();
  }

  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(type, data = {}) { for (const fn of this.listeners) fn({ type, ...data, game: this }); }

  setLetterSource(source) { this.source = source; }

  get canPull() {
    return [STATES.READY, STATES.HOLD_SELECTION, STATES.NEXT_ROUND].includes(this.state);
  }

  get currentWord() { return this.word.map((i) => this.letters[i]).join(''); }

  pullLever() {
    if (!this.canPull) return false;
    if (this.state === STATES.HOLD_SELECTION) {
      const spinning = this.held.map((h) => !h);
      this.letters = this.source.roll(this.letters, this.held);
      this.setState(STATES.SECOND_SPIN);
      this.emit('spin', { spinning, letters: [...this.letters] });
    } else {
      this.held.fill(false);
      this.word = [];
      this.lastResult = null;
      this.letters = this.source.roll(this.letters, this.held);
      this.setState(STATES.FIRST_SPIN);
      this.emit('spin', { spinning: this.held.map(() => true), letters: [...this.letters] });
    }
    return true;
  }

  /** Renderer calls this when the reels have stopped. */
  spinDone() {
    if (this.state === STATES.FIRST_SPIN) this.setState(STATES.HOLD_SELECTION);
    else if (this.state === STATES.SECOND_SPIN) {
      this.held.fill(false);
      this.setState(STATES.SOLVE);
    }
  }

  toggleHold(i) {
    if (this.state !== STATES.HOLD_SELECTION) return false;
    this.held[i] = !this.held[i];
    this.emit('hold', { index: i, held: this.held[i] });
    return true;
  }

  // --- building a word ---
  pick(i) {
    if (this.state !== STATES.SOLVE || this.word.includes(i)) return false;
    this.word.push(i);
    this.emit('word');
    return true;
  }

  unpickAt(position) {
    if (this.state !== STATES.SOLVE) return false;
    this.word.splice(position, 1);
    this.emit('word');
    return true;
  }

  /** Move a picked letter to a new spot in the word. */
  moveLetter(from, to) {
    if (this.state !== STATES.SOLVE) return false;
    const [idx] = this.word.splice(from, 1);
    this.word.splice(Math.max(0, Math.min(to, this.word.length)), 0, idx);
    this.emit('word');
    return true;
  }

  clearWord() {
    if (this.state !== STATES.SOLVE) return false;
    this.word = [];
    this.emit('word');
    return true;
  }

  submit() {
    if (this.state !== STATES.SOLVE) return { ok: false, reason: 'WRONG_STATE' };
    const word = this.currentWord;
    const check = validateWord(word, this.letters, this.dictionary, this.config.minWordLength);
    if (!check.ok) {
      this.emit('invalid', { word, reason: check.reason });
      return check;
    }
    const score = scoreWord(word, this.config.letterValues);
    this.coins += score.total;
    this.lastResult = { word, score, used: [...this.word] };
    this.setState(STATES.RESULT);
    this.emit('payout', { result: this.lastResult, coins: this.coins });
    return { ok: true, score };
  }

  /** Give up on this hand: no coins, no penalty. */
  pass() {
    if (this.state !== STATES.SOLVE) return false;
    this.lastResult = { word: '', score: { total: 0, parts: [] }, used: [] };
    this.setState(STATES.RESULT);
    this.emit('payout', { result: this.lastResult, coins: this.coins });
    return true;
  }

  /** Renderer calls this once the coin animation has finished (or was skipped). */
  payoutDone() {
    if (this.state !== STATES.RESULT) return;
    this.word = [];
    this.setState(STATES.NEXT_ROUND);
  }

  /** Abandon the current hand (used when the tutorial is replayed). */
  resetRound() {
    this.held.fill(false);
    this.word = [];
    this.lastResult = null;
    this.setState(STATES.READY);
  }

  setState(s) {
    const prev = this.state;
    this.state = s;
    this.emit('state', { state: s, prev });
  }
}
