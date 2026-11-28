// A seeded random number generator (mulberry32): the same seed lays out the same run, which is
// what makes a screenshot of ?shot=farmyard&seed=3 the same frame every time, and what lets the
// staged scenes be tuned against a fixed sequence. One instance belongs to one world.

export function createRandom(seed) {
  let state = seed >>> 0;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** A number in [min, max). */
  next.range = function range(min, max) {
    return min + next() * (max - min);
  };
  /** One of a list, evenly likely. */
  next.pick = function pick(list) {
    return list[Math.floor(next() * list.length)];
  };
  return next;
}
