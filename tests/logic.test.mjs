// Run with: node tests/logic.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG, TEST_HANDS } from '../js/config.js';
import { createRng } from '../js/logic/rng.js';
import { createLetterSource } from '../js/logic/letters.js';
import { scoreWord, formatBreakdown, canSpell } from '../js/logic/scoring.js';
import { dictionaryFromText } from '../js/logic/dictionary.js';
import { Game, STATES } from '../js/logic/game.js';

const dict = dictionaryFromText(readFileSync(new URL('../data/words.txt', import.meta.url), 'utf8'));
let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('ok -', name); };

const source = (opts = {}) => createLetterSource({
  weights: CONFIG.letterWeights, vowels: CONFIG.vowels, minVowels: CONFIG.minVowels,
  rng: createRng(opts.seed ?? 1), script: opts.script ?? null,
});

test('CATS scores 5 coins', () => {
  const s = scoreWord('CATS', CONFIG.letterValues);
  assert.equal(s.total, 5);
  assert.equal(formatBreakdown(s), 'C(2) + A(1) + T(1) + S(1) = 5');
});

test('every letter has a value of 1-3', () => {
  for (const l of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') assert.ok([1, 2, 3].includes(CONFIG.letterValues[l]), l);
});

test('canSpell respects letter counts', () => {
  assert.ok(canSpell('CATS', ['C', 'A', 'T', 'S', 'O', 'W']));
  assert.ok(!canSpell('TATS', ['C', 'A', 'T', 'S', 'O', 'W']));
});

test('dictionary has common words, not junk', () => {
  for (const w of ['CATS', 'COW', 'STARED', 'QI']) assert.ok(dict.has(w), w);
  assert.ok(!dict.has('XQZT'));
});

test('same seed gives same hands', () => {
  const a = source({ seed: 42 }).roll(Array(6).fill(''), Array(6).fill(false));
  const b = source({ seed: 42 }).roll(Array(6).fill(''), Array(6).fill(false));
  assert.deepEqual(a, b);
});

test('random spins always show at least one vowel', () => {
  const s = source({ seed: 7 });
  for (let i = 0; i < 2000; i++) {
    const hand = s.roll(Array(6).fill(''), Array(6).fill(false));
    assert.ok(hand.some((l) => 'AEIOU'.includes(l)), hand.join(''));
  }
});

function playScripted(script) {
  const g = new Game({ config: CONFIG, letterSource: source({ script }), dictionary: dict });
  const states = [g.state];
  g.on((e) => { if (e.type === 'state') states.push(e.state); });
  return { g, states };
}

test('full round follows the state flow and pays only used letters', () => {
  const { g, states } = playScripted(TEST_HANDS.tutorial);
  assert.ok(g.pullLever());
  assert.equal(g.letters.join(''), 'STARKQ');
  g.spinDone();
  [0, 1, 2, 3].forEach((i) => g.toggleHold(i));
  assert.ok(g.pullLever());
  assert.equal(g.letters.join(''), 'STARED');
  g.spinDone();
  [0, 1, 2, 3].forEach((i) => g.pick(i)); // STAR
  const r = g.submit();
  assert.ok(r.ok);
  assert.equal(g.coins, 4);
  g.payoutDone();
  assert.deepEqual(states, ['READY', 'FIRST_SPIN', 'HOLD_SELECTION', 'SECOND_SPIN', 'SOLVE', 'RESULT', 'NEXT_ROUND']);
  assert.ok(g.pullLever());
  assert.equal(g.state, STATES.FIRST_SPIN);
  assert.ok(g.held.every((h) => !h));
});

test('held reels do not change on second spin', () => {
  const g = new Game({ config: CONFIG, letterSource: source({ seed: 3 }), dictionary: dict });
  g.pullLever(); g.spinDone();
  const before = [...g.letters];
  g.toggleHold(1); g.toggleHold(4);
  g.pullLever();
  assert.equal(g.letters[1], before[1]);
  assert.equal(g.letters[4], before[4]);
});

test('lever does nothing while spinning or solving', () => {
  const { g } = playScripted(TEST_HANDS.cats);
  g.pullLever();
  assert.equal(g.pullLever(), false);
  g.spinDone(); g.pullLever(); g.spinDone();
  assert.equal(g.state, STATES.SOLVE);
  assert.equal(g.pullLever(), false);
});

test('invalid word keeps you in SOLVE with no coins', () => {
  const { g } = playScripted(['CATSOW', 'CATSOW']);
  g.pullLever(); g.spinDone(); g.pullLever(); g.spinDone();
  [5, 3, 0].forEach((i) => g.pick(i)); // WSC
  const r = g.submit();
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'NOT_A_WORD');
  assert.equal(g.state, STATES.SOLVE);
  assert.equal(g.coins, 0);
});

test('moving letters reorders the word', () => {
  const { g } = playScripted(['CATSOW', 'CATSOW']);
  g.pullLever(); g.spinDone(); g.pullLever(); g.spinDone();
  [2, 1, 0].forEach((i) => g.pick(i)); // TAC
  g.moveLetter(2, 0); // CTA
  g.moveLetter(2, 1); // CAT
  assert.equal(g.currentWord, 'CAT');
  assert.ok(g.submit().ok);
  assert.equal(g.coins, 4);
});

test('pass gives zero coins and moves on', () => {
  const { g } = playScripted(['BCDFGH', 'BCDFGH']);
  g.pullLever(); g.spinDone(); g.pullLever(); g.spinDone();
  assert.ok(g.pass());
  assert.equal(g.coins, 0);
  g.payoutDone();
  assert.equal(g.state, STATES.NEXT_ROUND);
});

console.log(`\n${passed} tests passed`);
