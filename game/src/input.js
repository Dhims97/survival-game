// Emberhollow — input: WASD/arrows to move, Shift to sprint, mouse to aim and
// swing, E to gather, Q to eat a berry, F to eat cooked meat, 1-4 to craft,
// C to toggle the craft panel, P to pause, R to restart, M to mute.
export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    sprint: false,
    mouseX: 0, mouseY: 0,
    mouseWorldX: 0, mouseWorldY: 0,
    mouseDown: false,
    pressed: new Set(),
    onKey: null,
    onClick: null,
  };
  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };
  window.addEventListener('keydown', (event) => {
    const dir = KEYMAP[event.code];
    if (dir) {
      input[dir] = true;
      event.preventDefault();
    }
    if (!event.repeat) {
      input.pressed.add(event.code);
      if (input.onKey) input.onKey(event.code);
    }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    const dir = KEYMAP[event.code];
    if (dir) input[dir] = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    input.mouseDown = true;
    if (input.onClick) input.onClick(input.mouseX, input.mouseY);
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}

/** Take and clear the set of keys pressed since the last frame. */
export function consumePressed(input) {
  const keys = [...input.pressed];
  input.pressed.clear();
  return keys;
}
