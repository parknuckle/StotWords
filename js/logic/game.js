// Core game rules. No DOM here: the renderer listens for events and calls back
// (spinDone / payoutDone) when its animations finish.
//
// NEXT_PUZZLE → (pull) SPINNING → PICK → READY → (pull) SPINNING → … → RESULT → NEXT_PUZZLE
// Out of pulls without solving → LAST_CHANCE (one free guess) → RESULT.

import { findTriples } from './faces.js';

export const STATES = Object.freeze({
  READY: 'READY',             // puzzle in play, waiting for a pull (or a solve)
  SPINNING: 'SPINNING',
  PICK: 'PICK',               // choose one letter from the reels
  LAST_CHANCE: 'LAST_CHANCE', // out of pulls: solve now or give up
  RESULT: 'RESULT',
  NEXT_PUZZLE: 'NEXT_PUZZLE', // between puzzles; pulling starts the next one
});

export const lettersOf = (text) => text.toUpperCase().replace(/[^A-Z]/g, '');

export class Game {
  constructor({ config, faceSource, puzzleSource, coins, rng = Math.random }) {
    this.rng = rng;
    this.config = config;
    this.faces = faceSource;
    this.puzzles = puzzleSource;
    this.coins = coins ?? config.startCoins;
    this.state = STATES.NEXT_PUZZLE;
    this.puzzle = null;
    this.revealed = new Set();
    this.guessed = new Set();
    this.pullsUsed = 0;
    this.reelFaces = Array.from({ length: config.reelCount }, () => null);
    this.pull = null;       // details of the current pull
    this.lastResult = null;
    this.listeners = new Set();
  }

  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(type, data = {}) { for (const fn of this.listeners) fn({ type, ...data, game: this }); }
  setState(s) { const prev = this.state; this.state = s; this.emit('state', { state: s, prev }); }

  setFaceSource(src) { this.faces = src; }
  setPuzzleSource(src) { this.puzzles = src; }

  get pullsLeft() { return Math.max(0, this.config.maxPulls - this.pullsUsed); }
  get canPull() {
    return this.state === STATES.NEXT_PUZZLE || (this.state === STATES.READY && this.pullsLeft > 0);
  }
  get canSolve() { return [STATES.READY, STATES.PICK, STATES.LAST_CHANCE].includes(this.state); }
  get answerLetters() { return new Set(lettersOf(this.puzzle?.answer || '')); }
  get isSolved() { return [...this.answerLetters].every((l) => this.revealed.has(l)); }
  get currentPayout() {
    const p = this.config.payouts;
    return p[Math.min(Math.max(this.pullsUsed, 1), p.length) - 1];
  }

  /** Letters on the reels you're allowed to pick right now. */
  pickableIndices() {
    if (this.state !== STATES.PICK || !this.pull) return [];
    return this.reelFaces.map((f, i) => i).filter((i) => this.isPickable(i));
  }
  isPickable(i) {
    const f = this.reelFaces[i];
    if (!f || f.type !== 'letter' || this.guessed.has(f.letter)) return false;
    if (this.pull?.frozen && this.config.vowels.includes(f.letter)) return false;
    return true;
  }

  startPuzzle(puzzle) {
    this.puzzle = puzzle || this.puzzles.next();
    this.revealed = new Set();
    this.guessed = new Set();
    this.pullsUsed = 0;
    this.pull = null;
    this.lastResult = null;
    this.emit('puzzle', { puzzle: this.puzzle });
  }

  pullLever() {
    if (!this.canPull) return false;
    if (this.state === STATES.NEXT_PUZZLE) this.startPuzzle();
    const cost = this.config.pullCost;
    const paid = this.coins >= cost ? cost : 0;
    this.coins -= paid;
    this.pullsUsed += 1;
    this.reelFaces = this.faces.roll({ guessed: this.guessed });
    const action = this.reelFaces.find((f) => f.kind === 'action')?.id || null;
    this.pull = { paid, onTheHouse: paid === 0 && cost > 0, action, triples: findTriples(this.reelFaces), wild: false, frozen: false, freeLetter: null, bonusCoins: 0, refunded: false };
    this.setState(STATES.SPINNING);
    this.emit('spin', { faces: [...this.reelFaces], pull: this.pull, coins: this.coins });
    return true;
  }

  /** Renderer calls this when the reels have stopped: apply symbol effects. */
  spinDone() {
    if (this.state !== STATES.SPINNING) return;
    const p = this.pull;
    const { actionSymbols, plainSymbols } = this.config;
    if (p.action === 'bell') { this.pullsUsed -= 1; this.coins += p.paid; p.refunded = true; }
    if (p.action === 'cat') this.pullsUsed = Math.min(this.config.maxPulls, this.pullsUsed + 1);
    if (p.action === 'seven') p.wild = true;
    if (p.action === 'ice') p.frozen = true;
    if (p.action === 'horseshoe') {
      const hidden = [...this.answerLetters].filter((l) => !this.revealed.has(l));
      if (hidden.length) {
        // Prefer a letter that isn't also sitting on the reels, so it doesn't waste a choice.
        const onReels = new Set(this.reelFaces.filter((f) => f.type === 'letter').map((f) => f.letter));
        const pool = hidden.filter((l) => !onReels.has(l));
        const pickFrom = pool.length ? pool : hidden;
        p.freeLetter = pickFrom[Math.floor(this.rng() * pickFrom.length)];
        this.revealed.add(p.freeLetter);
        this.guessed.add(p.freeLetter);
      }
    }
    for (const id of p.triples) {
      const t = plainSymbols[id].triple || {};
      if (t.coins) { this.coins += t.coins; p.bonusCoins += t.coins; }
      if (t.freePull && !p.refunded) { this.pullsUsed = Math.max(0, this.pullsUsed - 1); p.refunded = true; }
    }
    this.emit('effects', { pull: p, actionInfo: p.action ? actionSymbols[p.action] : null });

    if (this.isSolved) return this.finish(true);
    const anyLetter = this.reelFaces.some((_, i) => this.isPickable(i));
    if (p.wild || anyLetter) this.setState(STATES.PICK);
    else {
      // Nothing to pick (all symbols, or only frozen / already-tried letters).
      this.emit('nothingToPick');
      this.afterPick();
    }
  }

  /** Pick the letter on reel i. */
  pick(i) {
    if (this.state !== STATES.PICK || !this.isPickable(i)) return false;
    return this.guessLetter(this.reelFaces[i].letter, i);
  }

  /** Pick any letter (Lucky 7). */
  pickWild(letter) {
    const l = String(letter).toUpperCase();
    if (this.state !== STATES.PICK || !this.pull?.wild || !/^[A-Z]$/.test(l) || this.guessed.has(l)) return false;
    return this.guessLetter(l, -1);
  }

  guessLetter(letter, reelIndex) {
    this.guessed.add(letter);
    const hit = this.answerLetters.has(letter);
    if (hit) this.revealed.add(letter);
    const count = hit ? lettersOf(this.puzzle.answer).split('').filter((c) => c === letter).length : 0;
    this.emit('picked', { letter, hit, count, reelIndex });
    if (this.isSolved) { this.finish(true); return true; }
    this.afterPick();
    return true;
  }

  /** Skip picking this pull. */
  skipPick() {
    if (this.state !== STATES.PICK) return false;
    this.afterPick();
    return true;
  }

  afterPick() {
    this.pull = { ...this.pull, wild: false, frozen: false };
    if (this.pullsLeft <= 0) this.setState(STATES.LAST_CHANCE);
    else this.setState(STATES.READY);
  }

  /** Try to solve the whole puzzle. */
  solve(guess) {
    if (!this.canSolve) return { ok: false, reason: 'WRONG_STATE' };
    const g = lettersOf(guess);
    if (!g) return { ok: false, reason: 'EMPTY' };
    if (g === lettersOf(this.puzzle.answer)) { this.finish(true); return { ok: true }; }
    const wasLast = this.state === STATES.LAST_CHANCE;
    if (this.config.wrongGuessCostsPull && !wasLast) this.pullsUsed = Math.min(this.config.maxPulls, this.pullsUsed + 1);
    this.emit('wrongGuess', { guess: guess.toUpperCase() });
    if (wasLast) this.finish(false);
    else if (this.pullsLeft <= 0 && this.state === STATES.READY) this.setState(STATES.LAST_CHANCE);
    else this.emit('state', { state: this.state, prev: this.state });
    return { ok: false, reason: 'WRONG' };
  }

  giveUp() {
    if (this.state !== STATES.LAST_CHANCE && this.state !== STATES.READY) return false;
    this.finish(false);
    return true;
  }

  finish(won) {
    for (const l of this.answerLetters) this.revealed.add(l);
    const payout = won ? this.currentPayout : 0;
    this.coins += payout;
    this.lastResult = { won, payout, pullsUsed: Math.max(1, this.pullsUsed), answer: this.puzzle.answer };
    this.setState(STATES.RESULT);
    this.emit('payout', { result: this.lastResult, coins: this.coins });
  }

  payoutDone() {
    if (this.state === STATES.RESULT) this.setState(STATES.NEXT_PUZZLE);
  }
}
