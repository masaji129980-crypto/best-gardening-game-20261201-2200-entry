// Keyboard and pointer input. Held keys steer nothing here — the gardener
// hops one plot per key press, so a press between two frames is never lost
// and never counted twice. One-shot presses (confirm, end day, pause, refill,
// water, mute) are queued as bit flags and taken once by the loop.
export const ACTION_CONFIRM = 1;
export const ACTION_END_DAY = 2;
export const ACTION_PAUSE = 4;
export const ACTION_REFILL = 8;
export const ACTION_WATER = 16;
export const ACTION_MUTE = 32;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp']);
const DOWN = new Set(['ArrowDown']);
const CONFIRM = new Set(['Space', 'Enter']);
const SEED_KEYS = new Map([['Digit1', 0], ['Digit2', 1], ['Digit3', 2], ['Digit4', 3]]);

/**
 * `toLogical` turns a pointer event's client position into playfield
 * coordinates; `handlers` receives clicks, seed picks and cursor hops.
 */
export function createInput(canvas, toLogical, handlers) {
  let actions = 0;
  const moves = [];

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) moves.push({ dx: -1, dy: 0 });
    else if (RIGHT.has(event.code)) moves.push({ dx: 1, dy: 0 });
    else if (UP.has(event.code)) moves.push({ dx: 0, dy: -1 });
    else if (DOWN.has(event.code)) moves.push({ dx: 0, dy: 1 });
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (event.code === 'KeyE') {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyR') {
      if (!event.repeat) actions |= ACTION_REFILL;
    } else if (event.code === 'KeyW') {
      if (!event.repeat) actions |= ACTION_WATER;
    } else if (event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (SEED_KEYS.has(event.code)) {
      if (!event.repeat) handlers.onSelect(SEED_KEYS.get(event.code));
    } else return;
    event.preventDefault();
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event.clientX, event.clientY);
    handlers.onPoint(point.x, point.y);
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Cursor hops queued since the last call, in order. */
    takeMoves() {
      return moves.splice(0, moves.length);
    },
  };
}
