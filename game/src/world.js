// The run's rules, with no drawing and no browser in it: the scrolling field, the hazards coming
// in from the right, the corn arcs, the farmer's chase, the score and the two ways a run ends.
// step() advances one fixed step and returns what happened as bit flags, so the loop can react
// without the world knowing about screens or sound.
import {
  ESCAPE_METRES,
  FARMER,
  FIELD,
  LIVES,
  PX_PER_METRE,
  SCORE,
  TURKEY_X,
  stageAt,
  stageIndexAt,
} from './config.js';
import { createCornField, resetCornField, spawnCorn, stepCorn } from './corn.js';
import { FARMER_THROW, createFarmer, farmerConcede, farmerLunge, resetFarmer, stepFarmer } from './farmer.js';
import { hazardGeometry, isCover, pickKind } from './hazards.js';
import { comboMultiplier, cornScore, distanceScore, dodgeScore, feathersFromCorn } from './scoring.js';
import { createTurkey, resetTurkey, stepTurkey, turkeyBox } from './turkey.js';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_CAUGHT = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_STAGE = 16;
export const EVENT_DODGE = 32;
export const EVENT_FEATHER = 64;
export const EVENT_DASH = 128;

export function createWorld(random) {
  const turkey = createTurkey();
  const farmer = createFarmer();
  const corn = createCornField();
  const hazards = [];
  const state = {
    /** Distance covered, in metres: the run's clock and one half of its score. */
    metres: 0,
    score: 0,
    /** Feathers left: three, and every stumble costs one. */
    feathers: LIVES,
    cobs: 0,
    /** Consecutive hazards passed without a stumble: the combo's source. */
    streak: 0,
    bestStreak: 0,
    stageIndex: 0,
    /** Seconds of play, for the animations and the blinking. */
    clock: 0,
    /** True while the run is live; false on the title backdrop and after it ends. */
    running: false,
    /** The last thing that happened, for the HUD's caption. */
    lastEvent: '',
    /** Counts the feathers handed out by corn, so a cob never gives one twice. */
    feathersGiven: 0,
    /** How far the scenery has scrolled, for the parallax backdrops. */
    scroll: 0,
    /** The HUD's caption: what it says, for how long, and in what colour. */
    caption: '',
    captionTimer: 0,
    captionColor: '#F9EDD3',
    /** A brief glow on the score plate when it climbs. */
    scoreFlash: 0,
  };

  let hazardTimer = 0;

  function reset() {
    resetTurkey(turkey);
    resetFarmer(farmer);
    resetCornField(corn);
    hazards.length = 0;
    state.metres = 0;
    state.score = 0;
    state.feathers = LIVES;
    state.cobs = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.stageIndex = 0;
    state.clock = 0;
    state.running = false;
    state.lastEvent = '';
    state.feathersGiven = 0;
    state.scroll = 0;
    state.caption = '';
    state.captionTimer = 0;
    state.captionColor = '#F9EDD3';
    state.scoreFlash = 0;
    hazardTimer = 0.9;
  }

  /** Put a short caption on the HUD, for a second or so. */
  function caption(text, color, seconds) {
    state.caption = text;
    state.captionColor = color || '#F9EDD3';
    state.captionTimer = seconds === undefined ? 1.1 : seconds;
  }

  /** Lay a hazard into the field, off the right edge, at the height its kind asks for. */
  function spawnHazard(kind) {
    const geometry = hazardGeometry(kind);
    hazards.push({
      kind,
      x: FIELD.width + 40,
      y: geometry.y,
      width: geometry.width,
      height: geometry.height,
      /** Scored once, when it passes behind the turkey. */
      passed: false,
      /** Set once it has hit, so one hazard can never cost two feathers. */
      spent: false,
    });
  }

  /** A short row of cobs at one of the three heights. */
  function spawnCornRow(stage) {
    const count = 1 + Math.floor(random() * 3);
    for (let index = 0; index < count; index += 1) {
      spawnCorn(corn, random, stage.speed);
      corn.items[corn.items.length - 1].x += index * 74;
    }
  }

  /** Whether the bird is tucked behind a bale that is beside it right now. */
  function behindCover() {
    for (const hazard of hazards) {
      if (!isCover(hazard.kind) || hazard.passed) continue;
      const right = hazard.x + hazard.width;
      if (right > TURKEY_X - 40 && hazard.x < TURKEY_X + 90) return true;
    }
    return false;
  }

  function stumble() {
    state.feathers = Math.max(0, state.feathers - 1);
    state.streak = 0;
    turkey.invulnerable = 1.4;
    farmerLunge(farmer);
    state.lastEvent = state.feathers === 0 ? 'CAUGHT!' : 'OUCH!';
    caption(state.feathers === 0 ? 'CAUGHT!' : 'OUCH!  HE IS CLOSER', '#FFD9C6', 1.2);
    let events = EVENT_HIT;
    if (state.feathers === 0) {
      state.running = false;
      events |= EVENT_CAUGHT;
    }
    return events;
  }

  /**
   * One fixed step. `intent` is { jump, duck, dash } for this step. With `harmless` set (the title
   * screen's backdrop) the field scrolls and things fly but nothing touches the turkey and nothing
   * scores.
   */
  function step(dt, intent, harmless) {
    let events = 0;
    state.clock += dt;
    if (state.captionTimer > 0) state.captionTimer = Math.max(0, state.captionTimer - dt);
    if (state.scoreFlash > 0) state.scoreFlash = Math.max(0, state.scoreFlash - dt * 3);
    const stage = stageAt(state.metres);

    if (state.running) {
      state.metres = Math.min(ESCAPE_METRES, state.metres + (stage.speed * dt) / PX_PER_METRE);
      const index = stageIndexAt(state.metres);
      if (index !== state.stageIndex) {
        state.stageIndex = index;
        events |= EVENT_STAGE;
        caption(stageAt(state.metres).name, '#F8CE72', 1.8);
      }
      if (state.metres >= ESCAPE_METRES) {
        state.running = false;
        events |= EVENT_ESCAPED;
      }
    }

    const dashStarted = stepTurkey(turkey, dt, intent);
    if (dashStarted) {
      farmerConcede(farmer, FARMER.dashGain);
      events |= EVENT_DASH;
    }

    // The farmer closes in only while the run is live, and throws at a turkey he can see.
    turkey.hidden = state.running && turkey.ducking && behindCover();
    const farmerEvent = stepFarmer(farmer, dt, { hidden: turkey.hidden, running: state.running });
    if (farmerEvent === FARMER_THROW) spawnHazard('cleaver');

    // Hazards in from the right, then across the field.
    const scroll = stage.speed + (turkey.dashTimer > 0 ? 90 : 0);
    state.scroll += scroll * dt;
    hazardTimer -= dt;
    if (hazardTimer <= 0) {
      spawnHazard(pickKind(stage, random));
      const ease = 1 - Math.min(0.28, (state.metres / ESCAPE_METRES) * 0.28);
      hazardTimer = random.range(stage.spawnMin, stage.spawnMax) * ease;
    }

    const box = turkeyBox(turkey);
    const worldBox = { x: TURKEY_X - box.width / 2, y: box.y, width: box.width, height: box.height };

    for (const hazard of hazards) {
      hazard.x -= scroll * dt;
      if (hazard.kind === 'pumpkin') hazard.x -= 55 * dt;
      if (hazard.kind === 'cleaver' || hazard.kind === 'knifeFlying' || hazard.kind === 'pan') hazard.x -= 60 * dt;

      if (!hazard.passed && hazard.x + hazard.width < worldBox.x) {
        hazard.passed = true;
        if (!harmless && state.running) {
          state.streak += 1;
          if (state.streak > state.bestStreak) state.bestStreak = state.streak;
          state.score += dodgeScore(state.streak);
          events |= EVENT_DODGE;
          if (state.streak === 3 || state.streak === 6 || state.streak === 10) {
            caption(`${state.streak} CLEAN  x${comboMultiplier(state.streak)}`, '#F8CE72', 1.3);
          }
        }
      }

      if (harmless || hazard.spent || !state.running) continue;
      if (
        hazard.x < worldBox.x + worldBox.width &&
        hazard.x + hazard.width > worldBox.x &&
        hazard.y < worldBox.y + worldBox.height &&
        hazard.y + hazard.height > worldBox.y
      ) {
        if (isCover(hazard.kind)) continue;
        hazard.spent = true;
        if (turkey.invulnerable === 0 && turkey.dashTimer <= 0) {
          events |= stumble();
          if (!state.running) return events;
        }
      }
    }
    for (let index = hazards.length - 1; index >= 0; index -= 1) {
      if (hazards[index].x + hazards[index].width < -160) hazards.splice(index, 1);
    }

    // Corn: rows arc in, and what the turkey catches pays. A row is held back while a hazard sits
    // in the bird's own landing zone, so a cob is never bait for a knife.
    corn.timer -= dt;
    if (corn.timer <= 0) {
      let laneClear = true;
      for (const hazard of hazards) {
        if (hazard.spent) continue;
        if (hazard.x > TURKEY_X - 40 && hazard.x < TURKEY_X + 210) laneClear = false;
      }
      if (!harmless && laneClear) spawnCornRow(stage);
      corn.timer = random.range(1.3, 2.4);
    }
    const taken = stepCorn(corn, dt, worldBox);
    if (taken > 0 && !harmless) {
      state.cobs += taken;
      state.score += taken * cornScore();
      farmerConcede(farmer, FARMER.cornGain * taken);
      const owed = feathersFromCorn(state.cobs, LIVES);
      if (owed > state.feathersGiven && state.feathers < LIVES) {
        state.feathersGiven = owed;
        state.feathers += 1;
        state.score += SCORE.featherBonus;
        events |= EVENT_FEATHER;
        caption('A FEATHER BACK', '#F8CE72', 1.3);
      }
      events |= EVENT_CORN;
      state.scoreFlash = Math.min(1, state.scoreFlash + 0.6);
    }

    if (state.running && farmer.gap <= 0) {
      state.running = false;
      state.feathers = 0;
      events |= EVENT_CAUGHT;
    }

    // The score is never less than the ground covered.
    if (state.running) state.score = Math.max(state.score, distanceScore(state.metres));
    return events;
  }

  return {
    state,
    turkey,
    farmer,
    corn,
    hazards,
    reset,
    step,
    /** The stage the run is in right now. */
    stage: () => stageAt(state.metres),
    /** 0 to 1 across the whole escape. */
    progress: () => Math.min(1, state.metres / ESCAPE_METRES),
    /** The combo multiplier the streak has earned. */
    multiplier: () => comboMultiplier(state.streak),
    /** Final score: the run's points plus a feather for every one still held. */
    finalScore: () => state.score + state.feathers * SCORE.featherBonus,
  };
}
