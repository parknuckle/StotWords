// Letter generation: weighted random letters, plus scripted hands for tests and the tutorial.

export function createWeightedPicker(weights, rng) {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  return function pick(filter) {
    const pool = filter ? entries.filter(([l]) => filter(l)) : entries;
    const poolTotal = filter ? pool.reduce((s, [, w]) => s + w, 0) : total;
    let r = rng() * poolTotal;
    for (const [letter, w] of pool) {
      r -= w;
      if (r < 0) return letter;
    }
    return pool[pool.length - 1][0];
  };
}

/**
 * Makes a letter source. Each spin asks it for new letters for the unheld reels.
 * options.script: optional list of hand strings, one per spin (e.g. ['STARKQ', 'STARED']).
 * Once the script runs out, letters are random.
 */
export function createLetterSource({ weights, vowels, minVowels, rng, script = null }) {
  const pick = createWeightedPicker(weights, rng);
  const isVowel = (l) => vowels.includes(l);
  let spinIndex = 0;

  function roll(current, held) {
    const scripted = script && script[spinIndex] ? script[spinIndex].toUpperCase() : null;
    spinIndex += 1;
    const next = current.map((letter, i) => {
      if (held[i]) return letter;
      if (scripted && scripted[i]) return scripted[i];
      return pick();
    });

    if (!scripted && minVowels > 0) {
      const unheld = next.map((_, i) => i).filter((i) => !held[i]);
      let vowelCount = next.filter(isVowel).length;
      // Swap random unheld consonants for vowels until the minimum is met.
      const candidates = unheld.filter((i) => !isVowel(next[i]));
      while (vowelCount < minVowels && candidates.length) {
        const k = Math.floor(rng() * candidates.length);
        const idx = candidates.splice(k, 1)[0];
        next[idx] = pick(isVowel);
        vowelCount += 1;
      }
    }
    return next;
  }

  return { roll, reset() { spinIndex = 0; } };
}
