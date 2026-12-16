// Serves puzzles in a shuffled order without repeats until the bank runs out.

export function createPuzzleSource({ puzzles, rng, seen = [], onSeen = () => {}, skipIds = ['tutorial'] }) {
  const bank = puzzles.filter((p) => !skipIds.includes(p.id));
  const byId = Object.fromEntries(puzzles.map((p) => [p.id, p]));
  let seenSet = new Set(seen.filter((id) => byId[id]));
  let forced = [];

  return {
    /** Queue specific puzzles to come next (tests, tutorial). */
    force(...ids) { forced.push(...ids.filter((id) => byId[id])); },
    get(id) { return byId[id]; },
    next() {
      if (forced.length) return byId[forced.shift()];
      let pool = bank.filter((p) => !seenSet.has(p.id));
      if (!pool.length) { seenSet = new Set(); pool = bank; }
      const p = pool[Math.floor(rng() * pool.length)];
      seenSet.add(p.id);
      onSeen([...seenSet]);
      return p;
    },
  };
}
