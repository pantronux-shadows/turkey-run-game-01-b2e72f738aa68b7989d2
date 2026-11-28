// The two characters, drawn from shapes: a turkey with a fan of tail feathers, a hanging wattle and
// a snood, and a farmer in a flat cap and dungarees with a cleaver. Each is a function of the
// world's state only, so the same run draws the same bird on every frame and in every screenshot.
//
// The turkey is drawn facing right (the way he runs). Its feet are at y, its head near the top.
import { FARMER, PALETTE, TURKEY } from './config.js';
import { box, dot, line, oval, poly, tri } from './paint.js';

const FEATHER_DARK = '#3E2717';
const FEATHER = '#6B4226';
const FEATHER_LIGHT = '#8E5C33';
const SKIN = '#C4506A';
const SKIN_DARK = '#98364D';
const BEAK = '#E8A93B';
const LEG = '#D98A3A';
const LEG_DARK = '#A9622A';

/**
 * The turkey, drawn side-on facing right with its feet at feetY.
 *
 * The read is carried by the silhouette: a wide barred fan tail sweeping up behind, a plump body, a
 * short thick neck carrying the head forward, a bare blue-grey head with a snood over the beak and a
 * red wattle under the chin. `pose` is { t, run, air, duck, dash }.
 */
export function drawTurkey(context, x, feetY, pose) {
  const clock = pose.t;
  const run = pose.run;
  const ducking = pose.duck;
  const airborne = Boolean(pose.air);
  const cx = x;
  const bob = airborne ? 0 : Math.sin(clock * run * 2.2) * 1.8;
  const base = feetY + bob;
  // In the air the legs trail instead of standing on the ground, so the hop reads as a hop.
  const legLength = airborne ? 12 : ducking ? 13 : 26;
  const bodyBottom = base - legLength;
  const bodyRy = ducking ? 21 : 27;
  const bodyRx = ducking ? 37 : 34;
  const cy = bodyBottom - bodyRy;
  const lean = pose.dash ? 0.16 : airborne ? -0.12 : 0.02;

  context.save();
  context.translate(cx, bodyBottom);
  context.rotate(lean);
  context.translate(-cx, -bodyBottom);
  context.lineCap = 'round';

  // ---- in the air: one wing thrown out and up, so the silhouette says "jumping"
  if (airborne) {
    context.save();
    context.translate(cx - bodyRx * 0.1, cy - bodyRy * 0.5);
    context.rotate(-0.5 - Math.sin(clock * 14) * 0.28);
    oval(context, 0, 0, 34, 15, FEATHER_DARK);
    for (let index = 0; index < 4; index += 1) {
      tri(context, -30 + index * 9, 2, -46 + index * 9, -6 + index * 2, -30 + index * 9, 12, FEATHER_LIGHT);
    }
    context.restore();
  }

  // ---- the fan tail: nine broad feathers spread from straight back to nearly upright, each with a
  // pale band near its tip and a dark quill, drawn first so the body covers where they meet it.
  const fanX = cx - bodyRx * 0.55;
  const fanY = cy + bodyRy * 0.2;
  const feathers = 9;
  const spreadTop = ducking ? 1.3 : 1.46;
  for (let index = 0; index < feathers; index += 1) {
    const angle = Math.PI * 0.92 + (index / (feathers - 1)) * Math.PI * (spreadTop - 0.92);
    const length = (ducking ? 40 : 54) * (0.9 + 0.1 * Math.cos(index * 1.7));
    const tipX = fanX + Math.cos(angle) * length;
    const tipY = fanY + Math.sin(angle) * length;
    const midX = fanX + Math.cos(angle) * length * 0.55;
    const midY = fanY + Math.sin(angle) * length * 0.55;
    const half = 9;
    const nx = Math.cos(angle + Math.PI / 2) * half;
    const ny = Math.sin(angle + Math.PI / 2) * half;
    context.fillStyle = index % 2 === 0 ? FEATHER : FEATHER_LIGHT;
    context.beginPath();
    context.moveTo(fanX, fanY);
    context.quadraticCurveTo(midX + nx, midY + ny, tipX, tipY);
    context.quadraticCurveTo(midX - nx, midY - ny, fanX, fanY);
    context.closePath();
    context.fill();
    // The pale band, the barring every wild turkey's fan has.
    context.globalAlpha = 0.55;
    dot(context, fanX + Math.cos(angle) * length * 0.76, fanY + Math.sin(angle) * length * 0.76, 4.2, PALETTE.goldLight);
    context.globalAlpha = 0.3;
    line(context, fanX, fanY, tipX, tipY, FEATHER_DARK, 2);
    context.globalAlpha = 1;
  }

  // ---- legs: two thin orange legs, striding while he runs, trailing while he is in the air
  const stride = airborne ? 0.7 : Math.sin(clock * run * 2.2);
  for (let index = 0; index < 2; index += 1) {
    const side = index === 0 ? -1 : 1;
    const swing = airborne ? -16 - index * 8 : stride * side * 13;
    const hipX = cx + side * 7;
    const footX = hipX + swing;
    line(context, hipX, bodyBottom - 4, footX, base - 4, LEG_DARK, 6.5);
    line(context, hipX, bodyBottom - 4, footX, base - 4, LEG, 3.6);
    for (let toe = -1; toe <= 1; toe += 1) {
      line(context, footX, base - 4, footX + toe * 7 + 4, base + 1, LEG, 3.2);
    }
  }

  // ---- the body: a plump oval, with a lighter breast and a folded wing. A dark rim behind it
  // lifts the bird off the pale field, so the silhouette reads at a glance.
  oval(context, cx, cy + 2, bodyRx + 3, bodyRy + 3, FEATHER_DARK);
  oval(context, cx, cy, bodyRx, bodyRy, FEATHER);
  oval(context, cx + bodyRx * 0.24, cy + bodyRy * 0.2, bodyRx * 0.62, bodyRy * 0.66, FEATHER_LIGHT);
  oval(context, cx - bodyRx * 0.18, cy - bodyRy * 0.06, bodyRx * 0.5, bodyRy * 0.46, FEATHER_DARK, -0.3);
  // Three long flight feathers trailing back off the wing.
  for (let index = 0; index < 3; index += 1) {
    const bx = cx - bodyRx * 0.34 + index * 8;
    tri(context, bx, cy + bodyRy * 0.1, bx - 9, cy + bodyRy * 0.78, bx + 5, cy + bodyRy * 0.7, FEATHER_LIGHT);
  }

  // ---- the neck: a short thick tube from the breast up and forward to the head, so the two are
  // always joined whatever the pose
  const hx = cx + bodyRx * 1.06;
  const hy = cy - bodyRy * (ducking ? 1.5 : 1.72);
  const neckStartX = cx + bodyRx * 0.42;
  const neckStartY = cy - bodyRy * 0.35;
  line(context, neckStartX, neckStartY, (neckStartX + hx) / 2 + 3, (neckStartY + hy) / 2, FEATHER_DARK, 25);
  line(context, (neckStartX + hx) / 2 + 3, (neckStartY + hy) / 2, hx - 4, hy + 6, FEATHER_DARK, 23);
  line(context, neckStartX, neckStartY, (neckStartX + hx) / 2 + 3, (neckStartY + hy) / 2, FEATHER_LIGHT, 19);
  line(context, (neckStartX + hx) / 2 + 3, (neckStartY + hy) / 2, hx - 4, hy + 6, FEATHER_LIGHT, 17);
  // A darker line down the back of the neck, so it reads as a tube rather than a smear.
  context.globalAlpha = 0.28;
  line(context, neckStartX + 6, neckStartY - 6, hx - 2, hy + 4, FEATHER_DARK, 6);
  context.globalAlpha = 1;

  // ---- the head: bare blue-grey skin, a stubby beak, the snood hanging over it
  oval(context, hx, hy, 14, 13, '#9FB4BE');
  oval(context, hx + 1, hy - 2, 10, 9, '#BACCD4');
  tri(context, hx + 10, hy - 4, hx + 26, hy + 1, hx + 10, hy + 7, BEAK);
  tri(context, hx + 11, hy + 1, hx + 22, hy + 2, hx + 11, hy + 5, '#C98F2C');
  // The snood: the fleshy finger that hangs from the forehead over the beak.
  context.fillStyle = SKIN;
  context.beginPath();
  context.moveTo(hx + 5, hy - 9);
  context.quadraticCurveTo(hx + 17, hy - 17, hx + 13, hy - 1);
  context.quadraticCurveTo(hx + 8, hy - 3, hx + 5, hy - 9);
  context.closePath();
  context.fill();
  // The wattle: a red bib under the chin, swinging with the run.
  const swing = Math.sin(clock * run * 2.2) * 2.5;
  context.fillStyle = SKIN;
  context.beginPath();
  context.moveTo(hx - 3, hy + 8);
  context.quadraticCurveTo(hx + 3 + swing, hy + 22, hx - 4 + swing, hy + 29);
  context.quadraticCurveTo(hx - 11, hy + 19, hx - 10, hy + 8);
  context.closePath();
  context.fill();
  context.fillStyle = SKIN_DARK;
  context.beginPath();
  context.moveTo(hx - 5, hy + 11);
  context.quadraticCurveTo(hx - 1 + swing, hy + 19, hx - 5 + swing, hy + 26);
  context.quadraticCurveTo(hx - 8, hy + 18, hx - 8, hy + 11);
  context.closePath();
  context.fill();
  // The eye: a white ring, a black pupil, a bright dot, and a worried brow.
  dot(context, hx + 3, hy - 3, 5, PALETTE.white);
  dot(context, hx + 4.2, hy - 3, 2.8, PALETTE.ink);
  dot(context, hx + 5.2, hy - 4.4, 1.1, PALETTE.white);
  line(context, hx - 2, hy - 9, hx + 8, hy - 7, FEATHER_DARK, 2.2);

  // ---- a dash: speed streaks off the tail
  if (pose.dash) {
    context.globalAlpha = 0.55;
    for (let index = 0; index < 3; index += 1) {
      const y = cy - 12 + index * 14;
      line(context, cx - bodyRx - 34 - index * 12, y, cx - bodyRx - 74 - index * 12, y, PALETTE.white, 5);
    }
    context.globalAlpha = 1;
  }
  context.restore();
}

/** The turkey's shadow, painted on the ground before the bird itself. */
export function drawTurkeyShadow(context, x, feetY, air) {
  const scale = Math.max(0.4, 1 - air / 300);
  context.globalAlpha = 0.24 * scale;
  oval(context, x, feetY + 3, 44 * scale, 11 * scale, PALETTE.brownDark);
  context.globalAlpha = 1;
}

const COAT = '#4C6B8A';
const COAT_DARK = '#35506B';
const SHIRT = '#C4572A';
const SKIN_FACE = '#E0A477';
const SKIN_FAR = '#C98B5E';
const SHIRT_FAR = '#9C421F';
const BOOT = '#3A2A1E';
const HAT = '#8A6B3E';
const STEEL_DARK_ACTOR = '#9AA1A8';

/**
 * The farmer, chasing: a broad man in a flat cap, a check shirt and dungarees, a cleaver in one
 * hand. `pose` is { t, run, windup, throwT, shout, shoutText, close, angry }.
 */
export function drawFarmer(context, x, feetY, pose) {
  const clock = pose.t;
  const run = pose.run;
  const stride = Math.sin(clock * run * 1.9);
  const bob = Math.abs(Math.cos(clock * run * 1.9)) * 5;
  const base = feetY - bob;
  const bodyH = 150;
  const bodyTop = base - bodyH;
  // He leans into the chase: the faster he runs, the further forward his shoulders are.
  const lean = 0.1 + Math.min(0.12, run * 0.035) + (pose.windup > 0 ? 0.06 : 0);
  const bodyLean = -0.26 - Math.min(0.1, run * 0.03) - (pose.windup > 0 ? 0.05 : 0);

  // Dust kicked up behind his boots, so a still frame still says he is running.
  for (let index = 0; index < 4; index += 1) {
    const phase = ((clock * run * 1.6 + index * 1.1) % 4) / 4;
    context.globalAlpha = (1 - phase) * 0.3;
    oval(context, x - 30 - phase * 52, base - 6 - phase * 12, 10 + phase * 16, 5 + phase * 7, PALETTE.parchment);
    context.globalAlpha = 1;
  }

  context.save();
  context.translate(x, base);
  context.rotate(bodyLean);
  context.translate(-x, -base);

  // Legs, in dungaree trousers, with big boots. One leg is always driving forward with the knee up
  // and the boot off the ground, the other planted behind: a run, in any single frame.
  const step = stride;
  for (let index = 0; index < 2; index += 1) {
    const front = index === 0;
    const phase = front ? step : -step;
    const hipX = x + (front ? 10 : -10);
    const kneeX = hipX + 16 + phase * 18;
    const kneeY = base - 40 - Math.max(0, phase) * 22;
    const footX = kneeX + 10 + phase * 12;
    const footY = base - 6 - Math.max(0, phase) * 26;
    line(context, hipX, base - 64, kneeX, kneeY, COAT_DARK, 19);
    line(context, kneeX, kneeY, footX, footY, COAT_DARK, 16);
    box(context, footX - 11, footY - 7, 30, 13, 4, BOOT);
    // A boot sole, so the lifted foot reads as lifted.
    context.globalAlpha = 0.35;
    box(context, footX - 11, footY + 4, 30, 4, 2, '#20140C');
    context.globalAlpha = 1;
  }

  // The far arm, drawn before the torso so it sits behind him, in a darker shade of the shirt. Its
  // shoulder is set back past the body's edge and its swing carries the elbow out behind, so it is
  // never swallowed by the torso.
  const armSwing = pose.windup > 0 ? -1.15 : -0.35 + stride * 0.45;
  const shoulderX = x + 26;
  const shoulderY = bodyTop + 54;
  const swingArm = 1.15 - stride * 0.85;
  const shoulder2X = x - 20;
  const elbow2X = shoulder2X - 14 + Math.cos(swingArm) * 10;
  const elbow2Y = shoulderY + Math.sin(swingArm) * 20 + 16;
  const hand2X = elbow2X + Math.cos(swingArm - 0.5) * 16;
  const hand2Y = elbow2Y + Math.sin(swingArm - 0.5) * 14 + 4;
  line(context, shoulder2X, shoulderY, elbow2X, elbow2Y, SHIRT_FAR, 15);
  line(context, elbow2X, elbow2Y, hand2X, hand2Y, SHIRT_FAR, 13);
  dot(context, hand2X, hand2Y, 8.5, SKIN_FAR);

  // The torso, side-on: a barrel chest leaning forward, a check shirt showing at the collar and
  // sleeve, blue dungarees over it, one bib strap on the near shoulder.
  box(context, x - 26, bodyTop + 40, 56, 66, 14, SHIRT);
  box(context, x - 30, bodyTop + 60, 60, 50, 12, COAT);
  box(context, x - 30, bodyTop + 60, 60, 12, 8, COAT_DARK);
  // The bib and its single strap, on the near side.
  box(context, x - 16, bodyTop + 46, 30, 22, 6, COAT);
  box(context, x + 4, bodyTop + 40, 10, 16, 4, COAT);
  // A patch pocket with a stitch line.
  box(context, x - 8, bodyTop + 78, 20, 16, 4, COAT_DARK);
  line(context, x - 6, bodyTop + 82, x + 10, bodyTop + 82, COAT, 2);
  // The neck, joining the head to the shoulders.
  box(context, x + 4, bodyTop + 30, 18, 16, 5, SKIN_FACE);
  // The near arm, bent at the elbow, holding the cleaver. In the wind-up the fist comes up and back
  // but the blade stays clear of his head, so the cleaver is never hidden.
  const elbowX = shoulderX + Math.cos(armSwing) * 24;
  const elbowY = shoulderY + Math.sin(armSwing) * 22 + 10;
  const handX = elbowX + Math.cos(armSwing + 0.55) * 22 + 4;
  const handY = elbowY + Math.sin(armSwing + 0.55) * 20 - 2;
  line(context, shoulderX, shoulderY, elbowX, elbowY, SHIRT, 15);
  line(context, elbowX, elbowY, handX, handY, SHIRT, 13);
  // The fist: a mitt drawn over the handle, so the cleaver is gripped and not floating.
  dot(context, handX, handY, 9, SKIN_FACE);
  dot(context, handX - 2, handY - 2, 4.5, '#EDB98C');
  // The cleaver: a fat blade off a stubby handle, the handle under the fist.
  context.save();
  context.translate(handX, handY);
  context.rotate(pose.windup > 0 ? -1.1 : 0.3 + stride * 0.12);
  box(context, -3, 4, 8, 22, 3, PALETTE.brownDark);
  poly(context, [[2, -28], [38, -24], [36, 6], [2, 4]], PALETTE.steel);
  poly(context, [[2, -12], [37, -9], [36, 6], [2, 4]], STEEL_DARK_ACTOR);
  context.globalAlpha = 0.6;
  poly(context, [[3, -27], [37, -23], [36, -18], [3, -21]], PALETTE.white);
  context.globalAlpha = 1;
  context.restore();
  // The fist again, on top of the handle: the grip is what the eye needs to see.
  dot(context, handX, handY, 9, SKIN_FACE);
  dot(context, handX - 2, handY - 2, 4.5, '#EDB98C');
  line(context, handX - 6, handY + 2, handX + 6, handY + 1, '#C98B5E', 2);

  // The head, in three-quarter profile facing the way he runs: a jaw, a nose, one eye and the brow
  // above it, a big moustache under the nose, and the cap with its brim pointing forward.
  const headX = x + 8;
  const headY = bodyTop + 20;
  oval(context, headX, headY, 24, 23, SKIN_FACE);
  // The jaw and the back of the skull, so the head is a head and not a ball.
  oval(context, headX - 6, headY + 10, 17, 13, SKIN_FACE);
  oval(context, headX - 10, headY - 2, 15, 17, '#D69B6D');
  // The nose, sticking out ahead of the face.
  oval(context, headX + 20, headY + 5, 9, 7, '#CE9166');
  tri(context, headX + 18, headY + 2, headX + 30, headY + 8, headX + 18, headY + 12, '#C98B5E');
  // The moustache: a heavy brown bar under the nose, curling forward.
  oval(context, headX + 8, headY + 15, 20, 8, '#5B3A22');
  oval(context, headX + 24, headY + 13, 8, 6, '#5B3A22');
  // The near eye, narrowed, with the angry brow above it.
  dot(context, headX + 8, headY - 3, 6.4, PALETTE.white);
  dot(context, headX + 10, headY - 2, 3.2, PALETTE.ink);
  line(context, headX - 2, headY - 13, headX + 17, headY - 8, PALETTE.brownDark, 5);
  // An ear, and the cap: a crown and a brim jutting forward over the brow.
  oval(context, headX - 16, headY + 2, 5, 8, '#CE9166');
  box(context, headX - 22, headY - 20, 44, 14, 6, HAT);
  oval(context, headX - 2, headY - 22, 22, 13, HAT);
  box(context, headX + 16, headY - 14, 26, 7, 3, '#6E5330');
  box(context, headX - 20, headY - 8, 40, 5, 2, '#6E5330');

  // A shout bubble over his head when he has something to say.
  if (pose.shout && pose.shoutText) {
    const text = pose.shoutText;
    context.font = 'bold 17px "Trebuchet MS", sans-serif';
    const width = context.measureText(text).width + 26;
    const bubbleX = x - width / 2 + 6;
    const bubbleY = headY - 76;
    context.globalAlpha = Math.min(1, pose.shout * 1.6);
    box(context, bubbleX, bubbleY, width, 34, 10, PALETTE.white);
    tri(context, x - 8, bubbleY + 34, x + 12, bubbleY + 34, x + 2, bubbleY + 48, PALETTE.white);
    context.fillStyle = PALETTE.redDark;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, x + 6, bubbleY + 17);
    context.globalAlpha = 1;
  }
  context.restore();
}

/** The farmer's shadow. */
export function drawFarmerShadow(context, x, feetY) {
  context.globalAlpha = 0.26;
  oval(context, x, feetY + 3, 54, 12, PALETTE.brownDark);
  context.globalAlpha = 1;
}

/**
 * How far the farmer stands from the turkey, in screen x, given the gap he has left. He is drawn
 * at a fixed distance behind the bird, closing as the gap shrinks, so the meter and the picture
 * always agree.
 */
export function farmerX(turkeyX, gap) {
  return turkeyX - gap - 30;
}

/** Whether the farmer's cleaver is still in his hand, or gone into the air. */
export function farmerReach(farmer) {
  return farmer.windup > 0 ? FARMER.windup : 0;
}
