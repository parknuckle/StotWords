// Scoring and word checks. Pure functions, no DOM.

export function letterValue(letter, values) {
  return values[letter] ?? 0;
}

/** Returns { total, parts: [{letter, value}] } for the letters actually used. */
export function scoreWord(word, values) {
  const parts = [...word.toUpperCase()].map((letter) => ({ letter, value: letterValue(letter, values) }));
  return { total: parts.reduce((s, p) => s + p.value, 0), parts };
}

/** "C(2) + A(1) + T(1) + S(1) = 5" */
export function formatBreakdown(score) {
  return `${score.parts.map((p) => `${p.letter}(${p.value})`).join(' + ')} = ${score.total}`;
}

/** True if `word` can be spelled using each available letter at most once. */
export function canSpell(word, letters) {
  const pool = [...letters];
  for (const ch of word.toUpperCase()) {
    const i = pool.indexOf(ch);
    if (i === -1) return false;
    pool.splice(i, 1);
  }
  return true;
}

/** Returns { ok: true } or { ok: false, reason }. */
export function validateWord(word, letters, dictionary, minLength) {
  const w = word.toUpperCase();
  if (w.length < minLength) return { ok: false, reason: 'TOO_SHORT' };
  if (!canSpell(w, letters)) return { ok: false, reason: 'NOT_IN_HAND' };
  if (!dictionary.has(w)) return { ok: false, reason: 'NOT_A_WORD' };
  return { ok: true };
}
