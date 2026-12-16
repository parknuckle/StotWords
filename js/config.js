// SlotWords tuning knobs. Everything here is meant to be changed during playtesting.

export const CONFIG = {
  reelCount: 6,

  // Shortest word that counts.
  minWordLength: 2,

  // Coin value of each letter (Scrabble-style). The player earns the sum of the
  // letters actually used in the submitted word.
  letterValues: {
    A: 1, E: 1, I: 1, O: 1, U: 1, L: 1, N: 1, R: 1, S: 1, T: 1,
    B: 2, C: 2, D: 2, F: 2, G: 2, H: 2, M: 2, P: 2, V: 2, W: 2, Y: 2,
    J: 3, K: 3, Q: 3, X: 3, Z: 3,
  },

  // Relative chance of each letter landing on a reel (roughly Scrabble tile counts).
  letterWeights: {
    A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1, L: 4, M: 2,
    N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2, W: 2, X: 1, Y: 2, Z: 1,
  },

  // After every spin, make sure at least this many vowels are showing
  // (only unheld reels are ever changed to do this). Set to 0 to disable.
  minVowels: 1,
  vowels: 'AEIOU',

  // Word list: one big space-separated file of upper-case words.
  dictionaryUrl: 'data/words.txt',

  // Visual tuning.
  maxFallingCoins: 30,   // coins animated per payout (balance still gets the full amount)
  maxPileCoins: 45,     // coins drawn resting in the tray
  spin: { baseMs: 750, staggerMs: 170, fastBaseMs: 260, fastStaggerMs: 60 },
};

// Repeatable test hands. Load one with ?hand=<name> or give letters directly:
//   ?hand=CATSOW            first spin shows CATSOW, second spin is random
//   ?hand=STARKQ-STARED     first spin STARKQ, unheld reels then land on STARED's letters
// A seed makes random spins repeatable: ?seed=42
export const TEST_HANDS = {
  cats: ['CATSOW', 'CATSOW'],
  tutorial: ['STARKQ', 'STARED'],
  heavy: ['QUIZJX', 'QUIZKE'],
  novowel: ['BCDFGH', 'BCDFGH'],
};

// The scripted hand used by the practice round in the tutorial.
export const TUTORIAL_HAND = TEST_HANDS.tutorial;
