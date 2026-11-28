// The HUD: the score, the distance and stage, the feathers left, the farmer's pursuit meter and the
// combo. Everything the player needs to read at a glance, laid out along the top of the field and
// along the bottom left, out of the way of the running lane.
import { ESCAPE_METRES, FARMER, FONT, FONT_DISPLAY, LIVES, PALETTE, STAGES } from './config.js';
import { comboMultiplier, streakName } from './scoring.js';
import { box, dot, frame, label, line, oval, roundRect, tri } from './paint.js';

const MARGIN = 26;

/** A small feather, used for the lives and for the end screen's summary. */
export function drawFeather(context, x, y, size, color, tilt) {
  context.save();
  context.translate(x, y);
  context.rotate(tilt || -0.35);
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(0, -size);
  context.quadraticCurveTo(size * 0.62, -size * 0.2, 0, size * 0.7);
  context.quadraticCurveTo(-size * 0.62, -size * 0.2, 0, -size);
  context.fill();
  // The quill and the barbs.
  context.strokeStyle = 'rgba(26, 19, 16, 0.45)';
  context.lineWidth = Math.max(1, size * 0.09);
  context.beginPath();
  context.moveTo(0, -size * 0.8);
  context.lineTo(0, size * 0.72);
  context.stroke();
  for (let index = 1; index <= 3; index += 1) {
    const y2 = -size * 0.5 + index * size * 0.32;
    line(context, 0, y2, size * 0.26, y2 - size * 0.16, 'rgba(26, 19, 16, 0.3)', Math.max(1, size * 0.06));
    line(context, 0, y2, -size * 0.26, y2 - size * 0.16, 'rgba(26, 19, 16, 0.3)', Math.max(1, size * 0.06));
  }
  context.restore();
}

/** The score and the distance, top left, on a parchment plate. */
function drawScorePlate(context, state, flash) {
  const width = 300;
  const height = 92;
  context.globalAlpha = 0.94;
  box(context, MARGIN, MARGIN, width, height, 14, PALETTE.parchment);
  context.globalAlpha = 1;
  frame(context, MARGIN, MARGIN, width, height, 14, PALETTE.brown, 3);
  label(context, 'SCORE', MARGIN + 20, MARGIN + 30, 17, PALETTE.brown, {
    align: 'left',
    letterSpacing: 2.6,
    family: FONT,
  });
  label(context, String(Math.floor(state.score)), MARGIN + 20, MARGIN + 70, 40, PALETTE.ink, {
    align: 'left',
    family: FONT_DISPLAY,
  });
  // The distance, in metres, with the escape's finish line under it.
  label(context, `${Math.floor(state.metres)} m`, MARGIN + width - 20, MARGIN + 58, 30, PALETTE.rustDark, {
    align: 'right',
    family: FONT_DISPLAY,
  });
  label(context, `of ${ESCAPE_METRES} m`, MARGIN + width - 20, MARGIN + 78, 15, PALETTE.brown, {
    align: 'right',
    family: FONT,
  });
  if (flash > 0) {
    context.globalAlpha = Math.min(1, flash) * 0.5;
    box(context, MARGIN, MARGIN, width, height, 14, PALETTE.goldLight);
    context.globalAlpha = 1;
  }
}

/** The stage's name and the pips that show how far through the escape this is. */
function drawStagePlate(context, state) {
  const stage = STAGES[state.stageIndex] || STAGES[0];
  const width = 330;
  const x = 1280 / 2 - width / 2;
  const y = MARGIN;
  context.globalAlpha = 0.94;
  box(context, x, y, width, 74, 14, 'rgba(36, 28, 22, 0.82)');
  context.globalAlpha = 1;
  label(context, stage.name, 1280 / 2, y + 32, 21, PALETTE.goldLight, {
    letterSpacing: 3.2,
    family: FONT,
  });
  // The pips: one per stage, filled as the run passes them.
  const gap = 8;
  const pipWidth = Math.min(62, (width - 32 - (STAGES.length - 1) * gap) / STAGES.length);
  const total = STAGES.length * pipWidth + (STAGES.length - 1) * gap;
  let px = 1280 / 2 - total / 2;
  for (let index = 0; index < STAGES.length; index += 1) {
    const filled = index <= state.stageIndex;
    box(context, px, y + 46, pipWidth, 9, 4, filled ? PALETTE.goldLight : 'rgba(247, 232, 201, 0.24)');
    px += pipWidth + gap;
  }
}

/** The feathers left, top right, and the pursuit meter under them. */
function drawFeathersAndPursuit(context, state, farmer) {
  const right = 1280 - MARGIN;
  const top = MARGIN;
  const width = 300;
  const height = 108;
  const x = right - width;
  context.globalAlpha = 0.94;
  box(context, x, top, width, height, 14, PALETTE.parchment);
  context.globalAlpha = 1;
  frame(context, x, top, width, height, 14, PALETTE.brown, 3);

  const safety = Math.max(0, Math.min(1, farmer.gap / FARMER.maxGap));
  const close = farmer.gap < FARMER.closeGap;

  // The lives: the word, a row of feathers, and the count, all on one line.
  label(context, 'LIVES', x + 18, top + 26, 15, PALETTE.brown, { align: 'left', letterSpacing: 2.4, family: FONT });
  for (let index = 0; index < LIVES; index += 1) {
    drawFeather(
      context,
      x + 100 + index * 32,
      top + 20,
      15,
      index < state.feathers ? PALETTE.rust : 'rgba(110, 69, 39, 0.22)',
      -0.3 + index * 0.14,
    );
  }
  label(context, `x${state.feathers}`, x + width - 18, top + 26, 17, PALETTE.ink, {
    align: 'right',
    family: FONT,
  });

  // The pursuit meter: how much of a lead the turkey has on the farmer. Green while there is room,
  // red when he is on the bird's tail.
  label(context, 'FARMER', x + 18, top + 58, 15, PALETTE.brown, { align: 'left', letterSpacing: 2.4, family: FONT });
  label(context, close ? 'ON YOU!' : `${Math.round(safety * 100)}% BEHIND`, x + width - 18, top + 58, 14, close ? PALETTE.red : PALETTE.brown, {
    align: 'right',
    letterSpacing: 1.2,
    family: FONT,
  });
  const meterX = x + 18;
  const meterW = width - 36;
  const meterY = top + 68;
  box(context, meterX, meterY, meterW, 26, 13, 'rgba(110, 69, 39, 0.22)');
  const meterColor = close ? PALETTE.red : safety > 0.5 ? PALETTE.sage : PALETTE.gold;
  if (safety > 0.01) box(context, meterX + 2, meterY + 2, (meterW - 4) * safety, 22, 11, meterColor);
  frame(context, meterX, meterY, meterW, 26, 13, PALETTE.brown, 2);
  // The turkey's little head at the safe end of the meter, and the farmer's cap at the danger end.
  dot(context, meterX + 5, meterY + 13, 8, PALETTE.cream);
  dot(context, meterX + 7, meterY + 11, 3.4, PALETTE.brownDark);
  box(context, meterX + meterW - 17, meterY + 5, 13, 16, 3, close ? PALETTE.red : PALETTE.brownDark);
  if (close) {
    context.globalAlpha = 0.35 + Math.sin(state.clock * 12) * 0.25;
    frame(context, x, top, width, height, 14, PALETTE.red, 5);
    context.globalAlpha = 1;
  }
}

/** The combo, under the score plate: only shown once it is worth something. */
function drawCombo(context, state) {
  if (state.streak < 3) return;
  const multiplier = comboMultiplier(state.streak);
  const name = streakName(state.streak);
  const y = MARGIN + 118;
  context.globalAlpha = 0.92;
  box(context, MARGIN, y, 220, 46, 12, 'rgba(36, 28, 22, 0.82)');
  context.globalAlpha = 1;
  label(context, `${name}`, MARGIN + 16, y + 21, 15, PALETTE.goldLight, { align: 'left', letterSpacing: 2.2, family: FONT });
  label(context, `x${multiplier}  ${state.streak} in a row`, MARGIN + 16, y + 38, 15, PALETTE.cream, {
    align: 'left',
    family: FONT,
  });
  // A small gold ring that pulses with the streak.
  const pulse = 1 + Math.sin(state.clock * 6) * 0.08;
  dot(context, MARGIN + 200, y + 23, 13 * pulse, PALETTE.gold);
  label(context, String(multiplier), MARGIN + 200, y + 29, 16, PALETTE.ink, { family: FONT_DISPLAY });
}

/** The distance bar along the bottom: where the turkey is on the road to the treeline. */
function drawProgressBar(context, state) {
  const x = 180;
  const width = 1280 - 360;
  const y = 720 - 34;
  context.globalAlpha = 0.8;
  box(context, x, y, width, 12, 6, 'rgba(36, 28, 22, 0.55)');
  context.globalAlpha = 1;
  const progress = Math.min(1, state.metres / ESCAPE_METRES);
  if (progress > 0.005) box(context, x, y, width * progress, 12, 6, PALETTE.goldLight);
  // The stage marks.
  for (const stage of STAGES) {
    if (stage.from === 0) continue;
    const markX = x + width * (stage.from / ESCAPE_METRES);
    line(context, markX, y - 5, markX, y + 17, 'rgba(36, 28, 22, 0.5)', 2);
  }
  // The finish: a tiny treeline and a flag.
  const endX = x + width;
  box(context, endX - 4, y - 22, 4, 34, 2, PALETTE.brownDark);
  tri(context, endX - 4, y - 22, endX + 22, y - 15, endX - 4, y - 8, PALETTE.red);
  // The turkey's marker.
  const markerX = x + width * progress;
  dot(context, markerX, y + 6, 11, PALETTE.cream);
  dot(context, markerX + 2, y + 4, 5, PALETTE.brownDark);
  dot(context, markerX + 6, y + 7, 2.6, PALETTE.rust);
}

/** A caption for whatever just happened, fading out over a second: HIT, NICE, FEATHER BACK. */
function drawCaption(context, state) {
  if (state.captionTimer <= 0) return;
  const alpha = Math.min(1, state.captionTimer * 1.6);
  const rise = (1 - Math.min(1, state.captionTimer)) * 22;
  context.globalAlpha = alpha;
  label(context, state.caption, 1280 / 2, 208 - rise, 34, state.captionColor, {
    stroke: PALETTE.brownDark,
    strokeWidth: 7,
    letterSpacing: 3,
    family: FONT_DISPLAY,
  });
  context.globalAlpha = 1;
}

/** Paint the whole HUD for a live run. */
export function drawHud(context, state, farmer) {
  drawScorePlate(context, state, state.scoreFlash);
  drawStagePlate(context, state);
  drawFeathersAndPursuit(context, state, farmer);
  drawCombo(context, state);
  drawProgressBar(context, state);
  drawCaption(context, state);
}
