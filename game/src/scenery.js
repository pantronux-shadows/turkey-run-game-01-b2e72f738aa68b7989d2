// The four backdrops of the escape, painted in layers: a sky, a far band, a near band and the
// strip the turkey runs on. Each stage is its own place, so a screenshot of the run reads as a
// farmyard, an orchard, a barn or a kitchen without a caption.
//
// The bands scroll at different speeds (the far ones slowly, the near ones quickly), which is what
// gives the run its speed. Scenery is laid out by index and a hash, so it is stable frame to frame.
import { FIELD, PALETTE, STAGES } from './config.js';
import { box, dot, frame, hash, label, line, oval, poly, roundRect, tri, verticalGradient } from './paint.js';

const GROUND = FIELD.groundY;
const W = FIELD.width;

/** The sky every outdoor stage shares, with the sun and a few slow clouds. */
function drawSky(context, top, bottom, scroll, clock) {
  context.fillStyle = verticalGradient(context, 0, 0, GROUND, top, bottom);
  context.fillRect(0, 0, W, GROUND + 2);
  // The sun: a halo, a disc, and a lazy bob so the sky is never quite still.
  const sunX = 1010;
  const sunY = 148 + Math.sin(clock * 0.5) * 4;
  dot(context, sunX, sunY, 104, PALETTE.sunHalo);
  dot(context, sunX, sunY, 62, PALETTE.sun);
  // Clouds: soft blobs, drifting at a fifth of the scroll.
  for (let index = 0; index < 5; index += 1) {
    const x = ((index * 331 - scroll * 0.12) % (W + 420) + W + 420) % (W + 420) - 210;
    const y = 96 + hash(index, 3) * 130;
    const scale = 0.7 + hash(index, 5) * 0.6;
    context.globalAlpha = 0.75;
    oval(context, x, y, 74 * scale, 26 * scale, PALETTE.cloud);
    oval(context, x + 46 * scale, y - 12 * scale, 52 * scale, 24 * scale, PALETTE.cloud);
    oval(context, x - 50 * scale, y + 4 * scale, 44 * scale, 19 * scale, PALETTE.cloud);
    context.globalAlpha = 1;
  }
}

/** Rolling hills, two bands, with a treeline of firs and a few stubble rows behind the field. */
function drawHills(context, scroll) {
  const far = 300;
  context.fillStyle = PALETTE.hillFar;
  context.beginPath();
  context.moveTo(0, far + 40);
  for (let x = 0; x <= W; x += 40) {
    const y = far + 30 - Math.sin((x + scroll * 0.18) * 0.004) * 34 - Math.cos((x + scroll * 0.18) * 0.011) * 14;
    context.lineTo(x, y);
  }
  context.lineTo(W, GROUND);
  context.lineTo(0, GROUND);
  context.closePath();
  context.fill();

  context.fillStyle = PALETTE.hillNear;
  context.beginPath();
  context.moveTo(0, far + 96);
  for (let x = 0; x <= W; x += 40) {
    const y = far + 96 - Math.sin((x + scroll * 0.3) * 0.006 + 1.4) * 26;
    context.lineTo(x, y);
  }
  context.lineTo(W, GROUND);
  context.lineTo(0, GROUND);
  context.closePath();
  context.fill();

  // Firs along the ridge, spaced and hashed so they never march in step.
  const spacing = 132;
  for (let index = 0; index < 14; index += 1) {
    const x = ((index * spacing - scroll * 0.3) % (spacing * 14) + spacing * 14) % (spacing * 14) - 80;
    const scale = 0.8 + hash(index, 9) * 0.7;
    const base = far + 96 + 12;
    const height = 78 * scale;
    tri(context, x, base - height, x - 26 * scale, base + 6, x + 26 * scale, base + 6, PALETTE.treelineDark);
    tri(context, x, base - height * 0.72, x - 20 * scale, base + 4, x + 20 * scale, base + 4, PALETTE.treeline);
  }
}

/** The strip the turkey runs on: a rutted field of stubble, with grass tufts streaming past. */
function drawField(context, scroll, tints) {
  context.fillStyle = tints.field;
  context.fillRect(0, GROUND - 6, W, FIELD.height - GROUND + 6);
  // Furrows: long shallow lines, spaced evenly, scrolling at full speed.
  const spacing = 96;
  for (let index = 0; index < 18; index += 1) {
    const x = ((index * spacing - scroll) % (spacing * 18) + spacing * 18) % (spacing * 18) - spacing;
    context.globalAlpha = 0.35;
    line(context, x, GROUND + 8, x + 30, FIELD.height, tints.fieldDark, 12);
    context.globalAlpha = 1;
  }
  // Stubble and grass tufts along the top edge, so the ground has a texture up close.
  for (let index = 0; index < 46; index += 1) {
    const x = ((index * 34 - scroll * 1.35) % (34 * 46) + 34 * 46) % (34 * 46) - 34;
    const height = 10 + hash(index, 11) * 16;
    tri(context, x, GROUND + 2, x - 5, GROUND - height, x + 5, GROUND - height + 4, tints.grass);
    tri(context, x + 9, GROUND + 2, x + 4, GROUND - height * 0.7, x + 14, GROUND - height * 0.6, tints.grassDark);
  }
  line(context, 0, GROUND, W, GROUND, tints.grassDark, 3);
}

/** A hay bale standing in the midground: the farmyard's furniture. */
function drawHaystack(context, x, base, scale) {
  oval(context, x, base - 20 * scale, 66 * scale, 26 * scale, PALETTE.goldLight);
  oval(context, x, base - 46 * scale, 56 * scale, 28 * scale, PALETTE.gold);
  oval(context, x, base - 70 * scale, 42 * scale, 24 * scale, PALETTE.goldLight);
  for (let index = 0; index < 5; index += 1) {
    context.globalAlpha = 0.35;
    line(context, x - 50 * scale, base - 30 * scale - index * 12 * scale, x + 50 * scale, base - 34 * scale - index * 12 * scale, PALETTE.brown, 2);
    context.globalAlpha = 1;
  }
}

/** A post-and-rail fence running along the field's edge. */
function drawFence(context, scroll, base, factor) {
  const spacing = 168;
  for (let index = 0; index < 10; index += 1) {
    const x = ((index * spacing - scroll * factor) % (spacing * 10) + spacing * 10) % (spacing * 10) - spacing;
    box(context, x, base - 74, 12, 76, 2, PALETTE.brown);
    box(context, x, base - 74, 5, 76, 2, PALETTE.brownDark);
  }
  context.globalAlpha = 0.9;
  box(context, 0, base - 62, W, 9, 2, PALETTE.brown);
  box(context, 0, base - 34, W, 9, 2, PALETTE.brown);
  context.globalAlpha = 1;
}

/** The farmyard: barn, silo, haystacks, a fence and a pumpkin patch. */
function drawFarmyard(context, scroll, clock) {
  drawSky(context, PALETTE.skyHigh, PALETTE.skyLow, scroll, clock);
  drawHills(context, scroll);

  // A red barn on the horizon, with a gambrel roof and a white X on its door.
  const barnX = ((520 - scroll * 0.22) % 1560 + 1560) % 1560 - 220;
  const barnBase = GROUND - 6;
  box(context, barnX, barnBase - 168, 264, 168, 4, PALETTE.barn);
  box(context, barnX, barnBase - 168, 88, 168, 4, PALETTE.barnDark);
  poly(context, [[barnX - 18, barnBase - 166], [barnX + 132, barnBase - 236], [barnX + 282, barnBase - 166]], PALETTE.barnRoof);
  box(context, barnX + 96, barnBase - 104, 74, 104, 3, PALETTE.cream);
  box(context, barnX + 96, barnBase - 104, 74, 12, 2, PALETTE.brown);
  line(context, barnX + 100, barnBase - 90, barnX + 166, barnBase - 8, PALETTE.barn, 6);
  line(context, barnX + 166, barnBase - 90, barnX + 100, barnBase - 8, PALETTE.barn, 6);
  box(context, barnX + 28, barnBase - 132, 44, 40, 3, PALETTE.goldLight);

  // A silo to its right, with a domed cap.
  const siloX = barnX + 300;
  box(context, siloX, barnBase - 208, 74, 208, 4, PALETTE.steel);
  box(context, siloX + 46, barnBase - 208, 28, 208, 4, PALETTE.steelDark);
  oval(context, siloX + 37, barnBase - 208, 40, 22, PALETTE.steelDark);
  for (let index = 0; index < 6; index += 1) line(context, siloX, barnBase - 186 + index * 32, siloX + 74, barnBase - 186 + index * 32, PALETTE.steelDark, 2);

  // Haystacks in the middle distance.
  for (let index = 0; index < 3; index += 1) {
    const x = ((index * 470 + 260 - scroll * 0.5) % 1410 + 1410) % 1410 - 140;
    drawHaystack(context, x, GROUND + 4, 0.85 + hash(index, 21) * 0.3);
  }

  drawFence(context, scroll, GROUND + 2, 1);

  // Pumpkins sitting in the stubble, close to the camera.
  for (let index = 0; index < 7; index += 1) {
    const x = ((index * 216 - scroll * 1.5) % (216 * 7) + 216 * 7) % (216 * 7) - 100;
    const scale = 0.7 + hash(index, 31) * 0.6;
    const y = GROUND + 44 + hash(index, 33) * 46;
    oval(context, x, y, 22 * scale, 17 * scale, PALETTE.rust);
    oval(context, x - 7 * scale, y, 8 * scale, 16 * scale, PALETTE.rustDark);
    box(context, x - 2, y - 22 * scale, 4 * scale, 8 * scale, 2, PALETTE.sageDark);
  }

  drawField(context, scroll, { field: PALETTE.field, fieldDark: PALETTE.fieldDark, grass: PALETTE.grass, grassDark: PALETTE.grassDark });
}

/** The orchard: apple trees in rows, windfalls on the grass, a red barn far behind. */
function drawOrchard(context, scroll, clock) {
  drawSky(context, '#F5BE6C', '#FBE6C0', scroll, clock);

  // A distant hill and the barn's roof, so the orchard is still the same farm.
  context.fillStyle = PALETTE.hillFar;
  context.beginPath();
  context.moveTo(0, 360);
  for (let x = 0; x <= W; x += 40) context.lineTo(x, 360 - Math.sin((x + scroll * 0.15) * 0.005) * 26);
  context.lineTo(W, GROUND);
  context.lineTo(0, GROUND);
  context.closePath();
  context.fill();

  // The orchard's trees: trunks, canopies and apples, in two rows for depth.
  for (let row = 0; row < 2; row += 1) {
    const factor = row === 0 ? 0.42 : 0.78;
    const spacing = row === 0 ? 300 : 236;
    const base = GROUND + (row === 0 ? -6 : 6);
    const scale = row === 0 ? 0.78 : 1;
    for (let index = 0; index < 9; index += 1) {
      const x = ((index * spacing - scroll * factor) % (spacing * 9) + spacing * 9) % (spacing * 9) - spacing;
      const sway = Math.sin(clock * 0.9 + index) * 3;
      box(context, x - 9 * scale, base - 120 * scale, 18 * scale, 120 * scale, 4, PALETTE.brown);
      oval(context, x + sway, base - 168 * scale, 78 * scale, 62 * scale, PALETTE.sageDark);
      oval(context, x - 34 * scale + sway, base - 186 * scale, 50 * scale, 44 * scale, PALETTE.sage);
      oval(context, x + 36 * scale + sway, base - 176 * scale, 46 * scale, 42 * scale, PALETTE.sage);
      oval(context, x + sway, base - 208 * scale, 44 * scale, 36 * scale, PALETTE.sageDark);
      for (let apple = 0; apple < 6; apple += 1) {
        const ax = x + (hash(index * 9 + apple, 41) - 0.5) * 130 * scale;
        const ay = base - 150 * scale - hash(index * 9 + apple, 43) * 70 * scale;
        dot(context, ax, ay, 7 * scale, PALETTE.red);
        dot(context, ax - 2 * scale, ay - 2 * scale, 2.4 * scale, PALETTE.goldLight);
      }
    }
  }

  // Grass, then windfall apples scattered across it.
  context.fillStyle = PALETTE.sageDark;
  context.fillRect(0, GROUND - 4, W, FIELD.height - GROUND + 4);
  for (let index = 0; index < 60; index += 1) {
    const x = ((index * 28 - scroll * 1.4) % (28 * 60) + 28 * 60) % (28 * 60) - 28;
    const height = 9 + hash(index, 51) * 15;
    tri(context, x, GROUND + 4, x - 5, GROUND - height, x + 5, GROUND - height + 4, PALETTE.sage);
    tri(context, x + 8, GROUND + 4, x + 3, GROUND - height * 0.7, x + 12, GROUND - height * 0.6, PALETTE.sageDark);
  }
  for (let index = 0; index < 12; index += 1) {
    const x = ((index * 148 - scroll * 1.5) % (148 * 12) + 148 * 12) % (148 * 12) - 74;
    const y = GROUND + 30 + hash(index, 61) * 66;
    oval(context, x, y, 11, 9, PALETTE.red);
    oval(context, x - 3, y - 3, 3, 2.4, PALETTE.goldLight);
  }
  line(context, 0, GROUND, W, GROUND, PALETTE.sageDark, 3);
}

/** The barn's inside: a plank wall, a great door behind, bales and hanging tools. */
function drawBarn(context, scroll, clock) {
  // The wall: warm boards, lit from a doorway on the left.
  context.fillStyle = verticalGradient(context, 0, 0, GROUND, '#5B3A22', '#3A2314');
  context.fillRect(0, 0, W, GROUND);
  // The beams: two heavy posts and a tie beam across the top, so the wall has structure.
  for (let index = 0; index < 4; index += 1) {
    const x = ((index * 430 - scroll * 0.28) % 1720 + 1720) % 1720 - 120;
    box(context, x, 0, 26, GROUND, 2, '#33200F');
    box(context, x + 3, 0, 8, GROUND, 2, '#4A2C18');
    // A diagonal brace off each post, the way a timber frame is built.
    context.globalAlpha = 0.5;
    line(context, x + 20, GROUND - 180, x + 150, GROUND - 60, '#33200F', 12);
    context.globalAlpha = 1;
  }
  box(context, 0, 96, W, 24, 2, '#33200F');
  box(context, 0, 100, W, 7, 2, '#4A2C18');
  for (let index = 0; index < 40; index += 1) {
    const x = ((index * 48 - scroll * 0.35) % (48 * 40) + 48 * 40) % (48 * 40) - 48;
    context.globalAlpha = 0.5;
    line(context, x, 0, x, GROUND, '#2E1B10', 3);
    context.globalAlpha = 1;
    if (hash(index, 71) > 0.6) {
      context.globalAlpha = 0.25;
      line(context, x + 8, 120 + hash(index, 73) * 300, x + 40, 140 + hash(index, 75) * 300, '#6E4527', 2);
      context.globalAlpha = 1;
    }
  }

  // The great door, open onto the daylight the turkey ran in from, with a frame round it.
  const doorX = ((560 - scroll * 0.3) % 1500 + 1500) % 1500 - 260;
  context.fillStyle = verticalGradient(context, 0, 150, GROUND - 150, '#F6C87E', '#DCA24C');
  context.fillRect(doorX, 150, 300, GROUND - 150);
  box(context, doorX - 20, 132, 340, 24, 3, '#2E1B10');
  box(context, doorX - 20, 132, 12, GROUND - 132, 3, '#2E1B10');
  box(context, doorX + 308, 132, 12, GROUND - 132, 3, '#2E1B10');
  for (let index = 0; index < 4; index += 1) {
    const x = doorX + index * 100;
    box(context, x, 150, 100, GROUND - 150, 0, index % 2 === 0 ? 'rgba(246,200,126,0.9)' : 'rgba(232,180,110,0.9)');
  }
  context.fillStyle = 'rgba(255, 246, 220, 0.35)';
  context.fillRect(doorX, 150, 300, GROUND - 150);
  line(context, doorX + 150, 150, doorX + 150, GROUND, '#3A2314', 8);
  // The light spilling out of the door across the floor.
  context.globalAlpha = 0.16;
  poly(context, [[doorX, GROUND], [doorX + 300, GROUND], [doorX + 470, FIELD.height], [doorX - 150, FIELD.height]], '#FFE9BC');
  context.globalAlpha = 1;

  // A hanging lantern and a coil of rope on the wall, for the barn's clutter.
  const lanternX = ((900 - scroll * 0.4) % 1500 + 1500) % 1500 - 200;
  line(context, lanternX, 108, lanternX, 140, '#241C16', 3);
  box(context, lanternX - 16, 140, 32, 40, 4, '#241C16');
  context.fillStyle = 'rgba(255, 190, 90, 0.75)';
  context.fillRect(lanternX - 10, 146, 20, 28);
  dot(context, lanternX, 160, 44, 'rgba(255, 190, 90, 0.16)');
  const ropeX = ((1180 - scroll * 0.4) % 1500 + 1500) % 1500 - 200;
  for (let index = 0; index < 4; index += 1) {
    oval(context, ropeX, 190 + index * 13, 26, 9, '#8A6B3E');
  }
  // A pitchfork leaning on the wall.
  line(context, ropeX + 90, GROUND - 6, ropeX + 120, GROUND - 190, '#6E4527', 6);
  for (let index = 0; index < 3; index += 1) {
    line(context, ropeX + 120, GROUND - 190, ropeX + 100 + index * 20, GROUND - 216, '#9AA1A8', 4);
  }

  // Straw on the floor and a couple of bales against the wall.
  context.fillStyle = '#8A6134';
  context.fillRect(0, GROUND - 4, W, FIELD.height - GROUND + 4);
  for (let index = 0; index < 3; index += 1) {
    const x = ((index * 520 + 200 - scroll * 0.85) % 1560 + 1560) % 1560 - 160;
    box(context, x, GROUND - 74, 130, 74, 4, PALETTE.gold);
    box(context, x, GROUND - 74, 130, 16, 4, PALETTE.goldLight);
    line(context, x + 4, GROUND - 52, x + 126, GROUND - 52, '#B8873A', 2);
    line(context, x + 4, GROUND - 30, x + 126, GROUND - 30, '#B8873A', 2);
  }
  for (let index = 0; index < 40; index += 1) {
    const x = ((index * 33 - scroll * 1.4) % (33 * 40) + 33 * 40) % (33 * 40) - 33;
    context.globalAlpha = 0.6;
    line(context, x, GROUND + 8 + hash(index, 81) * 40, x + 14, GROUND + 6 + hash(index, 83) * 40, PALETTE.goldLight, 2);
    context.globalAlpha = 1;
  }
}

/** The kitchen: tiled wall, a roaring range, a hanging rack of knives, the oven mouth glowing. */
function drawKitchen(context, scroll, clock) {
  // Tiles: a warm cream grid, scrolling slowly, with a shadowed band at the top.
  context.fillStyle = PALETTE.tile;
  context.fillRect(0, 0, W, GROUND);
  const tile = 84;
  for (let index = 0; index < 18; index += 1) {
    const x = ((index * tile - scroll * 0.4) % (tile * 18) + tile * 18) % (tile * 18) - tile;
    line(context, x, 0, x, GROUND, PALETTE.tileLine, 3);
  }
  for (let index = 0; index < 9; index += 1) line(context, 0, index * tile, W, index * tile, PALETTE.tileLine, 3);
  context.fillStyle = 'rgba(90, 60, 40, 0.22)';
  context.fillRect(0, 0, W, 150);

  // The range: a great iron stove with two burners and a fat oven mouth glowing orange.
  const rangeX = ((480 - scroll * 0.32) % 1600 + 1600) % 1600 - 300;
  const base = GROUND - 2;
  box(context, rangeX, base - 320, 420, 320, 10, '#3B3A38');
  box(context, rangeX + 10, base - 310, 400, 40, 6, '#55534F');
  // The oven: a black mouth with fire inside, and a steel door ajar.
  box(context, rangeX + 42, base - 200, 210, 150, 8, PALETTE.ovenMouth);
  const glow = 0.7 + Math.sin(clock * 3.2) * 0.14;
  context.globalAlpha = glow;
  box(context, rangeX + 54, base - 186, 186, 124, 8, PALETTE.ovenGlow);
  context.globalAlpha = 1;
  box(context, rangeX + 66, base - 172, 162, 96, 6, PALETTE.ovenDeep);
  for (let index = 0; index < 5; index += 1) {
    const flicker = Math.sin(clock * 6 + index * 1.7) * 8;
    tri(context, rangeX + 78 + index * 30, base - 92, rangeX + 92 + index * 30 + flicker, base - 150, rangeX + 106 + index * 30, base - 92, '#FFC061');
  }
  frame(context, rangeX + 42, base - 200, 210, 150, 8, '#8C939A', 6);
  // Burners on top, with a pot steaming.
  for (let index = 0; index < 2; index += 1) {
    const bx = rangeX + 90 + index * 150;
    oval(context, bx, base - 322, 44, 12, '#2A2A28');
    oval(context, bx, base - 328, 30, 8, '#5A5A56');
  }
  // The chimney.
  box(context, rangeX + 300, base - 470, 70, 160, 4, '#4A4844');

  // A rack of hanging knives and pans along the top of the wall.
  for (let index = 0; index < 6; index += 1) {
    const x = ((index * 250 + 120 - scroll * 0.6) % 1500 + 1500) % 1500 - 120;
    line(context, x, 96, x, 132, '#8C939A', 4);
    const swing = Math.sin(clock * 1.6 + index) * 0.06;
    context.save();
    context.translate(x, 132);
    context.rotate(swing);
    if (index % 2 === 0) {
      tri(context, -9, 0, 9, 0, 0, 58, PALETTE.steel);
      box(context, -5, -12, 10, 14, 2, PALETTE.brownDark);
    } else {
      oval(context, 0, 26, 26, 18, '#3B3A38');
      line(context, 0, 0, 0, 12, '#3B3A38', 4);
    }
    context.restore();
  }

  // The floor: dark flagstones with a sheen.
  context.fillStyle = '#3A3630';
  context.fillRect(0, GROUND - 2, W, FIELD.height - GROUND + 2);
  for (let index = 0; index < 16; index += 1) {
    const x = ((index * 112 - scroll * 1.25) % (112 * 16) + 112 * 16) % (112 * 16) - 112;
    line(context, x, GROUND, x + 30, FIELD.height, '#2C2925', 4);
  }
  context.globalAlpha = 0.3;
  line(context, 0, GROUND + 26, W, GROUND + 26, '#6A655C', 3);
  context.globalAlpha = 1;
}

/** A soft warm haze over the outdoor stages, so the light reads as late November sun. */
function drawHaze(context) {
  context.fillStyle = PALETTE.haze;
  context.fillRect(0, 0, W, GROUND);
}

/** The treeline: the orchard gone wild at the field's edge, dark firs and a gap of light to run into. */
function drawTreeline(context, scroll, clock) {
  drawSky(context, '#F2B765', '#FBE3BC', scroll, clock);
  // A far band of hills, then a wall of trees in three depths.
  context.fillStyle = PALETTE.hillNear;
  context.beginPath();
  context.moveTo(0, 400);
  for (let x = 0; x <= W; x += 40) context.lineTo(x, 400 - Math.sin((x + scroll * 0.2) * 0.005) * 30);
  context.lineTo(W, GROUND);
  context.lineTo(0, GROUND);
  context.closePath();
  context.fill();

  // The gap: a bright clearing straight ahead, the way out.
  const gapX = ((880 - scroll * 0.25) % 1700 + 1700) % 1700 - 240;
  context.fillStyle = verticalGradient(context, 0, 260, GROUND - 260, '#FFF3D2', '#F6D79C');
  context.fillRect(gapX, 260, 330, GROUND - 260);
  context.globalAlpha = 0.5;
  dot(context, gapX + 165, 400, 150, '#FFF8E4');
  context.globalAlpha = 1;

  // Three rows of firs, the near ones nearly black.
  for (let row = 0; row < 3; row += 1) {
    const factor = 0.3 + row * 0.3;
    const spacing = 168 - row * 30;
    const scale = 0.8 + row * 0.35;
    const base = GROUND + 4 + row * 10;
    const color = row === 0 ? '#8A6A42' : row === 1 ? '#6B4C2C' : '#4A321C';
    for (let index = 0; index < 14; index += 1) {
      const x = ((index * spacing - scroll * factor) % (spacing * 14) + spacing * 14) % (spacing * 14) - 100;
      const height = 200 * scale * (0.85 + hash(index, row * 13) * 0.3);
      tri(context, x, base - height, x - 46 * scale, base, x + 46 * scale, base, color);
      tri(context, x, base - height * 0.7, x - 56 * scale, base - height * 0.24, x + 56 * scale, base - height * 0.24, color);
      // The trunk.
      box(context, x - 6 * scale, base - 20 * scale, 12 * scale, 22 * scale, 2, PALETTE.brownDark);
    }
  }

  // The stubble and leaf litter he is running over.
  context.fillStyle = '#B57A34';
  context.fillRect(0, GROUND - 4, W, FIELD.height - GROUND + 4);
  for (let index = 0; index < 54; index += 1) {
    const x = ((index * 31 - scroll * 1.4) % (31 * 54) + 31 * 54) % (31 * 54) - 31;
    const height = 9 + hash(index, 91) * 14;
    tri(context, x, GROUND + 3, x - 5, GROUND - height, x + 5, GROUND - height + 4, PALETTE.grass);
    context.globalAlpha = 0.7;
    oval(context, x + 18, GROUND + 30 + hash(index, 93) * 60, 9, 4, index % 2 === 0 ? PALETTE.rust : PALETTE.goldLight);
    context.globalAlpha = 1;
  }
  line(context, 0, GROUND, W, GROUND, PALETTE.grassDark, 3);
}

/** Paint the backdrop for the stage the run is in. */
export function drawBackdrop(context, stageIndex, scroll, clock) {
  const stage = STAGES[stageIndex] || STAGES[0];
  if (stage.id === 'farmyard') {
    drawFarmyard(context, scroll, clock);
    drawHaze(context);
  } else if (stage.id === 'orchard') {
    drawOrchard(context, scroll, clock);
    drawHaze(context);
  } else if (stage.id === 'barn') {
    drawBarn(context, scroll, clock);
  } else if (stage.id === 'kitchen') {
    drawKitchen(context, scroll, clock);
  } else {
    drawTreeline(context, scroll, clock);
    drawHaze(context);
  }
}

/**
 * A thin strip of the next stage's ground, drawn over the last few metres of the current one, so
 * the change of place arrives as a wipe rather than a cut. `amount` is 0 (not yet) to 1 (complete).
 */
export function drawStageWipe(context, stageIndex, amount) {
  if (amount <= 0) return;
  const width = Math.round(W * amount);
  const next = STAGES[Math.min(STAGES.length - 1, stageIndex + 1)];
  if (next === undefined) return;
  context.save();
  context.beginPath();
  context.rect(W - width, 0, width, FIELD.height);
  context.clip();
  drawBackdrop(context, stageIndex + 1, 0, 0);
  context.restore();
  context.globalAlpha = 0.9;
  line(context, W - width, 0, W - width, FIELD.height, PALETTE.cream, 6);
  context.globalAlpha = 1;
  label(context, next.name, W - width / 2, 90, 26, PALETTE.cream, {
    stroke: PALETTE.brownDark,
    strokeWidth: 5,
    letterSpacing: 3,
  });
}
