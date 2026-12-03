// A small seeded random source (mulberry32) so a night, a forecast and a screenshot replay exactly.

export function createRandom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + (hi - lo) * next(),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
    weighted(entries, weightOf) {
      let total = 0;
      for (const entry of entries) total += weightOf(entry);
      let roll = next() * total;
      for (const entry of entries) {
        roll -= weightOf(entry);
        if (roll <= 0) return entry;
      }
      return entries[entries.length - 1];
    },
    get state() {
      return state;
    },
    set state(value) {
      state = value >>> 0;
    },
  };
}
