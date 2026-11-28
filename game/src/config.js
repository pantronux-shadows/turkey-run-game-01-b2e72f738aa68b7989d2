// Every number and colour the game is tuned with, in one place: the field it is drawn in, the
// autumn palette, the turkey's movement, the farmer's chase, the pickups and the four stages of
// the escape. Nothing here touches the DOM, so the rules can be stepped without a browser.

/** The logical playfield: 16:9, scaled to fit whatever window the game opens in. */
export const FIELD = { width: 1280, height: 720, groundY: 596 };

/** The turkey runs in place at this screen x; the world scrolls past him. */
export const TURKEY_X = 360;

/** Ten world pixels to the metre, so the HUD's distance reads like a road sign. */
export const PX_PER_METRE = 10;

/** The escape: reach the treeline and the farmer is left behind for good. */
export const ESCAPE_METRES = 1500;

/** Feathers: three stumbles and the farmer has you. */
export const LIVES = 3;

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobbler-escape.best';

export const TURKEY = {
  width: 92,
  height: 96,
  duckHeight: 44,
  gravity: 2500,
  jumpSpeed: 980,
  /** One flap in the air, from the second press: a little lift and a lot of comedy. */
  flapSpeed: 720,
  dashSpeed: 300,
  dashTime: 0.26,
  dashCooldown: 2.2,
  /** After a stumble the bird flickers and cannot be hit again for this long. */
  invulnerable: 1.4,
  /**
   * The box that is actually tested against hazards, inset from the drawing on every side: the
   * feathers are bigger than the bird. A near miss looks like a miss, which keeps a narrow escape
   * fair and is what every good runner does.
   */
  hitInsetX: 12,
  hitInsetTop: 16,
};

export const FARMER = {
  /** Screen distance between the two when a run starts. */
  startGap: 300,
  maxGap: 340,
  /** Pixels he closes with each stumble. */
  hitGain: 110,
  /** Pixels of ground the turkey wins back each second of clean running. */
  drift: 14,
  /** Pixels of ground a dash wins back. */
  dashGain: 76,
  /** Pixels of ground each cob of corn wins back. */
  cornGain: 9,
  /** Pixels of ground the farmer loses while the turkey is hidden in the corn. */
  hideRate: 130,
  /** Seconds between his thrown cleavers, and how close he must be to throw one. */
  throwInterval: 3.6,
  throwJitter: 1.8,
  throwGap: 210,
  /** Wind-up before a cleaver leaves his hand, so the throw is always telegraphed. */
  windup: 0.55,
  /** Below this gap the HUD meter turns red and he starts shouting. */
  closeGap: 120,
};

export const CORN = {
  points: 25,
  /** Every this many cobs is worth one feather back, up to three. */
  featherEvery: 10,
  size: 34,
};

/** What each cleanly passed hazard is worth, before the combo multiplier. */
export const DODGE_POINTS = 5;
export const SCORE = { perMetre: 10, featherBonus: 80 };

/**
 * The escape in five stages: the farmyard he starts in, the orchard, the barn, the kitchen they mean
 * to cook him in, and the treeline he is running for. Each names its backdrop, the speed it runs at,
 * how tightly its hazards come and which kinds it may throw.
 */
export const STAGES = [
  {
    id: 'farmyard',
    name: 'THE FARMYARD',
    tagline: 'He has a cleaver. You have legs.',
    from: 0,
    speed: 330,
    spawnMin: 1.2,
    spawnMax: 1.72,
    kinds: ['knifeGround', 'knifeFlying', 'hayBale', 'pumpkin'],
    cornChance: 0.6,
    coverChance: 0.3,
  },
  {
    id: 'orchard',
    name: 'THE ORCHARD',
    tagline: 'Mind the windfalls.',
    from: 400,
    speed: 372,
    spawnMin: 1.06,
    spawnMax: 1.55,
    kinds: ['knifeGround', 'knifeFlying', 'pumpkin', 'cleaver', 'hayBale'],
    cornChance: 0.52,
    coverChance: 0.26,
  },
  {
    id: 'barn',
    name: 'THE BARN',
    tagline: 'Every door leads to the oven.',
    from: 790,
    speed: 412,
    spawnMin: 0.96,
    spawnMax: 1.42,
    kinds: ['knifeGround', 'knifeFlying', 'cleaver', 'pumpkin', 'pan'],
    cornChance: 0.46,
    coverChance: 0.18,
  },
  {
    id: 'kitchen',
    name: 'THE KITCHEN',
    tagline: 'Four hundred degrees and rising.',
    from: 1130,
    speed: 452,
    spawnMin: 0.88,
    spawnMax: 1.3,
    kinds: ['oven', 'knifeFlying', 'cleaver', 'pot', 'pan', 'knifeGround'],
    cornChance: 0.42,
    coverChance: 0,
  },
  {
    id: 'treeline',
    name: 'THE TREELINE',
    tagline: 'Almost. ALMOST.',
    from: 1360,
    speed: 486,
    spawnMin: 0.82,
    spawnMax: 1.2,
    kinds: ['knifeGround', 'knifeFlying', 'cleaver', 'pumpkin'],
    cornChance: 0.4,
    coverChance: 0.14,
  },
];

/** The stage the run is in at a distance in metres. */
export function stageAt(metres) {
  let found = STAGES[0];
  for (const stage of STAGES) if (metres >= stage.from) found = stage;
  return found;
}

/** The stage's index, for the HUD's pips. */
export function stageIndexAt(metres) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) if (metres >= STAGES[i].from) index = i;
  return index;
}

/** How far into the escape, from 0 to 1. */
export function escapeProgress(metres) {
  return Math.min(1, metres / ESCAPE_METRES);
}

export const PALETTE = {
  skyHigh: '#F7C878',
  skyLow: '#FDEFD2',
  sun: '#FFF6D8',
  sunHalo: 'rgba(255, 240, 186, 0.5)',
  cloud: 'rgba(255, 251, 240, 0.8)',
  hillFar: '#CFA067',
  hillNear: '#B37C46',
  treeline: '#7A5330',
  treelineDark: '#5E3F24',
  field: '#DFA84F',
  fieldDark: '#C98F3F',
  fieldLight: '#EFC274',
  grass: '#B8803B',
  grassDark: '#8E5E2A',
  barn: '#A93A2E',
  barnDark: '#7E2820',
  barnRoof: '#5E2C23',
  cream: '#F9EDD3',
  parchment: '#F3DEB6',
  brown: '#6E4527',
  brownDark: '#402717',
  rust: '#C4572A',
  rustDark: '#8E3A1C',
  sage: '#7C8C5A',
  sageDark: '#57653C',
  charcoal: '#241C16',
  ink: '#1A1310',
  gold: '#E8A93B',
  goldLight: '#F8CE72',
  ovenGlow: '#FF8A3D',
  ovenDeep: '#E2541C',
  ovenMouth: '#2A1208',
  tile: '#EAD9B8',
  tileLine: '#C9B08A',
  steel: '#CDD2D7',
  steelDark: '#8C939A',
  red: '#C0342B',
  redDark: '#8A1F1A',
  white: '#FFF9EE',
  shadow: 'rgba(64, 39, 23, 0.2)',
  haze: 'rgba(255, 233, 190, 0.35)',
};

/** System faces only: the game loads no font over the network. */
export const FONT = '"Trebuchet MS", "Segoe UI", "Helvetica Neue", Arial, sans-serif';
export const FONT_DISPLAY = '"Arial Black", Impact, "Haettenschweiler", "Arial Narrow Bold", sans-serif';
