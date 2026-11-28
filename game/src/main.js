// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and over.
//
// ?seed=N fixes the layout of a run. ?shot=title|farmyard|orchard|barn|kitchen|caught|escaped
// stages that scene instead of running the loop: it plays the real rules forward with a simple
// autopilot, paints twice and sets window.__shotReady, so a screenshot is a real frame of the game
// and the same seed always gives the same one.
import { BEST_KEY, ESCAPE_METRES, FIELD, LIVES, STEP, STAGES } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CAUGHT, EVENT_DASH, EVENT_ESCAPED, EVENT_FEATHER, EVENT_HIT, EVENT_STAGE } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

/** The staged scenes: play the rules forward, then paint the frame that results. */
function runShot(name) {
  const scene = stageShot(name, world, { seed });
  const summary = {
    outcome: scene.outcome,
    score: scene.score,
    metres: scene.metres,
    cobs: scene.cobs,
    multiplier: scene.multiplier,
    bestStreak: scene.bestStreak,
    best: scene.best,
    newBest: scene.newBest === true,
  };
  function paint() {
    renderer.draw(world, scene.screen, {
      clock: scene.clock,
      best: scene.best,
      summary,
      wipe: scene.wipe,
    });
  }
  // Paint at once, so the frame is on the canvas the moment the module runs; then repaint on the
  // next animation frame, which is when a screenshot tool would look at it anyway.
  paint();
  window.__shotReady = true;
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let clock = 0;
  let accumulator = 0;
  let last = performance.now();
  let wipe = 0;
  let summary = { outcome: 'caught', score: 0, metres: 0, cobs: 0, multiplier: 1, bestStreak: 0 };

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    // The world resets to a still backdrop for the title card; starting the run is what makes the
    // field scroll and the farmer chase.
    world.state.running = true;
    accumulator = 0;
    clock = 0;
    wipe = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    input.clearPresses();
    announce(`Running. ${LIVES} feathers. Reach the treeline.`);
  }

  function finishRun(outcome) {
    const score = world.finalScore();
    summary = {
      outcome,
      score,
      metres: Math.floor(world.state.metres),
      cobs: world.state.cobs,
      multiplier: world.multiplier(),
      bestStreak: world.state.bestStreak,
      best: Math.max(best, score),
      newBest: score > best,
    };
    if (score > best) {
      best = score;
      saveBest(best);
    }
    screen = SCREEN_OVER;
    audio.play(outcome === 'escaped' ? 'escaped' : 'caught');
    announce(
      outcome === 'escaped'
        ? `You got away. Score ${score}, best ${best}.`
        : `Caught for dinner. Score ${score}, best ${best}.`,
    );
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) audio.toggleMute();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startGame();
    } else if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        input.clearPresses();
        announce('Running.');
      }
    } else if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { jump: false, duck: false, dash: false }, true);
      return;
    }
    const events = world.step(
      STEP,
      { jump: input.takeJump(), duck: input.ducking(), dash: input.takeDash() },
      false,
    );
    if (events & EVENT_ESCAPED) {
      finishRun('escaped');
      return;
    }
    if (events & EVENT_CAUGHT) {
      finishRun('caught');
      return;
    }
    if (events & EVENT_HIT) audio.play('hit');
    if (events & EVENT_FEATHER) audio.play('feather');
    if (events & EVENT_DASH) audio.play('dash');
    if (events & EVENT_STAGE) {
      audio.play('stage');
      wipe = 1;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const delta = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    clock += delta;
    accumulator += delta;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
      audio.stepMusic(delta, screen === SCREEN_PLAY ? Math.min(1, world.state.metres / ESCAPE_METRES) : 0.2);
    } else {
      accumulator = 0;
      audio.stepMusic(delta, 0.1);
    }
    if (wipe > 0) wipe = Math.max(0, wipe - delta * 0.9);
    renderer.draw(world, screen, { clock, best, summary, wipe });
  }

  // Leaving the tab pauses a running game rather than letting the farmer close in unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // A click anywhere starts the audio, which browsers only allow after a gesture.
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });

  announce("Gobbler's Getaway. Press Space or click to run.");
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
