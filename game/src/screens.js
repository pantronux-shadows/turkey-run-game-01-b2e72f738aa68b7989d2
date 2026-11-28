// The screens around the run: the title card, the pause card and the two ends of a run (caught for
// dinner, or through the treeline and free). They are the game's shop window, so each one is laid
// out to read at a glance: a big headline, the bird itself, and one clear prompt.
import { ESCAPE_METRES, FONT, FONT_DISPLAY, LIVES, PALETTE } from './config.js';
import { box, dot, frame, label, line, oval, poly, roundRect, tri } from './paint.js';
import { drawFeather } from './hud.js';
import { drawFarmer, drawTurkey } from './actors.js';

const W = 1280;
const H = 720;

/** A big wooden sign board, the frame every card sits on. */
function drawBoard(context, x, y, width, height, tilt) {
  context.save();
  if (tilt) {
    context.translate(x + width / 2, y + height / 2);
    context.rotate(tilt);
    context.translate(-(x + width / 2), -(y + height / 2));
  }
  // The shadow, then the board, then its grain.
  context.globalAlpha = 0.35;
  box(context, x + 10, y + 14, width, height, 22, PALETTE.brownDark);
  context.globalAlpha = 1;
  box(context, x, y, width, height, 22, PALETTE.parchment);
  frame(context, x, y, width, height, 22, PALETTE.brown, 6);
  frame(context, x + 12, y + 12, width - 24, height - 24, 16, 'rgba(110, 69, 39, 0.28)', 2);
  context.globalAlpha = 0.16;
  for (let index = 0; index < 7; index += 1) {
    line(context, x + 26, y + 34 + index * 34, x + width - 26, y + 30 + index * 34, PALETTE.brown, 2);
  }
  context.globalAlpha = 1;
  // A nail in each corner.
  for (const corner of [[x + 26, y + 26], [x + width - 26, y + 26], [x + 26, y + height - 26], [x + width - 26, y + height - 26]]) {
    dot(context, corner[0], corner[1], 5, PALETTE.steelDark);
    dot(context, corner[0] - 1, corner[1] - 1, 2, PALETTE.steel);
  }
  context.restore();
}

/** The title's wordmark: two lines, a stroke, a shadow and a little steam off the letters. */
function drawWordmark(context, clock) {
  const centre = W / 2;
  const bob = Math.sin(clock * 1.2) * 4;
  label(context, "GOBBLER'S", centre, 168 + bob, 96, PALETTE.goldLight, {
    stroke: PALETTE.brownDark,
    strokeWidth: 14,
    letterSpacing: 6,
    family: FONT_DISPLAY,
  });
  label(context, 'GETAWAY', centre, 262 + bob, 118, PALETTE.cream, {
    stroke: PALETTE.brownDark,
    strokeWidth: 16,
    letterSpacing: 10,
    family: FONT_DISPLAY,
  });
  // A ribbon under the wordmark.
  const ribbonY = 286 + bob;
  context.globalAlpha = 0.95;
  box(context, centre - 232, ribbonY, 464, 44, 10, PALETTE.rust);
  box(context, centre - 232, ribbonY, 464, 14, 10, PALETTE.red);
  context.globalAlpha = 1;
  label(context, 'A THANKSGIVING ESCAPE', centre, ribbonY + 30, 21, PALETTE.cream, {
    letterSpacing: 4.2,
    family: FONT,
  });
}

/** One row of the how-to card: a key cap, an action, and what it beats. */
function drawKeyRow(context, x, y, key, action, detail, accent) {
  box(context, x, y - 20, 96, 34, 8, PALETTE.brownDark);
  box(context, x, y - 23, 96, 34, 8, PALETTE.cream);
  label(context, key, x + 48, y + 2, 17, PALETTE.ink, { family: FONT, letterSpacing: 0.6 });
  label(context, action, x + 116, y - 2, 23, accent, { align: 'left', family: FONT_DISPLAY, letterSpacing: 1.4 });
  label(context, detail, x + 116, y + 20, 16, PALETTE.brown, { align: 'left', family: FONT });
}

/** The three hazards the player has to learn, as a compact row: a small icon and the way past it. */
function drawHazardLegend(context, x, y) {
  const cells = [
    { draw: 'knife', caption: 'JUMP', color: PALETTE.rust },
    { draw: 'cleaver', caption: 'DUCK', color: PALETTE.rust },
    { draw: 'bale', caption: 'HIDE', color: PALETTE.sageDark },
  ];
  const step = 178;
  for (let index = 0; index < cells.length; index += 1) {
    const cx = x + index * step;
    const cell = cells[index];
    box(context, cx, y, 156, 44, 10, 'rgba(110, 69, 39, 0.13)');
    if (cell.draw === 'knife') {
      poly(context, [[cx + 22, y + 8], [cx + 30, y + 8], [cx + 36, y + 34], [cx + 24, y + 36]], PALETTE.steel);
      box(context, cx + 21, y + 3, 11, 9, 3, PALETTE.brownDark);
      line(context, cx + 16, y + 38, cx + 40, y + 38, PALETTE.brownDark, 3);
    } else if (cell.draw === 'cleaver') {
      poly(context, [[cx + 16, y + 14], [cx + 42, y + 12], [cx + 44, y + 28], [cx + 16, y + 32]], PALETTE.steel);
      box(context, cx + 8, y + 17, 10, 9, 3, PALETTE.brownDark);
      dot(context, cx + 34, y + 21, 2.6, PALETTE.brownDark);
    } else {
      box(context, cx + 14, y + 14, 34, 22, 4, PALETTE.gold);
      box(context, cx + 14, y + 14, 34, 6, 4, PALETTE.goldLight);
      box(context, cx + 24, y + 15, 3, 20, 1, PALETTE.brown);
      box(context, cx + 36, y + 15, 3, 20, 1, PALETTE.brown);
    }
    label(context, cell.caption, cx + 60, y + 28, 18, cell.color, { align: 'left', letterSpacing: 2.2, family: FONT });
  }
}

/** The title screen: the wordmark, the bird, the how-to card and the prompt. */
export function drawTitle(context, view) {
  const clock = view.clock;
  // A darkening wash so the card and the words stand off the farmyard.
  context.fillStyle = 'rgba(36, 24, 14, 0.28)';
  context.fillRect(0, 0, W, H);

  drawWordmark(context, clock);

  // The scene on the left: the farmer charging in from behind the barn, and the turkey bolting away
  // from him. Both are the game's own sprites in the game's own poses, so the cover is a real frame
  // of the chase, not an illustration of one.
  const birdX = 300;
  const birdFeet = 470;
  // Dust where the bird has just been.
  for (let index = 0; index < 4; index += 1) {
    const phase = ((clock * 1.4 + index * 1.2) % 4) / 4;
    context.globalAlpha = (1 - phase) * 0.32;
    oval(context, birdX - 90 - phase * 40, birdFeet - 6 - phase * 10, 14 + phase * 18, 6 + phase * 8, PALETTE.parchment);
    context.globalAlpha = 1;
  }
  drawTurkey(context, birdX, birdFeet - 12, {
    t: clock,
    run: 2.4,
    air: true,
    duck: false,
    dash: true,
  });
  // The farmer, big and close, at the left edge with his cleaver up.
  drawFarmer(context, 118, 486, {
    t: clock,
    run: 2.8,
    windup: 0.4,
    shout: 1,
    shoutText: 'DINNER!',
    close: true,
  });

  // The card: how to play, and what is chasing you.
  const cardX = 452;
  const cardY = 356;
  const cardW = 640;
  const cardH = 296;
  drawBoard(context, cardX, cardY, cardW, cardH, 0);
  label(context, 'DINNER IS AT FOUR. RUN.', cardX + cardW / 2, cardY + 40, 29, PALETTE.redDark, {
    letterSpacing: 2.4,
    family: FONT_DISPLAY,
  });
  drawKeyRow(context, cardX + 40, cardY + 82, 'SPACE', 'JUMP', 'over planted knives, pumpkins and pots', PALETTE.ink);
  drawKeyRow(context, cardX + 40, cardY + 128, 'S', 'DUCK', 'under thrown cleavers and flying pans', PALETTE.ink);
  drawKeyRow(context, cardX + 40, cardY + 174, 'SHIFT', 'DASH', 'and win back ground from the farmer', PALETTE.ink);
  label(
    context,
    `${LIVES} feathers. Lose them all and you are stuffing.`,
    cardX + cardW / 2,
    cardY + 214,
    17,
    PALETTE.brown,
    { family: FONT },
  );
  // The three hazards and the way past each, so the card teaches the read, not just the keys.
  drawHazardLegend(context, cardX + 44, cardY + 232);

  // The prompt, pulsing, and the best score.
  const pulse = 0.72 + Math.sin(clock * 3.4) * 0.28;
  context.globalAlpha = pulse;
  box(context, W / 2 - 268, 656, 536, 52, 12, PALETTE.red);
  context.globalAlpha = 1;
  frame(context, W / 2 - 268, 656, 536, 52, 12, PALETTE.goldLight, 4);
  label(context, 'PRESS SPACE OR CLICK TO RUN', W / 2, 690, 26, PALETTE.cream, {
    letterSpacing: 3,
    family: FONT_DISPLAY,
  });
  if (view.best > 0) {
    label(context, `BEST  ${view.best}`, W - 40, 48, 22, PALETTE.cream, {
      align: 'right',
      stroke: PALETTE.brownDark,
      strokeWidth: 5,
      letterSpacing: 2.2,
      family: FONT,
    });
  }
  label(context, 'M  mute', 40, H - 26, 16, PALETTE.cream, {
    align: 'left',
    stroke: PALETTE.brownDark,
    strokeWidth: 4,
    family: FONT,
  });
}

/** A stat line on the end card: a label on the left, a value on the right. */
function drawStat(context, x, y, width, name, value) {
  label(context, name, x, y, 20, PALETTE.brown, { align: 'left', family: FONT, letterSpacing: 1.6 });
  label(context, value, x + width, y, 30, PALETTE.ink, { align: 'right', family: FONT_DISPLAY });
  context.globalAlpha = 0.25;
  line(context, x, y + 12, x + width, y + 12, PALETTE.brown, 2);
  context.globalAlpha = 1;
}

/**
 * The end screen. `view.outcome` is 'caught' or 'escaped'; the numbers come from the run that just
 * ended. Both cards end with the same restart prompt, so a lost run is one key from another.
 */
export function drawEnd(context, view) {
  const clock = view.clock;
  const caught = view.outcome === 'caught';
  context.fillStyle = caught ? 'rgba(28, 14, 10, 0.62)' : 'rgba(20, 30, 16, 0.42)';
  context.fillRect(0, 0, W, H);

  const cardW = 700;
  const cardH = 470;
  const cardX = (W - cardW) / 2;
  const cardY = 118;
  drawBoard(context, cardX, cardY, cardW, cardH, 0);

  // The headline, and the joke under it.
  if (caught) {
    label(context, 'CAUGHT!', W / 2, cardY + 96, 96, PALETTE.red, {
      stroke: PALETTE.brownDark,
      strokeWidth: 12,
      letterSpacing: 8,
      family: FONT_DISPLAY,
    });
    label(context, 'The farmer has you. Say hello to the stuffing.', W / 2, cardY + 136, 22, PALETTE.brownDark, {
      family: FONT,
    });
  } else {
    label(context, 'YOU MADE IT!', W / 2, cardY + 96, 78, PALETTE.sageDark, {
      stroke: PALETTE.brownDark,
      strokeWidth: 11,
      letterSpacing: 5,
      family: FONT_DISPLAY,
    });
    label(context, 'Over the fence and into the trees. Let him eat tofurkey.', W / 2, cardY + 136, 22, PALETTE.brownDark, {
      family: FONT,
    });
  }

  // The bird, in one of two moods: plucked and glum, or free and cheering.
  drawTurkey(context, cardX + 96, cardY + 300, {
    t: clock,
    run: caught ? 0.6 : 2.6,
    air: !caught,
    duck: false,
    dash: false,
  });
  if (!caught) {
    for (let index = 0; index < 6; index += 1) {
      const angle = clock * 1.2 + index * 1.05;
      const radius = 60 + Math.sin(clock * 2 + index) * 8;
      dot(context, cardX + 96 + Math.cos(angle) * radius, cardY + 240 + Math.sin(angle) * radius * 0.7, 4, PALETTE.goldLight);
    }
  }

  // The run's numbers.
  const statX = cardX + 236;
  const statW = cardW - 300;
  drawStat(context, statX, cardY + 190, statW, 'SCORE', String(Math.floor(view.score)));
  drawStat(context, statX, cardY + 244, statW, 'DISTANCE', `${Math.floor(view.metres)} of ${ESCAPE_METRES} m`);
  drawStat(context, statX, cardY + 298, statW, 'CORN PICKED', String(view.cobs));
  drawStat(context, statX, cardY + 352, statW, 'BEST COMBO', `x${view.multiplier}  (${view.bestStreak} clean)`);

  if (view.best > 0) {
    label(context, view.newBest ? 'NEW BEST!' : `BEST  ${view.best}`, W / 2, cardY + 402, 22, view.newBest ? PALETTE.rust : PALETTE.brown, {
      letterSpacing: 2.6,
      family: FONT,
    });
  }

  // The prompt.
  const pulse = 0.6 + Math.sin(clock * 3.4) * 0.4;
  context.globalAlpha = pulse;
  box(context, W / 2 - 230, cardY + cardH - 66, 460, 46, 12, PALETTE.redDark);
  context.globalAlpha = 1;
  frame(context, W / 2 - 230, cardY + cardH - 66, 460, 46, 12, PALETTE.goldLight, 3);
  label(context, 'PRESS SPACE TO RUN AGAIN', W / 2, cardY + cardH - 35, 24, PALETTE.cream, {
    letterSpacing: 3,
    family: FONT,
  });
}

/** The pause card: small, centred, and out of the way of the frozen field. */
export function drawPaused(context) {
  context.fillStyle = 'rgba(24, 16, 10, 0.55)';
  context.fillRect(0, 0, W, H);
  const cardW = 460;
  const cardH = 190;
  const x = (W - cardW) / 2;
  const y = (H - cardH) / 2;
  drawBoard(context, x, y, cardW, cardH, 0);
  label(context, 'PAUSED', W / 2, y + 78, 52, PALETTE.brownDark, { letterSpacing: 6, family: FONT_DISPLAY });
  label(context, 'The farmer is catching his breath too.', W / 2, y + 116, 19, PALETTE.brown, { family: FONT });
  label(context, 'P  resume        M  mute        R  restart', W / 2, y + 158, 18, PALETTE.rustDark, {
    letterSpacing: 1.4,
    family: FONT,
  });
}
