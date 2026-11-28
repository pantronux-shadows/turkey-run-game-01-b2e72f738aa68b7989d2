// Keyboard and mouse input, in the game's own terms: held keys give a jump/duck/dash state, and
// one-shot presses (start, restart, pause, mute) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice.
//
// Keys: Space/W/Up jump (again in the air to flap), S/Down duck, Shift/X/right-click dash,
// P pause, M mute, Space/Enter/click confirm on the menus.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const JUMP_KEYS = new Set(['Space', 'KeyW', 'ArrowUp']);
const DUCK_KEYS = new Set(['KeyS', 'ArrowDown']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyX', 'KeyJ']);
const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(target) {
  let jumpHeld = false;
  let duckHeld = false;
  let actions = 0;
  /** A jump or dash press that the world has not read yet: consumed by takeJump/takeDash. */
  let jumpPress = false;
  let dashPress = false;

  function pressJump() {
    jumpPress = true;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (JUMP_KEYS.has(event.code) || DUCK_KEYS.has(event.code) || DASH_KEYS.has(event.code)) event.preventDefault();
      return;
    }
    if (JUMP_KEYS.has(event.code)) {
      jumpHeld = true;
      pressJump();
      actions |= ACTION_CONFIRM;
    } else if (DUCK_KEYS.has(event.code)) {
      duckHeld = true;
    } else if (DASH_KEYS.has(event.code)) {
      dashPress = true;
    } else if (CONFIRM_KEYS.has(event.code)) {
      pressJump();
      actions |= ACTION_CONFIRM;
    } else if (PAUSE_KEYS.has(event.code)) {
      actions |= ACTION_PAUSE;
    } else if (MUTE_KEYS.has(event.code)) {
      actions |= ACTION_MUTE;
    } else {
      return;
    }
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    if (JUMP_KEYS.has(event.code)) jumpHeld = false;
    else if (DUCK_KEYS.has(event.code)) duckHeld = false;
  });

  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    jumpHeld = false;
    duckHeld = false;
  });

  // The mouse: left click jumps (and confirms on a menu), right click dashes.
  target.addEventListener('pointerdown', (event) => {
    if (event.button === 2) {
      dashPress = true;
      return;
    }
    pressJump();
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** Whether the duck key is held right now. */
    ducking() {
      return duckHeld;
    },
    /** True once for each jump press since the last call. */
    takeJump() {
      const taken = jumpPress;
      jumpPress = false;
      return taken;
    },
    /** True once for each dash press since the last call. */
    takeDash() {
      const taken = dashPress;
      dashPress = false;
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Forget presses queued before a screen change, so a menu press does not also jump. */
    clearPresses() {
      jumpPress = false;
      dashPress = false;
    },
  };
}
