// What the reels land on: letters, plain symbols and action symbols.

function weighted(entries, rng) {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  if (total <= 0) return null;
  let r = rng() * total;
  for (const [key, w] of entries) {
    r -= w;
    if (r < 0) return key;
  }
  return entries[entries.length - 1][0];
}

export const letterFace = (letter) => ({ type: 'letter', letter });
export const symbolFace = (id, kind) => ({ type: 'symbol', id, kind });

/** Turns 'S' or 'cherry' into a face. */
export function parseFace(token, config) {
  const t = String(token).trim();
  if (/^[A-Za-z]$/.test(t)) return letterFace(t.toUpperCase());
  const id = t.toLowerCase();
  if (config.plainSymbols[id]) return symbolFace(id, 'plain');
  if (config.actionSymbols[id]) return symbolFace(id, 'action');
  throw new Error(`Unknown reel face "${token}"`);
}

/**
 * Makes a face source. roll({ guessed }) returns one face per reel.
 * script: optional list of pulls, each a list of tokens, used before random pulls.
 */
export function createFaceSource({ config, rng, script = null }) {
  const letterEntries = Object.entries(config.letterWeights);
  const plainEntries = Object.entries(config.plainSymbols).map(([id, s]) => [id, s.weight]);
  const actionEntries = Object.entries(config.actionSymbols).map(([id, s]) => [id, s.weight]);
  const kindEntries = Object.entries(config.faceWeights);
  let pullIndex = 0;

  function randomLetter(guessed) {
    const pool = config.hideGuessedLetters ? letterEntries.filter(([l]) => !guessed.has(l)) : letterEntries;
    return weighted(pool, rng);
  }

  function roll({ guessed = new Set() } = {}) {
    const scripted = script && script[pullIndex];
    pullIndex += 1;
    if (scripted) return scripted.map((t) => parseFace(t, config));

    const faces = [];
    let actions = 0;
    for (let i = 0; i < config.reelCount; i++) {
      let kind = weighted(kindEntries, rng);
      if (kind === 'action' && actions >= config.maxActions) kind = 'plain';
      if (kind === 'letter') {
        const l = randomLetter(guessed);
        faces.push(l ? letterFace(l) : symbolFace(weighted(plainEntries, rng), 'plain'));
      } else if (kind === 'action') {
        actions += 1;
        faces.push(symbolFace(weighted(actionEntries, rng), 'action'));
      } else {
        faces.push(symbolFace(weighted(plainEntries, rng), 'plain'));
      }
    }

    // Guarantee a minimum number of letters by swapping out plain symbols.
    let letters = faces.filter((f) => f.type === 'letter').length;
    const plainSpots = faces.map((f, i) => (f.kind === 'plain' ? i : -1)).filter((i) => i >= 0);
    while (letters < config.minLetters && plainSpots.length) {
      const idx = plainSpots.splice(Math.floor(rng() * plainSpots.length), 1)[0];
      const l = randomLetter(guessed);
      if (!l) break;
      faces[idx] = letterFace(l);
      letters += 1;
    }
    return faces;
  }

  return { roll };
}

/** Plain symbols that appear 3+ times in a pull. */
export function findTriples(faces) {
  const counts = {};
  for (const f of faces) if (f.kind === 'plain') counts[f.id] = (counts[f.id] || 0) + 1;
  return Object.entries(counts).filter(([, n]) => n >= 3).map(([id]) => id);
}
