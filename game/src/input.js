// Meridian Street Soccer — input.js
// One job: read the keyboard and the mouse and hand the game a clean state.
// Keys: WASD or arrows to move, Shift to sprint, X/K to pass, Space/J to shoot,
// Enter to start. The mouse clicks buttons and the canvas.

export const keys = {
  up: false,
  down: false,
  left: false,
  right: false,
  sprint: false,
  passPressed: false,
  shootPressed: false,
  startPressed: false,
};

export const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

const KEYMAP = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
};

export function initInput(canvas, onAction) {
  window.addEventListener('keydown', (event) => {
    const mapped = KEYMAP[event.code];
    if (mapped) {
      keys[mapped] = true;
      event.preventDefault();
    }
    if (event.code === 'KeyX' || event.code === 'KeyK') {
      if (!event.repeat) keys.passPressed = true;
      event.preventDefault();
    }
    if (event.code === 'Space' || event.code === 'KeyJ') {
      if (!event.repeat) keys.shootPressed = true;
      event.preventDefault();
    }
    if (event.code === 'Enter') {
      if (!event.repeat) keys.startPressed = true;
    }
  });
  window.addEventListener('keyup', (event) => {
    const mapped = KEYMAP[event.code];
    if (mapped) keys[mapped] = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.clickX = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.clickY = (event.clientY - rect.top) * (canvas.height / rect.height);
    mouse.clicked = true;
    if (onAction) onAction(mouse.clickX, mouse.clickY);
  });
}

// Consume one-shot presses after the game loop has read them.
export function consumePresses() {
  keys.passPressed = false;
  keys.shootPressed = false;
  keys.startPressed = false;
  mouse.clicked = false;
}
