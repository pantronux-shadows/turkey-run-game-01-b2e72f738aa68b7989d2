// The hazards the farmer and his kitchen throw at the turkey, as data: how big each one is, where
// it sits in the air, how fast it hurries, and what the turkey has to do about it. The world moves
// them and tests them; this file only says what they are.
//
// Every hazard is dodged one of three ways, and each way is a different key:
//   jump  - it sits on the ground (a planted carving knife, a rolling pumpkin, a pot, an oven)
//   duck  - it flies at chest height (a thrown knife, a cleaver, a swinging pan)
//   hide  - it is a hay bale: tuck down behind it and the farmer loses sight of you
import { FIELD } from './config.js';

export const KIND_KNIFE_GROUND = 'knifeGround';
export const KIND_KNIFE_FLYING = 'knifeFlying';
export const KIND_CLEAVER = 'cleaver';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_HAY_BALE = 'hayBale';
export const KIND_POT = 'pot';
export const KIND_PAN = 'pan';
export const KIND_OVEN = 'oven';

/** Ground hazards stand on the field; flying ones hang at a height a standing bird cannot pass. */
/**
 * The hazards the farmer and his kitchen throw at the turkey, as data: how big each one is, where
 * it sits in the air, how fast it hurries, and what the turkey has to do about it.
 *
 * The heights are chosen so the answer is always readable from the picture: a ground hazard tops
 * out below the bird's chest, so a jump clears it; an air hazard fills the band his head and neck
 * occupy (500 to 560 on a 596-pixel field) and stops above his tucked body, so a duck clears it.
 */
export const HAZARD_KINDS = {
  knifeGround: { width: 58, height: 62, ground: true, extraSpeed: 0, label: 'carving knife' },
  knifeFlying: { width: 56, height: 60, ground: false, bottom: 36, extraSpeed: 40, label: 'thrown knife' },
  cleaver: { width: 74, height: 62, ground: false, bottom: 36, extraSpeed: 90, label: 'cleaver' },
  pumpkin: { width: 74, height: 46, ground: true, extraSpeed: 55, label: 'pumpkin' },
  hayBale: { width: 124, height: 76, ground: true, extraSpeed: 0, cover: true, label: 'hay bale' },
  pot: { width: 98, height: 58, ground: true, extraSpeed: 0, label: 'boiling pot' },
  pan: { width: 66, height: 58, ground: false, bottom: 36, extraSpeed: 70, label: 'flying pan' },
  oven: { width: 196, height: 44, ground: true, extraSpeed: 0, label: 'oven' },
};

/**
 * Where a hazard's box is when it spawns off the right edge of the field. A flying one is
 * measured from the ground up, so the same number means the same height on every screen.
 */
export function hazardGeometry(kind) {
  const spec = HAZARD_KINDS[kind];
  const height = spec.height;
  const y = spec.ground ? FIELD.groundY - height : FIELD.groundY - spec.bottom - height;
  return { width: spec.width, height, y };
}

/** True for the bale, the one hazard a duck does not merely avoid but uses as cover. */
export function isCover(kind) {
  return HAZARD_KINDS[kind].cover === true;
}

/** The kinds a stage may throw, weighted toward the ones it is about. */
export function kindWeights(stage) {
  const weights = [];
  for (const kind of stage.kinds) {
    const spec = HAZARD_KINDS[kind];
    let weight = spec.cover ? 0.9 : 1;
    if (kind === KIND_KNIFE_GROUND) weight = 1.6;
    if (kind === KIND_KNIFE_FLYING) weight = 1.4;
    if (kind === KIND_OVEN && stage.id === 'kitchen') weight = 1.2;
    weights.push(weight);
  }
  return weights;
}

/** Pick a kind for the stage, by weight. */
export function pickKind(stage, random) {
  const kinds = stage.kinds;
  const weights = kindWeights(stage);
  let total = 0;
  for (const weight of weights) total += weight;
  let roll = random() * total;
  for (let index = 0; index < kinds.length; index += 1) {
    roll -= weights[index];
    if (roll <= 0) return kinds[index];
  }
  return kinds[kinds.length - 1];
}
