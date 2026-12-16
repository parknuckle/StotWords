// SlotWords tuning knobs. Everything here is meant to be changed during playtesting.

export const CONFIG = {
  reelCount: 6,

  // ---- economy ----
  startCoins: 20,
  pullCost: 1,            // coins per pull
  maxPulls: 8,            // pulls per puzzle
  // Coins paid for solving, by how many pulls you used (index 0 = solved after 1 pull).
  payouts: [31, 28, 25, 22, 19, 16, 13, 10],
  wrongGuessCostsPull: true,

  // ---- what a reel can land on ----
  // Rough share of reels that show each kind of face.
  faceWeights: { letter: 62, plain: 28, action: 10 },
  minLetters: 2,            // every pull shows at least this many letters
  maxActions: 1,            // at most this many action symbols per pull
  hideGuessedLetters: true, // reels don't offer letters you've already tried

  letterWeights: {
    A: 8, B: 2, C: 3, D: 4, E: 11, F: 2, G: 2, H: 4, I: 7, J: 1, K: 1, L: 4, M: 3,
    N: 6, O: 7, P: 2, Q: 1, R: 6, S: 6, T: 7, U: 3, V: 1, W: 2, X: 1, Y: 2, Z: 1,
  },
  vowels: 'AEIOU',

  // Plain symbols do nothing on their own: they just take a letter's place.
  // Three (or more) of the same one in a pull pays a small bonus.
  plainSymbols: {
    cherry:  { name: 'Cherries', weight: 30, triple: { coins: 5 } },
    diamond: { name: 'Diamonds', weight: 18, triple: { coins: 10 } },
    bar:     { name: 'Bars',     weight: 24, triple: { freePull: true } },
    lemon:   { name: 'Lemons',   weight: 28, triple: { coins: 0 } },
  },

  // Action symbols change the pull they land on.
  actionSymbols: {
    seven:     { name: 'Lucky 7',   good: true,  weight: 14, text: 'LUCKY 7! PICK ANY LETTER' },
    horseshoe: { name: 'Horseshoe', good: true,  weight: 20, text: 'HORSESHOE! A FREE LETTER' },
    bell:      { name: 'Bell',      good: true,  weight: 26, text: 'BELL! THIS PULL IS FREE' },
    cat:       { name: 'Black cat', good: false, weight: 20, text: 'BLACK CAT! COSTS AN EXTRA PULL' },
    ice:       { name: 'Ice',       good: false, weight: 20, text: 'ICE! VOWELS ARE FROZEN' },
  },

  // Visual tuning.
  maxFallingCoins: 30,
  maxPileCoins: 45,
  spin: { baseMs: 750, staggerMs: 170, fastBaseMs: 260, fastStaggerMs: 60 },
};

// Scripted pulls for testing and the tutorial. Each pull is 6 faces: a letter,
// or a symbol name (cherry, diamond, bar, lemon, seven, horseshoe, bell, cat, ice).
// From the URL: ?pulls=S,N,cherry,O,horseshoe,T|bell,W,B,lemon,O,A
// Pick a puzzle with ?puzzle=<id>; make random pulls repeatable with ?seed=42.
export const TUTORIAL = {
  puzzleId: 'tutorial',
  pulls: [
    ['S', 'N', 'cherry', 'O', 'horseshoe', 'T'],
    ['bell', 'W', 'lemon', 'B', 'A', 'cherry'],
  ],
};
