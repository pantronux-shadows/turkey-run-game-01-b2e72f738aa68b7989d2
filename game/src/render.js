// The frame: the backdrop, the actors, the hazards, the corn, the HUD or a card, and a little weather.
// The 1280x720 field is scaled to fit the window and centred, with the barn's wood as the surround,
// so the game reads as a poster whatever shape the window is.
import { FIELD, FARMER, PALETTE, TURKEY_X } from './config.js';
import { drawFarmer, drawFarmerShadow, drawTurkey, drawTurkeyShadow, farmerX } from './actors.js';
import { drawCorn, drawHazard } from './hazard-art.js';
import { drawBackdrop, drawStageWipe } from './scenery.js';
import { drawHud } from './hud.js';
import { drawEnd, drawPaused, drawTitle } from './screens.js';
import { dot, label, line, oval } from './paint.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Floating leaves and chaff, laid out by index so they drift but never jitter. */
function drawWeather(context, clock, scroll, count) {
  for (let index = 0; index < count; index += 1) {
    const seed = index * 97.13;
    const x = ((seed * 7.3 - scroll * 0.55 - clock * 26) % (1280 + 200) + 1280 + 200) % (1280 + 200) - 100;
    const y = 60 + ((seed * 3.1 + clock * (24 + (index % 5) * 9)) % 520);
    const size = 5 + (index % 4) * 2.4;
    const spin = clock * 1.4 + index;
    context.globalAlpha = 0.4 + (index % 3) * 0.14;
    context.save();
    context.translate(x, y);
    context.rotate(spin);
    context.fillStyle = index % 3 === 0 ? PALETTE.rust : index % 3 === 1 ? PALETTE.goldLight : PALETTE.sage;
    context.beginPath();
    context.ellipse(0, 0, size, size * 0.5, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
    context.globalAlpha = 1;
  }
}

/** Dust kicked up behind the turkey's feet while he runs. */
function drawDust(context, clock, feetY, run) {
  for (let index = 0; index < 5; index += 1) {
    const phase = ((clock * run * 2.2 + index * 1.3) % 5) / 5;
    const x = TURKEY_X - 26 - phase * 46;
    const y = feetY - 4 - phase * 10;
    context.globalAlpha = (1 - phase) * 0.32;
    oval(context, x, y, 8 + phase * 12, 4 + phase * 6, PALETTE.parchment);
    context.globalAlpha = 1;
  }
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(320, Math.round(window.innerWidth * ratio));
    const height = Math.max(240, Math.round(window.innerHeight * ratio));
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /**
   * Paint one frame. `world` is the simulation, `screen` the card over it, and `extra` holds what
   * only the loop knows: the clock, the best score, the last run's summary and the stage wipe.
   */
  function draw(world, screen, extra) {
    const state = world.state;
    const clock = extra.clock;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.brownDark;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.save();
    context.beginPath();
    context.rect(0, 0, FIELD.width, FIELD.height);
    context.clip();

    // The world.
    drawBackdrop(context, state.stageIndex, state.scroll, clock);
    if (extra.wipe > 0) drawStageWipe(context, state.stageIndex, extra.wipe);

    const turkey = world.turkey;
    const feet = turkey.y;
    drawTurkeyShadow(context, TURKEY_X, FIELD.groundY, FIELD.groundY - feet);
    drawDust(context, clock, feet, 1.6);

    // The farmer, behind the turkey: he closes from the left.
    const fx = farmerX(TURKEY_X, world.farmer.gap);
    drawFarmerShadow(context, fx, FIELD.groundY);
    drawFarmer(context, fx, FIELD.groundY, {
      t: clock,
      run: 1.5 + (1 - Math.min(1, world.farmer.gap / FARMER.maxGap)) * 1.6,
      windup: world.farmer.windup,
      shout: world.farmer.shoutTimer,
      shoutText: world.farmer.shout,
      close: world.farmer.gap < FARMER.closeGap,
    });

    // Hazards behind the bird, corn over them. Each sits on a small dark shadow, and is drawn with
    // a tight dark rim (a canvas shadow, not a painted halo), so its silhouette holds against the
    // backdrop at speed and at screenshot scale.
    for (const hazard of world.hazards) {
      context.globalAlpha = 0.28;
      oval(context, hazard.x + hazard.width / 2, FIELD.groundY + 4, hazard.width * 0.5, 8, '#2A1608');
      context.globalAlpha = 1;
    }
    context.save();
    context.shadowColor = 'rgba(26, 14, 6, 0.85)';
    context.shadowBlur = 7;
    context.shadowOffsetY = 2;
    for (const hazard of world.hazards) drawHazard(context, hazard, clock);
    context.restore();
    for (const item of world.corn.items) drawCorn(context, item, clock);

    // The turkey, flickering when it has just been hit.
    const blink = turkey.invulnerable > 0 && Math.floor(clock * 16) % 2 === 0;
    if (!blink) {
      drawTurkey(context, TURKEY_X, feet, {
        t: clock,
        run: 1.6,
        air: !turkey.onGround,
        duck: turkey.ducking,
        dash: turkey.dashTimer > 0,
      });
    }
    if (turkey.hidden) {
      label(context, 'HIDDEN', TURKEY_X, feet - 130, 20, PALETTE.sageDark, {
        stroke: PALETTE.cream,
        strokeWidth: 5,
        letterSpacing: 2.4,
      });
    }

    drawWeather(context, clock, state.scroll, 16);

    // The HUD and the cards.
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER) {
      drawHud(context, state, world.farmer);
    }
    if (screen === SCREEN_TITLE) drawTitle(context, { clock, best: extra.best });
    else if (screen === SCREEN_PAUSED) drawPaused(context);
    else if (screen === SCREEN_OVER) drawEnd(context, { clock, best: extra.best, ...extra.summary });

    context.restore();

    // A hairline round the field, so the letterbox reads as a frame.
    context.strokeStyle = PALETTE.brownDark;
    context.lineWidth = 6;
    context.strokeRect(0, 0, FIELD.width, FIELD.height);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize };
}
