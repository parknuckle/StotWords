// Run with: node tests/logic.test.mjs
import assert from 'node:assert/strict';
import { CONFIG } from '../js/config.js';
import { PUZZLES } from '../js/puzzles.js';
import { createRng } from '../js/logic/rng.js';
import { createFaceSource, findTriples, parseFace } from '../js/logic/faces.js';
import { createPuzzleSource } from '../js/logic/puzzles.js';
import { Game, STATES, lettersOf } from '../js/logic/game.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('ok -', name); };

function makeGame({ pulls = null, puzzleId = 'tutorial', coins = 20, seed = 1, config = CONFIG } = {}) {
  const rng = createRng(seed);
  const puzzles = createPuzzleSource({ puzzles: PUZZLES, rng });
  if (puzzleId) puzzles.force(puzzleId);
  const g = new Game({ config, faceSource: createFaceSource({ config, rng, script: pulls }), puzzleSource: puzzles, coins, rng });
  const states = [];
  g.on((e) => { if (e.type === 'state') states.push(e.state); });
  return { g, states };
}
const P = (s) => s.split(',');

test('puzzle answers are letters and spaces, ids unique', () => {
  const ids = new Set();
  for (const p of PUZZLES) {
    assert.match(p.answer, /^[A-Z ]+$/, p.id);
    assert.ok(!ids.has(p.id), `duplicate ${p.id}`);
    ids.add(p.id);
  }
  assert.ok(PUZZLES.length >= 60);
});

test('payout table covers every pull and always beats what you spent', () => {
  assert.equal(CONFIG.payouts.length, CONFIG.maxPulls);
  CONFIG.payouts.forEach((p, i) => assert.ok(p > (i + 1) * CONFIG.pullCost));
});

test('random pulls: 6 faces, enough letters, at most one action', () => {
  const src = createFaceSource({ config: CONFIG, rng: createRng(5) });
  for (let k = 0; k < 3000; k++) {
    const faces = src.roll({ guessed: new Set() });
    assert.equal(faces.length, 6);
    assert.ok(faces.filter((f) => f.type === 'letter').length >= CONFIG.minLetters);
    assert.ok(faces.filter((f) => f.kind === 'action').length <= CONFIG.maxActions);
  }
});

test('reels skip letters already tried', () => {
  const src = createFaceSource({ config: CONFIG, rng: createRng(9) });
  const guessed = new Set('ESTAONRI');
  for (let k = 0; k < 500; k++) {
    for (const f of src.roll({ guessed })) if (f.type === 'letter') assert.ok(!guessed.has(f.letter));
  }
});

test('triples are spotted', () => {
  const faces = P('cherry,A,cherry,B,cherry,lemon').map((t) => parseFace(t, CONFIG));
  assert.deepEqual(findTriples(faces), ['cherry']);
});

test('a pull costs a coin and a pull; picking a letter reveals every copy', () => {
  const { g } = makeGame({ pulls: [P('S,N,cherry,O,lemon,T')] });
  g.pullLever();
  assert.equal(g.coins, 19);
  assert.equal(g.pullsUsed, 1);
  g.spinDone();
  assert.equal(g.state, STATES.PICK);
  assert.ok(g.pick(3)); // O
  assert.ok(g.revealed.has('O'));
  assert.equal(g.state, STATES.READY);
});

test('only one letter per pull', () => {
  const { g } = makeGame({ pulls: [P('S,N,cherry,O,lemon,T')] });
  g.pullLever(); g.spinDone();
  g.pick(0);
  assert.equal(g.pick(1), false);
});

test('a miss still uses the pick', () => {
  const { g } = makeGame({ pulls: [P('Z,N,cherry,O,lemon,T')] });
  g.pullLever(); g.spinDone();
  g.pick(0); // Z not in SNOW BOOTS
  assert.ok(!g.revealed.has('Z'));
  assert.ok(g.guessed.has('Z'));
  assert.equal(g.state, STATES.READY);
});

test('bell refunds the pull and the coin', () => {
  const { g } = makeGame({ pulls: [P('bell,W,lemon,B,A,cherry')] });
  g.pullLever(); g.spinDone();
  assert.equal(g.pullsUsed, 0);
  assert.equal(g.coins, 20);
});

test('black cat costs an extra pull', () => {
  const { g } = makeGame({ pulls: [P('cat,W,lemon,B,A,cherry')] });
  g.pullLever(); g.spinDone();
  assert.equal(g.pullsUsed, 2);
});

test('horseshoe reveals a letter that is in the answer', () => {
  const { g } = makeGame({ pulls: [P('horseshoe,Q,lemon,X,Z,cherry')] });
  g.pullLever(); g.spinDone();
  assert.ok(g.pull.freeLetter && g.answerLetters.has(g.pull.freeLetter));
  assert.ok(g.revealed.has(g.pull.freeLetter));
});

test('ice freezes vowels on the reels', () => {
  const { g } = makeGame({ pulls: [P('ice,O,lemon,S,A,cherry')] });
  g.pullLever(); g.spinDone();
  assert.equal(g.pick(1), false); // O frozen
  assert.ok(g.pick(3));           // S fine
});

test('lucky 7 lets you pick any letter', () => {
  const { g } = makeGame({ pulls: [P('seven,lemon,lemon,cherry,diamond,bar')] });
  g.pullLever(); g.spinDone();
  assert.equal(g.state, STATES.PICK);
  assert.ok(g.pickWild('B'));
  assert.ok(g.revealed.has('B'));
});

test('three cherries pay a bonus; three bars give a pull back', () => {
  let { g } = makeGame({ pulls: [P('cherry,cherry,cherry,A,B,lemon')] });
  g.pullLever(); g.spinDone();
  assert.equal(g.coins, 19 + CONFIG.plainSymbols.cherry.triple.coins);
  ({ g } = makeGame({ pulls: [P('bar,bar,bar,A,B,lemon')] }));
  g.pullLever(); g.spinDone();
  assert.equal(g.pullsUsed, 0);
});

test('a pull with nothing to pick moves straight on', () => {
  const { g } = makeGame({ pulls: [P('lemon,cherry,lemon,diamond,bar,lemon')] });
  g.pullLever(); g.spinDone();
  assert.equal(g.state, STATES.READY);
});

test('solving pays by pulls used, ignoring spaces', () => {
  const { g, states } = makeGame({ pulls: [P('S,N,cherry,O,lemon,T'), P('W,B,lemon,cherry,A,Q')] });
  g.pullLever(); g.spinDone(); g.pick(3);
  g.pullLever(); g.spinDone(); g.pick(0);
  const r = g.solve('snowboots');
  assert.ok(r.ok);
  assert.equal(g.lastResult.payout, CONFIG.payouts[1]);
  assert.equal(g.coins, 18 + CONFIG.payouts[1]);
  g.payoutDone();
  assert.deepEqual(states.slice(-2), ['RESULT', 'NEXT_PUZZLE']);
});

test('wrong guess costs a pull but not coins', () => {
  const { g } = makeGame({ pulls: [P('S,N,cherry,O,lemon,T')] });
  g.pullLever(); g.spinDone(); g.pick(0);
  g.solve('SNOW BOATS');
  assert.equal(g.pullsUsed, 2);
  assert.equal(g.coins, 19);
  assert.equal(g.state, STATES.READY);
});

test('running out of pulls gives one last chance, then the answer', () => {
  const { g } = makeGame({ pulls: Array(8).fill(P('Q,lemon,cherry,diamond,bar,lemon')), config: { ...CONFIG, hideGuessedLetters: false } });
  for (let k = 0; k < 8; k++) { g.pullLever(); g.spinDone(); if (g.state === STATES.PICK) g.skipPick(); }
  assert.equal(g.state, STATES.LAST_CHANCE);
  assert.equal(g.canPull, false);
  g.solve('WRONG ANSWER');
  assert.equal(g.state, STATES.RESULT);
  assert.equal(g.lastResult.won, false);
  assert.equal(g.lastResult.payout, 0);
});

test('revealing every letter by picking wins', () => {
  const { g } = makeGame({ puzzleId: 'a6', pulls: [P('seven,lemon,lemon,lemon,lemon,lemon')] }); // GIRAFFE
  g.pullLever(); g.spinDone();
  for (const l of 'GIRAF') { g.revealed.add(l); }
  g.revealed.delete('E');
  g.pickWild('E');
  assert.equal(g.state, STATES.RESULT);
  assert.ok(g.lastResult.won);
});

test('broke players still get to pull', () => {
  const { g } = makeGame({ pulls: [P('S,N,cherry,O,lemon,T')], coins: 0 });
  assert.ok(g.pullLever());
  assert.equal(g.coins, 0);
  assert.ok(g.pull.onTheHouse);
});

test('puzzles do not repeat until the bank is used up', () => {
  const src = createPuzzleSource({ puzzles: PUZZLES, rng: createRng(3) });
  const seen = new Set();
  for (let k = 0; k < PUZZLES.length - 1; k++) {
    const p = src.next();
    assert.ok(!seen.has(p.id));
    assert.notEqual(p.id, 'tutorial');
    seen.add(p.id);
  }
});

test('lettersOf strips spaces and punctuation', () => {
  assert.equal(lettersOf("Jack o' lantern"), 'JACKOLANTERN');
});

console.log(`\n${passed} tests passed`);
