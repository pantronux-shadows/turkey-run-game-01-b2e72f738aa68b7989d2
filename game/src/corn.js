// Corn: the pickups. Cobs fly in on an arc at three heights, so the low ones are free and the high
// ones cost a jump or a flap, which is the choice that keeps a run interesting. Ten cobs win back
// a feather; every cob also buys a little ground from the farmer.
import { CORN, FIELD } from './config.js';

/** The three heights a cob can arrive at, as the centre's distance above the ground. */
export const CORN_HEIGHTS = [78, 168, 240];

export function createCornField() {
  return { items: [], timer: 1.2 };
}

export function resetCornField(field) {
  field.items.length = 0;
  field.timer = 1.2;
}

/** One cob, arcing in from the right at the given height. */
export function spawnCorn(field, random, worldSpeed) {
  const centre = CORN_HEIGHTS[Math.floor(random() * CORN_HEIGHTS.length)];
  field.items.push({
    x: FIELD.width + 60,
    y: FIELD.groundY - centre,
    /** Its own drift, so a cob overtakes the scenery slightly. */
    speed: worldSpeed + 90,
    spin: random() * Math.PI * 2,
    /** The arc's phase, so a row of cobs bobs instead of sliding. */
    bob: random() * Math.PI * 2,
    taken: false,
  });
}

/** The cob's box, a little smaller than its drawing so a near miss is never a hit. */
export function cornBox(item) {
  const half = CORN.size / 2 - 4;
  return { x: item.x - half, y: item.y - half, width: half * 2, height: half * 2 };
}

/**
 * Move the cobs. Returns the number taken by the turkey's box this step; each taken cob is marked
 * and left for the renderer to fade, then swept.
 */
export function stepCorn(field, dt, turkeyBox) {
  let taken = 0;
  for (const item of field.items) {
    item.x -= item.speed * dt;
    item.bob += dt * 3.4;
    item.spin += dt * 2.2;
    if (item.taken) continue;
    const box = cornBox(item);
    if (
      box.x < turkeyBox.x + turkeyBox.width &&
      box.x + box.width > turkeyBox.x &&
      box.y < turkeyBox.y + turkeyBox.height &&
      box.y + box.height > turkeyBox.y
    ) {
      item.taken = true;
      taken += 1;
    }
  }
  // Keep the list short: cobs leave the left edge or were taken a while ago.
  for (let index = field.items.length - 1; index >= 0; index -= 1) {
    const item = field.items[index];
    if (item.x < -80 || (item.taken && item.x < -40)) field.items.splice(index, 1);
  }
  return taken;
}
