// The farmer: the run's real clock. He is measured by the gap between him and the turkey, not by
// hearts. Every stumble closes the gap; clean running, a dash, a cob of corn and hiding behind
// cover all open it again. When the gap reaches zero he has the bird, and the run is over.
//
// He also throws: once he is close enough he winds up (a raised arm and a shout, so the throw is
// always telegraphed) and then hurls a cleaver ahead of the turkey.
import { FARMER } from './config.js';

export const FARMER_THROW = 1;

export function createFarmer() {
  return {
    /** Screen distance from the turkey, in pixels: zero means caught. */
    gap: FARMER.startGap,
    /** Seconds until he tries another throw. */
    throwTimer: FARMER.throwInterval,
    /** Seconds left of a wind-up; zero when his arm is down. */
    windup: 0,
    /** Seconds left of a shout bubble over his head. */
    shoutTimer: 0,
    /** What he is shouting, drawn in the bubble. */
    shout: '',
    /** How far his legs have swung, for the run cycle. */
    stride: 0,
    /** Set on the frame a cleaver leaves his hand. */
    threw: false,
  };
}

export function resetFarmer(farmer) {
  farmer.gap = FARMER.startGap;
  farmer.throwTimer = FARMER.throwInterval;
  farmer.windup = 0;
  farmer.shoutTimer = 0;
  farmer.shout = '';
  farmer.stride = 0;
  farmer.threw = false;
}

const CLOSE_SHOUTS = ['STOP RIGHT THERE!', 'COME BACK HERE!', 'THAT BIRD IS MINE!'];
const FAR_SHOUTS = ['You get back here!', 'Dinner! Dinner!', 'I saw that!'];

/**
 * One fixed step of the chase. `context` is { hidden, caught, running }: whether the bird is
 * crouched behind cover, whether it has already been caught this step, and whether the run is
 * live (the title screen's backdrop runs him too, but nothing can be thrown).
 * Returns FARMER_THROW on the step a cleaver is released.
 */
export function stepFarmer(farmer, dt, context) {
  farmer.threw = false;
  farmer.stride += dt * 11;

  if (context.hidden) farmer.gap = Math.min(FARMER.maxGap, farmer.gap + FARMER.hideRate * dt);
  else farmer.gap = Math.min(FARMER.maxGap, farmer.gap + FARMER.drift * dt);

  if (farmer.shoutTimer > 0) farmer.shoutTimer = Math.max(0, farmer.shoutTimer - dt);

  if (!context.running) {
    farmer.windup = 0;
    return 0;
  }

  if (farmer.windup > 0) {
    farmer.windup = Math.max(0, farmer.windup - dt);
    if (farmer.windup === 0) {
      farmer.threw = true;
      return FARMER_THROW;
    }
    return 0;
  }

  farmer.throwTimer -= dt;
  if (farmer.throwTimer <= 0) {
    farmer.throwTimer = FARMER.throwInterval + Math.random() * FARMER.throwJitter;
    if (farmer.gap < FARMER.throwGap && !context.hidden) {
      farmer.windup = FARMER.windup;
      farmer.shoutTimer = 1.1;
      farmer.shout = CLOSE_SHOUTS[Math.floor(Math.random() * CLOSE_SHOUTS.length)];
    } else if (Math.random() < 0.5) {
      farmer.shoutTimer = 1.4;
      farmer.shout = FAR_SHOUTS[Math.floor(Math.random() * FAR_SHOUTS.length)];
    }
  }
  return 0;
}

/** A stumble: he lunges and closes the distance. */
export function farmerLunge(farmer) {
  farmer.gap = Math.max(0, farmer.gap - FARMER.hitGain);
  farmer.shoutTimer = 1.5;
  farmer.shout = 'GOTCHA!';
}

/** The bird got away with something: corn, a dash, a clean dodge streak. */
export function farmerConcede(farmer, pixels) {
  farmer.gap = Math.min(FARMER.maxGap, farmer.gap + pixels);
}

/** 0 (caught) to 1 (a comfortable lead): what the HUD's meter draws. */
export function farmerSafety(farmer) {
  return Math.max(0, Math.min(1, farmer.gap / FARMER.maxGap));
}

/** Whether he is close enough to be shouting and the meter should read red. */
export function farmerClose(farmer) {
  return farmer.gap < FARMER.closeGap;
}
