// The turkey's body and its movement, with no drawing and no browser in it: gravity, one jump,
// one flap in the air, a duck that tucks the bird low, and a short committed dash. The rules ask
// only for the state and the intent of the moment; they never learn about keys or screens.
import { FIELD, TURKEY } from './config.js';

export function createTurkey() {
  return {
    /** The feet: the bottom of the box, on the ground or in the air. */
    y: FIELD.groundY,
    vy: 0,
    onGround: true,
    ducking: false,
    /** Seconds left of a dash, and until the next one is allowed. */
    dashTimer: 0,
    dashCooldown: 0,
    /** Seconds of flicker left after a stumble. */
    invulnerable: 0,
    /** Set while the bird is crouched behind cover: the farmer cannot see it. */
    hidden: false,
    /** True for the frame a dash begins, so the world can shove the farmer back once. */
    dashStarted: false,
    /** True while the wing is still unused this hop. */
    flapReady: true,
  };
}

export function resetTurkey(turkey) {
  turkey.y = FIELD.groundY;
  turkey.vy = 0;
  turkey.onGround = true;
  turkey.ducking = false;
  turkey.dashTimer = 0;
  turkey.dashCooldown = 0;
  turkey.invulnerable = 0;
  turkey.hidden = false;
  turkey.dashStarted = false;
  turkey.flapReady = true;
}

/** The bird's box this frame: the drawn body, inset so a near miss is never a hit. */
export function turkeyBox(turkey) {
  const height = turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
  return {
    x: 0,
    y: turkey.y - height + TURKEY.hitInsetTop,
    width: TURKEY.width - TURKEY.hitInsetX * 2,
    height: height - TURKEY.hitInsetTop,
  };
}

/**
 * One fixed step. `intent` is { jump, duck, dash } for this step only: a jump press, whether the
 * duck key is down, and a dash press. Returns 1 when a dash began, 0 otherwise.
 */
export function stepTurkey(turkey, dt, intent) {
  turkey.dashStarted = false;
  if (turkey.dashCooldown > 0) turkey.dashCooldown = Math.max(0, turkey.dashCooldown - dt);
  if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);

  if (turkey.dashTimer > 0) {
    // A dash is committed: no jumping, no ducking, until it is over.
    turkey.dashTimer = Math.max(0, turkey.dashTimer - dt);
    turkey.ducking = false;
  } else {
    if (intent.dash && turkey.dashCooldown === 0) {
      turkey.dashTimer = TURKEY.dashTime;
      turkey.dashCooldown = TURKEY.dashCooldown;
      turkey.dashStarted = true;
      turkey.ducking = false;
    } else if (intent.jump) {
      if (turkey.onGround) {
        turkey.vy = -TURKEY.jumpSpeed;
        turkey.onGround = false;
        turkey.flapReady = true;
        turkey.ducking = false;
      } else if (turkey.flapReady) {
        turkey.vy = -TURKEY.flapSpeed;
        turkey.flapReady = false;
        turkey.ducking = false;
      }
    }
    if (turkey.dashTimer === 0) turkey.ducking = Boolean(intent.duck) && turkey.onGround;
  }

  if (!turkey.onGround) {
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= FIELD.groundY) {
      turkey.y = FIELD.groundY;
      turkey.vy = 0;
      turkey.onGround = true;
      turkey.flapReady = true;
      turkey.ducking = Boolean(intent.duck);
    }
  }
  return turkey.dashStarted ? 1 : 0;
}

/** Whether the bird's flicker leaves it visible on this frame (it blinks on and off after a hit). */
export function turkeyVisible(turkey, clock) {
  if (turkey.invulnerable <= 0) return true;
  return Math.floor(clock * 16) % 2 === 0;
}
