// The hazards, drawn from shapes: a carving knife planted in the ground, a thrown knife, the
// farmer's cleaver, a rolling pumpkin, a hay bale, a boiling pot and a flying pan. Each one is
// drawn so its silhouette says how to beat it at a glance, which is what keeps a fast run fair.
import { PALETTE } from './config.js';
import { box, dot, frame, line, oval, poly, tri } from './paint.js';

const STEEL = '#D6DBE0';
const STEEL_DARK = '#9AA1A8';
const HANDLE = '#5A3A22';

/** A carving knife standing point-down in the stubble, rocking as the ground goes by. */
function drawKnifeGround(context, item, clock) {
  const cx = item.x + item.width / 2;
  const base = item.y + item.height;
  const rock = Math.sin(clock * 4 + item.x * 0.02) * 0.05;
  context.save();
  context.translate(cx, base);
  context.rotate(rock);
  // The blade: a long triangle, pale on the left, shadowed on the right.
  poly(context, [[-6, -item.height + 26], [6, -item.height + 26], [14, -4], [0, 0]], STEEL);
  poly(context, [[2, -item.height + 26], [6, -item.height + 26], [14, -4], [0, 0]], STEEL_DARK);
  // The bolster and the handle.
  box(context, -8, -item.height + 14, 16, 14, 3, STEEL_DARK);
  box(context, -9, -item.height, 18, 18, 5, HANDLE);
  for (let index = 0; index < 2; index += 1) dot(context, 0, -item.height + 5 + index * 7, 1.8, '#3A2414');
  context.restore();
  // The dirt it threw up where it landed.
  context.globalAlpha = 0.5;
  oval(context, cx, base - 2, 18, 5, PALETTE.brownDark);
  context.globalAlpha = 1;
}

/** A knife in the air, spinning slowly, with a motion streak behind it. */
function drawKnifeFlying(context, item, clock) {
  const cx = item.x + item.width / 2;
  const cy = item.y + item.height / 2;
  context.globalAlpha = 0.35;
  for (let index = 0; index < 3; index += 1) {
    line(context, cx + 20 + index * 12, cy - 6 + index * 5, cx + 40 + index * 12, cy - 6 + index * 5, PALETTE.white, 3);
  }
  context.globalAlpha = 1;
  context.save();
  context.translate(cx, cy);
  context.rotate(Math.sin(clock * 9) * 0.16 - 0.25);
  poly(context, [[-26, -6], [10, -8], [26, 0], [10, 8], [-26, 6]], STEEL);
  poly(context, [[-26, 0], [10, 0], [26, 0], [10, 8], [-26, 6]], STEEL_DARK);
  box(context, -34, -5, 12, 10, 3, HANDLE);
  context.restore();
}

/** The farmer's cleaver: a fat blade with a hole in it and a stubby handle. */
function drawCleaver(context, item, clock) {
  const cx = item.x + item.width / 2;
  const cy = item.y + item.height / 2;
  context.globalAlpha = 0.3;
  line(context, cx + 30, cy - 10, cx + 62, cy - 10, PALETTE.white, 4);
  line(context, cx + 30, cy + 4, cx + 56, cy + 4, PALETTE.white, 3);
  context.globalAlpha = 1;
  context.save();
  context.translate(cx, cy);
  context.rotate(Math.sin(clock * 7 + 1) * 0.2 + 0.1);
  poly(context, [[-30, -16], [18, -18], [22, 4], [-30, 12]], STEEL);
  poly(context, [[-30, -2], [18, -4], [22, 4], [-30, 12]], STEEL_DARK);
  dot(context, 4, -6, 3.4, PALETTE.brownDark);
  box(context, -44, -12, 16, 12, 4, HANDLE);
  context.globalAlpha = 0.6;
  poly(context, [[-28, -15], [16, -17], [17, -12], [-28, -10]], PALETTE.white);
  context.globalAlpha = 1;
  context.restore();
}

/** A pumpkin, rolling at the turkey: ribs, a stem and a little dust. */
function drawPumpkin(context, item, clock) {
  const cx = item.x + item.width / 2;
  const cy = item.y + item.height / 2;
  const spin = clock * 3.4;
  context.globalAlpha = 0.3;
  oval(context, cx - 26, cy + item.height / 2 - 4, 20, 6, PALETTE.brownDark);
  context.globalAlpha = 1;
  oval(context, cx, cy, item.width / 2, item.height / 2, PALETTE.rust);
  for (let index = -1; index <= 1; index += 1) {
    oval(context, cx + index * 14, cy, 7, item.height / 2 - 4, PALETTE.rustDark);
  }
  oval(context, cx - 12, cy - 8, 10, 8, '#D9762F');
  // The stem, turning with the roll.
  const stemX = cx + Math.cos(spin) * 6;
  box(context, stemX - 3, cy - item.height / 2 - 9, 7, 12, 3, PALETTE.sageDark);
}

/** A hay bale: a cube of straw with twine, the one hazard that is cover rather than danger. */
function drawHayBale(context, item, clock) {
  const x = item.x;
  const y = item.y;
  box(context, x, y, item.width, item.height, 6, PALETTE.gold);
  box(context, x, y, item.width, 16, 6, PALETTE.goldLight);
  box(context, x, y + item.height - 12, item.width, 12, 6, '#C08F3C');
  for (let index = 1; index < 4; index += 1) {
    context.globalAlpha = 0.4;
    line(context, x + 4, y + index * 18, x + item.width - 4, y + index * 18, PALETTE.brown, 2);
    context.globalAlpha = 1;
  }
  // Two bands of twine.
  for (let index = 0; index < 2; index += 1) {
    const bx = x + 26 + index * 52;
    box(context, bx, y + 2, 7, item.height - 4, 2, '#8A6B3E');
  }
  // Loose straw sticking out of the ends.
  for (let index = 0; index < 6; index += 1) {
    const sy = y + 10 + index * 11;
    line(context, x + 2, sy, x - 12, sy - 4 + Math.sin(clock * 2 + index) * 2, PALETTE.goldLight, 3);
  }
}

/** A boiling pot: iron, a rattling lid and two angry plumes of steam, so it reads as danger. */
function drawPot(context, item, clock) {
  const cx = item.x + item.width / 2;
  const base = item.y + item.height;
  const bodyH = item.height - 8;
  // A hot glow under the pot, the way a burner shows.
  context.globalAlpha = 0.4 + Math.sin(clock * 9) * 0.12;
  oval(context, cx, base - 4, item.width * 0.6, 10, PALETTE.ovenGlow);
  context.globalAlpha = 1;
  box(context, cx - item.width / 2, base - bodyH, item.width, bodyH, 12, '#3B3A38');
  box(context, cx - item.width / 2 + 6, base - bodyH + 8, item.width - 12, 12, 6, '#55534F');
  oval(context, cx, base - bodyH, item.width / 2 + 4, 9, '#2A2A28');
  // The lid, rattling.
  const rattle = Math.sin(clock * 14) * 2.5;
  oval(context, cx + rattle, base - bodyH - 4, item.width / 2 - 6, 8, '#6A6A64');
  dot(context, cx + rattle, base - bodyH - 12, 5, PALETTE.brownDark);
  // Two fat plumes of steam climbing off the lid, so the pot is unmistakable.
  for (let index = 0; index < 3; index += 1) {
    const rise = ((clock * 60 + index * 26) % 74);
    context.globalAlpha = 0.5 * (1 - rise / 74);
    oval(
      context,
      cx - 20 + index * 20 + Math.sin(clock * 3 + index) * 8,
      base - bodyH - 22 - rise,
      15 - rise * 0.06,
      11 - rise * 0.04,
      PALETTE.white,
    );
    context.globalAlpha = 1;
  }
  // Bubbles spitting out over the rim.
  for (let index = 0; index < 2; index += 1) {
    const hop = (clock * 1.7 + index * 0.5) % 1;
    context.globalAlpha = 1 - hop;
    dot(context, cx - 22 + index * 44, base - bodyH - 8 - hop * 18, 3.4, PALETTE.ovenGlow);
    context.globalAlpha = 1;
  }
}

/** A flying pan: a black skillet with a handle, tumbling at the turkey's chest. */
function drawPan(context, item, clock) {
  const cx = item.x + item.width / 2;
  const cy = item.y + item.height / 2;
  context.globalAlpha = 0.3;
  line(context, cx + 26, cy, cx + 58, cy, PALETTE.white, 4);
  context.globalAlpha = 1;
  context.save();
  context.translate(cx, cy);
  context.rotate(Math.sin(clock * 8) * 0.25);
  oval(context, 0, 0, 26, 22, '#2E2C29');
  oval(context, 0, -2, 20, 16, '#43403B');
  box(context, 24, -5, 26, 9, 4, '#3A2A1E');
  context.restore();
}

/** A pan on the floor with its handle up, or a small oven: the kitchen's own hazards. */
function drawOven(context, item, clock) {
  const x = item.x;
  const y = item.y;
  const width = item.width;
  const height = item.height;
  // The range's base, with a glowing mouth: the way into the oven is the way he must not go.
  box(context, x, y, width, height, 8, '#3B3A38');
  box(context, x, y, width, 12, 8, '#55534F');
  const mouthW = width - 44;
  box(context, x + 22, y + 10, mouthW, height - 16, 6, PALETTE.ovenMouth);
  const glow = 0.72 + Math.sin(clock * 5) * 0.16;
  context.globalAlpha = glow;
  box(context, x + 30, y + 16, mouthW - 16, height - 28, 5, PALETTE.ovenGlow);
  context.globalAlpha = 1;
  box(context, x + 38, y + 22, mouthW - 32, height - 40, 4, PALETTE.ovenDeep);
  for (let index = 0; index < 4; index += 1) {
    const flicker = Math.sin(clock * 7 + index * 1.9) * 6;
    tri(
      context,
      x + 48 + index * 26,
      y + height - 18,
      x + 60 + index * 26 + flicker,
      y + height - 44,
      x + 72 + index * 26,
      y + height - 18,
      '#FFC061',
    );
  }
  frame(context, x + 22, y + 10, mouthW, height - 16, 6, PALETTE.steelDark, 4);
  // A dial and a handle, so it reads as an oven and not a crate.
  dot(context, x + width - 18, y + 6, 5, PALETTE.steel);
  box(context, x + 22, y - 2, mouthW, 6, 3, PALETTE.steel);
}

/** Pick the painter for a hazard's kind. */
export function drawHazard(context, item, clock) {
  if (item.kind === 'knifeGround') drawKnifeGround(context, item, clock);
  else if (item.kind === 'knifeFlying') drawKnifeFlying(context, item, clock);
  else if (item.kind === 'cleaver') drawCleaver(context, item, clock);
  else if (item.kind === 'pumpkin') drawPumpkin(context, item, clock);
  else if (item.kind === 'hayBale') drawHayBale(context, item, clock);
  else if (item.kind === 'pot') drawPot(context, item, clock);
  else if (item.kind === 'pan') drawPan(context, item, clock);
  else if (item.kind === 'oven') drawOven(context, item, clock);
}

/**
 * A cob of corn: the pickup. A fat golden cob standing upright, kernel rows in a lattice, the pale
 * silk at its tip and two green husk leaves peeled back at its base — the shape a cob has on a stalk,
 * so it reads as corn and not as a coin or an egg.
 */
export function drawCorn(context, item, clock) {
  const bob = Math.sin(item.bob) * 5;
  const x = item.x;
  const y = item.y + bob;
  context.save();
  context.translate(x, y);
  context.rotate(Math.sin(item.spin) * 0.22);

  // The husk leaves, peeled back from the base: two long green blades each side.
  poly(context, [[-5, 12], [-30, 4], [-17, 24], [-3, 19]], PALETTE.sage);
  poly(context, [[-3, 14], [-22, 30], [-5, 26]], PALETTE.sageDark);
  poly(context, [[5, 12], [28, 2], [15, 22], [3, 19]], PALETTE.sageDark);
  poly(context, [[3, 14], [19, 27], [5, 26]], PALETTE.sage);

  // The cob: a tapered capsule, fat in the middle, narrowing to a tip, with a kernel lattice.
  context.fillStyle = '#B87B1C';
  context.beginPath();
  context.moveTo(0, -25);
  context.quadraticCurveTo(13, -14, 12, 2);
  context.quadraticCurveTo(11, 17, 0, 20);
  context.quadraticCurveTo(-11, 17, -12, 2);
  context.quadraticCurveTo(-13, -14, 0, -25);
  context.closePath();
  context.fill();
  context.fillStyle = PALETTE.gold;
  context.beginPath();
  context.moveTo(-1, -23);
  context.quadraticCurveTo(10, -13, 9, 2);
  context.quadraticCurveTo(8, 15, 0, 18);
  context.quadraticCurveTo(-8, 15, -9, 2);
  context.quadraticCurveTo(-10, -13, -1, -23);
  context.closePath();
  context.fill();
  // The kernels: staggered rows of little rounded beads.
  for (let row = 0; row < 7; row += 1) {
    const ky = -18 + row * 5.4;
    const inset = Math.abs(ky) > 12 ? 3 : 0;
    for (let col = -1; col <= 1; col += 1) {
      const kx = col * 5.6 + (row % 2 === 0 ? 0 : 2.8) - 1;
      if (Math.abs(kx) > 8 - inset) continue;
      dot(context, kx, ky, 2.5, '#FFD97A');
      dot(context, kx - 0.7, ky - 0.7, 1.1, '#FFF0C4');
    }
  }
  // The silk at the tip: a few pale threads out of the top.
  for (let index = -1; index <= 1; index += 1) {
    line(context, index * 2.5, -24, index * 6 - 1, -34, '#E6D5A2', 1.8);
  }
  context.restore();
}
