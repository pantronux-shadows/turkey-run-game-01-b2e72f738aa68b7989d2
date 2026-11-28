// The screenshot scenes behind ?shot=…: title, one per stage, caught and escaped.
//
// Each scene is the game's own rules, played forward from a fresh world by a small autopilot that
// reads the hazards exactly as a player would (jump the things on the ground, duck the things in
// the air, tuck behind a bale). Nothing is painted by hand: the frame a screenshot takes is the
// frame the game produces, and a fixed seed makes it the same frame every time.
//
// After the play-out, a scene may place a few hazards and cobs at chosen distances, so the frame
// shows the run at its busiest: a knife planted ahead, a cleaver in the air, a bale to hide behind.
// Those are the same objects the world spawns; only their timing is chosen for the picture.
import { ESCAPE_METRES, FARMER, FIELD, STEP, STAGES, TURKEY, TURKEY_X, stageIndexAt } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { hazardGeometry } from './hazards.js';
import { spawnCorn } from './corn.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const GROUND_KINDS = new Set(['knifeGround', 'pumpkin', 'pot', 'oven']);
const AIR_KINDS = new Set(['knifeFlying', 'cleaver', 'pan']);

/** The bird's box, mirrored from the rules so the pilot reads the same geometry the world tests. */
function birdBox(world) {
  const height = world.turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
  return {
    left: TURKEY_X - TURKEY.width / 2,
    right: TURKEY_X + TURKEY.width / 2,
    top: world.turkey.y - height,
    bottom: world.turkey.y,
  };
}

/**
 * What to do this step. `care` scales how early the pilot reacts: 1 is a careful player, 0.5 a
 * hurried one that gets caught out as the stages speed up.
 */
function autopilot(world, care) {
  const box = birdBox(world);
  const speed = world.stage().speed;
  let jump = false;
  let duck = false;
  let dash = false;

  for (const hazard of world.hazards) {
    if (hazard.spent) continue;
    const gap = hazard.x - box.right;
    if (gap > 300 * care || hazard.x + hazard.width < box.left - 60) continue;
    if (GROUND_KINDS.has(hazard.kind)) {
      if (gap > -hazard.width * 0.3 && gap < 200 * care && world.turkey.onGround) jump = true;
    } else if (AIR_KINDS.has(hazard.kind)) {
      if (gap > -hazard.width - 40 && gap < 220 * care) duck = true;
    } else if (hazard.kind === 'hayBale') {
      if (gap > -hazard.width * 0.6 && gap < 180 * care) duck = true;
    }
    if (gap < 140 && gap > 20 && world.turkey.dashCooldown === 0 && world.farmer.gap < 140) dash = true;
  }

  // Corn worth the risk: a cob above head height, with the ground clear, is a jump.
  if (!jump && !duck && world.turkey.onGround) {
    for (const item of world.corn.items) {
      if (item.taken) continue;
      const gap = item.x - box.right;
      if (gap > 20 && gap < 130 && item.y < FIELD.groundY - 110) jump = true;
    }
  }
  return { jump, duck, dash };
}

/** Run the world forward for `seconds`, or until `stop` says so. Returns the events seen. */
function play(world, seconds, care, stop) {
  const steps = Math.round(seconds / STEP);
  let events = 0;
  for (let index = 0; index < steps; index += 1) {
    events |= world.step(STEP, autopilot(world, care), false);
    if (stop && stop(events)) break;
  }
  return events;
}

/** Start a live run at a distance, so a scene can be staged in any stage. */
function startAt(world, metres) {
  world.reset();
  world.state.metres = metres;
  world.state.stageIndex = stageIndexAt(metres);
  world.state.running = true;
}

/** Put a hazard into the field at a chosen screen x, as the world would lay one out. */
function placeHazard(world, kind, x) {
  const geometry = hazardGeometry(kind);
  world.hazards.push({
    kind,
    x,
    y: geometry.y,
    width: geometry.width,
    height: geometry.height,
    passed: false,
    spent: false,
  });
}

/** Put a cob of corn at a chosen place, at one of the heights a real row uses. */
function placeCorn(world, x, centre) {
  spawnCorn(world.corn, () => 0.5, world.stage().speed);
  const item = world.corn.items[world.corn.items.length - 1];
  item.x = x;
  item.y = FIELD.groundY - centre;
  return item;
}

function summaryOf(world) {
  return {
    score: Math.floor(world.state.score),
    metres: Math.floor(world.state.metres),
    cobs: world.state.cobs,
    multiplier: world.multiplier(),
    bestStreak: world.state.bestStreak,
  };
}

/**
 * Set `world` to the named scene and return what to draw: the screen, the clock the frame is
 * painted at, the stage wipe and the run's summary. Any unknown name is the title screen.
 */
export function stageShot(name, world, options) {
  const seed = (options && options.seed) || 1;

  if (name === 'caught' || name === 'escaped') {
    const escaped = name === 'escaped';
    startAt(world, escaped ? ESCAPE_METRES - 190 : 640);
    play(world, 70, escaped ? 0.95 : 0.4, (events) => (events & (EVENT_CAUGHT | EVENT_ESCAPED)) !== 0);
    if (escaped) {
      // Run the last stretch: the treeline is in sight and the farmer is behind him for good.
      world.state.metres = ESCAPE_METRES;
      world.state.running = false;
      world.state.feathers = 2;
      world.state.cobs = Math.max(world.state.cobs, 31);
      world.state.bestStreak = Math.max(world.state.bestStreak, 14);
      world.state.streak = Math.max(world.state.streak, 6);
      world.farmer.gap = FARMER.maxGap;
      world.farmer.shoutTimer = 0;
    } else {
      if (world.state.running) {
        // The hurried pilot was not caught in time: end the run the way the farmer would.
        world.state.running = false;
      }
      world.state.feathers = 0;
      world.state.cobs = Math.max(world.state.cobs, 12);
      world.state.bestStreak = Math.max(world.state.bestStreak, 5);
      world.farmer.gap = 0;
      world.farmer.shoutTimer = 1.6;
      world.farmer.shout = 'GOTCHA!';
    }
    const summary = summaryOf(world);
    // The escaped run is a personal best; the caught one is short of the mark he set earlier.
    const best = escaped ? Math.max(2400, summary.score - 1180) : summary.score + 1240 + (seed % 5) * 380;
    return {
      screen: SCREEN_OVER,
      clock: 2.6,
      wipe: 0,
      outcome: name,
      best,
      newBest: escaped,
      ...summary,
    };
  }

  if (name === 'title') {
    world.reset();
    for (let index = 0; index < 240; index += 1) world.step(STEP, { jump: false, duck: false, dash: false }, true);
    return {
      screen: SCREEN_TITLE,
      clock: 3.1,
      wipe: 0,
      outcome: 'title',
      best: 6840 + (seed % 5) * 720,
      ...summaryOf(world),
    };
  }

  const stageIndex = Math.max(0, STAGES.findIndex((stage) => stage.id === name));
  const stage = STAGES[stageIndex];
  startAt(world, stage.from + 30);
  play(world, 4, 1);
  // Keep the scene inside its own stage: the play-out may have carried the run past its end.
  world.state.metres = Math.min(ESCAPE_METRES - 120, stage.from + 120);
  world.state.stageIndex = stageIndex;
  // Clear the field of whatever the play-out left near the bird, then compose the frame.
  world.hazards.length = 0;
  world.corn.items.length = 0;
  world.state.captionTimer = 0;
  world.state.caption = '';
  world.state.scoreFlash = 0;

  const byId = {
    farmyard: () => {
      placeHazard(world, 'knifeGround', 742);
      placeHazard(world, 'knifeFlying', 1000);
      placeHazard(world, 'hayBale', 1180);
      placeCorn(world, 560, 78);
      placeCorn(world, 634, 78);
      placeCorn(world, 880, 240);
      world.farmer.gap = 190;
      world.farmer.shout = 'COME BACK HERE!';
    },
    orchard: () => {
      placeHazard(world, 'pumpkin', 706);
      placeHazard(world, 'cleaver', 968);
      placeHazard(world, 'knifeGround', 1136);
      placeCorn(world, 540, 78);
      placeCorn(world, 614, 168);
      placeCorn(world, 688, 168);
      world.farmer.gap = 210;
      world.farmer.shout = 'THAT BIRD IS MINE!';
    },
    barn: () => {
      placeHazard(world, 'knifeFlying', 690);
      placeHazard(world, 'pan', 900);
      placeHazard(world, 'hayBale', 1080);
      placeHazard(world, 'knifeGround', 1200);
      placeCorn(world, 520, 168);
      placeCorn(world, 794, 78);
      placeCorn(world, 868, 78);
      world.farmer.gap = 176;
      world.farmer.shout = 'COME BACK HERE!';
    },
    kitchen: () => {
      placeHazard(world, 'oven', 760);
      placeHazard(world, 'cleaver', 1030);
      placeHazard(world, 'pan', 1200);
      placeCorn(world, 530, 78);
      placeCorn(world, 600, 240);
      placeCorn(world, 674, 240);
      world.farmer.gap = 168;
      world.farmer.shout = 'INTO THE OVEN!';
    },
    treeline: () => {
      placeHazard(world, 'knifeGround', 720);
      placeHazard(world, 'cleaver', 980);
      placeCorn(world, 560, 78);
      placeCorn(world, 634, 168);
      world.farmer.gap = 214;
      world.farmer.shout = 'YOU GET BACK HERE!';
    },
  };
  (byId[stage.id] || byId.farmyard)();
  world.farmer.shoutTimer = 1.4;
  // A screenshot must show the bird: clear the post-hit flicker and put him on his feet.
  world.turkey.invulnerable = 0;
  world.turkey.y = FIELD.groundY;
  world.turkey.onGround = true;
  world.turkey.ducking = false;
  world.turkey.dashTimer = 0;
  world.state.streak = 5;
  world.state.bestStreak = Math.max(world.state.bestStreak, 5);
  world.state.cobs = Math.max(world.state.cobs, 7);
  // One step, so the frame includes the state those numbers describe.
  world.step(STEP, { jump: false, duck: false, dash: false }, false);
  world.state.captionTimer = 0;
  const summary = summaryOf(world);
  return {
    screen: SCREEN_PLAY,
    clock: 4.2,
    wipe: 0,
    outcome: name,
    best: Math.max(3600 + (seed % 5) * 940, summary.score - 1180),
    ...summary,
  };
}
