// English word list (MIT-licensed list from the npm "word-list" package, trimmed to 2–6 letters).

export function dictionaryFromText(text) {
  const set = new Set(text.split(/\s+/).filter(Boolean).map((w) => w.toUpperCase()));
  return { has: (w) => set.has(w.toUpperCase()), size: set.size };
}

export async function loadDictionary(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load word list (${res.status})`);
  return dictionaryFromText(await res.text());
}
