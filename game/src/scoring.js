// Score, the dodge combo and feathers, as plain arithmetic: what a clean dodge is worth, what a
// cob is worth, and how many cobs buy a feather back. Kept apart from the world so the HUD and the
// end screen can read the same numbers without re-deriving them.
import { CORN, DODGE_POINTS, SCORE } from './config.js';

/** The multiplier a run of clean dodges earns: 1x, then 2x from three, 3x from six, 4x from ten. */
export function comboMultiplier(streak) {
  if (streak >= 10) return 4;
  if (streak >= 6) return 3;
  if (streak >= 3) return 2;
  return 1;
}

/** Points for one cleanly passed hazard, at the streak it was passed on. */
export function dodgeScore(streak) {
  return DODGE_POINTS * comboMultiplier(streak);
}

/** Points for a cob of corn. */
export function cornScore() {
  return CORN.points;
}

/** Points for the ground covered, so running further always shows in the score. */
export function distanceScore(metres) {
  return Math.floor(metres) * SCORE.perMetre;
}

/** How many feathers the corn has bought, capped at the three a bird can have. */
export function feathersFromCorn(cobs, max) {
  return Math.min(max, Math.floor(cobs / CORN.featherEvery));
}

/** A short name for the streak, for the HUD's flourish. */
export function streakName(streak) {
  if (streak >= 10) return 'UNTOUCHABLE';
  if (streak >= 6) return 'ON A ROLL';
  if (streak >= 3) return 'CLEAN';
  return '';
}
